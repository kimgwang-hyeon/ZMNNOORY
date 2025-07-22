<template>
  <div class="webrtc-container">
    <video ref="videoRef" autoplay playsinline></video>
    <canvas ref="threeCanvasRef" class="three-canvas"></canvas>
      <!-- 종료 UI 오버레이 -->
    <div v-if="gameOver" class="game-over-overlay">
      <h1>🎉 게임 종료 🎉</h1>
      <p>도착을 축하합니다!</p>
      <button @click="restart">다시 시작</button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref, onBeforeUnmount, reactive } from 'vue'
import * as faceapi from 'face-api.js'
import * as THREE from 'three'

async function loadModels() {
  const MODEL_URL = '/models'
  await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL)
  await faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
}

async function startDetection() {
  await loadModels()

  setInterval(async () => {
    const detections = await faceapi
      .detectSingleFace(videoRef.value!, new faceapi.TinyFaceDetectorOptions())
      .withFaceExpressions()

    if (detections?.expressions) {
      const expressions = detections.expressions
      const topExpression = Object.entries(expressions).sort((a, b) => b[1] - a[1])[0][0]
      console.log('현재 표정:', topExpression)

      // 이모지 표정과 비교해서 통과 조건 확인
    }
  }, 300)  // 약 3FPS
}

type ObjectInfo = {
  object : THREE.Mesh
  velocity : THREE.Vector3
  size : THREE.Vector3
  scale : THREE.Vector3
  health : number // -1은 Health가 없음
  isActive: boolean
}

type GameData = {
  mapRepeat : number//한 클러스터에 2개의 wall이 있기 때문에 테스트는 repeat*2번함
  knockBackDuration : number
}

function restart() {
  location.reload()  // 간단하게 새로고침
}


const videoRef = ref<HTMLVideoElement | null>(null)
const gameOver = ref(false)
let stream: MediaStream | null = null

const threeCanvasRef = ref<HTMLCanvasElement | null>(null)
let renderer: THREE.WebGLRenderer
let updateId: number
let scene:THREE.Scene;
let camera:THREE.Camera

let obj_agent : THREE.Mesh
let obj_land : THREE.Mesh
let obj_wall : THREE.Mesh
let obj_wall2 : THREE.Mesh
let info_wall : ObjectInfo
let info_wall2 : ObjectInfo
let obj_emojiface : THREE.Mesh
let obj_emojiface2 : THREE.Mesh
let obj_finishland : THREE.Mesh
let obj_finishline : THREE.Mesh
let group_wall : THREE.Group
let group_wall2 :THREE.Group
let group_finish : THREE.Group

let isFinish : boolean = false;

const tex_emojiList : THREE.Texture[] = [];
const gameData : GameData = {
  mapRepeat : 3, 
  knockBackDuration : 60
}

let idx_emojiList = 0;
let tick: number = 0;
let repeatCount: number = 0;
let endlinePosition : THREE.Vector3 = new THREE.Vector3(0,0,0)

function setscene(): void{
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(60, 640 / 480, 0.1, 1000)
  const canvas = threeCanvasRef.value!
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true }) // alpha: true → 배경 투명
  renderer.setSize(640, 480)
  renderer.setPixelRatio(window.devicePixelRatio)
}

function makeObjectInfo(obj : THREE.Mesh, health : number,) : ObjectInfo{
  const geo_tempwall = obj.geometry as THREE.BoxGeometry
  const { width, height, depth }  = geo_tempwall.parameters
  const size_tempwall =  new THREE.Vector3(width, height, depth)

  return {
    object : obj,
    velocity : new THREE.Vector3(0,0,0),
    size : size_tempwall,
    scale : obj.scale.clone(),
    health: health,
    isActive : true
  }
}

