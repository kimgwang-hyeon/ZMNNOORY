<!-- [FILEPATH] src/modules/emojigame/components/WEBRTCVideo3D.vue -->
<template>
  <div class="webrtc-container">
    <div class = "UIoverlay">
      <div id = "time-display">{{ ref_formatTime }}</div>
      <div id = "time-display"> {{  ref_test_tick  }}</div>
      <button @click="resetParticipate"> participate reset </button>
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
    <div v-if="ref_gameOver" class="game-over-overlay">
      <h1>🎉 게임 종료 🎉</h1>
      <p>도착을 축하합니다!</p>
      <button @click="restart">다시 시작</button>
    </div>

          <!-- 종료 UI 오버레이 -->
    <div v-if="ref_timeOver" class="game-over-overlay">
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
} from 'three'
import type {  GameData, EmojiImageInfo, State_Current } from "../types/types";
import type { FaceExpressions} from 'face-api.js'
import { CameraManager } from '../class/CameraManager'
import { GameUtils } from '../class/GameUtils'
import { PlayerManager } from '../class/PlayerManager'
import { GameManager } from '../class/GameManager'
import { SceneManager } from '../class/SceneManager'
import { EmojiManager} from '../class/EmojiManager'
import { MediaManager } from '../class/MediaManager'

let faceapi: typeof import('face-api.js')

/* ----------------------------------- */
// 🎥 비디오/캔버스
const ref_video = ref<HTMLVideoElement | null>(null)
const ref_threeCanvas = ref<HTMLCanvasElement | null>(null)

// ⏱ 시간/텍스트 관련
const ref_formatTime = ref("00:00")
const ref_countdown = ref<number | null>(null)

// 📷 이미지 / 영상 기록
const ref_capturedImage = ref<string | null>(null)
const ref_capturedImages = ref<ImagePayload[]>([])
const ref_recordedVideoURL = ref<string | null>(null)

// 🎮 게임 상태
const ref_gameOver = ref(false)
const ref_timeOver = ref(false)
const ref_isFaceDetected = ref(false)

// 🧠 UX 메시지
const ref_recognizeText = ref("얼굴을 인식 중입니다... 시작을 위해 화면에 얼굴을 보여주세요")
const ref_test_tick = ref(0);

console.log("다시 호출되나요?", ref_test_tick.value);

//none
//update
//success
//fail
const emit_Result = defineEmits<{
  (e:'emit_gameResult' , value : string) : void
  (e:'emit_s3url', value:string) : void
}>()




// 🎮 Three.js 기본 구성
let renderer: WebGLRenderer
let canvas: HTMLCanvasElement


// 🎮 게임 상태 변수
let tick: number = 0
let expressdelta = 0
let expressions: FaceExpressions
let dirtycheck = false
let overtick = 0
let overId = 0
let overTickFrame = 120
let overTime = 90
let gameStart = false

// 🧍‍♂️ 에이전트 상태
let updateId = 0
let detectId :number;

let cameraManager : CameraManager
let playerManager : PlayerManager
let sceneManager :SceneManager;
let emojiManager : EmojiManager;
let gameManager : GameManager;
let mediaManager : MediaManager
/* -----------------------------------*/

import { useAccountStore } from '@/store/Accounts';
import { useParticipationStore } from '@/store/Participations';
import { useVideoStore } from '@/store/Videos';
import type { ImagePayload, MyMember } from '@/services/info';
import { nextTick } from 'process';
import axios from 'axios';
import { useGameStore } from '@/store/Games';

const videoStore = useVideoStore();
const accounStore = useAccountStore();
const participationStore  = useParticipationStore();
let temp_myInfo:MyMember
let temp_myEmail:string
let game_name = "이모지 게임"

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    console.log("숨김")
  }
  else{
    console.log("보임");
  }
});

/*DOM CALLBACK FUNCTION*/
async function resetParticipate(){
  await participationStore.gameDeleteAll();
  restart();
}

function restart() {
  location.reload()  // 간단하게 새로고침
}

function showCropImage(info_image: EmojiImageInfo){
      ref_capturedImage.value = info_image.image
      ref_capturedImages.value.push({
        fileName : info_image.imageName+".png",
        data : info_image.image
      })
 //     console.log("캡처 완료:", ref_capturedImage.value) // ✅ 출력 확인
}

function resizeRendererToDisplaySize (){
  const container = ref_threeCanvas.value?.parentElement
  if (!container || !ref_threeCanvas.value || !renderer) return;

  const width = container.clientWidth;
  const height = container.clientHeight;

  // renderer 크기 재설정
  renderer.setSize(width, height, false);

  // camera 비율도 맞추기
  cameraManager._camera.aspect = width / height;
  cameraManager._camera.updateProjectionMatrix();
}


