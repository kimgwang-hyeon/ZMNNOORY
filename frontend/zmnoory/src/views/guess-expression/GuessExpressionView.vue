<template>
  <div class="background">
    <div v-if="stage === 'preGame'">
      <div class="center-card">
        <div class="card card-center-content">
          <h2>방 참가</h2>
          <form @submit.prevent="handleSubmit" class="room-form">
            <div class="form-group">
              <label for="roomCode">방 코드</label>
              <input
                id="roomCode"
                type="text"
                v-model="roomCode"
                placeholder="방 코드를 입력하세요"
              />
            </div>
            <div class="form-group">
              <label for="nickname">닉네임</label>
              <input
                id="nickname"
                type="text"
                v-model="nickname"
                placeholder="닉네임을 입력하세요"
              />
            </div>
            <button type="submit" class="enter-button">입장하기</button>
          </form>
        </div>
      </div>
    </div>
    <div v-if="stage === 'Game'" class="game-container">
      <div class="game-header">
        <div class="player-list-card">
          <h3 class="player-list-title">플레이어</h3>
          <div class="player-list">
            <div
              class="player-list-item"
              v-for="player in playerList"
              :key="player.id"
            >
              <div class="player-info">
                <div class="player-avatar">
                  {{ player.name.charAt(0) }}
                </div>
                <div class="player-name">{{ player.name }}</div>
                <div class="player-score">{{ player.score }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="room-code-card">
          <h3 class="room-code-title">방 코드</h3>
          <div class="room-code-content">
            <div class="room-code-display">
              <span class="room-code-value" v-if="showRoomCode">{{
                currentRoomCode
              }}</span>
              <span class="room-code-hidden" v-else>••••••</span>
            </div>
            <button class="toggle-button" @click="toggleRoomCodeVisibility">
              <span v-if="showRoomCode">👁️</span>
              <span v-else>🙈</span>
            </button>
          </div>
        </div>
      </div>
      <div class="game-content">
        <!-- 메인 호스트 화면 -->
        <div class="main-screen-area">
          <div class="host-screen">
            <div class="host-video-placeholder">
              <div class="host-label">호스트 화면</div>
            </div>
          </div>

          <!-- 이모지 미션 카드 -->
          <div class="emoji-mission-card">
            <div class="emoji-mission-content">
              <div class="mission-text">따라해야할 이모지:</div>
              <div class="mission-emoji">{{ currentEmoji }}</div>
              <div class="timer-container">
                <div class="timer-display">{{ remainingTime }}초</div>
                <div class="timer-progress">
                  <div
                    class="timer-bar"
                    :style="{ width: (remainingTime / 10) * 100 + '%' }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 참여자 화면 그리드 -->
        <div class="participants-area">
          <div class="participants-grid">
            <div class="participant-screen" v-for="index in 6" :key="index">
              <div class="participant-video-placeholder">
                <div class="participant-label">참여자 {{ index }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 정답 보기 카드 -->
        <div class="answer-choices-container">
          <div class="answer-choices-card">
            <div class="choices-grid">
              <button
                v-for="(choice, index) in answerChoices"
                :key="index"
                class="choice-button"
                :class="{ selected: selectedAnswer === choice.emotion }"
                @click="selectAnswer(choice.emotion)"
              >
                <div class="choice-emoji">{{ choice.emoji }}</div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";

// preGame -> Game
// preGame: 게임 전. 아이디와 방 코드를 입력
// Game: 게임 중 화면.
// const stage = ref("preGame");
const stage = ref("Game");

// 방 코드 관련 상태
const currentRoomCode = ref("ABC123");
const showRoomCode = ref(false);

// 방 코드 표시/숨기기 토글 함수
const toggleRoomCodeVisibility = () => {
  showRoomCode.value = !showRoomCode.value;
};

// 이모지 미션 관련 상태
const currentEmoji = ref("😐");
const remainingTime = ref(10);

// 타이머 시작 함수
const startTimer = () => {
  const timer = setInterval(() => {
    remainingTime.value--;
    if (remainingTime.value <= 0) {
      clearInterval(timer);
      // 타이머 종료 시 새로운 이모지로 변경하고 다시 시작
      nextEmoji();
      remainingTime.value = 10;
      startTimer();
    }
  }, 1000);
};

// 다음 이모지로 변경
const nextEmoji = () => {
  const emojis = ["😐", "😢", "😊", "😡", "🤢", "😲", "😨"];
  // neutral, sad, happy, angry, disgusted, surprised, fearful
  const currentIndex = emojis.indexOf(currentEmoji.value);
  const nextIndex = (currentIndex + 1) % emojis.length;
  currentEmoji.value = emojis[nextIndex];
};

// 정답 보기 관련 상태
const selectedAnswer = ref(null);
const answerChoices = ref([]);

// 감정 매핑 객체
const emotionMap = {
  "😐": { emotion: "neutral", label: "중립" },
  "😢": { emotion: "sad", label: "슬픔" },
  "😊": { emotion: "happy", label: "행복" },
  "😡": { emotion: "angry", label: "화남" },
  "🤢": { emotion: "disgusted", label: "혐오" },
  "😲": { emotion: "surprised", label: "놀람" },
  "😨": { emotion: "fearful", label: "두려움" },
};

// 4가지 랜덤 보기 생성 (정답 포함)
const generateAnswerChoices = () => {
  const allEmojis = ["😐", "😢", "😊", "😡", "🤢", "😲", "😨"];
  const correctEmoji = currentEmoji.value;

  // 정답을 제외한 나머지 이모지들
  const wrongEmojis = allEmojis.filter((emoji) => emoji !== correctEmoji);

  // 랜덤하게 3개의 오답 선택
  const shuffledWrong = wrongEmojis.sort(() => Math.random() - 0.5);
  const selectedWrong = shuffledWrong.slice(0, 3);

  // 정답과 오답을 합쳐서 섞기
  const choices = [correctEmoji, ...selectedWrong].sort(
    () => Math.random() - 0.5
  );

  // 선택지 배열 생성
  answerChoices.value = choices.map((emoji) => ({
    emoji: emoji,
    emotion: emotionMap[emoji].emotion,
    label: emotionMap[emoji].label,
  }));
};

// 정답 선택 시 자동 제출
const selectAnswer = (emotion) => {
  selectedAnswer.value = emotion;

  // 자동으로 정답 제출
  const correctEmotion = emotionMap[currentEmoji.value].emotion;
  const isCorrect = emotion === correctEmotion;

  console.log(`제출된 답: ${emotion}`);
  console.log(`정답: ${correctEmotion}`);
  console.log(`결과: ${isCorrect ? "정답" : "오답"}`);

  // 잠시 후 선택 초기화
  setTimeout(() => {
    selectedAnswer.value = null;
  }, 1000);
};

// 컴포넌트 마운트 시 타이머 시작
import { onMounted, watch } from "vue";
onMounted(() => {
  startTimer();
  generateAnswerChoices();
});

// 현재 이모지가 변경될 때마다 새로운 보기 생성
watch(currentEmoji, () => {
  generateAnswerChoices();
  selectedAnswer.value = null; // 선택 초기화
});

const playerList = ref([
  {
    id: 1,
    name: "고양이왕",
    score: 0,
  },
  {
    id: 2,
    name: "수학천재",
    score: 0,
  },
  {
    id: 3,
    name: "코딩요정",
    score: 0,
  },
  {
    id: 4,
    name: "빙수마스터",
    score: 0,
  },
  {
    id: 5,
    name: "책벌레",
    score: 0,
  },
  {
    id: 6,
    name: "행운토끼",
    score: 0,
  },
]);
</script>

<style scoped>
.background {
  background-color: #18181b;
  width: 100%;
  height: 100%;
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
}
.center-card {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100vw;
  height: 100vh;
}
.card {
  width: 500px;
  height: 300px;
  background-color: #23232a;
  border-radius: 10px;
  padding: 20px;
  box-shadow: 0 0 16px 0 rgba(0, 0, 0, 0.4);
  color: #f4f4f5;
}
.card-center-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
.room-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  align-items: center;
}
.form-group {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}
.form-group label {
  color: #d4d4d8;
}
.form-group input {
  background-color: #18181b;
  color: #f4f4f5;
  border: 1px solid #3f3f46;
  border-radius: 4px;
  padding: 8px 12px;
  margin-left: 8px;
  outline: none;
  transition: border 0.2s;
}
.form-group input:focus {
  border: 1.5px solid #6366f1;
}
.enter-button {
  width: 100%;
  height: 40px;
  background-color: #27272a;
  color: #f4f4f5;
  border-radius: 5px;
  border: none;
  font-weight: bold;
  transition: background 0.2s;
  cursor: pointer;
}
.enter-button:hover {
  background-color: #3b3b41;
}
.game-container {
  background-color: #23232a;
  width: 90%;
  height: 85%;
  display: flex;
  flex-direction: column;
  border-radius: 10px;
  box-shadow: 0 0 16px 0 rgba(0, 0, 0, 0.4);
  color: #f4f4f5;
  padding: 20px;
  position: relative;
}

.game-header {
  position: absolute;
  top: 20px;
  left: 20px;
  right: 20px;
  z-index: 10;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.player-list-card {
  background-color: #2a2a32;
  border-radius: 8px;
  padding: 12px;
  min-width: 220px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  border: 1px solid #3f3f46;
}

.player-list-title {
  margin: 0 0 8px 0;
  font-size: 1rem;
  font-weight: 600;
  color: #e4e4e7;
  text-align: center;
  border-bottom: 1px solid #3f3f46;
  padding-bottom: 6px;
}

.player-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.player-list-item {
  background-color: #1a1a1f;
  border-radius: 4px;
  padding: 6px 8px;
  transition: background-color 0.2s ease;
}

.player-list-item:hover {
  background-color: #252529;
}

.player-info {
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: space-between;
}

.player-avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 0.75rem;
  color: white;
  flex-shrink: 0;
}

.player-name {
  font-size: 0.8rem;
  font-weight: 500;
  color: #f4f4f5;
  flex: 1;
}

.player-score {
  font-size: 0.8rem;
  font-weight: 600;
  color: #10b981;
  background-color: #064e3b;
  padding: 2px 6px;
  border-radius: 4px;
  min-width: 24px;
  text-align: center;
}

.game-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-top: 60px;
  padding: 20px;
  gap: 20px;
}

