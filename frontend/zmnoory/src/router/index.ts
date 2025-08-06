// [FILEPATH] src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import TermsAgreementView from '../views/TermsAgreementView.vue'
import SignupView from '../views/SignupView.vue'
import MainView from '../views/MainView.vue'
import VideoRoomView from '../views/catchface/VideoRoomView.vue'
import GameListView from '@/views/GameListView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'main',
      component: MainView
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView
    },
    {
      path: '/terms',
      name: 'terms',
      component: TermsAgreementView
    },
    {
      path: '/signup',
      name: 'signup',
      component: SignupView
    },
    {
      path: '/games',
      name: 'games',
      component: GameListView
    },
    // 👇 [추가] 상세 페이지를 위한 동적 라우트
    {
      path: '/games/:id',
      name: 'GameDetail',
      component: () => import('@/views/GameDetailView.vue'),
    },
    {
      path: '/emoji',
      name : 'EmojiGameView',
      component: () => import('@/views/emoji/EmojiGameView.vue')
    },
    {
      path:'/videos',
      name: 'Videos',
      component: () => import('@/views/VideoListView.vue')
    },
    {
      path: '/store',
      name: 'Store',
      component: () => import('@/views/StoreView.vue')
    },
    {
      path: '/data-request',
      name: 'DataRequest',
      component: () => import('@/views/DataRequestView.vue')
    },
    {
      path: '/room/:roomId',
      name: 'room',
      component: VideoRoomView,
      props: true,
    },
  ]
})

export default router