<template>


  
  <div class="webrtc-container">
    <video ref="videoRef" autoplay muted playsinline></video>
    <canvas ref="threeCanvasRef" class="three-canvas"></canvas>
      <!-- 종료 UI 오버레이 -->
    <div v-if="gameOver" class="game-over-overlay">
      <h1>🎉 게임 종료 🎉</h1>
      <p>도착을 축하합니다!</p>
      <button @click="restart">다시 시작</button>
    </div>

      <div v-if="capturedImage" class="captured-preview">
        <h3>캡처된 이미지:</h3>
        <img :src="capturedImage" alt="Captured face" />
      </div>
  </div>

    <div v-if="recordedVideoUrl" class="captured-preview">
    <h3>녹화된 영상:</h3>
    <video :src="recordedVideoUrl" controls autoplay loop></video>
  </div>
</template>

<script lang="ts" setup>
import { onMounted, ref, onBeforeUnmount } from 'vue'
import type * as THREETYPE from 'three'
import type * as FACEAPITYPE from 'face-api.js'

let THREE: typeof import('three')
let faceapi: typeof import('face-api.js')



type ObjectInfo = {
  object : THREETYPE.Mesh
  velocity : THREETYPE.Vector3
  size : THREETYPE.Vector3
  scale :THREETYPE.Vector3
  isActive: boolean
}

type GameData = {
  mapRepeat : number         // 한 클러스터에 2개의 wall이 있기 때문에 테스트는 repeat*2번함
  knockBackDuration : number // 넉백 지속시간 (단위 : 프레임)
  detectTick : number        // detection 연산 검증 틱
}

type EmojiState = {
  emojiObj : THREETYPE.Mesh
  emojiobjID : number
  emojistate :number
  emojiStr : string
}

type EmojiImageInfo = {
  image : string
  imageName : string
}

function restart() {
  location.reload()  // 간단하게 새로고침
}


const videoRef = ref<HTMLVideoElement | null>(null)
const capturedImage = ref<string| null> (null)
const capturedImages = ref<EmojiImageInfo[]> ([])
const gameOver = ref(false)
let stream: MediaStream | null = null
const threeCanvasRef = ref<HTMLCanvasElement | null>(null)

let renderer: THREETYPE.WebGLRenderer
let updateId: number
let scene:THREETYPE.Scene;
let camera:THREETYPE.Camera
let canvas:HTMLCanvasElement

let obj_agent : THREETYPE.Mesh
let obj_land : THREETYPE.Mesh
let obj_wall : THREETYPE.Mesh
let obj_wall2 : THREETYPE.Mesh
let info_wall : ObjectInfo
let info_wall2 : ObjectInfo
let obj_emojiface : THREETYPE.Mesh
let obj_emojiface2 : THREETYPE.Mesh
let obj_finishland : THREETYPE.Mesh
let obj_finishline : THREETYPE.Mesh
let group_wall : THREETYPE.Group
let group_wall2 :THREETYPE.Group
let group_finish : THREETYPE.Group
let state_emoji1 : EmojiState
let state_emoji2 : EmojiState


//녹화 기능 테스트
const mergeCanvas = document.createElement('canvas')
mergeCanvas.width = 640
mergeCanvas.height = 480
const mergeCtx = mergeCanvas.getContext('2d')!

let mediaRecorder: MediaRecorder
let recordedChunks: Blob[] = []
const recordedVideoUrl = ref<string | null>(null)


const emojiLabelList :number[] = [
  3, 3, 3, 3, 3, 6, 
  2, 4, 3, 3, 3, 3,
  3, 3, 1, 3, 4, 5,
  5, 5, 6, 4, 5, 0
]

const emotionState: Map<number, string> = new Map([
  [0, 'angry'],
  [1, 'disgusted'],
  [2, 'fearful'],
  [3, 'happy'],
  [4, 'neutral'],
  [5, 'sad'],
  [6, 'surprised']
])

const emotionTexState : Map<number, number> = new Map([
  [0, 23],//angry
  [1, 14],//disgusted
  [2, 6], //fearful
  [3, 0], //happy
  [4, 7], //neutral
  [5, 19],//sad
  [6, 5]  //surprise
])

const tex_emojiList : THREETYPE.Texture[] = [];
const gameData : GameData = {
  mapRepeat : 3,          
  knockBackDuration : 60, //(단위 : 프레임)
  detectTick : 60         //(단위 : 프레임)
}


let tick: number = 0;
let repeatCount: number = 0;
let current_emotionState = 0;


function setscene(): void{
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(60, 640 / 480, 0.1, 1000)
  canvas = threeCanvasRef.value!
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true }) // alpha: true → 배경 투명
  renderer.setSize(640, 480)
  renderer.setPixelRatio(window.devicePixelRatio)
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
  const geo_agent = new THREE.CircleGeometry(1, 32)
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
  obj_emojiface2.material = mat_emoji.clone();

  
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


  let state = randomizeEmojiTexture(obj_emojiface);
  let state2 = randomizeEmojiTexture(obj_emojiface2);

  info_wall = makeObjectInfo(obj_wall);
  state_emoji1 = {
      emojiObj : obj_emojiface,
      emojiobjID : obj_emojiface.id,
      emojistate : state,
      emojiStr : emotionState.get(state)!
  }

  console.log()


  info_wall2 = makeObjectInfo(obj_wall2);
  state_emoji2 = {
    emojiObj : obj_emojiface2,
    emojiobjID : obj_emojiface2.id,
    emojistate : state2,
    emojiStr : emotionState.get(state2)!
  }

  scene.add(obj_agent)
  scene.add(obj_land)
  scene.add(group_wall)
  scene.add(group_wall2)
  scene.add(group_finish)
}


