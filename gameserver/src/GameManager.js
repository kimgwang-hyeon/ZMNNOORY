export class GameManager {
  constructor() {
    this.activeGames = new Map(); // roomCode -> GameState
    this.gameTimers = new Map(); // roomCode -> Timer
    this.answerSubmissions = new Map(); // roomCode -> Map<playerId, AnswerSubmission>

    // 환경 설정(기본값 포함)
    this.config = {
      firstStepTime: Number(process.env.FIRST_STEP_TIME || 10),
      submitAnswerTime: Number(process.env.SUBMIT_ANSWER_TIME || 10),
      checkAnswerTime: Number(process.env.CHECK_ANSWER_TIME || 3),
      finalStepTime: Number(process.env.FINAL_STEP_TIME || 5),
      correctScore: Number(process.env.CORRECT_SCORE || 10),
      totalRounds: Number(process.env.GAME_ROUNDS || 6),
    };
  }

  // 게임 시작
  startGame(roomCode) {
    const gameState = this.createGameState(roomCode);
    this.activeGames.set(roomCode, gameState);
    
    console.log(`게임 시작: ${roomCode}`);
    
    // 게임 사이클 시작
    this.startGameCycle(roomCode);
  }

  // 게임 종료
  endGame(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    // 타이머 정리
    this.clearGameTimer(roomCode);
    
    // 게임 상태를 finished로 변경
    gameState.stage = 'finished';
    gameState.gameStage = 'waiting';
    
    // 최종 점수 계산 및 결과 전송
    this.sendGameResults(roomCode);
    
    // 활성 게임에서 제거
    this.activeGames.delete(roomCode);
    this.answerSubmissions.delete(roomCode);
    
    console.log(`게임 종료: ${roomCode}`);
  }

  // 정답 제출
  submitAnswer(roomCode, playerId, emotion, timestamp) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState || gameState.gameStage !== 'submit_answer') {
      console.warn(`정답 제출 실패: 게임이 answer_submit 단계가 아님 (${roomCode})`);
      return;
    }

    // 이미 제출한 플레이어인지 확인
    if (!this.answerSubmissions.has(roomCode)) {
      this.answerSubmissions.set(roomCode, new Map());
    }
    
    const submissions = this.answerSubmissions.get(roomCode);
    if (submissions.has(playerId)) {
      console.warn(`이미 정답을 제출한 플레이어: ${playerId}`);
      return;
    }

    // 정답 제출 기록
    submissions.set(playerId, {
      playerId,
      emotion,
      timestamp,
      isCorrect: this.checkAnswer(emotion, gameState.currentEmoji)
    });

    console.log(`정답 제출: ${roomCode} - ${playerId} -> ${emotion}`);
  }

  // 게임 상태 생성
  createGameState(roomCode) {
    return {
      roomCode,
      stage: 'playing',
      gameStage: 'first_step',
      currentEmoji: this.getRandomEmoji(),
      remainingTime: this.config.firstStepTime,
      maxTime: this.config.firstStepTime,
      stageText: '묘사할 이모지:',
      answerChoices: [], // 선택지 유지(프론트 호환)
      roundNumber: 1,
      totalRounds: this.config.totalRounds,
      lastCorrectPlayers: []
    };
  }

  // 게임 사이클 시작
  startGameCycle(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    const stages = ['first_step', 'submit_answer', 'check_answer', 'final_step'];
    let currentStageIndex = 0;

    const nextStage = () => {
      if (currentStageIndex >= stages.length) {
        // 라운드 완료
        this.completeRound(roomCode);
        return;
      }

      const stage = stages[currentStageIndex];
      this.changeGameStage(roomCode, stage);
      currentStageIndex++;
    };

    // 첫 번째 스테이지 시작
    nextStage();
  }

  // 게임 스테이지 변경
  changeGameStage(roomCode, stage) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    // 이전 타이머 정리
    this.clearGameTimer(roomCode);

    // 스테이지별 설정
    const stageConfig = this.getStageConfig(stage);
    
    gameState.gameStage = stage;
    gameState.stageText = stageConfig.text;
    gameState.remainingTime = stageConfig.time;
    gameState.maxTime = stageConfig.time;

    // first_step 단계 진입 시: 새로운 라운드용 이모지 지정 및 제출 초기화
    if (stage === 'first_step') {
      gameState.currentEmoji = this.getRandomEmoji();
      if (this.answerSubmissions.has(roomCode)) {
        this.answerSubmissions.get(roomCode).clear();
      }
      gameState.lastCorrectPlayers = [];
      // 새로운 라운드 시작 시 보기 초기화(이전 라운드 잔존 제거)
      gameState.answerChoices = [];
    }

    // check_answer 단계 진입 시 채점 수행 및 스코어 반영
    if (stage === 'check_answer') {
      const correctPlayers = this.processAnswers(roomCode);
      gameState.lastCorrectPlayers = correctPlayers;
    }

    // submit_answer 단계 진입 시, 보기가 없으면 서버에서 생성
    if (stage === 'submit_answer') {
      const hasFour = Array.isArray(gameState.answerChoices) && gameState.answerChoices.length === 4;
      if (!hasFour) {
        gameState.answerChoices = this.generateAnswerChoices(gameState.currentEmoji);
      }
    }

    // 스테이지 변경 알림 전송
    this.broadcastStageChange(roomCode, gameState);

    // 타이머 시작
    this.startStageTimer(roomCode, stageConfig.time, () => {
      this.handleStageTimeout(roomCode, stage);
    });

    console.log(`스테이지 변경: ${roomCode} -> ${stage}`);
  }

  // 스테이지별 설정 반환
  getStageConfig(stage) {
    const configs = {
      first_step: { text: '묘사할 이모지:', time: this.config.firstStepTime },
      submit_answer: { text: '정답을 제출하세요:', time: this.config.submitAnswerTime },
      check_answer: { text: '집계중..', time: this.config.checkAnswerTime },
      final_step: { text: '결과 확인:', time: this.config.finalStepTime }
    };
    return configs[stage] || { text: '', time: 5 };
  }

  // 스테이지 타이머 시작
  startStageTimer(roomCode, duration, callback) {
    this.clearGameTimer(roomCode);

    const timer = setInterval(() => {
      const gameState = this.activeGames.get(roomCode);
      if (!gameState) {
        this.clearGameTimer(roomCode);
        return;
      }

      gameState.remainingTime--;

      if (gameState.remainingTime <= 0) {
        this.clearGameTimer(roomCode);
        callback();
      }
    }, 1000);

    this.gameTimers.set(roomCode, timer);
  }

  // 게임 타이머 정리
  clearGameTimer(roomCode) {
    const timer = this.gameTimers.get(roomCode);
    if (timer) {
      clearInterval(timer);
      this.gameTimers.delete(roomCode);
    }
  }

  // 스테이지 타임아웃 처리
  handleStageTimeout(roomCode, stage) {
    switch (stage) {
      case 'first_step':
        this.changeGameStage(roomCode, 'submit_answer');
        break;
      case 'submit_answer':
        this.changeGameStage(roomCode, 'check_answer');
        break;
      case 'check_answer':
        this.changeGameStage(roomCode, 'final_step');
        break;
      case 'final_step':
        this.startNextRound(roomCode);
        break;
    }
  }

  // 정답 처리
  processAnswers(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    const submissions = this.answerSubmissions.get(roomCode) || new Map();
    const correctEmotion = this.getEmotionFromEmoji(gameState.currentEmoji);
    const correctPlayers = [];

    // 각 플레이어의 정답 처리 및 점수 반영
    submissions.forEach((submission, playerId) => {
      const isCorrect = submission.isCorrect;
      const scoreChange = isCorrect ? this.config.correctScore : 0;
      if (isCorrect) {
        correctPlayers.push(playerId);
      }
      // 점수 업데이트 (RoomManager를 통해 가산)
      this.incrementPlayerScore(roomCode, playerId, scoreChange);
    });

    console.log(`정답 처리 완료: ${roomCode} - ${submissions.size}개 제출, 정답자 ${correctPlayers.length}명`);

    return correctPlayers;
  }

  // 다음 라운드 시작
  startNextRound(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    gameState.roundNumber++;

    if (gameState.roundNumber > gameState.totalRounds) {
      // 게임 종료
      this.endGame(roomCode);
    } else {
      // 다음 라운드 시작
      this.startGameCycle(roomCode);
    }
  }

  // 라운드 완료
  completeRound(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    console.log(`라운드 완료: ${roomCode} - 라운드 ${gameState.roundNumber}`);
  }

  // 랜덤 이모지 반환
  getRandomEmoji() {
    const emojis = ['😐', '😢', '😊', '😡', '🤢', '😲', '😨'];
    return emojis[Math.floor(Math.random() * emojis.length)];
  }

  // 이모지에 해당하는 감정 반환
  getEmotionFromEmoji(emoji) {
    const emotionMap = {
      '😐': 'neutral',
      '😢': 'sad',
      '😊': 'happy',
      '😡': 'angry',
      '🤢': 'disgusted',
      '😲': 'surprised',
      '😨': 'fearful'
    };
    return emotionMap[emoji] || 'neutral';
  }

  // 정답 확인
  checkAnswer(submittedEmotion, currentEmoji) {
    const correctEmotion = this.getEmotionFromEmoji(currentEmoji);
    return submittedEmotion === correctEmotion;
  }

  // 4가지 랜덤 보기 생성
  generateAnswerChoices(correctEmoji) {
    const allEmojis = ['😐', '😢', '😊', '😡', '🤢', '😲', '😨'];
    const wrongEmojis = allEmojis.filter(emoji => emoji !== correctEmoji);
    
    // 랜덤하게 3개의 오답 선택
    const shuffledWrong = wrongEmojis.sort(() => Math.random() - 0.5);
    const selectedWrong = shuffledWrong.slice(0, 3);
    
    // 정답과 오답을 합쳐서 섞기
    const choices = [correctEmoji, ...selectedWrong].sort(() => Math.random() - 0.5);
    
    return choices.map(emoji => ({
      emoji,
      emotion: this.getEmotionFromEmoji(emoji),
      label: this.getEmotionLabel(emoji)
    }));
  }

  // 감정 라벨 반환
  getEmotionLabel(emoji) {
    const labelMap = {
      '😐': '중립',
      '😢': '슬픔',
      '😊': '행복',
      '😡': '화남',
      '🤢': '혐오',
      '😲': '놀람',
      '😨': '두려움'
    };
    return labelMap[emoji] || '알 수 없음';
  }

  // 스테이지 변경 브로드캐스트
  broadcastStageChange(roomCode, gameState) {
    if (!this.roomManager) return;

    const room = this.roomManager.getRoom(roomCode);
    if (!room) return;

    const baseData = {
      roomCode,
      stage: gameState.gameStage,
      stageText: gameState.stageText,
      remainingTime: gameState.remainingTime,
      maxTime: gameState.maxTime,
      // 보기 노출은 submit_answer 단계에서만
      answerChoices: gameState.gameStage === 'submit_answer' ? gameState.answerChoices : [],
      roundNumber: gameState.roundNumber,
      totalRounds: gameState.totalRounds,
    };

    // final_step에서는 정답자 목록과 최신 플레이어 점수를 포함
    const withFinalData = (data) => {
      if (gameState.gameStage !== 'final_step') return data;
      const players = room.players.map(p => ({ id: p.id, nickname: p.nickname, score: p.score, isHost: p.role === 'host' }));
      const correctPlayers = Array.isArray(gameState.lastCorrectPlayers)
        ? gameState.lastCorrectPlayers.map(pid => {
            const player = room.players.find(p => p.id === pid);
            return player ? { id: player.id, nickname: player.nickname } : null;
          }).filter(Boolean)
        : [];
      return { ...data, players, correctPlayers };
    };

    // first_step에서는 호스트에게만 이모지 노출, 참여자는 마스킹
    if (gameState.gameStage === 'first_step') {
      const host = room.players.find(p => p.role === 'host');
      const hostMsg = { type: 'stage_changed', data: withFinalData({ ...baseData, currentEmoji: gameState.currentEmoji, answerChoices: [] }) };
      const guestMsg = { type: 'stage_changed', data: withFinalData({ ...baseData, currentEmoji: null, stageText: '문제 출제 중...', answerChoices: [] }) };
      if (host) {
        this.roomManager.sendToPlayer(roomCode, host.id, hostMsg);
        this.roomManager.broadcastToRoom(roomCode, guestMsg, host.id);
      } else {
        // 호스트가 없을 경우 전체에 마스킹 메시지 브로드캐스트
        this.roomManager.broadcastToRoom(roomCode, guestMsg);
      }
      return;
    }

    // check_answer 단계에서는 이모지 마스킹(전원 null)
    if (gameState.gameStage === 'check_answer') {
      const masked = { type: 'stage_changed', data: withFinalData({ ...baseData, currentEmoji: null, answerChoices: [] }) };
      this.roomManager.broadcastToRoom(roomCode, masked);
      return;
    }

    // 그 외 스테이지는 동일 메시지를 전원에게 브로드캐스트
    const message = { type: 'stage_changed', data: withFinalData({ ...baseData, currentEmoji: gameState.currentEmoji, answerChoices: gameState.gameStage === 'submit_answer' ? gameState.answerChoices : [] }) };
    this.roomManager.broadcastToRoom(roomCode, message);
  }

  // 시간 업데이트 브로드캐스트
  broadcastTimeUpdate(roomCode, remainingTime) {
    const message = {
      type: 'time_update',
      data: {
        roomCode,
        remainingTime
      }
    };
    
    if (this.roomManager) {
      this.roomManager.broadcastToRoom(roomCode, message);
    }
  }

  // 정답 결과 전송
  sendAnswerResult(roomCode, playerId, result) {
    const message = {
      type: 'answer_result',
      data: {
        roomCode,
        playerId,
        ...result
      }
    };
    
    if (this.roomManager) {
      this.roomManager.sendToPlayer(roomCode, playerId, message);
    }
  }

  // 게임 결과 전송
  sendGameResults(roomCode) {
    // RoomManager를 통해 최종 결과 전송
    const message = {
      type: 'game_ended',
      data: {
        roomCode,
        finalScores: this.getFinalScores(roomCode)
      }
    };
    
    if (this.roomManager) {
      this.roomManager.broadcastToRoom(roomCode, message);
    }
  }

  // 최종 점수 조회
  getFinalScores(roomCode) {
    // RoomManager를 통해 방 정보 조회
    if (!this.roomManager) return [];
    
    const room = this.roomManager.getRoom(roomCode);
    if (!room) return [];
    
    return room.players.map(player => ({
      playerId: player.id,
      nickname: player.nickname,
      score: player.score,
      isHost: player.role === 'host'
    })).sort((a, b) => b.score - a.score); // 점수 내림차순 정렬
  }

  // 플레이어 점수 업데이트
  updatePlayerScore(roomCode, playerId, scoreChange) {
    if (this.roomManager) {
      const room = this.roomManager.getRoom(roomCode);
      if (room) {
        const player = room.players.find(p => p.id === playerId);
        if (player) {
          player.score += scoreChange;
        }
      }
    }
  }

   // 플레이어 점수 가산(명시적 이름)
   incrementPlayerScore(roomCode, playerId, amount) {
     this.updatePlayerScore(roomCode, playerId, amount);
   }

  // RoomManager 설정 (의존성 주입)
  setRoomManager(roomManager) {
    this.roomManager = roomManager;
  }

  // 게임 상태 조회
  getGameState(roomCode) {
    return this.activeGames.get(roomCode);
  }

  // 활성 게임 목록 조회
  getActiveGames() {
    return Array.from(this.activeGames.keys());
  }

  // 게임 통계 조회
  getGameStats() {
    const stats = {
      activeGames: this.activeGames.size,
      totalTimers: this.gameTimers.size,
      totalSubmissions: 0
    };

    this.answerSubmissions.forEach(submissions => {
      stats.totalSubmissions += submissions.size;
    });

    return stats;
  }
}
