<!-- [FILEPATH] src/common/modals/GameModal.vue -->
<template>
  <div class="modal">
    <BaseInput class="modal-input" v-model="title" :type="'text'" :placeholder="'제목'"></BaseInput>
    <BaseInput class="modal-input2" v-model="description" :type="'text'" :placeholder="'영상 설명'"></BaseInput>
    <!-- <BaseTextArea class="modal-input2" v-model="description" :placeholder="'영상 설명'"></BaseTextArea> -->
    <div class="file-input-wrapper">
      <span class="file-name">{{ fileName || '썸네일 이미지' }}</span>
      <label class="upload-button">
        업로드
        <input type="file" accept=".png, .jpg" class="file-input-hidden" @change="handleFileChange" />
      </label>
    </div>

    <BaseButton class="base-button" @click="submitVideo">영상 추가</BaseButton>
  </div>
</template>

<script setup lang="ts">
  import BaseInput from '../components/shared/BaseInput.vue'
  import { ref } from 'vue'
  import type { ImagePayload, ParticipateReward } from '@/services/info'
  import { useParticipationStore } from '@/store/Participations'
  import { useVideoStore } from '@/store/Videos'
import BaseButton from '../components/shared/BaseButton.vue'
// import BaseTextArea from '../components/shared/BaseTextArea.vue'


  const props = defineProps<{
    email: string
    gameTitle: string
    videoUrl: string
    imageCrops :ImagePayload[]
  }>()

const emit = defineEmits<{
  (e: 'emit_uploadfinish', value: boolean): void
  (e: 'close'): void
  (e: 'refresh'): void
}>()

  const participationStore = useParticipationStore()
  const videoStore = useVideoStore()

  const fileName = ref<string>('')

  const title = ref('')
  const description = ref('')
  const thumbnailUrl = ref<File | null>(null)


  const handleFileChange = (e: Event) => {
    const target = e.target as HTMLInputElement
    const file = target.files?.[0]
    if (file) {
      fileName.value = file.name
      thumbnailUrl.value = file
    }
  }

  const submitVideo = async () => {
    if (!thumbnailUrl.value) {
      alert('썸네일 이미지를 업로드해주세요')
      return
    }

    const reader = new FileReader()
    reader.onload = async () => {
      const base64Thumbnail = reader.result as string

      const payload: ParticipateReward = {
        email: props.email,
        gameTitle: props.gameTitle,
        videoUrl: props.videoUrl,
        thumbnailUrl: base64Thumbnail,
        title: title.value,
        description: description.value,
      }

      await participationStore.gameEnd(payload)

      const videoId = participationStore.rewardResponse?.videoId
      console.log(participationStore.rewardResponse)

      emit('refresh')
      emit('close')

      videoStore.uploadImages({
        videoId : videoId!,
        images : props.imageCrops
      })
      
      emit("emit_uploadfinish", true);
    }

    reader.readAsDataURL(thumbnailUrl.value)  // File → base64 문자열로 변환
  }
</script>

<style scoped>
  .modal {
    width: 33.5625rem;
    height: 29.6875rem;
    flex-shrink: 0;
    background: #FFF;
    border: 1px solid black;
    padding: 24px 48px;
  }

  .modal-input {
    margin-bottom: 15px;
  }
  
  .modal-input2 {
    margin-bottom: 15px;
    height: 160px;

  }
  
  .drop-input {
    width: 215px;
    height: 65px;
    border: 1px solid #A0A0A0;
    color: #A0A0A0;
    font-family: Inter;
    font-size: 20px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    padding-left: 18px;
    margin-bottom: 20px;
  }

  .drop-input-box {
    display: flex;
    gap: 11px;
  }

  .file-input {
    width: 441px;
    height: 65px;
    border: 1px solid #A0A0A0;
    color: #A0A0A0;
    font-family: Inter;
    font-size: 20px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    padding-left: 18px;
    margin-bottom: 20px;
  }

  .base-button {
    width: 441px;
    height: 73px;
    background: #F5E7DA;
    color: #2E2E2E;
    border: 1px solid #A0A0A0;
    text-align: center;
    font-family: Inter;
    font-size: 20px;
    font-style: normal;
    font-weight: 700;
    line-height: normal;
    cursor: pointer;
  }

  .file-input-wrapper {
    width: 441px;
    height: 65px;
    border: 1px solid #A0A0A0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 18px;
    font-family: Inter;
    font-size: 20px;
    color: #A0A0A0;
    margin-bottom: 20px;
    box-sizing: border-box;
  }

  .file-name {
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: #A0A0A0;
    font-family: Inter;
    font-size: 20px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
  }

  .upload-button {
    background: #F5E7DA;
    border: none;
    padding: 8px 12px;
    cursor: pointer;
    font-weight: bold;
    font-size: 16px;
    color: #333;
    white-space: nowrap;
    border: 1px solid #a0a0a0;
  }

  .file-input-hidden {
    display: none;
  }

</style>