<!-- [FILEPATH] src/common/components/shared/GameCard.vue -->
<template>
  <div class="game-card-wrapper">
    <div class="game-card">
      <img :src="game.thumbnail" alt="game thumbnail">
      <div class="participate" :class="{ done: participationStatus === 'COMPLETED', undone: participationStatus === 'NOT_PARTICIPATED' }">
        <span>{{ participationStatus === 'COMPLETED' ? '참여완료' : '미참여' }}</span>
      </div>
    </div>
    <div class="game-info">
      <div class="game-icon">
        🎮
      </div>
      <div class="text-info">
        <span class="title">{{ game.title }}{{ game.difficulty ? ` (${game.difficulty})` : '' }}</span>
        <span class="datatype">{{ game.requireDataType }} 데이터</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import type { Game } from '@/services/info'

  defineProps<{
    game: Game
    participationStatus: 'COMPLETED' | 'NOT_PARTICIPATED'
  }>()
</script>

<style scoped>
  .game-card-wrapper {
    width: 452px;
    height: 340px;
    display: flex;
    flex-direction: column;
    /* 부드러운 애니메이션 */
    transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  @media (hover: hover) and (pointer: fine) {
    .game-card-wrapper:hover {
      transform: translateY(-4px) scale(1.03);
    }

    .game-card-wrapper:hover .game-card {
      box-shadow: 0 8px 15px rgba(0, 0, 0, 0.25);
    }
  }

  .game-card {
    width: 452px;
    height: 260px;
    flex-shrink: 0;
    border-radius: 15px;
    background: #F5F5F5;
    display: flex;
    justify-content: center;
    align-items: center;
    filter: drop-shadow(0 5px 5px rgba(0, 0, 0, 0.25));
    overflow: hidden;
    position: relative;
  }

  .game-card img {
    height: 100%;
    width: auto;
    object-fit: cover;
    display: block;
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

  .game-icon {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    margin: 14px 16px 0 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #F5F5F5;
    font-size: 18px;
  }

  .game-info {
    display: flex;
    align-items: flex-start;
  }

  .text-info {
    display: flex;
    flex-direction: column;
  }

  .title {
    display: flex;
    width: 402px;
    height: auto;
    flex-direction: column;
    justify-content: flex-start;
    flex-shrink: 0;
    color: #2E2E2E;
    font-family: Inter;
    font-size: 15px;
    font-style: normal;
    font-weight: 600;
    line-height: normal;
    margin-top: 14px;
  }

  .datatype {
    color: #A0A0A0;
    font-family: Inter;
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    margin-top: 5px;
  }
</style>