<!-- [FILEPATH] src/modules/emojigame/components/GameTest.vue -->
<template>
  <div>

    <div>게임 결과: {{ gameResult }}</div>

    <button @click="showVideo = true">영상 시작</button>

    <div v-if="showVideo">
      <WEBRTCVideo3D @emit_game-result="handleGameResult"/>
    </div>
  </div>


</template>

<script setup lang="ts">
import { ref } from 'vue'
import { defineAsyncComponent } from 'vue'

// 비동기 컴포넌트 로딩
const WEBRTCVideo3D = defineAsyncComponent(() =>
  import('@/modules/emojigame/components/WEBRTCVideo3D.vue')
)

// 표시 여부
const showVideo = ref(false)


const gameResult = ref<string | null>(null);

function handleGameResult(result: string) {
  console.log('게임 결과:', result);
    gameResult.value = result;
  // 상태 저장, 처리 가능
}
</script>