function awake(): void{
  const tex_emoji = new THREE.TextureLoader().load('/textures/tex_emoji.png')
  const tex_wood = new THREE.TextureLoader().load('/textures/tex_wood.jpg')
  const tex_emojiatlas =  new THREE.TextureLoader().load('/textures/tex_emojiatlas.png')
  const tex_finishline = new THREE.TextureLoader().load('textures/tex_finishline.jpg')
  const cols = 6
  const rows = 4
  const cellWidth = 1/cols
  const cellHeight = 1/rows

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const tex = tex_emojiatlas.clone()
      tex.repeat.set(cellWidth, cellHeight) //이미지 분할
      tex.offset.set(x * cellWidth, 1 - (y + 1) * cellHeight) //이미지 위치 선택
      tex_emojiList.push(tex) 
    }
  }

  const geo_land = new THREE.BoxGeometry(5, 0.1, 40);
  const geo_agent = new THREE.SphereGeometry(1, 32, 32)
  const geo_wall = new THREE.BoxGeometry(5, 10, 1);
  const geo_emojiFace = new THREE.CircleGeometry(1,32);
  const geo_finishline = new THREE.BoxGeometry(10, 0.1, 2);
  const geo_finishland = new THREE.BoxGeometry(10, 0.2, 20);

  const mat_wall = new THREE.MeshStandardMaterial({ 
    color: 0xff8855 
  })
  const mat_agent  =new THREE.MeshStandardMaterial({
    map:tex_emoji
  })
  const mat_emoji = new THREE.MeshStandardMaterial({
    map:tex_emojiList[0],
    transparent: true,
  })
  const mat_wood = new THREE.MeshStandardMaterial({
    map : tex_wood
  })
  const mat_finishline = new THREE.MeshStandardMaterial({
    map : tex_finishline
  })


  obj_agent = new THREE.Mesh(geo_agent, mat_agent);
  obj_land =  new THREE.Mesh(geo_land, mat_wood);
  obj_wall = new THREE.Mesh(geo_wall, mat_wall);
  obj_wall2 = obj_wall.clone();
  obj_emojiface = new THREE.Mesh(geo_emojiFace, mat_emoji);
  obj_emojiface2 = obj_emojiface.clone();

  obj_finishline = new THREE.Mesh(geo_finishline, mat_finishline);
  obj_finishland = new THREE.Mesh(geo_finishland, mat_wood);
  
  group_wall = new THREE.Group();
  group_wall.add(obj_wall)
  group_wall.add(obj_emojiface)
  
  group_wall2 = new THREE.Group();
  group_wall2.add(obj_wall2)
  group_wall2.add(obj_emojiface2)

  group_finish = new THREE.Group();
  group_finish.add(obj_finishland);
  group_finish.add(obj_finishline);

  info_wall = makeObjectInfo(obj_wall, 3);
  info_wall2 = makeObjectInfo(obj_wall2, 3);

  scene.add(obj_agent)
  scene.add(obj_land)
  scene.add(group_wall)
  scene.add(group_wall2)
  scene.add(group_finish)
}


onMounted(async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: false,
          }
    )
      
    if (videoRef.value) {
      videoRef.value.srcObject = stream
    }

  setscene(); 
  awake();
  initializePosition();
  initializeLight();
 
  let knockbackTimer = 0;
  let isKnockback = false;
  let agentSpeed = 0.2
  let agentCameraDistance = 12
  camera.position.x = 4
  
  // 5. 애니메이션 루프
  const update = () => {
    cameraMove(agentCameraDistance);

    const box_agent = new THREE.Box3().setFromObject(obj_agent)
    const box_wall = new THREE.Box3().setFromObject(obj_wall)
    const box_wall2 = new THREE.Box3().setFromObject(obj_wall2)
    const offset = 20

    if(!isKnockback) isKnockback = collisionTest(box_agent, box_wall, group_wall, info_wall, obj_emojiface, offset, isKnockback);
    if(!isKnockback) isKnockback = collisionTest(box_agent, box_wall2, group_wall2, info_wall2, obj_emojiface2, offset, isKnockback);


    //console.log("카운트 : " + repeatCount);

    //knockbackTest
    if(isKnockback && knockbackTimer < gameData.knockBackDuration){
      knockbackTimer++;
      obj_agent.position.z += 0.03
    }
    else if(isKnockback && knockbackTimer >= gameData.knockBackDuration){
      knockbackTimer = 0;
      isKnockback = false;
    }
    else{
      obj_agent.position.z-= agentSpeed
    }

    if(!info_wall.isActive){
      group_finish.position.z = obj_land.position.z - 20
      group_finish.position.y = -4.5
      obj_finishline.position.z = obj_finishland.position.z + 5
      obj_finishline.position.y = obj_finishland.position.y + 0.125

      if(obj_agent.position.z < group_finish.position.z){
          console.log("end the game")
          agentSpeed = 0;
          cancelAnimationFrame(updateId)
           gameOver.value = true
         return;
      }
    }


    tick ++;
    renderer.render(scene, camera)
    updateId = requestAnimationFrame(update)
  }
    update()
  } 
   catch (err) {
      console.error('웹캠 접근 실패:', err)
    }
  }
)