/* Vue LifeCycle*/
onMounted(async () => {
    emit_Result("emit_gameResult", "none");

    window.addEventListener('resize', resizeRendererToDisplaySize);

    nextTick(() => resizeRendererToDisplaySize()); // 최초 1회 보정

    //0. lazy import
    [faceapi] = await Promise.all([
      import('face-api.js')
    ])
      // 1. 모델 로드
    await Promise.all([
      faceapi.nets.tinyFaceDetector.load('/models/'),
      faceapi.nets.faceExpressionNet.load('/models/')
    ])
    ///console.log('모델 로드 완료?')
    mediaManager = new MediaManager(600,400, ref_video.value!);

    await mediaManager.initializeMedia();
    await awake();
    if (ref_video.value) {
      ref_video.value.srcObject = mediaManager.stream
      ref_video.value.onloadeddata = () => {
      detect()
    }
  }
  //초기화 작업
  }
)



onBeforeUnmount(() => {
  // 스트림 정리
  renderer?.dispose()
  mediaManager.stopRecording();
  mediaManager.dispose();
  sceneManager.dispose();
  cancelAnimationFrame(updateId)
  cancelAnimationFrame(detectId)
  clearInterval(start_interval) 
  console.log("onbefore amount ",renderer.info.memory);
})


const gameStore = useGameStore();

/*Three.js Game LifeCycle*/
async function awake(){
  await accounStore.getMyDetail();
  if(accounStore.member_me == null){
    console.warn("계정 로그인 실패")
  }

  temp_myInfo = accounStore.member_me!;
  temp_myEmail = temp_myInfo.email!
  
  gameStore.getGameDetail(1);
  console.log(".타이틀!!!!!! " ,gameStore.game_detail?.title);

  game_name = gameStore.game_detail?.title!;
  
  await participationStore.gameStart({
    email: temp_myEmail,
    gameTitle: game_name
  })

  //카메라 셋팅
  const camera = new PerspectiveCamera(60, mediaManager.width / mediaManager.height, 0.1, 1000)
  const scene = new Scene()

  //캔버스 셋팅
  canvas = ref_threeCanvas.value!
  renderer = new WebGLRenderer({ canvas, alpha: true }) // alpha: true → 배경 투명
  //렌더러 셋팅
  const container = ref_threeCanvas.value?.parentElement
  if(!container || !ref_threeCanvas.value || !renderer) return;
  renderer.shadowMap.enabled = true

  //각종 서비스 로직 초기화
  sceneManager = new SceneManager(scene, camera, renderer, 2, mediaManager.width, mediaManager.height);
  emojiManager = new EmojiManager(sceneManager.list_obj_emojiface);
  cameraManager =  new CameraManager(camera, 15);
  playerManager = new PlayerManager(sceneManager.obj_agent);
  GameUtils.resetClock();

  resizeRendererToDisplaySize();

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
    detectTick: 40,
  }
  gameManager = new GameManager(gameData, sceneManager.obj_land, list_States);
  gameManager.state_current = gameManager._list_States[0];
  cameraManager.initializeCamera(sceneManager.obj_agent);
  playerManager.initializePlayer();
}



  // 4. 애니메이션 루프
function update() {
    const current_state : State_Current =  gameManager.state_current;
    GameUtils.timeDirtyChcek = true;
    ref_test_tick.value++;
  //console.log("zzz");

    if(GameUtils.remainTime(overTime) <= 1 && !ref_timeOver.value && !ref_timeOver.value){
      cancelAnimationFrame(updateId)
      mediaManager.stopRecording()
      playerManager.stop();
      ref_timeOver.value = true;
      return;
    }

    cameraManager.update();
    if(!ref_gameOver.value && !ref_timeOver.value) updateTime();
    //player emoji change
    let flag = emojiManager.getCurrentEmotion(expressions,dirtycheck);
    if(flag != -1){
      let idx_atlas = EmojiManager.map_emoji_atlas_state.get(flag)!
      GameUtils.changeTexture(playerManager._obj_player,EmojiManager.list_tex_emoji[idx_atlas]);
      playerManager.state_emoji = flag;
    }
    let isCollision =  playerManager.isCollision(new Box3().setFromObject(current_state.current_wall));
  

    if(isCollision && playerManager.state_emoji == current_state.current_state_emoji.emojistate){

        let state = playerManager.state_emoji;
        emojiManager.list_emoji_count[state]++;
        //성공 후 통과
          //image crop
          if(ref_video.value){
            let ImageInfo : EmojiImageInfo = mediaManager.cropImage(current_state.current_state_emoji, gameManager.repeatCount);
              showCropImage(ImageInfo);
             // console.log("캡처 완료:", ref_capturedImage.value) // ✅ 출력 확인
          }

          //wall 이동 및 텍스처
          if(gameManager.repeatCount < gameManager._gameData.mapRepeat-1){
            const offset = 20;
            GameManager.offsetWall(current_state.current_group, sceneManager.obj_land, offset)
            const state = EmojiManager.randomizeEmojiTexture(current_state.current_state_emoji.emojiObj)
            current_state.current_state_emoji.emojistate = state
            current_state.current_state_emoji.emojiStr = EmojiManager.map_state_name.get(state)!
            gameManager.repeatCount++;
          }
          //종료조건에 가까워 지는 경우 오브젝트를 안보이게 만들어서 최적화시키기
          else{

              current_state.current_group.visible = false;
              current_state.current_info.isActive = false;
              gameManager.repeatCount++;
            
          }
          gameManager.changeCurrentState();
    }
    else if(isCollision){
        playerManager.isKnockback = true;
    }

    playerManager.update();

    if(gameManager.checkgameOver(sceneManager)){
      ref_gameOver.value = gameManager.gameOver;
      playerManager.stop();
      GameOver();
    }
      tick ++;
      renderer.render(sceneManager._scene, cameraManager._camera)
      //sceneManager.composer.render()
    //녹화 테스트
    // 얼굴 영상 + js 캔버스를 mergeCanvas에 합성
    if (ref_video.value) {
      mediaManager.mergeCtx.drawImage(ref_video.value, 0, 0, mediaManager.mergeCanvas.width, mediaManager.mergeCanvas.height)
    }
    mediaManager.mergeCtx.drawImage(renderer.domElement, 0, 0, mediaManager.mergeCanvas.width, mediaManager.mergeCanvas.height)
    updateId = requestAnimationFrame(update)
}



