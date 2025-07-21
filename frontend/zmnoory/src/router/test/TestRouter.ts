// [FILEPATH] src/router/test/TestRouter.ts
import { createRouter, createWebHistory } from 'vue-router';
import TestView from '@/common/test/TestView.vue';
import EmojiGameView from '@/views/emoji/EmojiGameView.vue';

const routes = [
  {
    path: '/test',
    name: 'TestView',
    component: TestView,
  },
  {
    path: '/emoji',
    name : 'EmojiGameView',
    component: EmojiGameView
  }
  // ...기존 라우트들
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
