import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
// 公式庫資料隨公式頁面按需載入，避免首頁計時器下載不必要的模組。
const AlgorithmsView = () => import('../views/AlgorithmsView.vue')

// 使用 Hash Routing，避免 GitHub Pages 的靜態路由重新整理後出現 404。
export const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', name: 'home', component: HomeView },
    { path: '/f2l', component: AlgorithmsView, props: { category: 'F2L' } },
    { path: '/oll', component: AlgorithmsView, props: { category: 'OLL' } },
    { path: '/pll', component: AlgorithmsView, props: { category: 'PLL' } },
    { path: '/training', component: () => import('../views/TrainingView.vue') },
    { path: '/guide', component: () => import('../views/GuideView.vue') },
    { path: '/history', component: () => import('../views/HistoryView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
