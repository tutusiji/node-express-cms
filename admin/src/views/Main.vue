<template>
  <el-container class="layout">
    <el-aside width="200px">
      <el-menu router unique-opened :default-active="activeMenu" :default-openeds="['1', '2', '3']">
        <el-sub-menu index="1">
          <template #title>
            <el-icon><ChatDotRound /></el-icon>内容管理
          </template>
          <el-menu-item-group title="文章">
            <el-menu-item index="/articles/create">新建文章</el-menu-item>
            <el-menu-item index="/articles/list">文章列表</el-menu-item>
          </el-menu-item-group>
        </el-sub-menu>
        <el-sub-menu index="2">
          <template #title>
            <el-icon><Calendar /></el-icon>运营管理
          </template>
          <el-menu-item-group title="广告位">
            <el-menu-item index="/ads/create">新建广告位</el-menu-item>
            <el-menu-item index="/ads/list">广告位列表</el-menu-item>
          </el-menu-item-group>
        </el-sub-menu>
        <el-sub-menu index="3">
          <template #title>
            <el-icon><Setting /></el-icon>系统设置
          </template>
          <el-menu-item-group title="分类">
            <el-menu-item index="/categories/create">新建分类</el-menu-item>
            <el-menu-item index="/categories/list">分类列表</el-menu-item>
          </el-menu-item-group>
          <el-menu-item-group title="管理员">
            <el-menu-item index="/admin_users/create">新建管理员</el-menu-item>
            <el-menu-item index="/admin_users/list">管理员列表</el-menu-item>
            <el-menu-item index="/fontsManage">字体管理</el-menu-item>
            <el-menu-item index="/siteManage">站点管理</el-menu-item>
          </el-menu-item-group>
        </el-sub-menu>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header>
        <el-dropdown>
          <span class="user-info">
            <el-icon><Setting /></el-icon>
            {{ username }}
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="logout">退出</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </el-header>

      <el-main>
        <router-view :key="$route.path" />
        <template v-if="$route.path === '/'">你好！欢迎来到管理端！</template>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Calendar, ChatDotRound, Setting } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()
const username = computed(() => localStorage.username)

// 编辑页高亮对应列表菜单
const activeMenu = computed(() => {
  const p = route.path
  for (const prefix of ['/articles', '/categories', '/ads', '/admin_users']) {
    if (p.startsWith(prefix + '/edit/')) return prefix + '/list'
  }
  return p
})

function logout() {
  localStorage.clear()
  router.push('/login')
}
</script>

<style scoped>
.layout {
  height: 100vh;
}
.el-aside {
  background-color: rgb(238, 241, 246);
  overflow-y: auto;
}
.el-aside .el-menu {
  border-right: none;
  background-color: transparent;
}
.el-header {
  background-color: #b3c0d1;
  color: #333;
  line-height: 60px;
  text-align: right;
  font-size: 14px;
}
.user-info {
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.el-main {
  overflow-y: auto;
}
</style>
