<!-- [FILEPATH] src/views/TermsAgreementView.vue -->
<template>
  <div class="terms-page">
    <AppHeader />

    <main class="page-center">
      <TermsAgreementForm @next-step="handleNextStep" />
    </main>
  </div>
</template>

<script setup lang="ts">
import AppHeader from '@common/components/shared/AppHeader.vue'
import TermsAgreementForm from '@/common/components/signup/TermsAgreementForm.vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const handleNextStep = () => router.push('/signup')
</script>

<style scoped>
.terms-page {
  min-height: 100vh;
  background: #ffffff;
  display: flex;
  flex-direction: column;
}

.page-center {
  width: 100%;
  max-width: 700px;
  margin: 0 auto;
  padding: 80px 24px 80px; /* 위 여백 넉넉히 */
  box-sizing: border-box;
}

/* 자식 컴포넌트(Scoped) 스타일 오버라이드 */
:deep(.title) {
  margin-bottom: 40px; /* 제목과 구분선 사이 간격 확대 */
}

:deep(.title-separator) {
  margin-bottom: 72px; /* 구분선 아래 간격 확대 */
}
</style>
