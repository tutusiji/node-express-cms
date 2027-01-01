<template>
  <div>
    <h1 class="mainTitle">全站配置</h1>
    <el-form label-width="140px" @submit.prevent="save">
      <el-form-item label="网站名称">
        <el-input v-model="model.title" style="width: 300px" />
      </el-form-item>
      <el-form-item label="slogan">
        <el-input v-model="model.slogan" style="width: 380px" />
      </el-form-item>
      <el-row>
        <el-col :span="7">
          <el-form-item label="站点名称ico图标">
            <ImageUpload v-model="model.icon" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="背景图">
            <ImageUpload v-model="model.banner" wide />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="Welcome">
        <el-input v-model="model.welcome" style="width: 450px" />
      </el-form-item>
      <el-form-item label="CoryRight">
        <el-input v-model="model.coryright" style="width: 450px" />
      </el-form-item>
      <el-form-item label="备案号">
        <el-input v-model="model.beian" style="width: 450px" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" native-type="submit">保存站点信息</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { ElMessage } from 'element-plus'
import http from '../http'
import ImageUpload from '../components/ImageUpload.vue'

const model = reactive({
  title: '',
  slogan: '',
  summary: '',
  icon: '',
  banner: '',
  welcome: '',
  coryright: '',
  beian: '',
})

async function save() {
  await http.post('rest/sites/webInfo', model)
  ElMessage.success('保存成功')
}

async function fetch() {
  const res = await http.get('rest/sites/webInfo')
  Object.assign(model, res.data)
}

fetch()
</script>