/* 메인 호스트 화면 영역 */
.main-screen-area {
  flex: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.host-screen {
  height: 100%;
  aspect-ratio: 16/9;
  max-width: 100%;
  min-height: 200px;
  background-color: #1a1a1f;
  border-radius: 12px;
  border: 2px solid #3f3f46;
  position: relative;
  overflow: hidden;
}

.host-video-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1e1e26, #2a2a32);
}

.host-label {
  font-size: 1.5rem;
  font-weight: 600;
  color: #a1a1aa;
  text-align: center;
}

/* 참여자 화면 영역 */
.participants-area {
  flex: 1;
  min-height: 180px;
  margin-bottom: 0;
}

.participants-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 12px;
  height: 100%;
  width: 100%;
}

.participant-screen {
  background-color: #1a1a1f;
  border-radius: 8px;
  border: 1px solid #3f3f46;
  position: relative;
  overflow: hidden;
  aspect-ratio: 16/9;
}

.participant-video-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1a1a1f, #252529);
}

.participant-label {
  font-size: 0.75rem;
  font-weight: 500;
  color: #71717a;
  text-align: center;
}

/* 방 코드 카드 스타일 */
.room-code-card {
  background-color: #2a2a32;
  border-radius: 8px;
  padding: 16px;
  min-width: 200px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  border: 1px solid #3f3f46;
}

