// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router';
import TestView from '@/common/testcomponent/TestView.vue';

const routes = [
  {
    path: '/test',
    name: 'TestView',
    component: TestView,
  },
  {
    path: '/emoji',
    name : 'EmojiGameView',
    component: () => import('@/views/emoji/EmojiGameView.vue')
  }
  // ...기존 라우트들
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
