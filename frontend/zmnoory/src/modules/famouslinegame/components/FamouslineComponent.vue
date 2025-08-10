<template>
  <div class="webrtc-container">
    <!-- 오버레이 UI 영역 -->
    <div class="ui-overlay">
      <div class="top-bar">
        <span class="info-text">🎬 명대사 따라하기</span>
        <span class="timer">{{ formattedTime }}</span>
      </div>
      <div class="button-bar">
        <button @click="onStart">게임 시작</button>
        <!-- <button @click="onStop">중지</button> -->
      </div>
    </div>

    <!-- WebRTC 비디오 -->
    <video ref="ref_video" autoplay playsinline muted class="webrtc-video"></video>
    <!-- 렌더링 캔버스 -->
    <canvas ref="ref_maincanvas" class="overlay-canvas"></canvas>

      <!-- 원본 대사 영상 오버레이 -->
    <div v-if="ref_isShowClip" class="refclip-overlay">
      <video
        ref="ref_refClip"
        :src="Info_VideoClips[0].src"
        class="refclip-video"
        playsinline
        controls
      ></video>
    </div>

    <!-- (선택) 따라하기 카운트다운 표시 -->
    <div v-if="ref_countdown" class="countdown-overlay">
      {{ ref_countdown }}
    </div>


    <video v-if="ref_recordedVideoURL" :src="ref_recordedVideoURL" class="recorded-preview" controls autoplay loop></video>
  </div>

</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { MediaUtils } from '../class/MediaUtils'
import { nextTick } from 'process'
import type { VideoClipInfo } from '../types/FamouslineTypes'

//ref 객체들
const ref_video = ref<HTMLVideoElement | null>(null)
const ref_maincanvas = ref<HTMLCanvasElement | null>(null)
const ref_recordedVideoURL = ref<string | null>(null)
const ref_recordVideoBlob = ref<Blob | null>(null)
const ref_refClip = ref<HTMLVideoElement | null>(null)
const ref_isShowClip = ref<boolean>(false)
const ref_countdown = ref<number | null>(0)

const Info_VideoClips : VideoClipInfo[] = [
  {
      src: '/clips/clip_takeEverything.mp4',
      line: '꼭 그렇게 다 가져가야만 속이 후련했냐!'
  }
]



const formattedTime = ref('00:00')

let stream : MediaStream | null = null;
let mediaRecorder : MediaRecorder | null = null;



onMounted(async () => {
  try {
    stream = await MediaUtils.getUserMediastream({
      video: true,
      audio: true, // 이후 음성 녹음용
    }, ref_video.value);

    console.log('📷 사용자 카메라 활성화 완료');
  } catch (err) {
    console.error('❌ 카메라 접근 실패:', err);
    alert('카메라 또는 마이크 권한이 필요합니다.');
  }
});



async function onStart(){
    ref_isShowClip.value = true;

    await nextTick(()=>{
      console.log("기다렸어")
    });

    //Clip재생
    await MediaUtils.playVideoStream(ref_refClip.value, false);
    MediaUtils.stopVideoStream(ref_refClip, () => {
      console.log("클립 재생 중지");
      ref_isShowClip.value = false;
      startCountdown();
    });

    console.log("녹화 시작")
}



function startCountdown(second : number = 3){
  ref_countdown.value = second;
    console.log("카운트다운 시작:", ref_countdown.value);
  const interval = setInterval(() => {
    // console.log("카운트다운:", ref_countdown.value);
    ref_countdown.value! -=1;
    if(ref_countdown.value! <= 0){
      clearInterval(interval);
      RecordingPlayerLine();
    }
  }, 1000);

}


function RecordingPlayerLine(){
  console.log("녹화 시작")
   mediaRecorder = MediaUtils.startRecord(stream!, ref_recordVideoBlob);


  let time= 10;
  const interval = setInterval(async () => {
    formattedTime.value = "00:" + String(time).padStart(2, "0");
    time--;

    if (time < 0 && mediaRecorder && mediaRecorder.state !== "inactive") {
      await MediaUtils.finishRecord(mediaRecorder!);
      MediaUtils.connectBase64URL(ref_recordedVideoURL, ref_recordVideoBlob);
      clearInterval(interval);
      console.log(" 녹화 종료");
    }

  },1000);
}



onBeforeUnmount(() => {
  MediaUtils.disposeStream(ref_video.value?.srcObject as MediaStream);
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

.recorded-preview {
  position: absolute;
  right: 12px;
  bottom: 12px;
  width: 320px;           /* 필요 시 크기 조절 */
  aspect-ratio: 16 / 9;
  background: #000;
  border: 1px solid rgba(255,255,255,0.3);
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.35);
  z-index: 3;             /* .ui-overlay(2)와 캔버스보다 위 */
  pointer-events: auto;   /* 컨트롤 클릭 가능 */
}


.countdown-overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: clamp(48px, 8vw, 120px);
  font-weight: 800;
  color: #fff;
  text-shadow: 0 6px 24px rgba(0,0,0,0.45);
  z-index: 3;
  pointer-events: none;
}

/* 참조 영상 오버레이 */
.refclip-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0,0,0,0.75);
  display: grid;
  place-items: center;
  z-index: 4;
}

.refclip-video {
  width: min(90vw, 960px);
  aspect-ratio: 16 / 9;
  background: #000;
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(0,0,0,0.5);
}


</style>
