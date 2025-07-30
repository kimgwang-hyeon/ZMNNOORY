<template>
  <div class="webrtc-container">
    <div class = "UIoverlay">
      <div id = "time-display">{{ ref_formatTime }}</div>
      <div id = "temp"> {{ temp }} </div>

    </div>

    <video ref="ref_video" autoplay muted playsinline></video>
    <canvas ref="ref_threeCanvas" class="three-canvas"></canvas>
    
    <div v-if="!ref_isFaceDetected" class="game-over-overlay">
    <p>😃 {{ ref_recognizeText }}</p>
    </div>
    <div v-if="ref_countdown !== null" class="countdown-overlay">
      <p style="font-size: 48px; font-weight: bold;">{{ ref_countdown }}</p>
    </div>

      <!-- 종료 UI 오버레이 -->
    <div v-if="gameOver" class="game-over-overlay">
      <h1>🎉 게임 종료 🎉</h1>
      <p>도착을 축하합니다!</p>
      <button @click="restart">다시 시작</button>
    </div>

          <!-- 종료 UI 오버레이 -->
    <div v-if="ref_failOver" class="game-over-overlay">
      <h1> 실패 ㅠㅠ </h1>
      <p>시간초과 되셨습니다!</p>
      <button @click="restart">다시 시작</button>
    </div>

      <div v-if="ref_capturedImage" class="captured-preview">
        <h3>캡처된 이미지:</h3>
        <img :src="ref_capturedImage" alt="Captured face" />
      </div>
  </div>

    <div v-if="ref_recordedVideoURL" class="captured-preview">
    <h3>녹화된 영상:</h3>
    <video :src="ref_recordedVideoURL" controls autoplay loop></video>
   </div>

</template>

<script lang="ts" setup>
import { onMounted, ref, onBeforeUnmount } from 'vue'
// import type * as FACEAPITYPE from 'face-api.js'
import {
  Scene,
  PerspectiveCamera,
  WebGLRenderer,
  Box3,
  Camera,
} from 'three'
import type {  GameData, EmojiState, EmojiImageInfo, State_Current } from '@/modules/emojigame/types/Types'
import type { FaceExpressions} from 'face-api.js'
import { CameraManager } from '../class/CameraManager'
import { GameUtils } from '../class/GameUtils'
import { PlayerManager } from '../class/PlayerManager'
import { GameManager } from '../class/GameManager'
import { SceneManager } from '../class/SceneManager'
import { EmojiManager} from '../class/EmojiManager'

let faceapi: typeof import('face-api.js')

/* ----------------------------------- */
// 🎥 비디오/캔버스
const ref_video = ref<HTMLVideoElement | null>(null)
const ref_threeCanvas = ref<HTMLCanvasElement | null>(null)

// ⏱ 시간/텍스트 관련
const ref_formatTime = ref("00:00")
const temp = ref()
const ref_countdown = ref<number | null>(null)

// 📷 이미지 / 영상 기록
const ref_capturedImage = ref<string | null>(null)
const ref_capturedImages = ref<EmojiImageInfo[]>([])
const ref_recordedVideoURL = ref<string | null>(null)

// 🎮 게임 상태
const gameOver = ref(false)
const ref_failOver = ref(false)
const ref_isFaceDetected = ref(false)

// 🧠 UX 메시지
const ref_recognizeText = ref("얼굴을 인식 중입니다... 시작을 위해 화면에 얼굴을 보여주세요")

// 🎥 캔버스 (merge용)
const mergeCanvas = document.createElement('canvas')
const mergeCtx = mergeCanvas.getContext('2d')!

// 📷 WebRTC / Media
let stream: MediaStream | null = null
let mediaRecorder: MediaRecorder
let recordedChunks: Blob[] = []

// 🎮 Three.js 기본 구성
let camera: Camera
let renderer: WebGLRenderer
let canvas: HTMLCanvasElement


// 🎮 게임 상태 변수
let tick: number = 0
let repeatCount: number = 0
let expressdelta = 0
let expressions: FaceExpressions
let dirtycheck = false
let overtick = 0
let overId = 0
let overTickFrame = 120
let elapsed = 100
let overTime = 70
let gameStart = false

// 🧍‍♂️ 에이전트 상태
let updateId = 0
let cameraManager : CameraManager
let playerManager : PlayerManager
let sceneManager :SceneManager;
let emojiManager : EmojiManager;
let gameManager : GameManager;
/* -----------------------------------*/

function restart() {
  location.reload()  // 간단하게 새로고침
}