onMounted(async () => {
    //0. lazy import
    [THREE, faceapi] = await Promise.all([
    import('three'),
    import('face-api.js')
  ])

      // 1. 모델 로드
    await Promise.all([
      faceapi.nets.tinyFaceDetector.load('/models/'),
      faceapi.nets.faceExpressionNet.load('/models/')
    ])
    console.log('모델 로드 완료?')

      // 2. 웹캠 스트리밍
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: true,
          }
      )
  if (videoRef.value) {
    videoRef.value.srcObject = stream
    videoRef.value.onloadeddata = () => {
      detect()
    }
  }

  //초기화 작업
  setscene();   
  awake();      
  initializePosition();
  initializeLight();
  let frameRate = 50;
  //onMounted 내 추가
  function startRecording() {
    recordedChunks = []

    const videoStream = mergeCanvas.captureStream(frameRate) // FPS 설정
    const audioTracks = stream?.getAudioTracks() || []
    for(const track of audioTracks){
      videoStream.addTrack(track)
    }

    mediaRecorder = new MediaRecorder(videoStream, { mimeType: 'video/webm' })

    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) recordedChunks.push(e.data)
    }

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: 'video/webm' })
      recordedVideoUrl.value = URL.createObjectURL(blob)
    }

    mediaRecorder.start()
  }

  startRecording()

  let knockbackTimer = 0;
  let isKnockback = false;
  let agentSpeed = 0.2
  let agentCameraDistance = 15
  camera.position.x = 4
  

  // 4. 애니메이션 루프
  const update = () => {
    cameraMove(agentCameraDistance);

    let flag =getCurrentEmotion();
    if(flag != -1){
      current_emotionState = flag;
      let idx = emotionTexState.get(current_emotionState)!
      changeTexture(obj_agent, tex_emojiList[idx]);
    }

    const box_agent = new THREE.Box3().setFromObject(obj_agent)
    const box_wall = new THREE.Box3().setFromObject(obj_wall)
    const box_wall2 = new THREE.Box3().setFromObject(obj_wall2)
    const offset = 20

    
    if(!isKnockback && repeatCount % 2== 0) {
      isKnockback = collisionTest(box_agent, box_wall, group_wall, info_wall, obj_emojiface, offset, isKnockback, state_emoji1);
    }
    else if(!isKnockback && repeatCount % 2 == 1) {
      isKnockback = collisionTest(box_agent, box_wall2, group_wall2, info_wall2, obj_emojiface2, offset, isKnockback, state_emoji2);
    }
    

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
        StopRecording();
        gameOver.value = true
         return;
      }
    }
    tick ++;
    renderer.render(scene, camera)

    //녹화 테스트
    // 얼굴 영상 + Three.js 캔버스를 mergeCanvas에 합성
    if (videoRef.value) {
      mergeCtx.drawImage(videoRef.value, 0, 0, mergeCanvas.width, mergeCanvas.height)
    }
    mergeCtx.drawImage(renderer.domElement, 0, 0, mergeCanvas.width, mergeCanvas.height)

    updateId = requestAnimationFrame(update)
  }
   // detect()
    update()
  }
)

let expressdelta = 0;
let expressions : FACEAPITYPE.FaceExpressions
let dirtycheck =  false;


const detect = async () => {
  if(expressdelta < gameData.detectTick){
     expressdelta ++
  } 
  else{
    if (!videoRef.value) return
    const result = await faceapi.detectSingleFace(
      videoRef.value,
      new faceapi.TinyFaceDetectorOptions()
    ).withFaceExpressions()

    if (result) {
     // console.log('감지됨:', result.expressions)
      expressions = result.expressions
      dirtycheck = true;
    }
    expressdelta = 0
  }
  requestAnimationFrame(detect)
}


onBeforeUnmount(() => {
  // 스트림 정리
  if (stream) {
    stream.getTracks().forEach(track => track.stop())
  }
  cancelAnimationFrame(updateId)
  renderer?.dispose()
})


function StopRecording(){
  if (mediaRecorder && mediaRecorder.state === 'recording') {
    mediaRecorder.stop()
  }
}

function initializePosition(){
  obj_agent.position.z = 5
  camera.position.z = obj_agent.position.z 
  obj_agent.lookAt(camera.position)
  obj_land.position.y = -5 
  obj_wall.position.z = 0
  obj_wall2.position.z = -10
  obj_emojiface.position.y = 2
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
    const lookposition : THREETYPE.Vector3 = obj_agent.position.clone();
    lookposition.x -= 7
    camera.lookAt(lookposition)
}


