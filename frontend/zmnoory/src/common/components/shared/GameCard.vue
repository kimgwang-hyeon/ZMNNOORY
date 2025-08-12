<!-- [FILEPATH] src/common/components/shared/GameCard.vue -->
<template>
  <RouterLink @click = "toRoute" :to="{name: 'GameDetail', params: { id: game.id }}" style="text-decoration: none;">
    <div class="game-info">
      <img :src="game.thumbnail" alt="thumbnail">
      <span class="game-title">{{ game.title }} {{ game.difficulty ? ` (${game.difficulty})` : '' }}</span>
      <span class="game-datatype">{{ game.requireDataType }} 데이터</span>
      <div class="participate" :class="{ done: participationStatus === 'COMPLETED', undone: participationStatus === 'NOT_PARTICIPATED' }">
        <span>{{ participationStatus === 'COMPLETED' ? '참여완료' : '미참여' }}</span>
      </div>
    </div>
  </RouterLink>
</template>

<script setup lang="ts">
  import type { Game } from '@/services/info'

  function toRoute(){
    const token = sessionStorage.getItem("accessToken")
    if(token == null || token == undefined )
      location.href = "/login"
  }

  defineProps<{
    game: Game
    participationStatus: 'COMPLETED' | 'NOT_PARTICIPATED'
  }>()
</script>

<style scoped>
  .game-info {
    width: 289px;
    height: 265px;
    flex-shrink: 0;
    background: #F5F5F5;
    display: flex;
    flex-direction: column;
    align-items: start;
    filter: drop-shadow(0 5px 5px rgba(0, 0, 0, 0.25));
    position: relative;
    border-radius: 15px;
    overflow: hidden;
  }

  .game-info img {
    width: 100%;
  }

  .game-title {
    color: #2E2E2E;
    text-align: center;
    font-family: Inter;
    font-size: 20px;
    font-style: normal;
    font-weight: 600;
    line-height: normal;
    margin: 5px 0 0 10px;
  }

  .game-datatype {
    color: #2E2E2E;
    text-align: center;
    font-family: Inter;
    font-size: 15px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    margin-left: 10px;
  }
  
  .participate {
    position: absolute;
    right: 6px;
    bottom: 6px;
    width: 62px;
    height: 20px;
    flex-shrink: 0;
    border-radius: 8px;
    display: flex;
    align-items: center;
    flex-direction: column;
    justify-content: center;
  }

  .participate.done {
    background: #00D722;
  }

  .participate.undone {
    background: #E81313;
  }

  .participate span {
    color: #FFF;
    text-align: center;
    font-family: Inter;
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
  }
</style>