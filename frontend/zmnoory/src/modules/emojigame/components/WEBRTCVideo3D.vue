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
  const camera = new THREE.PerspectiveCamera(60, 640 / 480, 0.1, 1000)
  camera.position.z = 2

  const canvas = threeCanvasRef.value!
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true }) // alpha: true → 배경 투명
  renderer.setSize(640, 480)
  renderer.setPixelRatio(window.devicePixelRatio)


  const texture = new THREE.TextureLoader().load('/textures/tex_emoji.png')
  const texture2 = new THREE.TextureLoader().load('/textures/tex_wood.jpg')


  // 3. 구체 추가
  const geometry2 = new THREE.BoxGeometry(5, 0.1, 40);
  const geometry = new THREE.SphereGeometry(0.5, 32, 32)
  const geometry3 = new THREE.BoxGeometry(6, 10, 1);
  const material = new THREE.MeshStandardMaterial({ color: 0xff8855 })
  const material2 = new THREE.MeshStandardMaterial({color : 0xa5bff9});
  const material3 = new THREE.MeshStandardMaterial({
    map:texture,
  })
  const mat4 = new THREE.MeshStandardMaterial({
    map : texture2
  })
  
  const sphere = new THREE.Mesh(geometry, material3);
  const land =  new THREE.Mesh(geometry2, mat4);
  const wall = new THREE.Mesh(geometry3, material);
  land.position.y = -5 
  wall.position.z = -20

  scene.add(sphere)
  scene.add(land)
  scene.add(wall)
  
  // 4. 라이트
  const light = new THREE.PointLight(0xffffff, 1)
  light.position.set(0, 0, 2)
  scene.add(light)

  const dlight = new THREE.DirectionalLight(0xffffff, 4)
  scene.add(dlight);
    dlight.position.set(0,10,10)
 
    let knockbackTimer = 0;
    let isKnockback = false;
    const knockbackDuration = 90;

  camera.position.x = 1.5

  // 5. 애니메이션 루프
  const animate = () => {
    sphere.rotation.y += 0.1
    //sphere.position.x +=Math.cos(gameState.tick / 50) * 0.01;
    //sphere.position.z += -0.001
    camera.position.z = sphere.position.z + 3
    camera.lookAt(sphere.position)
    // 2. 충돌 판정
    const box1 = new THREE.Box3().setFromObject(sphere)
    const box2 = new THREE.Box3().setFromObject(wall)
    if (box1.intersectsBox(box2)) {
      console.log('충돌 발생!')
      isKnockback = true;
      // 예: 이동 중단, 색 바꾸기 등 처리
    }

    if(isKnockback && knockbackTimer < knockbackDuration){
      knockbackTimer++;
      sphere.position.z += 0.05
    }
    else if(isKnockback && knockbackTimer >= knockbackDuration){
      knockbackTimer = 0;
      isKnockback = false;
    }
    else{
      sphere.position.z-= 0.1
    }
    gameState.tick ++;
    renderer.render(scene, camera)
    animationId = requestAnimationFrame(animate)
  }
-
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
