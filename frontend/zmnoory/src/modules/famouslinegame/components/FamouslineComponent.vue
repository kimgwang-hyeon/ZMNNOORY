<template>
  <div class="webrtc-container">
    <!-- 오버레이 UI 영역 -->
    <div class="ui-overlay">
      <div class="top-bar">
        <span class="info-text">🎬 명대사 따라하기</span>
        <span class="timer">{{ formattedTime }}</span>
      </div>
      <div class="button-bar">
        <button @click="startGame">게임 시작</button>
        <button @click="stopGame">중지</button>
      </div>
    </div>

    <!-- WebRTC 비디오 -->
    <video ref="ref_video" autoplay playsinline muted class="webrtc-video"></video>

    <!-- 렌더링 캔버스 -->
    <canvas ref="ref_maincanvas" class="overlay-canvas"></canvas>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { MediaUtils } from '../class/MediaUtils'

const ref_video = ref<HTMLVideoElement | null>(null)
const ref_maincanvas = ref<HTMLCanvasElement | null>(null)

const formattedTime = ref('00:00')

// 🔧 나중에 게임 시작 로직으로 확장 가능
const startGame = () => {
  console.log('게임 시작')
}

const stopGame = () => {
  console.log('게임 중지')
}

onMounted(async () => {
  try {
    const stream = await MediaUtils.getUserMedia({
      video: true,
      audio: true, // 이후 음성 녹음용
    }, ref_video.value);

    // if (ref_video.value) {
    //   ref_video.value.srcObject = stream;
    // }

    console.log('📷 사용자 카메라 활성화 완료');
  } catch (err) {
    console.error('❌ 카메라 접근 실패:', err);
    alert('카메라 또는 마이크 권한이 필요합니다.');
  }
});


onBeforeUnmount(() => {
  MediaUtils.stopMediaStream(ref_video.value?.srcObject as MediaStream);
  console.log('🎥 스트림 정리 완료');
});

</script>

<style scoped>
.webrtc-container {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background-color: black;
  overflow: hidden;
  border-radius: 12px;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.2);
}

/* 비디오는 바닥에 위치 */
.webrtc-video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* 렌더링 캔버스는 비디오 위에 */
.overlay-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

/* UI 오버레이 */
.ui-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  padding: 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  pointer-events: none; /* UI 버튼은 pointer-events를 켜야 함 */
  z-index: 2;
}

.top-bar {
  display: flex;
  justify-content: space-between;
  color: white;
  font-weight: bold;
  font-size: 20px;
}

.button-bar {
  margin-top: auto;
  display: flex;
  gap: 12px;
  justify-content: center;
  pointer-events: auto;
}

button {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border: 1px solid white;
  border-radius: 8px;
  padding: 8px 16px;
  cursor: pointer;
  backdrop-filter: blur(4px);
  transition: background 0.3s;
}
button:hover {
  background: rgba(255, 255, 255, 0.3);
}
</style>
