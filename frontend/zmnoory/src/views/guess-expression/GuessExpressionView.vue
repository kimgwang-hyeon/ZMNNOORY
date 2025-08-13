<template>
  <div class="background">
    <div v-if="stage === 'preGame'">
      <div class="center-card">
        <div class="card card-center-content pregame-card">
          <div class="card-header">
            <h2>방 참가</h2>
            <p class="subtitle">방 코드를 입력하고 닉네임을 정해 입장하세요</p>
          </div>
          <form @submit.prevent="handleSubmit" class="room-form">
            <div class="input-row">
              <label for="roomCode">방 코드</label>
              <div class="input-group">
                <span class="input-icon">#</span>
                <input
                  id="roomCode"
                  type="text"
                  v-model="roomCode"
                  maxlength="10"
                  placeholder="예) ABC123"
                  autocomplete="off"
                />
              </div>
            </div>
            <div class="input-row">
              <label>역할</label>
              <div class="input-group">
                <select v-model="role" class="role-select">
                  <option value="host">호스트</option>
                  <option value="guest">참여자</option>
                </select>
              </div>
            </div>
            <div class="input-row">
              <label for="nickname">닉네임</label>
              <div class="input-group">
                <input
                  id="nickname"
                  type="text"
                  v-model="nickname"
                  placeholder="표시할 이름"
                  autocomplete="off"
                />
                <button
                  type="button"
                  class="random-button"
                  @click="generateRandomNickname"
                >
                  랜덤
                </button>
              </div>
            </div>
            <button type="button" class="enter-button" @click="enterRoom" :disabled="isConnecting">
              {{ isConnecting ? '연결 중...' : '입장하기' }}
            </button>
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
              :class="{ 'host-player': player.isHost }"
            >
              <div class="player-info">
                <div class="player-avatar" :class="{ 'host-avatar': player.isHost }">
                  {{ player.name.charAt(0) }}
                </div>
                <div class="player-name">
                  {{ player.name }}
                  <span v-if="player.isHost" class="host-badge">👑</span>
                </div>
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
            <video
              ref="localVideo"
              autoplay
              playsinline
              muted
              class="host-video"
            ></video>
            <div class="host-label">{{ nickname || '호스트' }}</div>
          </div>

          <!-- 이모지 미션 카드 -->
          <div class="emoji-mission-card">
            <div class="emoji-mission-content">
              <div class="mission-text">{{ stageText }}</div>
              <div class="mission-emoji" v-if="gameStage !== 'waiting'">
                {{ currentEmoji }}
              </div>
              <div class="correct-answer" v-if="gameStage === 'answer_reveal'">
                정답: {{ emotionMap[currentEmoji]?.label }}
              </div>
              <div class="waiting-message" v-if="gameStage === 'waiting'">
                다음 문제를 준비 중...
              </div>
              <div class="timer-container">
                <div class="timer-display" :class="getTimerClass()">
                  {{ remainingTime }}초
                </div>
                <div class="timer-progress">
                  <div
                    class="timer-bar"
                    :style="{ width: (remainingTime / maxTime) * 100 + '%' }"
                    :class="getProgressBarClass()"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 참여자 화면 그리드 -->
        <div class="participants-area">
          <div class="participants-grid">
            <!-- 실제 참여자들 -->
            <div
              class="participant-screen"
              v-for="p in participants"
              :key="p.identity"
            >
              <video
                :ref="(el) => setRemoteVideoRef(p.identity, el)"
                autoplay
                playsinline
                class="participant-video"
              ></video>
              <div class="participant-label">{{ p.identity }}</div>
            </div>
            <!-- 빈 슬롯들 (최대 6개까지) -->
            <div
              class="participant-screen empty-slot"
              v-for="i in Math.max(0, 6 - participants.length)"
              :key="`empty-${i}`"
            >
              <div class="participant-video-placeholder">
                <div class="participant-label">대기 중...</div>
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
                :disabled="gameStage !== 'answer_submit'"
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
import { ref, computed, watch } from "vue";
import { useWebRTC } from "./modules/useWebRTC";
import { useGameServer } from "./modules/useGameServer";
import { ADJECTIVES, NOUNS } from "@/constants/nicknameData";

