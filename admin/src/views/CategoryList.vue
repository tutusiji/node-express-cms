<template>
  <div>
    <div class="page-head">
      <h1 class="mainTitle">分类列表</h1>
      <el-button type="primary" @click="$router.push('/categories/create')">新建分类</el-button>
    </div>
    <el-table :data="items">
      <el-table-column prop="_id" label="ID" width="220" />
      <el-table-column prop="parent.name" label="上级分类" />
      <el-table-column prop="name" label="分类名称" />
      <el-table-column label="操作" fixed="right" width="140">
        <template #default="scope">
          <el-button size="small" type="primary" link @click="$router.push(`/categories/edit/${scope.row._id}`)">
            编辑
          </el-button>
          <el-button size="small" type="danger" link @click="handleDelete(scope.row)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import http from '../http'

const items = ref([])

async function fetch() {
  const res = await http.get('rest/categories')
  items.value = res.data
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`是否确定删除分类“${row.name}”?`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  await http.delete(`rest/categories/${row._id}`)
  ElMessage.success('删除成功!')
  fetch()
}

fetch()
</script>
