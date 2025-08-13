<template>
  <div class="webrtc-container">
    <!-- 오버레이 UI 영역 -->
    <div class="ui-overlay">
      <div class="top-bar">
        <span class="info-text">🎬 명대사 따라하기</span>
        <span class="timer">{{ ref_formattedTime }}</span>
      </div>
      <div class="button-bar">
        <button v-if="ref_isGameStart" @click="onStart">게임 시작</button>
        <button v-if="ref_isStopRecord" @click="onStop">중지</button> 
      </div>
      
      <!-- 음량 레벨바 컨테이너 -->
      <div v-if ="ref_isVolumebar" class="bars-container">
        <div
          v-for="(bar, i) in bars"
          :key="i"
          class="bar"
          :style="{ height: bar + '%' }"
        ></div>
      </div>

      <div v-if="ref_isVolumebar"  class="level-meter">
        <div class="level-fill" :style="{ width: (levelPct * 100).toFixed(0) + '%' }"></div>
      </div>
      <div class="speaking-indicator" :class="{ on: isSpeaking }">
        {{ isSpeaking ? '🎤 Speaking' : '…' }}
      </div>

    <div v-show="ref_isVolumebar">
      <img
        v-show="!ref_isSpeaking"
        src="/anim/popcat_pause.png"
        class="talk-gif"
      />
      <img
        v-show="ref_isSpeaking"
        :src="ref_gifSrc"
        class="talk-gif"
      />
    </div>
    </div>

    
    <!-- WebRTC 비디오 -->
    <video ref="ref_video" autoplay playsinline muted class="webrtc-video"></video>
    <!-- 렌더링 캔버스 -->
    <canvas ref="ref_maincanvas" class="overlay-canvas"></canvas>

    <!-- 참조 영상 오버레이 내부 아무 곳 -->
    <canvas ref="ref_refWave" class="ref-wave"></canvas>


      <!-- 원본 대사 영상 오버레이 -->
    <div v-if="ref_isShowClip" class="refclip-overlay">
      <img
        src = "/clips/thumbnail_takeEverything.png"
        class = "refclip-video"
        ></img>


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
import { ref, onMounted, onBeforeUnmount, nextTick  } from 'vue'
import { MediaUtils } from './class/MediaUtils'
import type { VideoClipInfo } from './types/FamouslineTypes'
// import type { ImagePayload } from '@/services/info';

//emit 객체들
// const emit_Result = defineEmits<{
//   (e:'emit_gameResult' , value : string) : void
//   (e:'emit_s3url', value:string) : void
//   (e:'emit_cropImages', value:ImagePayload[]):void
//   (e:'emit_video', value:string):void
// }>()


//ref 객체들
const ref_video = ref<HTMLVideoElement | null>(null)
const ref_maincanvas = ref<HTMLCanvasElement | null>(null)
const ref_recordedVideoURL = ref<string | null>(null)
const ref_recordVideoBlob = ref<Blob | null>(null)
const ref_refClip = ref<HTMLVideoElement | null>(null)
const ref_isShowClip = ref<boolean>(false)
const ref_countdown = ref<number | null>(0)

/**
 * 게임 중 음량바를 표시할 지 여부
 */
const ref_isVolumebar = ref<boolean>(false) 

/**
 * 게임 중 녹음을 중단할지에 대한 여부
 */
const ref_isStopRecord = ref<boolean>(false)

/** 
게임 시작 여부를 판단하는 변수
*/
const ref_isGameStart = ref<boolean>(true)

const Info_VideoClips : VideoClipInfo[] = [
  {
      src: '/clips/clip_takeEverything.mp4',
      line: '꼭 그렇게 다 가져가야만 속이 후련했냐!'
  }
]


const gifBase = '/anim/popcat.gif'
const ref_formattedTime = ref('00:00')
const ref_gifSrc = ref(gifBase)
const ref_isSpeaking = ref(false);
let stream : MediaStream | null = null;
let mediaRecorder : MediaRecorder | null = null;

// watch(ref_isSpeaking, (on) => {
//   if (on) {
//     // 재시작 강제: 캐시 무시를 위해 쿼리 변경
//    ref_gifSrc.value = `${gifBase}?t=${Date.now()}`
//   }
//   // off면 v-if로 정지 이미지가 보여짐
// })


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
    ref_isGameStart.value = false;
    await nextTick();

    //Clip재생

    await startReferenceWave();
    await MediaUtils.playVideoStream(ref_refClip.value, false);
    MediaUtils.stopVideoStream(ref_refClip, () => {
      console.log("클립 재생 중지");
      ref_isShowClip.value = false;
      //stopReferenceWave();
      startCountdown();
      
    });

    console.log("녹화 시작")
}

