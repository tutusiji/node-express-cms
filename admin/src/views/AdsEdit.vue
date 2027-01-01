<template>
  <div>
    <h1 class="mainTitle">{{ id ? '编辑' : '新建' }}广告位</h1>
    <el-form label-width="120px" @submit.prevent="save">
      <el-form-item label="名称">
        <el-input v-model="model.name" />
      </el-form-item>

      <el-row :gutter="20">
        <el-col :span="24" v-for="(item, index) in model.items" :key="index">
          <el-card shadow="hover" style="margin-bottom: 20px">
            <el-form-item>
              <b>广告{{ index + 1 }}</b>
              <el-button
                style="float: right"
                type="danger"
                size="small"
                @click="model.items.splice(index, 1)"
              >
                删除
              </el-button>
            </el-form-item>
            <el-form-item label="标题">
              <el-input v-model="item.title" />
            </el-form-item>
            <el-form-item label="跳转链接URL">
              <el-input v-model="item.url" />
            </el-form-item>
            <el-form-item label="打开新窗口">
              <el-switch v-model="item.target" />
            </el-form-item>
            <el-form-item label="图片">
              <ImageUpload v-model="item.image" />
            </el-form-item>
          </el-card>
        </el-col>
      </el-row>

      <el-form-item>
        <el-button :icon="Plus" @click="model.items.push({})">新增一条</el-button>
        <el-button type="primary" native-type="submit">保存</el-button>
      </el-form-item>
    </el-form>
  </div>
</template>

<script setup>
import { reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import http from '../http'
import ImageUpload from '../components/ImageUpload.vue'

const props = defineProps({ id: { type: String, default: '' } })
const router = useRouter()
const model = reactive({ items: [] })

async function save() {
  if (props.id) {
    await http.put(`rest/ads/${props.id}`, model)
  } else {
    await http.post('rest/ads', model)
  }
  router.push('/ads/list')
  ElMessage.success('保存成功')
}

async function fetch() {
  const res = await http.get(`rest/ads/${props.id}`)
  Object.assign(model, res.data)
  if (!model.items) model.items = []
}

if (props.id) fetch()
</script>
