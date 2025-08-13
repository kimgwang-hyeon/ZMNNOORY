<!-- [FILEPATH] src/views/GameDetailView.vue -->
<template>
  <AppHeader></AppHeader>
  <div class="game-wrapper" v-if="game">
    <div class="main">
      <img :src="game.thumbnail" alt="game_thumbnail">
      <div class="main-text">
        <span class="game-title">{{ game.title }}</span>
        <span class="base-text">{{ game.description }}</span>
        <span class="base-text" style="color: #a0a0a0;">플레이어님의 {{ game.requireDataType }}데이터를 수집하게 됩니다</span>
        <span class="base-text" style="font-weight: 600; margin-top: 27px;">게임방법</span>
        <span class="base-text" style="margin-bottom: 27px;">{{ game.explanation }}</span>
        <div class="row-text">
          <span class="base-text" style="font-weight: 600;">난이도</span>
          <span class="base-text" >{{ game.difficulty }}</span>
        </div>
        <div class="row-text">
          <span class="base-text" style="font-weight: 600;">리워드</span>
          <div>
            <span class="base-text" >{{ game.point }}</span>
            <img src="@/assets/currency_symbol.png" alt="point">
          </div>
        </div>
        <button v-if="gameResult === null" class="start-button game-title" @click="gameStart">게임 시작</button>
        <div v-if="gameResult === 'none'" class="status-button game-title">게임 중</div>
        <div v-if="gameResult === 'update'" class="status-button game-title">저장 중</div>
        <button v-if="gameResult === 'success'" @click = "upload" class="start-button game-title">업로드</button>
      </div>
      <div class= "overlay" v-if ="isUpload">
          <div class="overlay-content">
          <video :src="ref_videoURL!" controls autoplay class="preview-video"></video>
          <div class="form-pane">
          <VideoModal
            v-if="accountStore.member_me?.email && videoS3Url && videoObjectKey"
            :email="accountStore.member_me?.email"
            :gameTitle="game.title"
            :videoUrl="videoS3Url!"
            :thumbnail-url="thumbnailS3Url!"
            :video-object-key="videoObjectKey!"
            :thumbnail-object-key="thumbnailObjectKey!"
            :image-crops="imageCrops!"
            :video-blob="ref_videoBlob!"

            @emit_uploadfinish="handleUploadFinish"
            @refresh="handleUploadFinish"
            @close="handleUploadFinish"
          ></VideoModal>
          </div>
          </div>
      </div>

    </div>

    <div class="divider"></div>

    <div v-if="showGame" class="overlay">
          <BaseButton @click-event ="onGameExit" class="exit-btn">
                <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
          </BaseButton>
          <GameComponent
           :is-test="ref_isTest"
          @emit_game-result="handleGameResult"  
          @emit_crop-images="handleCropImage"
          @emit_video="handleVideoURL"
          @emit_videoBlob = "handleVideoBlob"
          v-if="showGame"/>
    </div>
    <div v-if="ref_showResultModal" class="overlay">
      <div class="result-modal">
        <video :src="ref_videoURL!" autoplay loop></video>
        <h1>게임 플레이 영상을 커뮤니티에 업로드 할까요?</h1>
        <div class="button-group">
          <BaseButton class="upload-btn" @click-event="upload">업로드 하기</BaseButton>
          <BaseButton class="download-btn" @click-event="onDownloadVideo">다운로드 하기</BaseButton>
          <BaseButton class="cancel-btn"  @click-event="onResultModalExit">안하기</BaseButton>
        </div>
      </div>
    </div>


  </div>
  <SiteFooter></SiteFooter>
</template>