let scene: Scene
function setscene(): void{
  scene = new Scene()
  camera = new PerspectiveCamera(60, 790 / 560, 0.1, 1000)
  canvas = ref_threeCanvas.value!
  renderer = new WebGLRenderer({ canvas, alpha: true }) // alpha: true → 배경 투명
  renderer.setSize(790, 560)
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.shadowMap.enabled = true
}



function awake(): void{
  sceneManager = new SceneManager(scene, 2);
  emojiManager = new EmojiManager(sceneManager.list_obj_emojiface);
  cameraManager =  new CameraManager(camera, 15);
  playerManager = new PlayerManager(sceneManager.obj_agent);



  const list_States :State_Current[] = [];
  for(let i=0; i<sceneManager.wallCount; ++i){
      list_States.push({
        current_group : sceneManager.list_obj_group_wall[i] ,
        current_info : sceneManager.list_obj_wallinfo[i],
        current_state_emoji: emojiManager.list_obj_emoji_state[i],
        current_wall:sceneManager.list_obj_wall[i]
      })
  }

  const gameData: GameData = {
    mapRepeat: 3,
    knockBackDuration: 40,
    detectTick: 60,
  }
  gameManager = new GameManager(gameData, sceneManager.obj_land, list_States);


  gameManager.state_current = gameManager._list_States[0];
  cameraManager.initializeCamera(sceneManager.obj_agent);
  playerManager.initializePlayer();
}


onMounted(async () => {
    //0. lazy import
    [faceapi] = await Promise.all([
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
        video: { width: 790, height: 560 },
        audio: true,
          }
      )
  if (ref_video.value) {
    ref_video.value.srcObject = stream
    ref_video.value.onloadeddata = () => {
      detect()
    }
  }

  //초기화 작업
  setscene();   
  awake();    
  for(let i = 0; i<2; ++i){
    console.log(i + "번째 : " + emojiManager.list_obj_emoji_state[i].emojiStr);
  }
}
)

async function GameOver(){
  overtick++;
  if(overtick > overTickFrame){
    StopRecording();
    cancelAnimationFrame(overId);
    cancelAnimationFrame(updateId)
      console.log(" finish!! : " )
    return;
  }
  overId = requestAnimationFrame(GameOver)
}

const detect = async () => {
  if(expressdelta < gameManager._gameData.detectTick){
     expressdelta ++
  } 
  else{
    if (!ref_video.value) return
    const result = await faceapi.detectSingleFace(
      ref_video.value,
      new faceapi.TinyFaceDetectorOptions()
    ).withFaceExpressions()

    if (result) {
     // console.log('감지됨:', result.expressions)
      expressions = result.expressions
      dirtycheck = true;

      if(!ref_isFaceDetected.value && !gameStart){
        ref_isFaceDetected.value = true
        gameStart = true
        console.log('얼굴 감지 됨!')
        startCountdown()
      }
      else if(!ref_isFaceDetected.value){
        ref_isFaceDetected.value = true
      }
    }
    else{
      ref_isFaceDetected.value = false;
      ref_recognizeText.value = "어디 가셨나요??? 빨리 돌아와~~~!!"
      console.log("어디갓노??")
    }
    expressdelta = 0
  }
  requestAnimationFrame(detect)
}


function startCountdown(){
  ref_countdown.value = 3
  const interval = setInterval(() => {
    if (ref_countdown.value !== null) {
      ref_countdown.value--

      if (ref_countdown.value === 0) {
        clearInterval(interval)
        ref_countdown.value = null
        startGameLoop()  // ⏰ 게임 시작
      }
    }
  }, 1000)
}

