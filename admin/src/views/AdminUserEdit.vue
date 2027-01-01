<template>
  <div>
    <h1 class="mainTitle">{{ id ? '编辑' : '新建' }}管理员</h1>
    <el-form label-width="120px" @submit.prevent="save">
      <el-form-item label="用户名">
        <el-input v-model="model.username" />
      </el-form-item>
      <el-form-item label="密码">
        <el-input type="text" v-model="model.password" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" native-type="submit">保存</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import http from '../http'

const props = defineProps({ id: { type: String, default: '' } })
const router = useRouter()
const model = reactive({})

async function save() {
  if (props.id) {
    await http.put(`rest/admin_users/${props.id}`, model)
  } else {
    await http.post('rest/admin_users', model)
  }
  router.push('/admin_users/list')
  ElMessage.success('保存成功')
}

async function fetch() {
  const res = await http.get(`rest/admin_users/${props.id}`)
  Object.assign(model, res.data)
}

if (props.id) fetch()
</script>
