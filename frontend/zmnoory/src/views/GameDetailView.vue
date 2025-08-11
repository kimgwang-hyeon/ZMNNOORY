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
        <button v-if="gameResult === null" class="start-button game-title" @click="showGame = true">게임 시작</button>
        <div v-if="gameResult === 'none'" class="status-button game-title">게임 중</div>
        <div v-if="gameResult === 'update'" class="status-button game-title">저장 중</div>
        <button v-if="gameResult === 'success'" @click = "upload" class="start-button game-title">업로드</button>
      </div>

      <div class= "overlay" v-if ="isUpload">
         <VideoModal
           v-if="accountStore.member_me?.email && s3Url"
          :email="accountStore.member_me?.email"
          :gameTitle="game.title"
          :videoUrl="s3Url"
          :image-crops="imageCrops!"

          @emit_uploadfinish="handleUploadFinish"
          @refresh="handleUploadFinish"
          @close="handleUploadFinish"
         ></VideoModal>
      </div>

    </div>

  
    <div class="divider"></div>

    <div v-if="showGame" class="overlay">
       <WEBRTCVideo3D @emit_game-result="handleGameResult"  @emit_s3url="handleS3Result"
       @emit_crop-images="handleCropImage"
       v-if="showGame"/>
    </div>

  </div>
  <SiteFooter></SiteFooter>
</template>

<script setup lang="ts">
  import AppHeader from '@/common/components/shared/AppHeader.vue';
  import SiteFooter from '@/common/components/shared/SiteFooter.vue';
  import { ref, defineAsyncComponent, computed } from 'vue'
  import { useRoute } from 'vue-router'
  import { useGameStore } from '@/store/Games';
  import { useAccountStore } from '@/store/Accounts';
  import { onMounted } from 'vue';
  import VideoModal from '@/common/modals/VideoModal.vue';
  import type { ImagePayload } from '@/services/info';

  const gamestore = useGameStore()
  const accountStore = useAccountStore()
  // 비동기 컴포넌트 로딩
  const WEBRTCVideo3D = defineAsyncComponent(() =>
    import('@/modules/emojigame/components/WEBRTCVideo3D.vue')
  )

  const route = useRoute()
  const gameId = Number(route.params.id)
  const showGame = ref<boolean>(false)
  const s3Url = ref<string | null>(null)
  const imageCrops = ref<ImagePayload[]|null>(null)
  const game  = computed(() => {
    return gamestore.game_detail
  })
  
 onMounted(async () => {
    console.log("game id ",gameId)
    await gamestore.getGameDetail(gameId)
    console.log("game ",game.value)

    await accountStore.getMyDetail()
  })


  const gameResult = ref<string | null>(null);
  function handleGameResult(result: string) {
    console.log('게임 결과:', result);
      gameResult.value = result;
      if(result == 'success' || result == 'fail')
        showGame.value  = false;
    // 상태 저장, 처리 가능
  }

  function handleS3Result(result:string){
    // console.log("s3 link!!!!!!!!!!!!! ", result);
    s3Url.value = result
  }

  function handleCropImage(result: ImagePayload[]){
    imageCrops.value = result;
  }

  const isUpload = ref<boolean|null>(false);
  function upload(){
    console.log("upload!!");
    isUpload.value = true;
  }


  function handleUploadFinish(){
    isUpload.value = false;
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

</style>