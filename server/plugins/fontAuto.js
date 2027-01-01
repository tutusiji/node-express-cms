// 字体包自动生成：新文章发布后自动提取标题+预设文字生成子集字体。
// 防宕机设计（2核2G，内存紧）：
// 1. 不再跑 SSR 全量 build / 不重启服务：字体走稳定 URL 静态文件，
//    生成完原子替换即可，浏览器按短缓存刷新。
// 2. Fontmin 在独立子进程运行（nice 低优先级 + 256MB 堆上限 + 120s 超时），
//    失败/OOM 只死子进程，不影响博客主进程。
// 3. 串行队列 + 文件锁：同时只跑一个（防 cluster 多进程/手动触发叠加）。
// 4. 字符集哈希去重：标题集合没变不重复生成；触发防抖 15s、最小间隔 60s。
// 5. 内存守卫：可用内存 < 250MB 时推迟生成，5 分钟后重试（最多推迟 6 次）。
// 6. 全部异步 fire-and-forget，绝不阻塞文章发布请求链路。
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { spawn } = require("child_process");

const PRESET_WORDS =
  "0123456789.阅读全文 〈〉><《》Nno-返回顶部↑←文章标签集合发布于日期作者：";
const AD_ID = "65822a1d8e37fce318f113a4"; // 与管理后台手动生成时取的广告位一致

const fontsDir = path.join(__dirname, "..", "uploads/fonts");
const subsetPath = path.join(fontsDir, "CustomFont-subset.ttf");
const statePath = path.join(fontsDir, ".font-subset-state.json");
const lockPath = path.join(fontsDir, ".font-subset.lock");
const workerPath = path.join(__dirname, "fontSubsetWorker.js");

let running = false;
let pendingReason = null;
let debounceTimer = null;
let lastRunAt = 0;
let deferCount = 0;

function log(...args) {
  console.log("[fontAuto]", ...args);
}

async function collectWords() {
  const Site = require("../models/Site");
  const Category = require("../models/Category");
  const Tag = require("../models/Tag");
  const Article = require("../models/Article");
  const Ad = require("../models/Ad");
  const [site, categories, tags, articles, ad] = await Promise.all([
    Site.findOne({}).lean(),
    Category.find({}).select("name").lean(),
    Tag.find({}).select("name").lean(),
    Article.find({}).select("title").lean(),
    Ad.findById(AD_ID).lean().catch(() => null),
  ]);
  let words = "";
  if (site) words += (site.slogan || "") + (site.title || "") + (site.welcome || "");
  words += PRESET_WORDS;
  words += categories.map((c) => c.name || "").join("");
  if (ad && ad.items) words += ad.items.map((i) => i.title || "").join("");
  words += tags.map((t) => t.name || "").join("");
  words += articles.map((a) => a.title || "").join("");
  // 去重并排序，保证哈希稳定
  return [...new Set(words.split(""))].sort().join("");
}

function memAvailableMB() {
  try {
    const m = fs
      .readFileSync("/proc/meminfo", "utf8")
      .match(/MemAvailable:\s+(\d+) kB/);
    return m ? Math.floor(Number(m[1]) / 1024) : 9999;
  } catch {
    return 9999;
  }
}

function acquireLock() {
  try {
    const fd = fs.openSync(lockPath, "wx");
    fs.writeSync(fd, String(process.pid));
    fs.closeSync(fd);
    return true;
  } catch {
    // 锁超过 10 分钟视为残留，破锁重试一次
    try {
      if (Date.now() - fs.statSync(lockPath).mtimeMs > 10 * 60 * 1000) {
        fs.unlinkSync(lockPath);
        return acquireLock();
      }
    } catch {}
    return false;
  }
}

function releaseLock() {
  try {
    fs.unlinkSync(lockPath);
  } catch {}
}

function runWorker(words) {
  return new Promise((resolve) => {
    const wordsFile = path.join(fontsDir, ".font-words-" + process.pid + ".txt");
    fs.writeFileSync(wordsFile, words, "utf8");
    const child = spawn(
      "nice",
      ["-n", "10", process.execPath, "--max-old-space-size=256", workerPath, wordsFile],
      { cwd: path.join(__dirname, ".."), stdio: ["ignore", "pipe", "pipe"] }
    );
    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      resolve({ ok: false, error: "timeout 120s" });
    }, 120000);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ ok: false, error: String(e) });
    });
    child.on("close", () => {
      clearTimeout(timer);
      try {
        fs.unlinkSync(wordsFile);
      } catch {}
      try {
        resolve(JSON.parse(out.trim().split("\n").pop()));
      } catch {
        resolve({ ok: false, error: (err || out).slice(0, 300) });
      }
    });
  });
}

async function generate(reason, force) {
  if (running) {
    pendingReason = reason;
    return { queued: true };
  }
  running = true;
  try {
    const words = await collectWords();
    const hash = crypto.createHash("sha256").update(words).digest("hex");
    let state = {};
    try {
      state = JSON.parse(fs.readFileSync(statePath, "utf8"));
    } catch {}
    if (!force && state.hash === hash && fs.existsSync(subsetPath)) {
      log("skip, charset unchanged", reason);
      return { skipped: true };
    }
    if (memAvailableMB() < 250 && deferCount < 6) {
      deferCount++;
      log("low memory, defer 5min", memAvailableMB() + "MB", reason);
      setTimeout(() => generate(reason + ":deferred", force), 5 * 60 * 1000).unref();
      return { deferred: true };
    }
    deferCount = 0;
    if (!acquireLock()) {
      log("locked by another process, skip", reason);
      return { locked: true };
    }
    try {
      const result = await runWorker(words);
      if (result.ok) {
        fs.writeFileSync(
          statePath,
          JSON.stringify(
            { hash, chars: words.length, size: result.size, updatedAt: new Date().toISOString(), reason },
            null,
            2
          )
        );
        lastRunAt = Date.now();
        log("generated", result.size + "B", result.ms + "ms", "chars=" + words.length, reason);
      } else {
        log("FAILED (blog unaffected):", result.error, reason);
      }
      return result;
    } finally {
      releaseLock();
    }
  } catch (e) {
    log("FAILED (blog unaffected):", String(e), reason);
    return { ok: false, error: String(e) };
  } finally {
    running = false;
    if (pendingReason) {
      const r = pendingReason;
      pendingReason = null;
      schedule(r);
    }
  }
}

// 防抖触发：15 秒内多次发布合并为一次；距上次生成不足 60 秒则顺延
function schedule(reason) {
  if (debounceTimer) clearTimeout(debounceTimer);
  const wait = Math.max(15000, 60000 - (Date.now() - lastRunAt));
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    generate(reason, false).catch(() => {});
  }, wait);
  debounceTimer.unref();
}

// 手动触发（管理后台按钮）：立即执行，仍走串行/锁/子进程保护；
// 字符集未变时也强制生成一次，保证按钮行为可预期
function generateNow(reason) {
  return generate(reason || "manual", true);
}

// 兜底巡检：直写数据库发文（绕过 API）也能被发现；哈希不变时零生成开销
function startWatcher() {
  setTimeout(() => generate("startup-check", false).catch(() => {}), 60000).unref();
  setInterval(() => generate("periodic-check", false).catch(() => {}), 30 * 60 * 1000).unref();
}

module.exports = { schedule, generateNow, startWatcher };
