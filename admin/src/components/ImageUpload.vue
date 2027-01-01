<template>
  <el-upload
    class="avatar-uploader"
    :class="{ banner: wide }"
    :action="uploadUrl"
    :headers="getAuthHeaders()"
    :show-file-list="false"
    :on-success="(res) => emit('update:modelValue', res.url)"
  >
    <img v-if="modelValue" :src="modelValue" class="avatar" />
    <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
  </el-upload>
</template>

<script setup>
import { Plus } from '@element-plus/icons-vue'
import { uploadUrl, getAuthHeaders } from '../http'

defineProps({
  modelValue: { type: String, default: '' },
  wide: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])
</script>

<style scoped>
.banner .avatar-uploader-icon {
  width: 300px;
}
</style>
