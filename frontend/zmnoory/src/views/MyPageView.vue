<!-- [FILEPATH] src/views/MyPageView.vue -->
<template>
  <div class="page-wrapper">
    <AppHeader />
    <div class="mypage-container">
      <aside class="decorative-sidebar">
        <div class="profile-image-wrapper">
          <img src="@/assets/test_profile.png" alt="프로필 이미지" class="profile-picture" />
        </div>
        <img src="@/assets/profile_background.jpg" alt="장식 이미지" class="sidebar-image" />
      </aside>

      <main class="main-content">
        <UserProfile :user="userInfo" :video-count="videoCount" />

        <section class="accordion-section">
          <div class="accordion-header" @click="isVideosExpanded = !isVideosExpanded">
            <span class="arrow" :class="{ 'expanded': isVideosExpanded }">▶</span>
            <h3 class="accordion-title">영상</h3>
          </div>
          <div class="divider"></div>
          <div v-if="isVideosExpanded" class="accordion-content">
            <UserVideoList :videos="myVideos" />
          </div>
        </section>

        <section class="accordion-section">
          <div class="accordion-header" @click="isCouponsExpanded = !isCouponsExpanded">
            <span class="arrow" :class="{ 'expanded': isCouponsExpanded }">▶</span>
            <h3 class="accordion-title">쿠폰</h3>
          </div>
          <div class="divider"></div>
           <div v-if="isCouponsExpanded" class="accordion-content">
            <p>쿠폰 목록이 여기에 표시됩니다.</p>
          </div>
        </section>
      </main>

    </div>
  </div>
</template>

<script setup lang="ts">
// ref를 다시 import 목록에 추가합니다.
import { ref, computed, onMounted, watch } from 'vue';
import AppHeader from '@/common/components/shared/AppHeader.vue';
import UserProfile from '@/common/components/mypage/UserProfile.vue';
import UserVideoList from '@/common/components/mypage/UserVideoList.vue';
import { useAccountStore } from '@/store/Accounts';
import { useVideoStore } from '@/store/Videos';

const accountStore = useAccountStore();
const videoStore = useVideoStore();

// ✨ [다시 추가] 아코디언 UI를 위한 ref 변수들
const isVideosExpanded = ref(false);
const isCouponsExpanded = ref(false);
const userProfileIsEditing = ref(false);



// 페이지가 로드될 때 데이터 요청
onMounted(async () => {
  await accountStore.checkAuthStatus(undefined, false);
  videoStore.getMyVideos();
});

// 스토어 데이터를 computed로 안전하게 가져오기
const userInfo = computed(() => accountStore.userInfo);
const videoCount = computed(() => videoStore.myVideos?.length ?? 0);
const myVideos = computed(() => videoStore.myVideos);


watch([userInfo, videoCount], (values) => {
  console.log('MyPageView(부모)가 스토어에서 가져온 데이터:', {
    user: values[0],
    videoCount: values[1]
  });
}, { immediate: true });

</script>

<style scoped>
.page-wrapper {
  background-color: #FFFFFF;
}
.mypage-container {
  display: flex;
  max-width: 1440px; /* 전체 컨테이너 최대 너비 */
  margin: 0 auto; /* 중앙 정렬 */
  padding: 40px 110px; /* 위아래, 좌우 여백 (피그마 left: 110px 참고) */
  gap: 70px; /* 사이드바와 콘텐츠 사이 간격 */
}
.decorative-sidebar {
  position: relative;
  width: 203px;
  flex-shrink: 0;
}
.sidebar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.profile-image-wrapper {
  position: absolute;
  top: 23px; /* (164px - 141px) */
  left: 50%;
  transform: translateX(-50%);
}
.profile-picture {
  width: 158px;
  height: 158px;
  border-radius: 50%;
  object-fit: cover;
}
.main-content {
  flex-grow: 1;
}
.accordion-section {
  margin-top: 40px;
}
.accordion-header {
  display: flex;
  align-items: center;
  gap: 15px;
  cursor: pointer;
}
.arrow {
  font-size: 16px;
  color: #5A5A5A;
  transition: transform 0.2s;
}
.arrow.expanded {
  transform: rotate(90deg);
}
.accordion-title {
  font-weight: 700;
  font-size: 20px;
  color: #2E2E2E;
}
.divider {
  border-top: 1px solid #A0A0A0;
  margin-top: 15px;
}
</style>