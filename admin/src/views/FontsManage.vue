<template>
  <div>
    <h1 class="mainTitle">Web全站字体包管理</h1>
    <el-form label-width="120px">
      <el-form-item label="字体包文件" style="width: 500px">
        <el-upload
          drag
          :action="uploadFontsUrl"
          :headers="getAuthHeaders()"
          :on-success="afterUpload"
          :multiple="false"
          :limit="1"
        >
          <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
          <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
          <template #tip>
            <div class="el-upload__tip">
              只能上传.ttf格式字体包,且只能传一个字体包,默认是<a
                href="https://tuziki.com/files/TencentSansW7.ttf"
                target="_blank"
                >腾讯体</a
              >
            </div>
          </template>
        </el-upload>
      </el-form-item>
      <el-form-item label="打包文字">
        <el-input
          type="textarea"
          :rows="10"
          placeholder="请输入所需要提取的文字"
          style="width: 60%"
          v-model="words"
        />
        <div class="hint">全站提取目前只提取导航菜单、文章标题、logo文字、slogan、welcome</div>
      </el-form-item>
      <el-form-item label="补充文字">
        <el-input
          type="textarea"
          :rows="5"
          placeholder="请输入所需要提取的文字"
          style="width: 60%"
          v-model="addwords"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" plain :loading="fontStatus" @click="getWords">
          全站文本提取
        </el-button>
        <el-button type="primary" :loading="tranStatus" @click="createFonts">
          生成并部署字体包
        </el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { UploadFilled } from '@element-plus/icons-vue'
import http, { getAuthHeaders } from '../http'

const uploadFontsUrl = http.defaults.baseURL + '/uploadFonts'
const words = ref('')
const addwords = ref('0123456789.阅读全文 〈〉><《》Nno-返回顶部↑←文章标签集合发布于日期作者：')
const fontStatus = ref(false)
const tranStatus = ref(false)

async function getWords() {
  fontStatus.value = true
  try {
    let res = await http.get('rest/sites/webInfo') // 站点信息
    const { slogan, title, welcome } = res.data
    words.value = slogan + title + welcome + addwords.value

    res = await http.get('rest/categories')
    words.value += res.data.map((item) => item.name).join('')

    res = await http.get('rest/ads/65822a1d8e37fce318f113a4')
    words.value += res.data.items.map((item) => item.title).join('')

    res = await http.get('rest/tags')
    words.value += res.data.map((item) => item.name).join('')

    await fetchArticle()
  } finally {
    fontStatus.value = false
  }
}

async function fetchArticle(page = 1) {
  const res = await http.post('rest/articles/list', { page, limit: 10 })
  words.value += res.data.list.map((item) => item.title).join('')
  if (page < res.data.totalPages) {
    await fetchArticle(page + 1)
  }
}

function afterUpload() {
  ElMessage.success('字体包上传成功')
}

// 手动生成：走现有 rest/sites/webFonts 安全队列
async function createFonts() {
  tranStatus.value = true
  try {
    await http.post('rest/sites/webFonts', { words: words.value })
    ElMessage.success('已提交生成字体包')
  } finally {
    tranStatus.value = false
  }
}
</script>

<style scoped>
.hint {
  color: #999;
  font-size: 12px;
}
</style>
