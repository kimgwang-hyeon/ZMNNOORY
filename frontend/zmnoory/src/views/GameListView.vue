<!-- [FILEPATH] src/views/GameListView.vue -->
<template>
  <div class="page-wrapper">
    <div class="page-content">
      <div class="main-content-wrapper">
        <AppHeader></AppHeader>
      </div>
      <div class="main-container">
    <SearchView
      :filters="['난이도', '보상']"
      :first_options="['쉬움', '중간', '어려움', '매우 어려움']"
      :second_options="['최소 보상', '최대 보상']"
      :is-range="true"
      @search="onSearch"
    ></SearchView>

    <div class="card-container">
      <RouterLink
        v-for="game in filterGames"
        :key="game.id"
        :to="{ name: 'GameDetail', params: { id: game.id } }"
        style="text-decoration: none;"
      >
        <GameCard
          :game="game"
          :participationStatus="getParticipationStatus(game.title)"
        ></GameCard>
      </RouterLink>
    </div>

    <button v-if="isAdmin" class="game-create" @click="showModal = true">게임 추가하기</button>
    <div v-if="showModal" class="modal-overlay">
      <GameModal @close="showModal = false" @success="handleGameCreated"/>
    </div>

    <!-- 게임 목록이 끝났을 때 표시할 섹션 -->
    <section class="coming-soon-section">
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
      </div>
    </div>
    <SiteFooter></SiteFooter>
  </div>
</template>

<script setup lang="ts">
  import AppHeader from '@/common/components/shared/AppHeader.vue';
  import SiteFooter from '@/common/components/shared/SiteFooter.vue';
  import SearchView from '@/common/components/shared/SearchView.vue';
  import GameCard from '@/common/components/shared/GameCard.vue';
  import GameModal from '@/common/modals/GameModal.vue';
  import { useGameStore } from '@/store/Games';
  import { useAccountStore } from '@/store/Accounts';
  import { useParticipationStore } from '@/store/Participations';
  import { ref, onMounted } from 'vue';
  import { RouterLink } from 'vue-router';
  import { type Game } from '@/services/info';

  const showModal = ref<boolean>(false)
  const isAdmin = ref<boolean>(false)

  const gamestore = useGameStore()
  const accountstore = useAccountStore()
  const participationstore = useParticipationStore()
  const filterGames = ref<Game[]>([])

  // 참여한 게임인지 확인하는 함수
  const getParticipationStatus = (title: string): 'COMPLETED' | 'NOT_PARTICIPATED' => {
    const found = (participationstore.participated_game ?? []).find(p => p.gameTitle === title)
    return found ? (found.status as 'COMPLETED' | 'NOT_PARTICIPATED') : 'NOT_PARTICIPATED'
  }

  const loadList = async () => {
    await gamestore.getGameList()
    filterGames.value = gamestore.game_list ?? []
  }

  onMounted(async () => {
    loadList()
    await accountstore.getMyDetail()

    if (accountstore.member_me?.role === 'ADMIN') {
      isAdmin.value = true
    }
  })

  const handleGameCreated = async () => {
    await loadList()
    showModal.value = false
  }

  type SearchParams = {
    keyword: string
    first: string
    second: string
    min: number
    max: number
  }

  const onSearch = (params: SearchParams) => {
    const { keyword, first, min, max } = params

    const base = gamestore.game_list ?? []
    filterGames.value = base.filter(game => {
      const matchKeyword = keyword === '' || game.title.includes(keyword) || game.description.includes(keyword)
      const matchDifficulty = first === '' || game.difficulty === first
      const matchPoint = game.point >= min && game.point <= max

      return matchKeyword && matchDifficulty && matchPoint
    })
  }
</script>

<style scoped>
  .main-content-wrapper {
    max-width: 1440px;
    margin: 0 auto;
    width: 100%;
    padding: 0 20px;
    box-sizing: border-box;
  }

  .main-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    max-width: 1440px;
    margin: 0 auto;
    padding: 30px 20px 80px;
    box-sizing: border-box;
  }

  .card-container {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 39px 21px;
    width: 100%;
    justify-items: start;
    margin-top: 58px;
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

  .game-create {
    color: #2e2e2e;
    text-align: center;
    font-family: Inter;
    font-size: 15px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    border: 1px solid #2e2e2e;
    background-color: #FBF5F0;
    width: 130px;
    height: 40px;
    border-radius: 20px;
    margin: 30px 0 0 1150px;
    cursor: pointer;
  }

  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.5); /* 어두운 배경 */
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000; /* 충분히 위에 표시 */
  }

</style>