// preGame -> Game
// preGame: 게임 전. 아이디와 방 코드를 입력
// Game: 게임 중 화면.
const stage = ref("preGame");

// 방 코드 관련 상태
const currentRoomCode = ref("ABC123");
const showRoomCode = ref(false);
const roomCode = ref("");
const nickname = ref("");
const role = ref("guest"); // host | guest
const localVideo = ref(null);

// WebRTC hooks
const {
  isConnected,
  isConnecting,
  participants,
  error,
  connect,
  disconnect,
  setVideoRef,
  setLocalVideoRef,
  sendGameStart,
  sendAnswerSubmit,
  sendGameEnd,
  sendEmojiChange,
} = useWebRTC();

const setRemoteVideoRef = (identity, el) => setVideoRef(identity, el);

const generateRandomNickname = () => {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  nickname.value = `${adj} ${noun}`;
};

const handleSubmit = () => {
  if (!roomCode.value || !nickname.value) return;
  currentRoomCode.value = roomCode.value;
  try {
    localStorage.setItem("ge.nickname", nickname.value);
  } catch (_) {}
  stage.value = "Game";
};

// 디자인 확인용: 즉시 게임 화면으로 전환하는 헬퍼
import { nextTick } from "vue";
const { connect: connectGameServer, createRoom: createGameRoom, joinRoom: joinGameRoom } = useGameServer({
  serverUrl: import.meta.env.VITE_GAME_SERVER_URL || 'http://localhost:8080',
  livekitUrl: 'wss://zmnnoory.r-e.kr/webrtc/livekit'
});

const enterRoom = async () => {
  if (!roomCode.value || !nickname.value) return;
  try {
    // 먼저 게임 화면을 렌더링하여 비디오 ref가 생성되도록 함
    stage.value = "Game";
    await nextTick();
    // 로컬 비디오 ref 연결 후 WebRTC 연결
    setLocalVideoRef(localVideo.value);
    // 1) 게임 서버 연결 및 방 생성/입장으로 LiveKit 토큰 준비
    await connectGameServer();
    if (role.value === 'host') {
      await createGameRoom(roomCode.value, nickname.value, 6);
    } else {
      await joinGameRoom(roomCode.value, nickname.value);
    }
    // 2) LiveKit 연결
    await connect(roomCode.value, nickname.value, role.value);
    // 연결 직후 약간의 대기(네고시에이션 안정화)
    await new Promise((r)=>setTimeout(r, 300));
    currentRoomCode.value = roomCode.value;
    
    // 연결 성공 시 게임 시작 이벤트 전송
    if (role.value === 'host') {
      await sendGameStart();
    }
  } catch (e) {
    console.error(e);
    // 연결 실패 시 다시 preGame으로 돌아가기
    stage.value = "preGame";
  }
};

// 방 코드 표시/숨기기 토글 함수
const toggleRoomCodeVisibility = () => {
  showRoomCode.value = !showRoomCode.value;
};

// 게임 스테이지 관련 상태
const gameStage = ref("show_emoji"); // show_emoji, answer_submit, answer_reveal, waiting
const currentEmoji = ref("😐");
const remainingTime = ref(10);
const maxTime = ref(10);
const stageText = ref("따라해야할 이모지:");

// 스테이지별 텍스트와 시간 설정
const stageConfig = {
  show_emoji: { text: "따라해야할 이모지:", time: 10 },
  answer_submit: { text: "정답을 선택하세요:", time: 5 },
  answer_reveal: { text: "정답 공개:", time: 5 },
  waiting: { text: "다음 문제 준비:", time: 5 },
};

