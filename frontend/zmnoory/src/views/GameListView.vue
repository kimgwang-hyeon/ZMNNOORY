<template>
  <AppHeader></AppHeader>
  <div class="main-container">
    <SearchView
      :filters="['난이도', '보상']"
      :first_options="['쉬움', '중간', '어려움', '매우 어려움']"
      :second_options="['최소 보상', '최대 보상']"
      :is-range="true"
      @search="onSearch"
    ></SearchView>

    <div class="card-container">
      <GameCard
        v-for="game in filterGames"
        :key="game.id"
        :game="game"
        :participationStatus="getParticipationStatus(game.title)"
      ></GameCard>
    </div>
  </div>
  <SiteFooter></SiteFooter>
</template>

<script setup lang="ts">
  import AppHeader from '@/common/components/shared/AppHeader.vue';
  import SiteFooter from '@/common/components/shared/SiteFooter.vue';
  import SearchView from '@/common/components/shared/SearchView.vue';
  import GameCard from '@/common/components/shared/GameCard.vue';
  // import { useGameStore } from '@/store/Games';
  import { useParticipationStore } from '@/store/Participations';
  import { ref, onMounted } from 'vue';
  import { dummyGames, type Game } from '@/services/info';

  // const gamestore = useGameStore()
  const participationstore = useParticipationStore()
  const filterGames = ref<Game[]>([])

  // 참여한 게임인지 확인하는 함수
  const getParticipationStatus = (title: string): 'COMPLETED' | 'NOT_PARTICIPATED' => {
    const found = (participationstore.participated_game ?? []).find(p => p.gameTitle === title)
    return found ? (found.status as 'COMPLETED' | 'NOT_PARTICIPATED') : 'NOT_PARTICIPATED'
  }

  onMounted(async () => {
    // await gamestore.getGameList()

    // filterGames.value = gamestore.game_list ?? []
    filterGames.value = dummyGames
  })

  type SearchParams = {
    keyword: string
    first: string
    second: string
    min: number
    max: number
  }

  const onSearch = (params: SearchParams) => {
    const { keyword, first, min, max } = params

    filterGames.value = dummyGames.filter(game => {
      const matchKeyword = keyword === '' || game.title.includes(keyword) || game.desc.includes(keyword)
      const matchDifficulty = first === '' || game.difficulty === first
      const matchPoint = game.point >= min && game.point <= max

      return matchKeyword && matchDifficulty && matchPoint
    })
  }
</script>

<style scoped>
  .main-container {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: 40px;
  }

  .card-container {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 39px 21px;
    width: 100%;
    max-width: 1200px;
    justify-items: start;
    margin-top: 58px;
  }
</style>