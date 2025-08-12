<!-- [FILEPATH] src/common/components/shared/GameCard.vue -->
<template>
  <RouterLink :to="{name: 'GameDetail', params: { id: game.id }}" style="text-decoration: none;">
    <div class="game-info">
      <div class="thumb">
      <img :src="game.thumbnail" alt="thumbnail">
      </div>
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
    /* 부드러운 애니메이션 */
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  }

  .game-info:hover {
  transform: translateY(-4px) scale(1.03);
  box-shadow: 0 8px 15px rgba(0, 0, 0, 0.25);
}

/* 썸네일 박스: 고정 비율(원하면 16/9나 1/1로 변경 가능) */
.thumb {
  width: 100%;
  aspect-ratio: 16 / 9;          /* ← 모든 카드가 동일한 높이 확보 */
  background: #eee;              /* 투명 PNG 대비 배경 */
  display: grid;
  place-items: center;
  overflow: hidden;
}

/* 이미지 채우기 방식 선택 1: 꽉 채우고 잘라내기(비주얼 좋음) */
.thumb img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;             /* contain 으로 바꾸면 레터박스 */
  object-position: center;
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