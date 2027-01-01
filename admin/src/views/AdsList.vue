<template>
  <div>
    <div class="page-head">
      <h1 class="mainTitle">广告位列表</h1>
      <el-button type="primary" @click="$router.push('/ads/create')">新建广告位</el-button>
    </div>
    <el-table :data="items">
      <el-table-column prop="_id" label="ID" width="220" />
      <el-table-column prop="name" label="名称" />
      <el-table-column label="操作" fixed="right" width="140">
        <template #default="scope">
          <el-button size="small" type="primary" link @click="$router.push(`/ads/edit/${scope.row._id}`)">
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
  const res = await http.get('rest/ads')
  items.value = res.data
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`是否确定删除“${row.name}”?`, '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  await http.delete(`rest/ads/${row._id}`)
  ElMessage.success('删除成功!')
  fetch()
}

fetch()
</script>