// 타이머 및 스테이지 관리 함수
let gameTimer = null;

const startGameCycle = () => {
  const stages = ["show_emoji", "answer_submit", "answer_reveal", "waiting"];
  let currentStageIndex = 0;

  const nextStage = () => {
    if (gameTimer) clearInterval(gameTimer);

    const stage = stages[currentStageIndex];
    gameStage.value = stage;

    const config = stageConfig[stage];
    stageText.value = config.text;
    remainingTime.value = config.time;
    maxTime.value = config.time;

    // 새로운 문제 시작 시 이모지 변경 및 선택 초기화
    if (stage === "show_emoji") {
      nextEmoji();
      selectedAnswer.value = null;
      generateAnswerChoices();
      
      // 호스트인 경우 이모지 변경 이벤트 전송
      if (role.value === 'host') {
        sendEmojiChange(currentEmoji.value);
      }
    }

    gameTimer = setInterval(() => {
      remainingTime.value--;
      if (remainingTime.value <= 0) {
        currentStageIndex = (currentStageIndex + 1) % stages.length;
        nextStage();
      }
    }, 1000);
  };

  nextStage();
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

// 정답 선택 함수 (정답 제출 단계에서만 동작)
const selectAnswer = async (emotion) => {
  if (gameStage.value !== "answer_submit") return;

  selectedAnswer.value = emotion;

  const correctEmotion = emotionMap[currentEmoji.value].emotion;
  const isCorrect = emotion === correctEmotion;

  console.log(`제출된 답: ${emotion}`);
  console.log(`정답: ${correctEmotion}`);
  console.log(`결과: ${isCorrect ? "정답" : "오답"}`);

  // 답변 제출 이벤트 전송
  try {
    await sendAnswerSubmit(emotion, correctEmotion);
  } catch (error) {
    console.error("답변 전송 실패:", error);
  }
};

// 타이머 색상 클래스 반환
const getTimerClass = () => {
  switch (gameStage.value) {
    case "show_emoji":
      return "timer-blue";
    case "answer_submit":
      return "timer-orange";
    case "answer_reveal":
      return "timer-green";
    case "waiting":
      return "timer-purple";
    default:
      return "";
  }
};

// 진행바 색상 클래스 반환
const getProgressBarClass = () => {
  switch (gameStage.value) {
    case "show_emoji":
      return "progress-blue";
    case "answer_submit":
      return "progress-orange";
    case "answer_reveal":
      return "progress-green";
    case "waiting":
      return "progress-purple";
    default:
      return "";
  }
};

// 컴포넌트 마운트 시 게임 사이클 시작
import { onMounted, onUnmounted } from "vue";
onMounted(() => {
  startGameCycle();
  generateAnswerChoices();
});

// 컴포넌트 언마운트 시 타이머 정리
onUnmounted(() => {
  if (gameTimer) {
    clearInterval(gameTimer);
  }
  // 연결 해제
  if (isConnected.value) {
    disconnect();
  }
});

// 실제 플레이어 리스트 (호스트 + 참여자들)
const playerList = computed(() => {
  const players = [];
  
  // 호스트 추가
  players.push({
    id: 'host',
    name: nickname.value || '호스트',
    score: 0,
    isHost: true
  });
  
  // 참여자들 추가
  participants.value.forEach((participant, index) => {
    players.push({
      id: participant.identity,
      name: participant.identity,
      score: 0,
      isHost: false
    });
  });
  
  return players;
});

// 연결 상태 모니터링
watch(isConnected, (connected) => {
  if (!connected && stage.value === 'Game') {
    console.log('연결이 끊어졌습니다.');
  }
});

// 에러 상태 모니터링
watch(error, (newError) => {
  if (newError) {
    console.error('WebRTC 에러:', newError);
  }
});
</script>

<style scoped>
@import "./GuessExpressionView.css";
</style>
