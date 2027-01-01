<template>
  <div class="article-edit">
    <!-- 顶部常驻工具栏 -->
    <div class="topbar">
      <el-button :icon="ArrowLeft" @click="$router.push('/articles/list')">返回</el-button>
      <span class="topbar-label">{{ id ? '编辑' : '新建' }}文章</span>
      <el-input
        v-model="model.title"
        class="title-input"
        placeholder="请输入文章标题"
        clearable
      />
      <el-radio-group v-model="mode" class="mode-switch">
        <el-radio-button value="edit">编辑</el-radio-button>
        <el-radio-button value="preview">预览</el-radio-button>
      </el-radio-group>
      <span class="publish-switch">
        立即发布
        <el-switch v-model="model.status" />
      </span>
      <el-button type="primary" :loading="saving" @click="save">保存文章</el-button>
    </div>

    <div class="body-row">
      <!-- 左：编辑器 / 预览，固定高度内部滚动 -->
      <div class="editor-pane">
        <template v-if="mode === 'edit'">
          <Toolbar
            class="editor-toolbar"
            :editor="editorRef"
            :default-config="toolbarConfig"
            mode="default"
          />
          <Editor
            class="editor-body"
            v-model="model.body"
            :default-config="editorConfig"
            mode="default"
            @on-created="handleCreated"
          />
        </template>
        <div v-else class="preview-body article-content" v-html="model.body"></div>
      </div>

      <!-- 右：设置面板，独立滚动 -->
      <aside class="settings-pane">
        <el-form label-position="top">
          <el-form-item label="所属分类">
            <el-select v-model="model.categories" multiple placeholder="请选择分类" style="width: 100%">
              <el-option
                v-for="item in categories"
                :key="item._id"
                :value="item._id"
                :label="item.name"
              />
            </el-select>
          </el-form-item>

          <el-form-item label="文章标签">
            <el-select
              v-model="model.tags"
              multiple
              filterable
              allow-create
              default-first-option
              placeholder="请选择文章标签"
              style="width: 100%"
              @change="handleTagsChange"
            >
              <el-option
                v-for="item in tagsList"
                :key="item._id"
                :value="item._id"
                :label="item.name"
              >
                <span style="float: left">{{ item.name }}</span>
                <el-icon
                  class="tag-delete"
                  @click.stop="delTag(item._id)"
                >
                  <Delete />
                </el-icon>
              </el-option>
            </el-select>
          </el-form-item>

          <el-form-item label="封面图片">
            <ImageUpload v-model="model.coverImage" />
          </el-form-item>

          <el-form-item label="摘要">
            <el-input
              v-model="model.summary"
              type="textarea"
              :rows="6"
              placeholder="请输入内容"
              :maxlength="model.words"
              show-word-limit
            />
          </el-form-item>
          <el-form-item label="GPT 摘要">
            <el-input
              v-model="model.prompt"
              type="textarea"
              :rows="2"
              placeholder="提示语"
            />
            <div class="gpt-row">
              <span>字数：</span>
              <el-input v-model="model.words" style="width: 68px" />
              <el-button type="primary" plain :loading="gptStatus" @click="getGPT">
                ChatGPT
              </el-button>
            </div>
            <div class="hint">标准提示语——将以下内容精简成文本，字数不超过</div>
          </el-form-item>

          <el-form-item label="作者">
            <el-input v-model="model.author" />
          </el-form-item>

          <el-form-item label="创建时间">
            <el-date-picker
              v-model="model.date"
              type="datetime"
              placeholder="选择日期"
              style="width: 100%"
            />
            <div class="switch-row">
              <el-switch v-model="model.dateDisplay" /> 是否显示时间
            </div>
          </el-form-item>

          <el-form-item label="是否单页">
            <el-switch v-model="model.single" />
          </el-form-item>

          <el-form-item label="功能性插件">
            <el-input v-model="model.slotName" placeholder="插件名" />
            <div class="switch-row">
              <el-switch v-model="model.slotStatus" /> 是否开启
            </div>
          </el-form-item>
        </el-form>
      </aside>
    </div>
  </div>
</template>

<script setup>
import '@wangeditor/editor/dist/css/style.css'
import { onBeforeUnmount, reactive, ref, shallowRef } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Delete } from '@element-plus/icons-vue'
import { Editor, Toolbar } from '@wangeditor/editor-for-vue'
import http from '../http'
import ImageUpload from '../components/ImageUpload.vue'

const props = defineProps({ id: { type: String, default: '' } })
const router = useRouter()

const mode = ref('edit')
const saving = ref(false)
const gptStatus = ref(false)
const categories = ref([])
const tagsList = ref([])

const model = reactive({
  title: '',
  body: '',
  categories: [],
  status: true,
  date: new Date(),
  dateDisplay: true,
  author: '',
  single: false,
  slotName: '',
  slotStatus: false,
  summary: '',
  coverImage: '',
  words: 400,
  prompt: '将以下内容精简成文本，字数不超过',
  tags: [],
})

// ---- wangEditor ----
const editorRef = shallowRef(null)
const toolbarConfig = {}
const editorConfig = {
  placeholder: '请输入文章内容...',
  MENU_CONF: {
    uploadImage: {
      async customUpload(file, insertFn) {
        const formData = new FormData()
        formData.append('file', file)
        const res = await http.post('upload', formData)
        insertFn(res.data.url, '', res.data.url)
      },
    },
  },
}

function handleCreated(editor) {
  editorRef.value = editor
}

