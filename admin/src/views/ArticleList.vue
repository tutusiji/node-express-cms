<template>
  <div>
    <div class="page-head">
      <h1 class="mainTitle">文章列表</h1>
      <el-button type="primary" @click="$router.push('/articles/create')">新建文章</el-button>
    </div>
    <el-table :data="items" v-loading="loading">
      <el-table-column type="index" label="序号" width="60" />
      <el-table-column prop="_id" label="ID" width="220" />
      <el-table-column prop="title" label="标题" />
      <el-table-column prop="parentName" label="所属分类" />
      <el-table-column prop="date" label="创建时间" width="180" />
      <el-table-column prop="status" label="是否发布" width="100">
        <template #default="scope">
          <el-switch disabled v-model="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" fixed="right" width="140">
        <template #default="scope">
          <el-button size="small" type="primary" link @click="$router.push(`/articles/edit/${scope.row._id}`)">
            编辑
          </el-button>
          <el-button size="small" type="danger" link @click="handleDelete(scope.row)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <div class="pagination">
      <el-pagination
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        :current-page="currentPage"
        :page-size="limitPage"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import http from '../http'

const items = ref([])
const categoriesList = ref([])
const total = ref(1)
const currentPage = ref(Number(sessionStorage.getItem('exceptPage')) || 1)
const limitPage = ref(10)
const loading = ref(false)

async function fetchCategories() {
  const res = await http.get('rest/categories')
  categoriesList.value = res.data
  fetch()
}

async function fetch() {
  loading.value = true
  try {
    const res = await http.post('rest/articles/list', {
      page: currentPage.value,
      limit: limitPage.value,
    })
    items.value = res.data.list.map((item) => ({
      ...item,
      parentName: (item.categories || [])
        .map((cate) => {
          const id = cate && typeof cate === 'object' ? cate._id : cate
          const thisCate = categoriesList.value.find((i) => i._id === id)
          return (thisCate && thisCate.name) || ''
        })
        .join(),
    }))
    total.value = res.data.totalItems
  } finally {
    loading.value = false
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`是否确定删除文章“${row.title}”?`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  await http.delete(`rest/articles/${row._id}`)
  ElMessage.success('删除成功!')
  fetch()
}

function handleCurrentChange(val) {
  currentPage.value = val
  sessionStorage.setItem('exceptPage', val)
  fetch()
}

function handleSizeChange(val) {
  limitPage.value = val
  fetch()
}

fetchCategories()
</script>

<style scoped>
.pagination {
  padding: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
