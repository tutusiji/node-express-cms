<template>
  <div>
    <h1 class="mainTitle">{{ id ? '编辑' : '新建' }}分类</h1>
    <el-form label-width="120px" @submit.prevent="save">
      <el-form-item label="上级分类">
        <el-select v-model="model.parent" clearable placeholder="请选择上级分类">
          <el-option
            v-for="item in parents"
            :key="item._id"
            :value="item._id"
            :label="item.name"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="名称">
        <el-input v-model="model.name" />
      </el-form-item>
      <el-form-item label="页面name">
        <el-input v-model="model.pageName" />
      </el-form-item>
      <el-form-item label="单页Id">
        <el-input v-model="model.pageId" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" native-type="submit">保存</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import http from '../http'

const props = defineProps({ id: { type: String, default: '' } })
const router = useRouter()
const model = reactive({})
const parents = ref([])

async function save() {
  if (props.id) {
    await http.put(`rest/categories/${props.id}`, model)
  } else {
    await http.post('rest/categories', model)
  }
  router.push('/categories/list')
  ElMessage.success('保存成功')
}

async function fetch() {
  const res = await http.get(`rest/categories/${props.id}`)
  Object.assign(model, res.data)
  // parent 可能是 populate 后的对象，下拉框需要 _id
  if (model.parent && typeof model.parent === 'object') {
    model.parent = model.parent._id
  }
}

async function fetchParents() {
  const res = await http.get('rest/categories')
  parents.value = res.data
}

fetchParents()
if (props.id) fetch()
</script>
