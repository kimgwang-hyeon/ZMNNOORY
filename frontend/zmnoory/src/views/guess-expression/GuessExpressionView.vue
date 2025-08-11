<template>
  <div class="background">
    <div v-if="stage === 'preGame'">
      <div class="center-card">
        <div class="card card-center-content">
          <h2>방 참가</h2>
          <form @submit.prevent="handleSubmit" class="room-form">
            <div class="form-group">
              <label for="roomCode">방 코드</label>
              <input id="roomCode" type="text" v-model="roomCode" placeholder="방 코드를 입력하세요" />
            </div>
            <div class="form-group">
              <label for="nickname">닉네임</label>
              <input id="nickname" type="text" v-model="nickname" placeholder="닉네임을 입력하세요" />
            </div>
            <button type="submit" class="enter-button">입장하기</button>
          </form>
        </div>
      </div>
    </div>
    <div v-if="stage === 'Game'" class="game-container">
      <div class="game-header">
        <div class="game-header-left">
          <div class="player-list">
            <div class="player-list-item" v-for="player in playerList" :key="player.id">
              <div class="player-list-item-name">
                {{ player.name }}
              </div>
              <div class="player-list-item-score">
                {{ player.score }}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="game-content">

      </div>

    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

// preGame -> Game
// preGame: 게임 전. 아이디와 방 코드를 입력
// Game: 게임 중 화면.
// const stage = ref("preGame");
const stage = ref("Game");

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
  width: 80%;
  height: 80%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  box-shadow: 0 0 16px 0 rgba(0, 0, 0, 0.4);
  color: #f4f4f5;
}
.game-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: 100px;
}
.game-header-left {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: flex-start;
  width: fit-content;
  height: fit-content;
  padding: 12px;
}

.game-content {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}

.player-list {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}
.player-list-item-name {
  font-size: 1.5rem;
  font-weight: bold;
}
.player-list-item-score {
  font-size: 1.2rem;
}

.player-list-item {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}





</style>
