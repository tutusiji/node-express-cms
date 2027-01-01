import { createRouter, createWebHashHistory } from 'vue-router'
import Main from '../views/Main.vue'
import Login from '../views/Login.vue'

const router = createRouter({
  // 与旧版一致用 hash 模式，静态托管 /admin/ 无需服务端 history 回退配置
  history: createWebHashHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: Login,
      meta: { isPublic: true },
    },
    {
      path: '/',
      name: 'main',
      component: Main,
      children: [
        {
          path: '/articles/create',
          component: () => import('../views/ArticleEdit.vue'),
        },
        {
          path: '/articles/edit/:id',
          component: () => import('../views/ArticleEdit.vue'),
          props: true,
        },
        {
          path: '/articles/list',
          component: () => import('../views/ArticleList.vue'),
        },
        {
          path: '/categories/create',
          component: () => import('../views/CategoryEdit.vue'),
        },
        {
          path: '/categories/edit/:id',
          component: () => import('../views/CategoryEdit.vue'),
          props: true,
        },
        {
          path: '/categories/list',
          component: () => import('../views/CategoryList.vue'),
        },
        {
          path: '/ads/create',
          component: () => import('../views/AdsEdit.vue'),
        },
        {
          path: '/ads/edit/:id',
          component: () => import('../views/AdsEdit.vue'),
          props: true,
        },
        {
          path: '/ads/list',
          component: () => import('../views/AdsList.vue'),
        },
        {
          path: '/admin_users/create',
          component: () => import('../views/AdminUserEdit.vue'),
        },
        {
          path: '/admin_users/edit/:id',
          component: () => import('../views/AdminUserEdit.vue'),
          props: true,
        },
        {
          path: '/admin_users/list',
          component: () => import('../views/AdminUserList.vue'),
        },
        {
          path: '/fontsManage',
          component: () => import('../views/FontsManage.vue'),
        },
        {
          path: '/siteManage',
          component: () => import('../views/SiteManage.vue'),
        },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach((to) => {
  if (!to.meta.isPublic && !localStorage.token) {
    return '/login'
  }
})

export default router
