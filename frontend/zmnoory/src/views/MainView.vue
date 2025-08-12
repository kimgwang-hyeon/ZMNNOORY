<!-- [FILEPATH] src/views/MainView.vue -->
<template>
  <AppHeader></AppHeader>
  <div class="main-container"> 
  <!-- 메인 배너 이미지 -->
  <img class="main-image" src="@/assets/main_image.png" alt="main">

  <!-- 게임 목록 -->
  <div class="container">
    <div>
      <span class="title">게임 목록</span>
      <RouterLink :to="{ name: 'games' }" class="wrapper">
        <span class="link">전체 게임 보러가기</span>
        <div class="triangle-right"></div>
      </RouterLink>
    </div>
    <span class="tag"># MZ가 많이 플레이하는 게임</span>
    <div class="game-list">
      <GameCard
        v-for="game in randomGames"
        :key="game.id"
        :game="game"
        :participationStatus="getParticipationStatus(game.title)"
      />
    </div>
  </div>

  <!-- 영상 목록 -->
  <div class="container">
    <div>
      <span class="title">영상 목록</span>
      <RouterLink :to="{ name: 'Videos' }" class="wrapper">
        <span class="link">전체 영상 보러가기</span>
        <div class="triangle-right"></div>
      </RouterLink>
    </div>
    <span class="tag"># MZ가 주목하는 챌린지 영상</span>
    <div class="video-list">
      <VideoCard
        v-for="video in randomVideos"
        :video="video"
      />
    </div>
  </div>
  <div class="request-container">
  <!-- 데이터 요청 -->
  <Request></Request>
  </div>
</div>
<SiteFooter></SiteFooter>
</template>

<script setup lang="ts">
  import { ref, onMounted } from 'vue'
  import { RouterLink } from 'vue-router'
  import { useGameStore } from '@/store/Games';
  import { useParticipationStore } from '@/store/Participations';
  import { useVideoStore } from '@/store/Videos';
  import { blankGame, type Game,type VideoList } from '@/services/info';

  import AppHeader from '@/common/components/shared/AppHeader.vue';
  import SiteFooter from '@/common/components/shared/SiteFooter.vue';
  import GameCard from '@/common/components/shared/GameCard.vue';
  import VideoCard from '@/common/components/shared/VideoCard.vue';
  import Request from '@/modules/main/Request.vue';

  const gamestore = useGameStore()
  const participationstore = useParticipationStore()
  const videoStore = useVideoStore()
  const randomGames = ref<Game[] | null>(null)
  const randomVideos = ref<VideoList[] | null>(null)

  // 참여한 게임인지 확인하는 함수
  const getParticipationStatus = (title: string): 'COMPLETED' | 'NOT_PARTICIPATED' => {
    const found = (participationstore.participated_game ?? []).find(p => p.gameTitle === title)
    return found ? (found.status as 'COMPLETED' | 'NOT_PARTICIPATED') : 'NOT_PARTICIPATED'
  }

  onMounted(async () => {
    await gamestore.getGameList()
    if(sessionStorage.getItem("accessToken"))
    await participationstore.getParticipatedGame()

    const allGames = gamestore.game_list ?? []
    if (allGames.length > 0) {
      // 랜덤 섞기 + 4개 선택
      const shuffled = [...allGames].sort(() => Math.random() - 0.5)
      const selected = shuffled.slice(0, 4)

      // 4개가 안될 경우 blankGame으로 채우기
      while (selected.length < 4) {
        selected.push({ ...blankGame})
      }

      randomGames.value = selected
    } else {
      // 게임 리스트가 아예 없을 경우
      randomGames.value = Array.from({ length: 4 }, (_) => ({
        ...blankGame,
      }))
    }
  })

  onMounted(async () => {
    await videoStore.getVideoList()

    const allVideos = videoStore.video_list ?? []
    if (allVideos.length > 0) {
      // 랜덤 섞기 + 3개 선택
      const shuffled = [...allVideos].sort(() => Math.random() - 0.5)
      randomVideos.value = shuffled.slice(0, 3)
    }
  })
</script>