<script setup lang="ts">
  import AppHeader from '@/common/components/shared/AppHeader.vue';
  import SiteFooter from '@/common/components/shared/SiteFooter.vue';
  import { ref, defineAsyncComponent, computed } from 'vue'
  import { useGameStore } from '@/store/Games';
  import { useAccountStore } from '@/store/Accounts';
  import { onMounted } from 'vue';
  import VideoModal from '@/common/modals/VideoModal.vue';
  import type { ImagePayload, MyMember } from '@/services/info';
  import BaseButton from '@/common/components/shared/BaseButton.vue';
  import { loadGameById } from '@/modules/games/registry';
  import { useParticipationStore } from '@/store/Participations';


  const gamestore = useGameStore()
  const accountStore = useAccountStore()
  const props  = defineProps<{id:number}>();
  const gameId = computed(() => {
    console.log("id : ",props.id);
    return Number(props.id)
  })
  const GameComponent = computed(() => {
    const loader = loadGameById(gameId.value)
    console.log("loader : ",loader)
    return loader ? defineAsyncComponent({loader}) : null
  })

   
  const showGame = ref<boolean>(false)
  const videoS3Url = ref<string | null>(null)
  const thumbnailS3Url = ref<string| null>(null)
  const videoObjectKey = ref<string | null>(null)
  const thumbnailObjectKey = ref<string | null>(null)
  const imageCrops = ref<ImagePayload[]|null>(null)
  const game  = computed(() => {
    return gamestore.game_detail
  })

  const ref_videoURL = ref<string>("");
  const ref_showResultModal = ref<boolean>(false);
  const ref_videoBlob = ref<Blob>();
  const ref_isTest = ref<boolean>(true);
  let member : MyMember |null;

 onMounted(async () => {
    console.log("game id ",gameId)
    await gamestore.getGameDetail(gameId.value)
    console.log("game ",game.value)
    
    if(accountStore.member_me==null)
      member = await accountStore.getMyDetail()
    else
      member = accountStore.member_me;

      ref_isTest.value = member?.optionalConsent!;
      console.log("istTEST ",ref_isTest.value);
  })


  const gameResult = ref<string | null>(null);
  function handleGameResult(result: string) {
    console.log('게임 결과:', result);
      gameResult.value = result;
      if(result == 'fail'){
        showGame.value  = false;
      }
      else if(result==='success'){
          showGame.value  = false;
          ref_showResultModal.value = true;
      }
    // 상태 저장, 처리 가능
  }

  function handleCropImage(result: ImagePayload[]){
    imageCrops.value = result;
  }

  function handleVideoURL(result: string){
    ref_videoURL.value = result;
  }

  function handleVideoBlob(result : Blob){
    ref_videoBlob.value = result;
  }

  const isUpload = ref<boolean|null>(false);

  function gameStart(){
    showGame.value = true;
  }


  const participationStore = useParticipationStore();

  async function upload(){
    console.log("upload!!");
    isUpload.value = true;
    ref_showResultModal.value = false;
    
    await participationStore.createPublicUrl({
      email: member?.email!,
      gameTitle: game.value?.title!
    })

    console.log("public url! ", participationStore.public_presigned_url);
    const publicurl = participationStore.public_presigned_url;

    // S3 업로드용 Presigned URL
    videoS3Url.value = publicurl?.videoUploadUrl!
    thumbnailS3Url.value = publicurl?.thumbnailUploadUrl!
    
    // DB 저장용 Object Key
    videoObjectKey.value = publicurl?.videoObjectKey!
    thumbnailObjectKey.value = publicurl?.thumbnailObjectKey!
  }


  function handleUploadFinish(){
    isUpload.value = false;
  }


  function onResultModalExit(){
    gameResult.value = "fail"
    ref_showResultModal.value = false;
  }

  function onDownloadVideo(){
      const a = document.createElement('a')
      a.href = ref_videoURL.value
      a.download = 'gameplay.webm' // 원하는 파일명
      document.body.appendChild(a)
      a.click()
      a.remove()
  }

  function onGameExit(){
    showGame.value = false;
    gameResult.value = null;
  }



</script>

