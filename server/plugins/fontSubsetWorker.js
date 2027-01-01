// 字体子集生成子进程：独立进程运行，内存上限由父进程通过
// --max-old-space-size 控制；失败只影响本进程，不拖垮博客主进程。
// 输入：argv[2]=words 文件路径；输出：stdout 一行 JSON 结果。
const fs = require("fs");
const path = require("path");
const Fontmin = require("fontmin");

const wordsFile = process.argv[2];
const serverDir = path.join(__dirname, "..");
const srcFont = path.join(serverDir, "uploads/fonts/CustomFont.ttf");
const destDir = path.join(serverDir, "uploads/fonts");
const tmpName = "CustomFont-subset.ttf.tmp-" + process.pid;
const finalPath = path.join(destDir, "CustomFont-subset.ttf");
// 同步一份到 SSR 源码目录，保持源码与线上字体一致（未来重新 build 时不回退旧字集）
const ssrFontPath = path.join(
  serverDir,
  "..",
  "web-ssr/src/assets/fonts/CustomFont.ttf"
);

const words = fs.readFileSync(wordsFile, "utf8");
const started = Date.now();

new Fontmin()
  .src(srcFont)
  .dest(destDir)
  .use(Fontmin.glyph({ text: words, hinting: false }))
  .use(require("gulp-rename")(tmpName))
  .run((err, files) => {
    if (err) {
      console.log(JSON.stringify({ ok: false, error: String(err) }));
      process.exit(1);
    }
    try {
      const tmpPath = path.join(destDir, tmpName);
      // Fontmin rename 插件不存在时产物名为 CustomFont.ttf，兜底处理
      const produced = fs.existsSync(tmpPath)
        ? tmpPath
        : path.join(destDir, "CustomFont.ttf");
      if (produced === path.join(destDir, "CustomFont.ttf")) {
        // 绝不覆盖原字体：这种情况说明 rename 失效，直接报错退出
        console.log(
          JSON.stringify({ ok: false, error: "rename plugin missing" })
        );
        process.exit(1);
      }
      const size = fs.statSync(produced).size;
      if (size < 1024) throw new Error("subset too small: " + size);
      fs.renameSync(produced, finalPath); // 原子替换，线上读取不中断
      const now = new Date();
      fs.utimesSync(finalPath, now, now); // Fontmin 保留源文件时间戳，修正为当前时间
      try {
        fs.copyFileSync(finalPath, ssrFontPath);
      } catch (e) {
        /* 同步源码副本失败不影响线上字体 */
      }
      console.log(
        JSON.stringify({ ok: true, size, ms: Date.now() - started })
      );
    } catch (e) {
      console.log(JSON.stringify({ ok: false, error: String(e) }));
      process.exit(1);
    }
  });