async function onStop(){
  if (RecordInterval) {
    clearInterval(RecordInterval);
    RecordInterval = null;
  }
  stopBarsMeter();
  await MediaUtils.finishRecord(mediaRecorder!);
  MediaUtils.connectBase64URL(ref_recordedVideoURL, ref_recordVideoBlob);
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


// 레벨/말하기 상태
const levelPct = ref(0)     // 0.0 ~ 1.0
const isSpeaking = ref(false)
const bars = ref<number[]>(Array(10).fill(10)) // 초기 높이 10%

let audioCtx: AudioContext | null = null
let analyser: AnalyserNode | null = null
let sourceNode: MediaStreamAudioSourceNode | null = null
let rafId: number | null = null

// Hysteresis 기반 VAD(말하기 감지) 파라미터
const THRESHOLD_ON  = 4  // 말하기 시작 임계치 (정규화)
// const THRESHOLD_ON  = 0.15  // 말하기 시작 임계치 (정규화)
// const THRESHOLD_OFF = 0.08  // 말하기 종료 임계치 (정규화)
// const ON_HOLD_MS    = 100   // 시작 확정까지 최소 지속시간
// const OFF_HOLD_MS   = 300   // 종료 확정까지 최소 지속시간
// let aboveSince = 0
// let belowSince = 0


// 버튼 클릭 시(=사용자 제스처) 오디오 컨텍스트 resume 필요
async function ensureAudioCtx() {
  if (!audioCtx) {
    audioCtx = new AudioContext()
  }
  if (audioCtx.state === 'suspended') {
    try { await audioCtx.resume() } catch {}
  }
}

const ref_refWave  = ref<HTMLCanvasElement|null>(null)

let ac: AudioContext | null = null
let src: MediaElementAudioSourceNode | null = null
let an: AnalyserNode | null = null
let rafId2: number | null = null

async function startReferenceWave() {
  await nextTick()        
  const clip = ref_refClip.value
  const cvs  = ref_refWave.value
  if (!clip || !cvs) { console.warn('clip/canvas 없음'); return }

  if (!ac) ac = new AudioContext()
  if (ac.state === 'suspended') await ac.resume()

  if (!src) src = ac.createMediaElementSource(clip)
  an = ac.createAnalyser()
  an.fftSize = 2048                 // 시간해상도↑
  an.smoothingTimeConstant = 0.7

  // 비디오 자체 소리는 음소거하고, 오디오컨텍스트로 재생(중복 방지)
  // clip.muted = true
  clip.volume = 1
  src.connect(an)
  src.connect(ac.destination)

  const dpr = window.devicePixelRatio || 1
  const W = (cvs.clientWidth  || 600) * dpr
  const H = (cvs.clientHeight || 96)  * dpr
  cvs.width = W; cvs.height = H
  const g = cvs.getContext('2d')!

  const midY = Math.floor(H/2)
  const td = new Uint8Array(an.fftSize) // time-domain

  // 색상(분홍 채우기 + 바닥 쪽 붉은 경계 느낌)
  const fillGrad = g.createLinearGradient(0, 0, 0, H)
  fillGrad.addColorStop(0.00, '#ff33cc')
  fillGrad.addColorStop(0.60, '#ff00aa')
  fillGrad.addColorStop(1.00, '#7a005a')

  const edgeColor = '#ff2747' // 아래쪽 얇은 붉은 라인 느낌

  // 칼럼(세로줄) 폭과 스크롤 속도
  const COL = Math.max(1, Math.round(2*dpr)) // 세로 2px 정도
  const SPEED = COL                           // 프레임당 오른쪽에 1칼럼 추가

  const draw = () => {
    if (!an) return
    an.getByteTimeDomainData(td)

    // 기존 그림을 왼쪽으로 스크롤
    const snap = g.getImageData(SPEED, 0, W - SPEED, H)
    g.putImageData(snap, 0, 0)
    // 오른쪽 칼럼 영역만 지우기
    g.clearRect(W - SPEED, 0, SPEED, H)

    // 이 칼럼에서 파형 세로 높이(최솟값/최댓값) 계산
    // (= 여러 샘플을 한 칼럼으로 downsample)
    const samplesPerCol = Math.floor(td.length / 64) || 1
    let minV =  1, maxV = -1
    for (let i=0; i<samplesPerCol; i++) {
      const v = (td[i] - 128) / 128 // -1..1
      if (v < minV) minV = v
      if (v > maxV) maxV = v
    }
    // 진폭을 캔버스 높이로 매핑(살짝 과장)
    const amp = (Math.max(Math.abs(minV), Math.abs(maxV)) * 0.9)
    const h   = Math.max(2*dpr, amp * (H/2))

    // 분홍 채우기(위/아래 대칭으로 꽉 채운 파형)
    g.fillStyle = fillGrad
    g.fillRect(W - COL, midY - h, COL, h*2)

    // 아래쪽 가장자리 붉은 얇은 라인(원하시면 주석 해제)
    g.fillStyle = edgeColor
    g.fillRect(W - COL, midY + h - Math.max(1, Math.round(1*dpr)), COL, Math.max(1, Math.round(1*dpr)))

    rafId2 = requestAnimationFrame(draw)
  }
  draw()
}

function stopReferenceWave() {
  if (rafId2) cancelAnimationFrame(rafId2), rafId2=null
  try { src && src.disconnect() } catch {}
  try { an  && an.disconnect() } catch {}
  an = null
  // ac는 다른 분석에 재사용 가능. 필요하면 ac?.close()
}


async function startBarsMeter(stream: MediaStream) {
  ref_isVolumebar.value =true;
  sourceNode = audioCtx!.createMediaStreamSource(stream)
  analyser = audioCtx!.createAnalyser()
  analyser.fftSize = 256
  sourceNode.connect(analyser)

  const bufferLength = analyser.frequencyBinCount
  const dataArray = new Uint8Array(bufferLength)

  const draw = () => {
    if (!analyser) return

    analyser.getByteFrequencyData(dataArray)

    // 전체 주파수대역을 막대 개수로 분할
    const chunkSize = Math.floor(bufferLength / bars.value.length)
    bars.value = bars.value.map((_, idx) => {
      const start = idx * chunkSize
      const end = start + chunkSize
      const slice = dataArray.slice(start, end)
      const avg = slice.reduce((a, b) => a + b, 0) / slice.length
      return Math.min(100, (avg / 255) * 100) // % 값
    })

    analyser.smoothingTimeConstant = 0.8
    analyser.fftSize = 2048
    const timeData = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(timeData);
    let sum = 0
    for (let i = 0; i < timeData.length; i++) {
      const v = (timeData[i] - 128) / 128     // -1 ~ +1 로 정규화
      sum += v * v
    }
    const rms = Math.sqrt(sum / timeData.length) // 0~1
    const levelPct = Math.min(1, rms * 1.4)      // 보기 좋게 스케일 조정
    const level100 = Math.round(levelPct * 100)  // 0~100 범위 정수

    if(level100 >= THRESHOLD_ON){
      console.log("speak!", level100);
      ref_isSpeaking.value = true;
    }
    else{
      ref_isSpeaking.value =false
    }
    rafId = requestAnimationFrame(draw)
  }
  
  draw()
}

function stopBarsMeter() {
  if (rafId) cancelAnimationFrame(rafId)
  try { sourceNode?.disconnect() } catch {}
  try { analyser?.disconnect() } catch {}
  sourceNode = null
  analyser = null
  audioCtx?.close()
  audioCtx = null
  ref_isVolumebar.value = false
}

let RecordInterval : NodeJS.Timeout | null = null

async function RecordingPlayerLine(){
  console.log("녹화 시작")
  mediaRecorder = MediaUtils.startRecord(stream!, ref_recordVideoBlob);
  ref_isStopRecord.value = true;
  let time= 10;
  
  await ensureAudioCtx();
  await startBarsMeter(stream!);

  RecordInterval = setInterval(async () => {
    ref_formattedTime.value = "00:" + String(time).padStart(2, "0");
    time--;

    if (time < 0 && mediaRecorder && mediaRecorder.state !== "inactive") {
      // stopLevelMeter()
      stopBarsMeter();
      await MediaUtils.finishRecord(mediaRecorder!);
      MediaUtils.connectBase64URL(ref_recordedVideoURL, ref_recordVideoBlob);
      clearInterval(RecordInterval!);
      console.log(" 녹화 종료");
    }

  },1000);
}



onBeforeUnmount(() => {
  MediaUtils.disposeStream(ref_video.value?.srcObject as MediaStream);
  stopReferenceWave();
  console.log('🎥 스트림 정리 완료');
});

</script>

<style scoped>
.webrtc-container {
  position: relative;
  width: 100%;
  aspect-ratio: 3/2;
  max-width:960px;
  margin:0 auto;
  overflow: hidden;
  border-radius: 8px;
  box-shadow: 0 0 20px rgba(0, 0, 0, 0.2);
    background-color: black;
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

.bars-container {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 40px; /* 막대 최대 높이 */
  width: 120px;
}
.bar {
  flex: 1;
  background: linear-gradient(to top, #4ade80, #facc15, #f87171);
  transition: height 0.08s ease-out;
}

.ref-wave{
  position:absolute;
  left:16px; right:16px; bottom:16px;
  height:96px;
  background:#000;
  border-radius:8px;
  z-index: 3;          /* <- 추가 */
  pointer-events: none;/* UI 클릭 방해 방지(선택) */
}



</style>
