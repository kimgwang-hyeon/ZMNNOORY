<!-- [FILEPATH] src/modules/games/views/GameListView.vue -->
<template>
  <AppHeader />
  <div class="games-page">
    <main class="container">
      <GameFilterBar
        v-model:keyword="filters.keyword"
        v-model:difficulty="filters.difficulty"
        v-model:reward="filters.reward"
        @search="loadGames"
      />

      <section class="grid">
        <GameCard v-for="g in filteredGames" :key="g.id" :game="g" />
      </section>

      <!-- 게임 목록이 끝났을 때 표시할 섹션 -->
      <section v-if="filteredGames.length > 0" class="coming-soon-section">
        <div class="coming-soon-content">
          <div class="coming-soon-image">
            <img src="@/assets/SendingHeart.png" alt="Coming Soon" />
          </div>
          <div class="coming-soon-text">
            <h3>게임을 계속해서 추가중입니다.</h3>
            <p>다음게임을 기대해주세요!</p>
          </div>
        </div>
      </section>
    </main>
  </div>
</template>

<script setup lang="ts">
import AppHeader from '@common/components/shared/AppHeader.vue'
import GameFilterBar from '../components/GameFilterBar.vue'
import GameCard from '../components/GameCard.vue'

import { ref, computed, onMounted } from 'vue'
import { fetchGames, type Game } from '@/services/games'
// 32번째 줄: 이 import를 삭제합니다.
// import { DIFFICULTIES } from '@/constants/games' // <-- 이 줄을 완전히 삭제

const games = ref<Game[]>([])
const filters = ref({
  keyword: '',
  difficulty: null as string | null,
  reward: null as string | null
})

// 'difficultyLabel'이 현재 템플릿에서 사용되지 않으므로, TS6133 오류 방지를 위해 임시로 주석 처리합니다.
// 나중에 템플릿에서 이 값을 사용할 때 주석을 해제하세요.
// const difficultyLabel = computed(
//   () => DIFFICULTIES.find(d => d.value === filters.value.difficulty)?.label // DIFFICULTIES가 이제는 undefined가 될 것이므로 이 줄은 의미가 없으나, 주석처리 되어 있으니 문제 없음
// )

async function loadGames() {
  games.value = await fetchGames({
    keyword: filters.value.keyword || undefined,
    difficulty: filters.value.difficulty || undefined,
    reward: filters.value.reward || undefined
  })
}

const filteredGames = computed(() => {
  return games.value.filter(g => {
    const k = filters.value.keyword.toLowerCase()
    const matchKeyword =
      !k || g.title.toLowerCase().includes(k) || g.category.toLowerCase().includes(k)

    const matchDiff =
      !filters.value.difficulty || g.difficulty === filters.value.difficulty

    const matchReward = (() => {
      const r = filters.value.reward
      if (!r) return true
      if (r === '0-50')   return g.reward <= 50
      if (r === '51-100') return g.reward >= 51 && g.reward <= 100
      if (r === '101+')   return g.reward >= 101
      return true
    })()

    return matchKeyword && matchDiff && matchReward
  })
})

onMounted(loadGames)
</script>

<style scoped>
.games-page {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.container {
  width: 100%;
  max-width: 1280px;
  margin: 0 auto;
  padding: 30px 40px 80px;
  box-sizing: border-box;
}
.page-title {
  font-size: 24px;
  font-weight: 600;
  color: #2E2E2E;
  margin: 0 0 28px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 36px 32px;
  justify-items: center;
  margin-bottom: 60px;
}

/* 반응형 브레이크포인트 */
@media (max-width: 1200px) {
  .grid {
    grid-template-columns: repeat(3, 1fr);
    gap: 24px 20px;
  }
}

@media (max-width: 900px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 20px 16px;
  }
  
  .container {
    padding: 20px 20px 60px;
  }
}

@media (max-width: 600px) {
  .grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .container {
    padding: 16px 16px 40px;
  }
  
  .coming-soon-image img {
    width: 180px;
    height: 180px;
  }
  
  .coming-soon-text h3 {
    font-size: 16px;
  }
  
  .coming-soon-text p {
    font-size: 12px;
  }
}

/* Coming Soon 섹션 스타일 */
.coming-soon-section {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px 0;
  opacity: 0.5; /* 50% 옅게 표시 */
}

.coming-soon-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 20px;
}

.coming-soon-image img {
  width: 240px;
  height: 240px;
  object-fit: contain;
}

.coming-soon-text h3 {
  font-size: 18px;
  font-weight: 600;
  color: #666;
  margin: 0;
}

.coming-soon-text p {
  font-size: 14px;
  color: #999;
  margin: 8px 0 0 0;
}
</style>