function getCurrentEmotion(){
    let max = -1;
    let maxidx = -1;
      
    if(dirtycheck){
        const arr:number[] = [expressions.angry, expressions.disgusted, expressions.fearful, expressions.happy, expressions.neutral, expressions.sad, expressions.surprised]
        for(let i=0; i<arr.length; i++){
          if(max<arr[i]){
            max = arr[i];
            maxidx = i;
          }
        }
      console.log(emotionState.get(maxidx) + " " + max + " " + maxidx);
      current_emotionState = maxidx;
      dirtycheck  = false;
    }

    return maxidx;
}


function collisionTest(box_temp_agent:THREETYPE.Box3, box_temp_wall:THREETYPE.Box3, group_temp_wall:THREETYPE.Group, info_temp_wall:ObjectInfo, obj_temp_emojiface : THREETYPE.Mesh, offset:number, isKnockback : boolean, state_temp_emoji : EmojiState) : boolean {
   let isCollision =  false;  

   if (!isKnockback && info_temp_wall.isActive == true && box_temp_agent.intersectsBox(box_temp_wall)) {
      console.log("현재 상태1 :" + current_emotionState + ", 정답 상태 : " + state_emoji1.emojistate + ", id : " + state_emoji1.emojiobjID)
      console.log("정답 상태 " + state_emoji1.emojiStr)
    if(state_temp_emoji.emojistate == current_emotionState){
          if(videoRef.value){
            let ImageInfo : EmojiImageInfo = cropImage(state_temp_emoji);
            capturedImage.value = ImageInfo.image
            capturedImages.value.push(ImageInfo)
            console.log("캡처 완료:", capturedImage.value) // ✅ 출력 확인
          }

          if(repeatCount < gameData.mapRepeat*2 - 2){
            offsetWall(group_temp_wall, offset)
            const state = randomizeEmojiTexture(obj_temp_emojiface)
            state_temp_emoji.emojistate = state
            state_temp_emoji.emojiStr = emotionState.get(state)!
            
          }
          else{
            scene.remove(group_temp_wall)
            info_temp_wall.isActive = false;
          }
          repeatCount++;
      }

      else {
        isCollision = true;
      }
    }
    //console.log("knockback? " + isCollision)
    return isCollision;
}

function cropImage(temp_state_emoji : EmojiState) : EmojiImageInfo{
  let video : HTMLVideoElement = videoRef.value!
  if(video == null){
    console.log("멸망");
  }

  const temp_canvas = document.createElement('canvas')
  console.log( video.videoHeight + " " + video.videoWidth)
  temp_canvas.height = video.videoHeight
  temp_canvas.width = video.videoWidth

  const ctx = temp_canvas.getContext('2d')!
  if(!ctx){
    console.error("2d context가 없다 아이가")
    return {
      image : '',
      imageName : ''
    }
  }
  
  console.log(temp_state_emoji.emojiStr  + " 캡처 완료!!")
  ctx.drawImage(video, 0,0, temp_canvas.width, temp_canvas.height)
  return {
    image :  temp_canvas.toDataURL('image/png'),
    imageName : temp_state_emoji.emojiStr + repeatCount
  }
}


function offsetWall(wall : THREETYPE.Group ,offset:number){
    wall.position.z = wall.position.z - 20;
    obj_land.position.z -= offset/2
}

/// 
function randomizeEmojiTexture(obj_temp_emoji:THREETYPE.Mesh) : number{
    let idx :number =  Math.floor(Math.random() * 24)
    changeTexture(obj_temp_emoji, tex_emojiList[idx]);

    let label = emojiLabelList[idx];
    console.log("random emoji! " + obj_temp_emoji.id + " " + "emojiidx : " + idx  + " label :  " + label + " " + emotionState.get(label));
    return label;
}

function changeTexture(obj : THREETYPE.Mesh, tex : THREETYPE.Texture){
  const material  = obj.material as THREETYPE.MeshStandardMaterial
  material.map = tex;
  material.needsUpdate = true;
}


function makeObjectInfo(obj : THREETYPE.Mesh) : ObjectInfo{
  const geo_tempwall = obj.geometry as THREETYPE.BoxGeometry
  const { width, height, depth }  = geo_tempwall.parameters
  const size_tempwall =  new THREE.Vector3(width, height, depth)

  return {
    object : obj,
    velocity : new THREE.Vector3(0,0,0),
    size : size_tempwall,
    scale : obj.scale.clone(),
    isActive : true,
  }
}


// async function uploadAllCapturedImage(){
//   for(const base64 of capturedImages.value){

//   }
// }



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

.captured-preview {
  position: absolute;
  bottom: 10px;
  left: 10px;
  background: rgba(255, 255, 255, 0.9);
  padding: 8px;
  z-index: 150; /* <video>와 <canvas> 위로 */
  border-radius: 8px;
}

.captured-preview img {
  width: 120px;
  height : auto;
  border: 2px solid #333;
  z-index : 150;
  background-color: aqua;
}

.captured-preview video {
  width: 640px;
  height: auto;
  margin-top: 10px;
  border: 2px solid #333;
}

</style>
