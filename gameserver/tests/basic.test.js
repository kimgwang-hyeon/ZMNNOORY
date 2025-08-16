import { test, describe } from 'node:test';
import assert from 'node:assert';
import { RoomManager } from '../src/RoomManager.js';
import { GameManager } from '../src/GameManager.js';

describe('RoomManager', () => {
  test('방 생성 테스트', async () => {
    const roomManager = new RoomManager();
    const room = await roomManager.createRoom('TEST123', '호스트', 6);
    
    assert.strictEqual(room.roomCode, 'TEST123');
    assert.strictEqual(room.host, '호스트');
    assert.strictEqual(room.maxPlayers, 6);
    assert.strictEqual(room.gameState, 'waiting');
    assert.strictEqual(room.players.length, 1);
    assert.strictEqual(room.players[0].role, 'host');
  });

  test('방 입장 테스트', async () => {
    const roomManager = new RoomManager();
    await roomManager.createRoom('TEST123', '호스트', 6);
    const room = await roomManager.joinRoom('TEST123', '게스트');
    
    assert.strictEqual(room.players.length, 2);
    assert.strictEqual(room.players[1].nickname, '게스트');
    assert.strictEqual(room.players[1].role, 'guest');
  });

  test('중복 방 코드 생성 실패 테스트', async () => {
    const roomManager = new RoomManager();
    await roomManager.createRoom('TEST123', '호스트', 6);
    
    await assert.rejects(async () => {
      await roomManager.createRoom('TEST123', '다른호스트', 6);
    }, /이미 존재하는 방 코드입니다/);
  });

  test('존재하지 않는 방 입장 실패 테스트', async () => {
    const roomManager = new RoomManager();
    
    await assert.rejects(async () => {
      await roomManager.joinRoom('NONEXISTENT', '게스트');
    }, /존재하지 않는 방입니다/);
  });
});

describe('GameManager', () => {
  test('게임 상태 생성 테스트', () => {
    const gameManager = new GameManager();
    const gameState = gameManager.createGameState('TEST123');
    
    assert.strictEqual(gameState.roomCode, 'TEST123');
    assert.strictEqual(gameState.stage, 'playing');
    assert.strictEqual(gameState.gameStage, 'first_step');
    assert.strictEqual(typeof gameState.remainingTime, 'number');
    assert.strictEqual(typeof gameState.maxTime, 'number');
  });

  test('정답 확인 테스트', () => {
    const gameManager = new GameManager();
    
    assert.strictEqual(gameManager.checkAnswer('neutral', '😐'), true);
    assert.strictEqual(gameManager.checkAnswer('happy', '😊'), true);
    assert.strictEqual(gameManager.checkAnswer('sad', '😐'), false);
  });

  test('이모지 감정 매핑 테스트', () => {
    const gameManager = new GameManager();
    
    assert.strictEqual(gameManager.getEmotionFromEmoji('😐'), 'neutral');
    assert.strictEqual(gameManager.getEmotionFromEmoji('😊'), 'happy');
    assert.strictEqual(gameManager.getEmotionFromEmoji('😢'), 'sad');
    assert.strictEqual(gameManager.getEmotionFromEmoji('😡'), 'angry');
  });

  test('감정 라벨 테스트', () => {
    const gameManager = new GameManager();
    
    assert.strictEqual(gameManager.getEmotionLabel('😐'), '중립');
    assert.strictEqual(gameManager.getEmotionLabel('😊'), '행복');
    assert.strictEqual(gameManager.getEmotionLabel('😢'), '슬픔');
    assert.strictEqual(gameManager.getEmotionLabel('😡'), '화남');
  });

  test('보기 생성 테스트', () => {
    const gameManager = new GameManager();
    const choices = gameManager.generateAnswerChoices('😐');
    
    assert.strictEqual(choices.length, 4);
    assert(choices.some(choice => choice.emoji === '😐'));
    assert(choices.some(choice => choice.emotion === 'neutral'));
  });

  test('스테이지 설정 테스트', () => {
    const gameManager = new GameManager();
    
    const firstStep = gameManager.getStageConfig('first_step');
    assert.strictEqual(typeof firstStep.text, 'string');
    assert.strictEqual(typeof firstStep.time, 'number');
    
    const submit = gameManager.getStageConfig('submit_answer');
    assert.strictEqual(typeof submit.text, 'string');
    assert.strictEqual(typeof submit.time, 'number');
  });
});

describe('통합 테스트', () => {
  test('방 생성 후 게임 시작 테스트', async () => {
    const roomManager = new RoomManager();
    const gameManager = new GameManager();
    
    // RoomManager 설정
    gameManager.setRoomManager(roomManager);
    
    // 방 생성
    await roomManager.createRoom('TEST123', '호스트', 6);
    
    // 게임 시작
    gameManager.startGame('TEST123');
    
    // 게임 상태 확인
    const gameState = gameManager.getGameState('TEST123');
    assert(gameState !== undefined);
    assert.strictEqual(gameState.stage, 'playing');
    assert.strictEqual(gameState.gameStage, 'first_step');
  });
});