<style scoped>
  .main-container {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .main-image {
    width: 100%;
    margin-top: 25px;
  }

  .container {
    width: 1220px;
    margin: 80px auto 0 auto;
    display: flex;
    flex-direction: column;
  }

  .container > div {
    display: flex;
    align-items: center;
  }

  .title {
    color: #2E2E2E;
    font-family: Inter;
    font-size: 40px;
    font-style: normal;
    font-weight: 700;
    line-height: 1;
    margin-right: 11px;
  }

  .tag {
    color: #A0A0A0;
    font-family: Inter;
    font-size: 20px;
    font-style: normal;
    font-weight: 600;
    line-height: normal;
    margin-top: 14px;
  }

  .link {
    color: #5A5A5A;
    text-align: center;
    font-family: Inter;
    font-size: 18px;
    font-style: normal;
    font-weight: 400;
    line-height: 1;
    position: relative;
    top: 11px;
  }

  .triangle-right {
    width: 0;
    height: 0;
    border-top: 6.5px solid transparent;
    border-left: 13px solid #5A5A5A;
    border-bottom: 6.5px solid transparent;
    position: relative;
    top: 15px;
    margin-left: 4px;
  }

  .wrapper {
    display: flex;
    flex-direction: row;
    text-decoration: none;
  }

  .game-list {
    display: flex;
    flex-wrap: wrap;
    gap: 21px;
    margin-top: 30px;
  }

  .video-list {
    display: flex;
    flex-wrap: wrap;
    gap: 22px;
    margin-top: 30px;
  }
  
  .request-container {
    width: 100%;
    margin-top: 40px;
  }

  /* 반응형 스타일 */
  @media (max-width: 1280px) {
    .container {
      width: 100%;
      max-width: 1220px;
      padding: 0 20px;
    }
    
    .game-list {
      gap: 18px;
    }
    
    .video-list {
      gap: 18px;
    }
  }

  @media (max-width: 1024px) {
    .container {
      margin: 60px auto 0 auto;
    }
    
    .title {
      font-size: 32px;
    }
    
    .tag {
      font-size: 18px;
    }
    
    .link {
      font-size: 16px;
    }
    
    .game-list {
      gap: 16px;
    }
    
    .video-list {
      gap: 16px;
    }
    
    /* 4개 → 3개로 줄이기 */
    .game-list > *:nth-child(n+4) {
      display: none;
    }
    
    .video-list > *:nth-child(n+4) {
      display: none;
    }
  }

  @media (max-width: 768px) {
    .container {
      margin: 40px auto 0 auto;
      padding: 0 16px;
    }
    
    .container > div {
      flex-direction: column;
      align-items: flex-start;
      gap: 12px;
    }
    
    .title {
      font-size: 28px;
      margin-right: 0;
    }
    
    .tag {
      font-size: 16px;
      margin-top: 12px;
    }
    
    .link {
      font-size: 14px;
      top: 0;
    }
    
    .triangle-right {
      top: 4px;
    }
    
    .game-list {
      gap: 12px;
      margin-top: 20px;
      justify-content: center;
    }
    
    .video-list {
      gap: 12px;
      margin-top: 20px;
      justify-content: center;
    }
    
    .main-image {
      margin-top: 15px;
    }
    
    /* 3개 → 2개로 줄이기 */
    .game-list > *:nth-child(n+3) {
      display: none;
    }
    
    .video-list > *:nth-child(n+3) {
      display: none;
    }
  }

  @media (max-width: 480px) {
    .container {
      margin: 30px auto 0 auto;
      padding: 0 12px;
    }
    
    .title {
      font-size: 24px;
    }
    
    .tag {
      font-size: 14px;
    }
    
    .link {
      font-size: 13px;
    }
    
    .game-list {
      gap: 10px;
      margin-top: 16px;
      justify-content: center;
    }
    
    .video-list {
      gap: 10px;
      margin-top: 16px;
      justify-content: center;
    }
    
    .main-image {
      margin-top: 10px;
    }
    
    /* 2개 → 1개로 줄이기 */
    .game-list > *:nth-child(n+2) {
      display: none;
    }
    
    .video-list > *:nth-child(n+2) {
      display: none;
    }
  }
</style>
