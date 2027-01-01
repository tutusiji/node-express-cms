<template>
  <div class="login">
    <el-card header="登录" class="login-card">
      <el-form @submit.prevent="login">
        <el-form-item label="用户名">
          <el-input v-model="username" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input
            v-model="password"
            type="password"
            show-password
            placeholder="请输入密码"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" native-type="submit" :loading="loading">
            登录
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import http from '../http'

const router = useRouter()
const username = ref('')
const password = ref('')
const loading = ref(false)

async function login() {
  loading.value = true
  try {
    const res = await http.post('login', {
      username: username.value,
      password: password.value,
    })
    if (res.status === 200) {
      localStorage.token = res.data.token
      localStorage.username = username.value
      router.push('/')
      ElMessage.success('登录成功')
    }
  } catch {
    // 错误提示已由 http 拦截器统一弹出
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
  background-color: #f0f2f5;
}
.login-card {
  width: 400px;
}
.el-button {
  width: 100%;
}
</style>