.room-code-title {
  margin: 0 0 12px 0;
  font-size: 1.1rem;
  font-weight: 600;
  color: #e4e4e7;
  text-align: center;
  border-bottom: 1px solid #3f3f46;
  padding-bottom: 8px;
}

.room-code-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.room-code-display {
  flex: 1;
  background-color: #1a1a1f;
  border-radius: 6px;
  padding: 8px 12px;
  border: 1px solid #3f3f46;
}

.room-code-value {
  font-family: "Courier New", monospace;
  font-size: 1rem;
  font-weight: bold;
  color: #f4f4f5;
  letter-spacing: 2px;
}

.room-code-hidden {
  font-size: 1.2rem;
  color: #71717a;
  letter-spacing: 2px;
}

.toggle-button {
  background-color: #3f3f46;
  border: none;
  border-radius: 6px;
  padding: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  height: 36px;
  transition: all 0.2s ease;
}

.toggle-button:hover {
  background-color: #52525b;
  transform: scale(1.05);
}

.toggle-button:active {
  transform: scale(0.95);
}

.toggle-button span {
  font-size: 1.2rem;
}

/* 이모지 미션 카드 스타일 */
.emoji-mission-card {
  background-color: #2a2a32;
  border-radius: 12px;
  padding: 20px;
  width: 250px;
  min-height: 200px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  border: 2px solid #6366f1;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.emoji-mission-content {
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.mission-text {
  font-size: 1rem;
  font-weight: 600;
  color: #e4e4e7;
  margin-bottom: 8px;
}

.mission-emoji {
  font-size: 4rem;
  line-height: 1;
  margin: 8px 0;
  animation: pulse 2s infinite;
}

.timer-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.timer-display {
  font-size: 1.5rem;
  font-weight: bold;
  color: #f59e0b;
  text-align: center;
}

.timer-progress {
  width: 100%;
  height: 8px;
  background-color: #1a1a1f;
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid #3f3f46;
}

.timer-bar {
  height: 100%;
  background: linear-gradient(90deg, #ef4444, #f59e0b, #10b981);
  transition: width 1s linear;
  border-radius: 3px;
}

@keyframes pulse {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

/* 정답 보기 컨테이너 */
.answer-choices-container {
  display: flex;
  justify-content: center;
  width: 100%;
  margin-top: 0;
}

/* 정답 보기 카드 스타일 */
.answer-choices-card {
  background-color: #2a2a32;
  border-radius: 12px;
  padding: 0;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  border: 1px solid #3f3f46;
  width: fit-content;
  max-width: 200px;
  min-width: auto;
}

.choices-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 2px;
  padding: 2px;
}

.choice-button {
  background-color: #1a1a1f;
  border: 1px solid #3f3f46;
  border-radius: 4px;
  padding: 4px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 1;
  min-height: 28px;
}

.choice-button:hover {
  border-color: #6366f1;
  background-color: #252529;
  transform: translateY(-2px);
}

.choice-button.selected {
  border-color: #10b981;
  background-color: #064e3b;
  box-shadow: 0 0 8px rgba(16, 185, 129, 0.3);
}

.choice-emoji {
  font-size: 1.875rem;
  line-height: 1;
}
</style>
