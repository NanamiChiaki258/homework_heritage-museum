import { createRouter, createWebHashHistory } from 'vue-router';
import { useUserStore } from '../stores/user';

const routes = [
  { path: '/login', name: 'login', component: () => import('../views/Login.vue'), meta: { public: true } },
  {
    path: '/',
    component: () => import('../layouts/AdminLayout.vue'),
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'dashboard', component: () => import('../views/Dashboard.vue'), meta: { title: '数据看板' } },
      { path: 'items', name: 'items', component: () => import('../views/ItemList.vue'), meta: { title: '非遗项目管理' } },
      { path: 'items/new', name: 'item-new', component: () => import('../views/ItemEdit.vue'), meta: { title: '新增非遗项目' } },
      { path: 'items/:id/edit', name: 'item-edit', component: () => import('../views/ItemEdit.vue'), meta: { title: '编辑非遗项目' } },
      { path: 'categories', name: 'categories', component: () => import('../views/CategoryList.vue'), meta: { title: '分类管理' } }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
];

const router = createRouter({ history: createWebHashHistory(), routes });

// 路由守卫：未登录只能进登录页
router.beforeEach((to) => {
  const store = useUserStore();
  if (!to.meta.public && !store.isLogin) return { name: 'login' };
  if (to.name === 'login' && store.isLogin) return { name: 'dashboard' };
  document.title = to.meta.title ? `${to.meta.title} | 非遗·迹` : '非遗·迹';
  return true;
});

export default router;
