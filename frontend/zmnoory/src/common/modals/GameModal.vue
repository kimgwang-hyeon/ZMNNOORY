<!-- [FILEPATH] src/common/modals/GameModal.vue -->
<template>
  <div class="modal">
    <BaseInput
      class="modal-input"
      v-model="title"
      :type="'text'"
      :placeholder="'게임 제목'"
    ></BaseInput>

    <div class="drop-input-box">
      <!-- 난이도 드롭다운 -->
      <select
        class="drop-input"
        :class="{ placeholder: !difficulty }"
        v-model="difficulty"
        aria-label="난이도 선택"
      >
        <option disabled value="">난이도 선택</option>
        <option :value="Difficulty.EASY">쉬움</option>
        <option :value="Difficulty.MEDIUM">보통</option>
        <option :value="Difficulty.HARD">어려움</option>
        <option :value="Difficulty.VERY_HARD">매우 어려움</option>
      </select>

      <!-- 데이터 타입 입력 -->
      <input
        class="drop-input"
        v-model="requireDataType"
        type="text"
        placeholder="데이터"
      />
    </div>

    <BaseInput
      class="modal-input"
      v-model="point"
      :type="'text'"
      :placeholder="'획득 포인트'"
    ></BaseInput>
    <BaseInput
      class="modal-input"
      v-model="desc"
      :type="'text'"
      :placeholder="'게임 설명'"
    ></BaseInput>
    <BaseInput
      class="modal-input"
      v-model="explain"
      :type="'text'"
      :placeholder="'플레이 방법'"
    ></BaseInput>

    <!-- 파일 업로드 -->
    <div class="file-input-wrapper">
      <span class="file-name">{{ fileName || '썸네일 이미지' }}</span>
      <label class="upload-button">
        업로드
        <input
          type="file"
          accept=".png, .jpg"
          class="file-input-hidden"
          @change="handleFileChange"
        />
      </label>
    </div>

    <button class="base-button" @click="submitGame">게임 추가</button>
  </div>
</template>

<script setup lang="ts">
  import BaseInput from '../components/shared/BaseInput.vue'
  import { ref } from 'vue'
  import type { GameRegisterPayload } from '@/services/info'
  import { useGameStore } from '@/store/Games'

  const emit = defineEmits<{
    (e: 'close'): void
    (e: 'success'): void
  }>()

  const gameStore = useGameStore()

  const fileName = ref<string>('')

  const Difficulty = {
    EASY: 'EASY',
    MEDIUM: 'MEDIUM',
    HARD: 'HARD',
    VERY_HARD: 'VERY_HARD',
  } as const
  type DifficultyValue = typeof Difficulty[keyof typeof Difficulty]

  const title = ref('')
  const desc = ref('')
  const explain = ref('')
  const difficulty = ref<DifficultyValue | ''>('')
  const point = ref('')
  const thumbnail = ref<File | null>(null)
  const requireDataType = ref('')

  const handleFileChange = (e: Event) => {
    const target = e.target as HTMLInputElement
    const file = target.files?.[0]
    if (file) {
      fileName.value = file.name
      thumbnail.value = file
    }
  }

  const submitGame = async () => {
    if (!thumbnail.value) {
      alert('썸네일 이미지를 업로드해주세요')
      return
    }

    const reader = new FileReader()
    reader.onload = async () => {
      const base64Thumbnail = reader.result as string

      const payload: GameRegisterPayload = {
        title: title.value,
        description: desc.value,
        explanation: explain.value, // 오탈자 수정
        difficulty: difficulty.value,
        point: Number(point.value) ?? 0,
        thumbnail: base64Thumbnail,
        requiredDataType: requireDataType.value,
      }

      try {
        await gameStore.gameRegister(payload)
        emit('success')   // ✅ 부모에 성공 알림
        emit('close')     // ✅ 모달 닫기
      } catch (err) {
        console.error(err)
        alert('등록 중 오류가 발생했습니다.')
      }
    }

    reader.readAsDataURL(thumbnail.value)
  }
</script>

<style scoped>
  .modal {
    width: 31.25rem;
    height: 39.4375rem;
    flex-shrink: 0;
    background: #FFF;
    border: 1px solid black;
    display: flex;               /* flex 컨테이너 활성화 */
    flex-direction: column;      /* 세로로 요소 배치 */
    justify-content: center;     /* 세로 중앙 정렬 */
    align-items: center;         /* 가로 중앙 정렬 */

    /* padding을 auto로 쓰지 말고 필요 시 고정값 사용 */
    padding: 24px;
    box-sizing: border-box;
  }

  .modal-input {
    margin-bottom: 20px;
    color: #2E2E2E;
  }

  /* 공통 인풋 스타일 (BaseInput, select, 일반 input 모두 적용) */
  .modal-input input,
  .drop-input {
    width: 100%;
    height: 65px;
    border: 1px solid #A0A0A0;
    font-family: Inter;
    font-size: 20px;
    font-weight: 400;
    line-height: normal;
    padding: 0 18px;
    margin-bottom: 20px;
    color: #2E2E2E;
    background-color: #FFF;
    box-sizing: border-box;
  }

  /* placeholder 색상 통일 */
  .modal-input input::placeholder,
  .drop-input::placeholder {
    color: #A0A0A0;
  }

  /* select 전용 스타일 */
  select.drop-input {
    -webkit-appearance: none;
    -moz-appearance: none;
    appearance: none;
    padding: 0 40px 0 18px; /* 우측 화살표 공간 */
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='14' height='9' viewBox='0 0 14 9' fill='none'><path d='M1 1.5L7 7.5L13 1.5' stroke='%23666' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>");
    background-repeat: no-repeat;
    background-position: right 14px center;
    cursor: pointer;
  }

  /* IE 구버전 화살표 제거 */
  select.drop-input::-ms-expand {
    display: none;
  }

  /* 옵션 색상 */
  select.drop-input option {
    color: #2E2E2E;
  }
  select.drop-input option[disabled] {
    color: #A0A0A0;
  }

  /* 선택 전(placeholder 상태) */
  select.drop-input.placeholder {
    color: #A0A0A0;
  }

  /* 포커스 스타일 */
  .modal-input input:focus,
  .drop-input:focus {
    outline: none;
    box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.06);
  }

  .drop-input-box {
    display: flex;
    width: 441px;
    gap: 11px;
  }

  .file-input {
    width: 441px;
    height: 65px;
    border: 1px solid #A0A0A0;
    color: #A0A0A0;
    font-family: Inter;
    font-size: 20px;
    font-weight: 400;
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
    font-weight: 700;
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
