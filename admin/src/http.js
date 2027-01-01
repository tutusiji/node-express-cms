import axios from 'axios'
import { ElMessage } from 'element-plus'

const http = axios.create({
  baseURL: '/admin/api',
})

http.interceptors.request.use(
  (config) => {
    if (localStorage.token) {
      config.headers.Authorization = 'Bearer ' + localStorage.token
    }
    return config
  },
  (error) => Promise.reject(error)
)

http.interceptors.response.use(
  (res) => res,
  async (error) => {
    const status = error.response?.status
    const message = error.response?.data?.message
    if (status === 401) {
      localStorage.removeItem('token')
      ElMessage.error('未登录或token失效，请重新登录')
      const { default: router } = await import('./router')
      if (router.currentRoute.value.path !== '/login') {
        router.push('/login')
      }
    } else if (message) {
      ElMessage.error(message)
    } else {
      ElMessage.error(error.message || '请求失败')
    }
    return Promise.reject(error)
  }
)

export const uploadUrl = http.defaults.baseURL + '/upload'

export function getAuthHeaders() {
  return {
    Authorization: 'Bearer ' + (localStorage.token || ''),
  }
}

export default http