function startGameLoop(){
    function startRecording() {
    recordedChunks = []
    let frameRate = 50;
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
      ref_recordedVideoURL.value = URL.createObjectURL(blob)
    }

    mediaRecorder.start()
  }

  startRecording()
  camera.position.x = 4

  // 4. 애니메이션 루프
  const update = () => {
    const current_state : State_Current =  gameManager.state_current;
    GameUtils.timeDirtyChcek = true;
    

    if(elapsed <= 1 && !gameOver.value && !ref_failOver.value){
      cancelAnimationFrame(updateId)
      StopRecording()
      //gameOver.value  = true;
      ref_failOver.value = true;
      return;
    }

    cameraManager.following();
    if(!gameOver.value && !ref_failOver.value){
      updateTime();
    }

    //player emoji change
    let flag = emojiManager.getCurrentEmotion(expressions,dirtycheck);
    //console.log("flag " + flag + " " + EmojiManager.map_state_name.get(flag));
    if(flag != -1){
      let idx_atlas = EmojiManager.map_emoji_atlas_state.get(flag)!
      GameUtils.changeTexture(playerManager._obj_player,EmojiManager.list_tex_emoji[idx_atlas]);
      playerManager.state_emoji = flag;
    }

    let isCollision =  playerManager.isCollision(new Box3().setFromObject(current_state.current_wall));
    
    // console.log("현재 상태 : "+ current_state.current_state_emoji.emojistate
    //   + "현재 상태 2 : " + emojiManager.current_emojiState.emojistate
    //   +" 플레리어 상태 : " + playerManager.state_emoji
    // )

    if(isCollision && playerManager.state_emoji == current_state.current_state_emoji.emojistate){
        //성공 후 통과
          //image crop
          if(ref_video.value){
            let ImageInfo : EmojiImageInfo = cropImage(current_state.current_state_emoji);
              showCropImage(ImageInfo);
              console.log("캡처 완료:", ref_capturedImage.value) // ✅ 출력 확인
          }

          //wall 이동 및 텍스처
          if(repeatCount < gameManager._gameData.mapRepeat*2 - 2){
            const offset = 20;
            GameManager.offsetWall(current_state.current_group, sceneManager.obj_land, offset)
            const state = EmojiManager.randomizeEmojiTexture(current_state.current_state_emoji.emojiObj)
            current_state.current_state_emoji.emojistate = state
            current_state.current_state_emoji.emojiStr = EmojiManager.map_state_name.get(state)!
            repeatCount++;
          }
          //종료조건에 가까워 지는 경우 오브젝트를 삭제시켜서 최적화시키기
          else{
            sceneManager._scene.remove(current_state.current_group)
            current_state.current_info.isActive = false;
          }

          gameManager.changeCurrentState();
    }

    else if(isCollision){
      //실패 후 넉백
        playerManager.isKnockback = true;
    }

    playerManager.update();
    
    
    if(!current_state.current_info.isActive){
        sceneManager.group_finish.position.z = sceneManager.obj_land.position.z - 20
        sceneManager.group_finish.position.y = -4.5
        sceneManager.obj_finishline.position.z = sceneManager.obj_finishland.position.z + 5
        sceneManager.obj_finishline.position.y = sceneManager.obj_finishland.position.y + 0.125

      if(sceneManager.obj_agent.position.z < sceneManager.group_finish.position.z && !gameOver.value){
          console.log("end the game")
          playerManager.stop();
          temp.value = "dd";
          // StopRecording();
          gameOver.value = true
          GameOver();
          //return;
        }
    }


    tick ++;
    renderer.render(sceneManager._scene, camera)

    //녹화 테스트
    // 얼굴 영상 + js 캔버스를 mergeCanvas에 합성
    if (ref_video.value) {
      mergeCtx.drawImage(ref_video.value, 0, 0, mergeCanvas.width, mergeCanvas.height)
    }
    mergeCtx.drawImage(renderer.domElement, 0, 0, mergeCanvas.width, mergeCanvas.height)

    updateId = requestAnimationFrame(update)
  }
   // detect()
    update()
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



function updateTime(){
  var typeTime = GameUtils.updateTime(overTime);
  ref_formatTime.value = `${String(typeTime.minute).padStart(2, '0')}:${String(typeTime.second).padStart(2, '0')}`
}


function showCropImage(info_image: EmojiImageInfo){
        ref_capturedImage.value = info_image.image
      ref_capturedImages.value.push(info_image)
      console.log("캡처 완료:", ref_capturedImage.value) // ✅ 출력 확인
}

function cropImage(temp_state_emoji : EmojiState) : EmojiImageInfo{
  let video : HTMLVideoElement = ref_video.value!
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


// async function uploadref_capturedImages() {
//   for (const imageInfo of ref_capturedImages.value) {
//     try {
//       const res = await uploadImage(imageInfo)
//       console.log('이미지 업로드 성공:', res.data)
//     } catch (err) {
//       console.error('이미지 업로드 실패:', err)
//     }
//   }
// }

// async function uploadRecordedVideo() {
//   if (!ref_recordedVideoURL.value) return
//   try {
//     const res = await uploadVideo(ref_recordedVideoURL.value)
//     console.log('영상 업로드 성공:', res.data)
//   } catch (err) {
//     console.error('영상 업로드 실패:', err)
//   }
// }



</script>

<style scoped>
.webrtc-container {
  position: relative;
  width: 790px;
  height: 560px;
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

.UIoverlay {
  position: absolute;
  top: 20px;
  right: 20px;
  color: white;
  font-size: 20px;
  font-family: 'Arial', sans-serif;
  z-index: 10;
  background: rgba(0, 0, 0, 0.4);
  padding: 8px 12px;
  border-radius: 8px;
}

.countdown-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 5rem;
  color: white;
  z-index: 999;
}

</style>
