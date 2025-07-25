<!-- [FILEPATH] src/modules/games/components/GameFilterBar.vue -->
<template>
  <div class="filter-wrap">
    <!-- 검색어 -->
    <input
      v-model.trim="keywordLocal"
      class="search-input"
      placeholder="검색어 입력"
      @keyup.enter="emitSearch"
    />

    <div class="divider"></div>

    <!-- 난이도 -->
    <div
      class="select-box difficulty"
      :class="{ active: open.difficulty }"
      @click="toggle('difficulty')"
    >
      <label>난이도</label>
      <span class="placeholder">
        {{ difficultyLabel || '난이도 선택' }}
      </span>
      <ul v-if="open.difficulty" class="dropdown" @click.stop>
        <li
          v-for="opt in difficulties"
          :key="opt.value"
          @click="selectDifficulty(opt.value)"
        >
          {{ opt.label }}
        </li>
      </ul>
    </div>

    <div class="divider"></div>

    <!-- 보상 -->
    <div
      class="select-box reward"
      :class="{ active: open.reward }"
      @click="toggle('reward')"
    >
      <label>보상</label>
      <span class="placeholder">
        {{ rewardLabel || '총 보상 선택' }}
      </span>
      <ul v-if="open.reward" class="dropdown" @click.stop>
        <li
          v-for="opt in rewards"
          :key="opt.value"
          @click="selectReward(opt.value)"
        >
          {{ opt.label }}
        </li>
      </ul>
    </div>

    <button class="search-btn" @click="emitSearch">🔍</button>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue'
import { DIFFICULTIES, REWARDS } from '@/constants/games'

const props = defineProps<{
  keyword: string
  difficulty: string | null
  reward: string | null
}>()

const emit = defineEmits<{
  (e: 'update:keyword', v: string): void
  (e: 'update:difficulty', v: string | null): void
  (e: 'update:reward', v: string | null): void
  (e: 'search'): void
}>()

// 검색어 양방향
const keywordLocal = ref(props.keyword)
watch(keywordLocal, v => emit('update:keyword', v))
watch(() => props.keyword, v => (keywordLocal.value = v))

// 드롭다운 열림 상태
const open = ref({ difficulty: false, reward: false })
function toggle(w: 'difficulty' | 'reward') {
  open.value[w] = !open.value[w]
  // 다른 하나는 닫기
  open.value[w === 'difficulty' ? 'reward' : 'difficulty'] = false
}

// 옵션 목록
const difficulties = DIFFICULTIES
const rewards = REWARDS

// 현재 선택 라벨
const difficultyLabel = computed(() =>
  difficulties.find(d => d.value === props.difficulty)?.label
)
const rewardLabel = computed(() =>
  rewards.find(r => r.value === props.reward)?.label
)

// 선택 핸들러
function selectDifficulty(v: string) {
  emit('update:difficulty', v)
  open.value.difficulty = false
}
function selectReward(v: string) {
  emit('update:reward', v)
  open.value.reward = false
}

// 검색 실행
function emitSearch() {
  emit('search')
}

// 바깥 클릭 시 닫기
function onDocClick(e: MouseEvent) {
  if (!(e.target as HTMLElement).closest('.filter-wrap')) {
    open.value.difficulty = open.value.reward = false
  }
}
onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() =>
  document.removeEventListener('click', onDocClick)
)
</script>

<style scoped>
.filter-wrap {
  width: 898px;
  max-width: 100%;
  height: 75px;
  margin: 0 auto 40px;
  background: #ffffff;
  border: 1px solid #2e2e2e;
  border-radius: 45px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.25);
  display: flex;
  align-items: center;
  padding: 0 24px;
  box-sizing: border-box;
  position: relative;
}

.search-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 20px;
  color: #2e2e2e;
}
.search-input::placeholder {
  color: #a0a0a0;
}

.divider {
  width: 1px;
  height: 53px;
  background: #2e2e2e;
}

.select-box {
  position: relative;
  cursor: pointer;
  min-width: 150px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 0 16px;
  box-sizing: border-box;
}
.select-box label {
  font-size: 14px;
  color: #2e2e2e;
  line-height: 1;
  margin-bottom: 2px;
}
.select-box .placeholder {
  font-size: 20px;
  line-height: 24px;
  color: #a0a0a0;
}

/* 난이도 active */
.select-box.active.difficulty {
  background: #f9f1e9;
  border-radius: 45px;
}

/* 보상 active */
.select-box.active.reward {
  background: #f9f1e9;
  border-radius: 45px;
}

.dropdown {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  width: 180px;
  background: #ffffff;
  border: 1px solid #a0a0a0;
  border-radius: 16px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
  padding: 8px 0;
  z-index: 10;
  list-style: none;
  margin: 0;
}
.dropdown li {
  padding: 10px 16px;
  font-size: 16px;
  color: #2e2e2e;
  cursor: pointer;
}
.dropdown li:hover {
  background: #f5e7da;
}

.search-btn {
  width: 43px;
  height: 43px;
  border: none;
  background: #f5e7da;
  border-radius: 50%;
  font-size: 20px;
  cursor: pointer;
  flex: 0 0 auto;
}
</style>
