export class GameManager {
  constructor() {
    this.activeGames = new Map(); // roomCode -> GameState
    this.gameTimers = new Map(); // roomCode -> Timer
    this.answerSubmissions = new Map(); // roomCode -> Map<playerId, AnswerSubmission>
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
    if (!gameState || gameState.gameStage !== 'answer_submit') {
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
      gameStage: 'show_emoji',
      currentEmoji: this.getRandomEmoji(),
      remainingTime: 10,
      maxTime: 10,
      stageText: '따라해야할 이모지:',
      answerChoices: [],
      roundNumber: 1,
      totalRounds: 10
    };
  }

  // 게임 사이클 시작
  startGameCycle(roomCode) {
    const gameState = this.activeGames.get(roomCode);
    if (!gameState) return;

    const stages = ['show_emoji', 'answer_submit', 'answer_reveal', 'waiting'];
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

    // 새로운 문제 시작 시 이모지 변경 및 선택 초기화
    if (stage === 'show_emoji') {
      gameState.currentEmoji = this.getRandomEmoji();
      gameState.answerChoices = this.generateAnswerChoices(gameState.currentEmoji);
      
      // 정답 제출 초기화
      if (this.answerSubmissions.has(roomCode)) {
        this.answerSubmissions.get(roomCode).clear();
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
      show_emoji: { text: '따라해야할 이모지:', time: 10 },
      answer_submit: { text: '정답을 선택하세요:', time: 5 },
      answer_reveal: { text: '정답 공개:', time: 5 },
      waiting: { text: '다음 문제 준비:', time: 5 }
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

      // 남은 시간 브로드캐스트
      this.broadcastTimeUpdate(roomCode, gameState.remainingTime);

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
      case 'show_emoji':
        this.changeGameStage(roomCode, 'answer_submit');
        break;
      case 'answer_submit':
        this.processAnswers(roomCode);
        this.changeGameStage(roomCode, 'answer_reveal');
        break;
      case 'answer_reveal':
        this.changeGameStage(roomCode, 'waiting');
        break;
      case 'waiting':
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

    // 각 플레이어의 정답 결과 전송
    submissions.forEach((submission, playerId) => {
      const isCorrect = submission.isCorrect;
      const scoreChange = isCorrect ? 10 : 0;
      
      // 점수 업데이트 (RoomManager를 통해)
      this.updatePlayerScore(roomCode, playerId, scoreChange);

      // 개별 결과 전송
      this.sendAnswerResult(roomCode, playerId, {
        isCorrect,
        correctEmotion,
        submittedEmotion: submission.emotion,
        scoreChange
      });
    });

    console.log(`정답 처리 완료: ${roomCode} - ${submissions.size}개 제출`);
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
    // RoomManager를 통해 브로드캐스트
    const message = {
      type: 'stage_changed',
      data: {
        roomCode,
        stage: gameState.gameStage,
        currentEmoji: gameState.currentEmoji,
        stageText: gameState.stageText,
        remainingTime: gameState.remainingTime,
        maxTime: gameState.maxTime,
        answerChoices: gameState.answerChoices,
        roundNumber: gameState.roundNumber,
        totalRounds: gameState.totalRounds
      }
    };
    
    // RoomManager의 broadcastToRoom 메서드 호출
    if (this.roomManager) {
      this.roomManager.broadcastToRoom(roomCode, message);
    }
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
