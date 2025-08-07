<!-- [FILEPATH] src/App.vue -->
<template>
  <RouterView />
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router';
import { onMounted } from 'vue';
import { useAccountStore } from '@/store/Accounts';

const accountStore = useAccountStore();

onMounted(() => {
  const token = sessionStorage.getItem("accessToken");
  accountStore.isLoggedIn = !!token; // '!!'는 값을 boolean으로 바꿔줌

  // 백그라운드에서 서버를 통해 실제 유효성을 검증하고 유저 정보를 로드
  if (token) {
    accountStore.checkAuthStatus(); 
  }
});


</script>
<style scoped></style>