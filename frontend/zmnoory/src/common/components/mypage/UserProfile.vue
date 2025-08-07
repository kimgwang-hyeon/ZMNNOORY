<!-- [FILEPATH] src/common/components/mypage/UserProfile.vue -->
<template>
  <div v-if="user" class="profile-wrapper">
    <h1 class="welcome-message">어서오세요! {{ user.nickname }} 님</h1>
    <div class="divider"></div>

    <div class="info-section-header">
      <h2 class="section-title">회원 정보</h2>
      <button v-if="!isEditing" @click="isEditing = true" class="edit-link-button">
        <img src="@/assets/EditPencil.png" alt="수정" class="edit-icon" />
        회원 정보 수정
      </button>
    </div>

    <template v-if="!isEditing">
      <div class="info-body">
        <div class="details-container">
          <div class="info-grid">
            <span class="label">이름</span>
            <span class="value">{{ user.nickname }}</span>
            <span class="label">성별</span>
            <span class="value">{{ user.gender === 'MALE' ? '남성' : '여성' }}</span>
            <span class="label">이메일</span>
            <span class="value">{{ user.email }}</span>
            <span class="label">생년월일</span>
            <span class="value">{{ formattedBirthday }}</span>
          </div>
          <div class="stats-container">
            <div class="stat-box">
              <span class="stat-label">보유 포인트</span>
              <span class="stat-value">
                {{ user.point }}
                <img src="@/assets/currency_symbol.png" alt="포인트" class="currency-icon" />
              </span>
            </div>
            <div class="stat-box">
              <span class="stat-label">쿠폰함</span>
              <span class="stat-value">0 개</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">촬영 영상</span>
              <span class="stat-value">{{ videoCount }} 개</span>
            </div>
          </div>
        </div>
      </div>
    </template>

    <div v-else class="edit-form">
      <p>수정 폼이 여기에 표시됩니다.</p>
    </div>
  </div>
  
  <div v-else>
    <p>데이터를 불러오는 중입니다...</p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import type { Member } from '@/services/info';
import type { PropType } from 'vue';

const props = defineProps({
  user: {
    type: Object as PropType<Member | null>,
    default: null
  },
  videoCount: {
    type: Number,
    default: 0
  }
});

const isEditing = ref(false);


// 생년월일 포맷 변경을 위한 computed 속성 (선택사항)
const formattedBirthday = computed(() => {
  if (!props.user?.birthday) return '';
  return props.user.birthday.replaceAll('-', '. ');
});
</script>

<style scoped>
.welcome-message {
  font-family: 'Inter', sans-serif;
  font-weight: 700;
  font-size: 40px;
  color: #2E2E2E;
  margin: 0;
}
.divider {
  border-top: 1px solid #A0A0A0;
  margin: 25px 0;
}
.info-section-header {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 25px;
}
.section-title {
  font-size: 20px;
  font-weight: 600;
}

.edit-link {
  display: inline-flex;
  align-items: center;
}

.stat-value {
  display: inline-flex;
  align-items: center;
}
.details-container {
  flex-grow: 1;
}
.info-grid {
  display: grid;
  grid-template-columns: auto 1fr auto 1fr;
  grid-template-rows: auto auto;
  gap: 25px 40px;
  align-items: center;
  margin-bottom: 35px;
}
.label {
  font-weight: 700;
  font-size: 15px;
}
.value {
  font-size: 15px;
}
.stats-container {
  display: flex;
  border: 1px solid #2E2E2E;
  border-radius: 20px;
  width: fit-content;
}
.stat-box {
  padding: 18px 35px;
  text-align: center;
}
.stat-box:not(:last-child) {
  border-right: 1.2px solid #2E2E2E;
}
.stat-label {
  display: block;
  font-size: 15px;
  font-weight: 700;
  margin-bottom: 12px;
}


.edit-icon {
  width: 18px;
  height: 18px;
  margin-right: 5px;
}

.currency-icon {
  width: 15px;
  height: 15px;
  margin-left: 5px;
}

.edit-link-button {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  
  /* 텍스트 및 아이콘 정렬 */
  display: inline-flex;
  align-items: center;

  font-family: 'Inter', sans-serif;
  font-weight: 400;
  font-size: 15px;
  color: #A0A0A0 !important; /* 브라우저 스타일 덮어쓰기 */
  text-decoration: none; /* 밑줄 제거 */
}
</style>