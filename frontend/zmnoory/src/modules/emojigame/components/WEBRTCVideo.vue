<template>
  <div class="webrtc-container">
    <video ref="videoRef" autoplay playsinline></video>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref, onBeforeUnmount } from 'vue'

const videoRef = ref<HTMLVideoElement | null>(null)
let stream: MediaStream | null = null

onMounted(async () => {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
      audio: false,
    })
    if (videoRef.value) {
      videoRef.value.srcObject = stream
    }
  } catch (err) {
    console.error('웹캠 접근 실패:', err)
  }
})

onBeforeUnmount(() => {
  // 스트림 정리
  if (stream) {
    stream.getTracks().forEach(track => track.stop())
  }
})
</script>

<style scoped>
.webrtc-container {
  width: 640px;
  height: 480px;
  background-color: black;
  overflow: hidden;
  border-radius: 8px;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);
}
video {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>
