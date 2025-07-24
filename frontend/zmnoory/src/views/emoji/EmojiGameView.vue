<!-- 이모지 게임이 띄워질 간단한 예시 뷰입니다. (실제 서비스에선 이거 쓰면 안됨) -->
<template>
  <main class="emoji-game-view">
    <section class="video-section">
      <!-- <WebRTCVideo2D /> -->
      <WEBRTCVideo3D/>
    </section>

    <section class="ui-section">
      <div class="emoji-display">
        <span class="emoji">😄</span>
        <p class="instruction">이 표정을 따라해보세요!</p>
      </div>

      <div class="controls">
        <button @click="startGame">게임 시작</button>
        <button @click="resetGame">초기화</button>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { defineAsyncComponent } from 'vue'

const WEBRTCVideo3D = defineAsyncComponent(() =>
  import('@/modules/emojigame/components/WEBRTCVideo3D.vue')
)

function startGame() {
  console.log('게임 시작!')
  // 추후: 이모지 랜덤 설정 or 분석 시작 등
}

function resetGame() {
  console.log('게임 초기화!')
  // 추후: 상태 리셋 등
}
</script>

<style scoped>
.emoji-game-view {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: flex-start;
  gap: 2rem;
  padding: 2rem;
  height: 100%;
  box-sizing: border-box;
}

.video-section {
  flex-shrink: 0;
}

.ui-section {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 200px;
  gap: 1.5rem;
}

.emoji-display {
  text-align: center;
}

.emoji {
  font-size: 4rem;
}

.instruction {
  font-weight: bold;
  font-size: 1.2rem;
}

.controls button {
  padding: 0.5rem 1rem;
  font-size: 1rem;
  margin-right: 0.5rem;
  cursor: pointer;
}
</style>
