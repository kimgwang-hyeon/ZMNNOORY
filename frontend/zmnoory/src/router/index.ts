// [FILEPATH] src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue' // LoginView.vue 가져오기
import TermsAgreementView from '../views/TermsAgreementView.vue'
import SignupView from '../views/SignupView.vue'
import MainView from '../views/MainView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/main',
      name: 'main',
      component: MainView
    },
    {
      path: '/login', // '/login' 주소를
      name: 'login',
      component: LoginView // LoginView 컴포넌트와 연결
    },
    {
      path: '/terms',
      name: 'terms',
      component: TermsAgreementView
    },
    {
      path: '/signup',
      name: 'signup',
      component: SignupView,
    },
    {
      path: '/games',
      name: 'games',
      component: () => import('@/modules/games/views/GameListView.vue')
    }
  ]
})

export default router