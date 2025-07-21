<template>
  <div class="webrtc-container">
    <video ref="videoRef" autoplay playsinline></video>
    <canvas ref="threeCanvasRef" class="three-canvas"></canvas>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref, onBeforeUnmount, reactive } from 'vue'
import * as THREE from 'three'

const videoRef = ref<HTMLVideoElement | null>(null)
let stream: MediaStream | null = null

const threeCanvasRef = ref<HTMLCanvasElement | null>(null)
let renderer: THREE.WebGLRenderer
let animationId: number

const gameState = reactive({
  x: 320,
  y: 240,
  radius: 50,
  tick: 0,
})


onMounted(async () => {
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
      audio: false,
    })

    if (videoRef.value) {
      videoRef.value.srcObject = stream
    }

  // 2. Three.js 초기화
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(70, 640 / 480, 0.1, 1000)
  camera.position.z = 2

  const canvas = threeCanvasRef.value!
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true }) // alpha: true → 배경 투명
  renderer.setSize(640, 480)
  renderer.setPixelRatio(window.devicePixelRatio)

  // 3. 구체 추가
  const geometry2 = new THREE.BoxGeometry(0.5, 0.5, 0.5);
  const geometry = new THREE.SphereGeometry(0.5, 32, 32)
  const material = new THREE.MeshStandardMaterial({ color: 0xff8855 })
  const sphere = new THREE.Mesh(geometry2, material)
  scene.add(sphere)
  
  // 4. 라이트
  const light = new THREE.PointLight(0xffffff, 1)
  light.position.set(1, 1, 2)
  scene.add(light)
  
  // 5. 애니메이션 루프
  const animate = () => {
    sphere.rotation.y += 0.01
    camera.position.x += Math.cos(gameState.tick / 100) * 0.01;
    gameState.tick ++;
    renderer.render(scene, camera)
    animationId = requestAnimationFrame(animate)
  }

  animate()
} 
  catch (err) {
    console.error('웹캠 접근 실패:', err)
  }
})

onBeforeUnmount(() => {
  // 스트림 정리
  if (stream) {
    stream.getTracks().forEach(track => track.stop())
  }
  cancelAnimationFrame(animationId)
  renderer?.dispose()
})
</script>

<style scoped>
.webrtc-container {
  position: relative;
  width: 640px;
  height: 480px;
  overflow: hidden;
  border-radius: 8px;
  background-color: black;
}
video, .three-canvas {
  position: absolute;
  top :0;
  left : 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

video {
  z-index: 1;
}

.three-canvas{
  z-index : 2;
  pointer-events: none;
}
</style>