<style scoped>
  .game-wrapper {
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .main {
    display: flex;
    flex-direction: row;
    margin-top: 62px;
  }
  
  .main img {
    width: 780px;
    height: 560px;
  }

  .main-text {
    width: 290px;
    height: 440px;
    display: flex;
    flex-direction: column;
    align-items: center;
    margin: auto 0 auto 115px;
    gap: 18px;
  }

  .game-title {
    color: #2E2E2E;
    text-align: center;
    font-family: Inter;
    font-size: 20px;
    font-style: normal;
    font-weight: 600;
    line-height: normal;
  }

  .base-text {
    color: #2E2E2E;
    text-align: center;
    font-family: Inter;
    font-size: 15px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
  }

  .row-text {
    width: 133px;
    display: flex;
    justify-content: space-between;
  }

  .row-text img {
    width: 15px;
    height: 15px;
  }

  .start-button {
    width: 150px;
    height: 60px;
    border-radius: 10px;
    background: #F5E7DA;
    margin-top: 25px;
    border: none;
    cursor: pointer;
  }

  .start-button:hover {
    background-color: #DEC9B6;
  }

  .status-button {
    width: 150px;
    height: 60px;
    border-radius: 10px;
    background: #F5E7DA;
    margin-top: 25px;
    border: none;
  }

  .divider {
    width: 1059px;
    height: 1px;
    background: #A0A0A0;
    margin: 67px 0;
  }

  .loader {
    width: 50px;
    padding: 8px;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #25b09b;
    --_m: 
      conic-gradient(#0000 10%,#000),
      linear-gradient(#000 0 0) content-box;
    -webkit-mask: var(--_m);
            mask: var(--_m);
    -webkit-mask-composite: source-out;
            mask-composite: subtract;
    animation: l3 1s infinite linear;
  }

  @keyframes l3 {
    to {
      transform: rotate(1turn);
    }
  }

  /* GameDetailView.vue 내부에 추가 */
.overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}
.input-wrapper {
  display: flex; /* 혹은 생략 가능 */
  flex-direction: column;
  align-items: center;
}


/* 동그란 버튼 기본 */
:deep(.exit-btn) {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 44px;
  height: 44px;
  border-radius: 9999px;
  /* 유리같은 배경 + 살짝 그라데이션 */
  background: radial-gradient(120% 120% at 30% 30%, rgba(255,255,255,0.98), rgba(240,240,240,0.9));
  color: #222;                 /* 아이콘 색 */
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow:
    0 10px 25px rgba(0,0,0,0.25),
    inset 0 0 0 1px rgba(255,255,255,0.6);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  cursor: pointer;
  transition:
    transform 140ms ease,
    box-shadow 140ms ease,
    background-color 140ms ease,
    opacity 140ms ease;
}

/* 호버: 살짝 커지고, 바깥 링 강조 */
:deep(.exit-btn:hover) {
  transform: translateY(-1px) scale(1.05);
  box-shadow:
    0 12px 30px rgba(0,0,0,0.28),
    0 0 0 6px rgba(255,64,129,0.16),   /* 핑크 하이라이트 링 */
    inset 0 0 0 1px rgba(255,255,255,0.7);
}

/* 눌렀을 때: 살짝 눌리는 듯, 배경 어둡게 */
:deep(.exit-btn:active) {
  transform: translateY(0) scale(0.96);
  background: radial-gradient(120% 120% at 30% 30%, rgba(245,245,245,0.95), rgba(230,230,230,0.9));
  box-shadow:
    0 8px 18px rgba(0,0,0,0.22),
    0 0 0 2px rgba(255,64,129,0.28),
    inset 0 0 0 1px rgba(255,255,255,0.6);
}

/* 키보드 포커스: 명확한 링 */
:deep(.exit-btn:focus-visible) {
  outline: none;
  box-shadow:
    0 10px 25px rgba(0,0,0,0.25),
    0 0 0 3px rgba(255,255,255,0.9),
    0 0 0 6px rgba(255,64,129,0.5);
}

/* 클릭 웨이브 효과 (after로 얇은 링이 퍼짐) */
:deep(.exit-btn)::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  box-shadow: 0 0 0 0 rgba(255,64,129,0.0);
  pointer-events: none;
  transition: box-shadow 280ms ease;
}
:deep(.exit-btn:active)::after {
  box-shadow: 0 0 0 10px rgba(255,64,129,0.22);
}

/* 모션 최소화 환경 배려 */
@media (prefers-reduced-motion: reduce) {
  :deep(.exit-btn),
  :deep(.exit-btn:hover),
  :deep(.exit-btn:active),
  :deep(.exit-btn::after) {
    transition: none;
  }
}


.result-modal {
  background: white;
  border-radius: 12px;
  padding: 20px;
  width: 650px;
  max-width: 90%;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.25);
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.result-modal video {
  width: 100%;
  border-radius: 8px;
}

.result-modal h1 {
  font-size: 1.2rem;
  margin: 0;
}

.button-group {
  display: flex;
  gap: 25px;
  justify-content: center;
}

.upload-btn {
  flex: 1;
}

.cancel-btn {
  flex: 1;
}

.download-btn {
  flex: 1;
}

a{
  text-decoration: none;
  color: inherit;
  cursor: pointer
}



/* 콘텐츠 래퍼: 좌 영상 / 우 폼 그리드 */
.overlay-content {
  width: min(1100px, 96vw);
  max-height: 88vh;
  display: flex;
  grid-template-columns: 1.35fr 1fr; /* 영상 쪽을 살짝 더 넓게 */
  gap: 24px;
  
}

/* 프리뷰 영역 */
.preview-video {
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #000;                /* 로딩 전 검은 바탕 */
  border-radius: 12px;
  box-shadow: 0 10px 24px rgba(0,0,0,0.25);
}


/* 프리뷰 영역 */

.preview-video {
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #000;                /* 로딩 전 검은 바탕 */
  border-radius: 12px;
  box-shadow: 0 10px 24px rgba(0,0,0,0.25);
}

/* 폼 패널: 스크롤 가능 + 여백 */
.form-pane {
  background: #fff;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 10px 24px rgba(0,0,0,0.12);
  max-height: 88vh;
}

.video-modal:deep(.modal-input) {
  height: 46px;                    /* 입력칸 높이 */
  font-size: 15px;
}


/* 작은 화면: 한 열로 쌓기 */
@media (max-width: 900px) {
  .overlay-content {
    grid-template-columns: 1fr;
    gap: 16px;
    max-height: 92vh;
  }
  .form-pane { max-height: none; }
}
</style>