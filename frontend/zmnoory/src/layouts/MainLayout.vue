<!-- [FILEPATH] src/layouts/MainLayout.vue -->
<template>
  <div class="main-layout">
    <AppHeader />
    <main class="content">
      <slot/>
    </main>
  </div>
</template>

<script setup>
import AppHeader from '@/common/components/shared/AppHeader.vue';
</script>

<style scoped>
.main-layout {
  display: flex;
  flex-direction: column;
}

.content {
  width: 100%;
  max-width: 800px;
  margin: 0 auto;        /* ← 본문만 수평 중앙 정렬 */
  padding: 50px 20px;
}
</style>