async function uplodatVideoToS3(blob:Blob, presigned_url:string) : Promise<boolean>{
  try{
    const res = await axios.put(presigned_url, blob, {
      headers:{
        'Content-Type' :'video/webm',
      }
    })
    console.log("s3 업로드 성공", res)
  }catch(error)
  {
    console.error('S3 업로드 실패', error);
    return false;
  }
  return true;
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
        startCountdown(3)
      }
      else if(!ref_isFaceDetected.value){
        ref_isFaceDetected.value = true
      }
    }
    else{
      ref_isFaceDetected.value = false;
      ref_recognizeText.value = "어디 가셨나요??? 빨리 돌아와~~~!!"
    }
    expressdelta = 0
  }
  detectId = requestAnimationFrame(detect)
}

let start_interval : NodeJS.Timeout;

function startCountdown(count : number){
  ref_countdown.value = count
  start_interval = setInterval(() => {
    if (ref_countdown.value !== null) {
      ref_countdown.value--

      if (ref_countdown.value === 0) {
        clearInterval(start_interval)
        ref_countdown.value = null

           sceneManager.group_finish.position.z = sceneManager.obj_land.position.z - 20
           sceneManager.group_finish.position.y = -4.5
          renderer.render(sceneManager._scene, cameraManager._camera)

          // playerManager._obj_player.position.z = 5;
          //renderer.compile(sceneManager._scene, cameraManager._camera, sceneManager._scene)
          mediaManager.startRecording(50, ref_recordedVideoURL)
          update();  // ⏰ 게임 시작
          console.log("on amount ",renderer.info.memory);
           sceneManager.group_finish.position.z = 100
           sceneManager.group_finish.position.y = 100
          console.log("게임 시작!")
      }
    }
  }, 1000)
}



function updateTime(){
  var typeTime = GameUtils.updateTime(overTime);
  ref_formatTime.value = `${String(typeTime.minute).padStart(2, '0')}:${String(typeTime.second).padStart(2, '0')}`
}



// import { useS3UploadStore } from '@/store/UploadS3';

// const S3UploadStore = useS3UploadStore();

//정상 종료
async function GameOver(){
  overtick++;
  cancelAnimationFrame(updateId);
  if(overtick > overTickFrame){
    mediaManager.stopRecording();
    cancelAnimationFrame(overId);


    mediaManager.dispose();
    renderer.dispose();
    
    await participationStore.createUrl({
      email:temp_myEmail,
      gameTitle:game_name,
      fileName:"emoji_video",
      contentType:"video/webm"
    })

    const s3_url = participationStore.presigned_url?.uploadUrl
    const blob = new Blob(mediaManager.recordedChunks, {type:'video/webm'});

    // await S3UploadStore.uploadVideoToS3(blob, s3_url!);
    // let flag = S3UploadStore.uploadVideoResult;
    // console.log("flag ", flag);

    let flag = await uplodatVideoToS3(blob, s3_url!);
    

    console.log("S3_url",s3_url)

    if(flag == true){
      emit_Result("emit_gameResult", "success")
      emit_Result("emit_s3url", s3_url!);
      // console.log("emit setting :: ", s3_url);
      await participationStore.gameEnd({
        email : temp_myEmail,
        gameTitle :game_name,
        videoUrl : s3_url!,
        thumbnailUrl : "",
        title : "",
        description: "",
      })

      const videoId = participationStore.rewardResponse?.videoId
      console.log(participationStore.rewardResponse)

      try{
        await videoStore.uploadImages({
          videoId : videoId!,
          images : ref_capturedImages.value
        });

        emit_Result("emit_gameResult", "success")
        console.log("sueccess image upload!!")

      }catch(e){
        console.log("error! ", e)
      }
    }    
    else{
      emit_Result("emit_gameResult", "fail")
      console.log("잘 업로드 못 함")
    }


    return;
  }
  overId = requestAnimationFrame(GameOver)
}

</script>

<style scoped>
.webrtc-container {
  position: relative;
  width: 100%;
  aspect-ratio: 3/2;
  max-width:960px;
  margin:0 auto;
  /* width: 600px;
  height: 400px; */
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
  width: 480px;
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
