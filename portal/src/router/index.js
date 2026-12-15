import { createRouter, createWebHashHistory } from 'vue-router';

/**
 * 门户路由（hash 模式，静态托管无需额外 rewrite 配置）
 * 页面级懒加载，首屏只加载首页相关代码。
 */
const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/Home.vue'),
    meta: { title: '首页' }
  },
  {
    path: '/items',
    name: 'items',
    component: () => import('@/views/Items.vue'),
    meta: { title: '项目库' }
  },
  {
    path: '/items/:id',
    name: 'item-detail',
    component: () => import('@/views/ItemDetail.vue'),
    meta: { title: '项目详情' }
  },
  {
    path: '/favorites',
    name: 'favorites',
    component: () => import('@/views/Favorites.vue'),
    meta: { title: '我的收藏' }
  },
  {
    path: '/about',
    name: 'about',
    component: () => import('@/views/About.vue'),
    meta: { title: '关于展馆' }
  },
  { path: '/:pathMatch(.*)*', redirect: '/' }
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    // 换页回到顶部；同页只改 query（筛选/翻页）保持位置
    if (to.name !== from.name) return { top: 0 };
    return false;
  }
});

router.afterEach((to) => {
  const base = '非遗·迹 | 数字展馆';
  document.title = to.meta && to.meta.title ? `${to.meta.title} · ${base}` : base;
});

export default router;