onBeforeUnmount(() => {
  editorRef.value?.destroy()
})

// ---- 数据 ----
const toIds = (arr) =>
  (arr || []).map((item) => (item && typeof item === 'object' ? item._id : item))

async function fetch() {
  const res = await http.get(`rest/articles/${props.id}`)
  Object.assign(model, res.data)
  model.categories = toIds(res.data.categories)
  model.tags = toIds(res.data.tags)
  if (!model.body) model.body = ''
}

async function fetchCategories() {
  const res = await http.get('rest/categories')
  categories.value = res.data
}

async function getTags() {
  const { data } = await http.get('rest/tags')
  tagsList.value = data
}

fetchCategories()
getTags()
if (props.id) fetch()

// ---- 标签：照旧，新输入的名字即时建标签并换成 _id ----
async function handleTagsChange(values) {
  const knownIds = new Set(tagsList.value.map((item) => item._id))
  const newTagNames = values.filter((tag) => !knownIds.has(tag))
  for (const name of newTagNames) {
    const { data } = await http.post('rest/tags', { name })
    tagsList.value.push(data)
    const idx = model.tags.indexOf(data.name)
    if (idx !== -1) model.tags.splice(idx, 1, data._id)
  }
}

async function delTag(id) {
  const tagItem = tagsList.value.find((item) => item._id === id)
  await http.delete(`rest/tags/${id}`)
  ElMessage.success(`${tagItem?.name}删除成功`)
  getTags()
}

// ---- 保存：照旧 ----
function processRichText(htmlString) {
  const parser = new DOMParser()
  const doc = parser.parseFromString(htmlString || '', 'text/html')
  doc.querySelectorAll('pre').forEach((pre) => {
    if (!pre.querySelector('code')) {
      const code = document.createElement('code')
      code.className = 'language-js line-numbers'
      code.innerHTML = pre.innerHTML
      pre.innerHTML = ''
      pre.appendChild(code)
    }
  })
  return doc.body.innerHTML
}

function formatDate(value) {
  const d = new Date(value)
  const pad = (n) => String(n).padStart(2, '0')
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  )
}

async function save() {
  saving.value = true
  try {
    model.body = processRichText(model.body)
    model.date = formatDate(model.date)
    if (props.id) {
      await http.put(`rest/articles/${props.id}`, model)
    } else {
      await http.post('rest/articles', model)
    }
    router.push('/articles/list')
    ElMessage.success('保存成功')
  } catch {
    // 错误提示已由 http 拦截器统一弹出
  } finally {
    saving.value = false
  }
}

// ---- GPT 摘要：照旧 ----
function convertRichTextToPlainText(html) {
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = html || ''
  return tempDiv.textContent || tempDiv.innerText || ''
}

async function getGPT() {
  if (!props.id) {
    ElMessage.warning('请先保存文章，再生成 GPT 摘要')
    return
  }
  gptStatus.value = true
  try {
    const summaryText = convertRichTextToPlainText(model.body)
    const res = await http.post(`rest/articles/${props.id}/summary`, {
      prompt: `${model.prompt}${model.words}—— \n`,
      summaryText: `${model.title}——${summaryText}`,
    })
    const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
    model.summary = data.result
  } catch {
    // 错误提示已由 http 拦截器统一弹出
  } finally {
    gptStatus.value = false
  }
}
</script>

<style scoped>
.article-edit {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
}

.topbar-label {
  font-weight: 600;
  white-space: nowrap;
}

.title-input {
  flex: 1;
  min-width: 120px;
}

.title-input :deep(.el-input__wrapper) {
  font-size: 16px;
}

.mode-switch,
.publish-switch {
  white-space: nowrap;
}

.publish-switch {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #606266;
  font-size: 14px;
}

.body-row {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.editor-pane {
  flex: 1;
  min-width: 0;
  height: calc(100vh - 180px);
  display: flex;
  flex-direction: column;
  border: 1px solid #ccc;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
}

.editor-toolbar {
  position: sticky;
  top: 0;
  z-index: 10;
  border-bottom: 1px solid #ccc;
  flex-shrink: 0;
}

.editor-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.preview-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 24px 32px;
  line-height: 1.8;
}

.settings-pane {
  width: 320px;
  flex-shrink: 0;
  height: calc(100vh - 180px);
  overflow-y: auto;
  padding: 16px;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
}

.tag-delete {
  float: right;
  margin-top: 8px;
  color: #f56c6c;
}

.gpt-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
}

.switch-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  color: #606266;
  font-size: 14px;
}

.hint {
  color: #999;
  font-size: 12px;
  margin-top: 6px;
}

/* 预览排版 */
.article-content :deep(img) {
  max-width: 100%;
}
.article-content :deep(pre) {
  background: #f6f8fa;
  padding: 12px 16px;
  border-radius: 6px;
  overflow-x: auto;
}
.article-content :deep(blockquote) {
  border-left: 4px solid #dfe2e5;
  padding-left: 16px;
  color: #6a737d;
  margin: 12px 0;
}
.article-content :deep(table) {
  border-collapse: collapse;
}
.article-content :deep(td),
.article-content :deep(th) {
  border: 1px solid #dfe2e5;
  padding: 6px 12px;
}

@media (max-width: 1100px) {
  .body-row {
    flex-direction: column;
  }
  .editor-pane {
    width: 100%;
    height: 60vh;
  }
  .settings-pane {
    width: 100%;
    height: auto;
    overflow: visible;
  }
  .topbar {
    flex-wrap: wrap;
  }
}
</style>