function initializePosition(){
  camera.position.z = 2
  obj_agent.position.z = 3
  obj_land.position.y = -5 
  obj_wall.position.z = 0
  obj_wall2.position.z = -10
  obj_emojiface.position.y = 4
  obj_emojiface.position.z = obj_wall.position.z + 1;
  obj_emojiface2.position.y = 4
  obj_emojiface2.position.z = obj_wall2.position.z + 1;

  group_finish.position.y = 100
  group_finish.position.z  = 100
}

function initializeLight(){
  const dlight = new THREE.DirectionalLight(0xffffff, 4)
  dlight.position.set(0,10,10)
  scene.add(dlight);
}


function cameraMove(agentSpeed : number){
    //velocity
    camera.position.z = obj_agent.position.z + agentSpeed
    const lookposition : THREE.Vector3 = obj_agent.position
    camera.lookAt(lookposition)
}

function collisionTest(box_agent:THREE.Box3, box_wall:THREE.Box3, group_wall:THREE.Group, info_wall:ObjectInfo, obj_emojiface : THREE.Mesh, offset:number, isKnockback : boolean) : boolean {
   let isCollision =  false;  

   if (!isKnockback && info_wall.isActive == true && box_agent.intersectsBox(box_wall)) {
      info_wall.health --;

      if(info_wall.health == 0){
          if(repeatCount < gameData.mapRepeat*2 - 2){
            offsetWall(group_wall, info_wall, offset)
            randomizeEmojiTexture(obj_emojiface)
          }
          else{
            scene.remove(group_wall)
            info_wall.isActive = false;
          }
          repeatCount++;
      }
      else{
        isCollision = true;
      }
    }
    //console.log("knockback? " + isCollision)
    return isCollision;
}

function knockbackTest(isKnockback : Boolean, knockbackTimer : number ) {
      if(isKnockback && knockbackTimer < gameData.knockBackDuration){
      knockbackTimer++;
      obj_agent.position.z += 0.03
    }
    else if(isKnockback && knockbackTimer >= gameData.knockBackDuration){
      knockbackTimer = 0;
      isKnockback = false;
    }
    else{
      obj_agent.position.z-= 0.1
    }
}


function offsetWall(wall : THREE.Group, info_wall: ObjectInfo ,offset:number){
    wall.position.z = wall.position.z - 20;
    endlinePosition = wall.position
    info_wall.health = 3
    obj_land.position.z -= offset/2
}


function randomizeEmojiTexture(obj_emoji:THREE.Mesh){
  const material = obj_emoji.material as THREE.MeshStandardMaterial
    let n :number =  Math.floor(Math.random() * 24)
    material.map = tex_emojiList[n];
    material.needsUpdate = true;
}


onBeforeUnmount(() => {
  // 스트림 정리
  if (stream) {
    stream.getTracks().forEach(track => track.stop())
  }
  cancelAnimationFrame(updateId)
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

.game-over-overlay {
  position: absolute;
  top: 10%;
  left: 10%;
  width: 80%;
  height: 80%;
  background-color: rgba(0,0,0,0.6);
  color: white;
  font-size: 1rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  z-index: 10;
}

</style>
