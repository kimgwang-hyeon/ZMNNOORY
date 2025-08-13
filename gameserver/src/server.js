import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GameManager } from './GameManager.js';
import { RoomManager } from './RoomManager.js';
import { LiveKitManager } from './LiveKitManager.js';

// 환경 변수 로드
dotenv.config();

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

// 미들웨어 설정
app.use(cors());
app.use(express.json());

// 매니저 초기화
const livekitManager = new LiveKitManager();
const gameManager = new GameManager();
const roomManager = new RoomManager();

// 의존성 주입
gameManager.setRoomManager(roomManager);
roomManager.setLiveKitManager(livekitManager);

// HTTP 라우트 설정
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/rooms', (req, res) => {
  const rooms = roomManager.getAllRooms();
  res.json({ rooms });
});

app.get('/rooms/:roomCode', (req, res) => {
  const { roomCode } = req.params;
  const room = roomManager.getRoom(roomCode);
  
  if (!room) {
    return res.status(404).json({ error: '방을 찾을 수 없습니다.' });
  }
  
  res.json({ room });
});

app.post('/rooms/create', async (req, res) => {
  try {
    const { roomCode, hostNickname, maxPlayers = 6 } = req.body;
    
    if (!roomCode || !hostNickname) {
      return res.status(400).json({ error: '방 코드와 호스트 닉네임이 필요합니다.' });
    }
    
    const room = await roomManager.createRoom(roomCode, hostNickname, maxPlayers);
    
    // 호스트용 LiveKit 토큰 생성
    const hostPlayer = room.players.find(p => p.nickname === hostNickname);
    if (hostPlayer && livekitManager) {
      try {
        const token = await livekitManager.generateToken(roomCode, hostNickname, 'host');
        hostPlayer.livekitToken = token;
      } catch (error) {
        console.error(`호스트 LiveKit 토큰 생성 실패: ${roomCode}`, error.message);
      }
    }
    
    res.json({ room });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/rooms/:roomCode/join', async (req, res) => {
  try {
    const { roomCode } = req.params;
    const { nickname } = req.body;
    
    if (!nickname) {
      return res.status(400).json({ error: '닉네임이 필요합니다.' });
    }
    
    const room = await roomManager.joinRoom(roomCode, nickname);
    res.json({ room });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// LiveKit 토큰 조회 API
app.get('/rooms/:roomCode/token/:playerName', (req, res) => {
  try {
    const { roomCode, playerName } = req.params;
    
    const token = roomManager.getLiveKitToken(roomCode, playerName);
    if (!token) {
      return res.status(404).json({ error: '토큰을 찾을 수 없습니다.' });
    }
    
    res.json({ 
      roomCode, 
      playerName, 
      token,
      livekitUrl: livekitManager.livekitUrl 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// LiveKit 연결 상태 확인
app.get('/livekit/health', async (req, res) => {
  try {
    const isConnected = await roomManager.checkLiveKitConnection();
    res.json({ 
      connected: isConnected,
      livekitUrl: livekitManager.livekitUrl,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      connected: false,
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// 통계 엔드포인트 추가
app.get('/stats', async (req, res) => {
  try {
    const roomStats = await roomManager.getRoomStats();
    const gameStats = gameManager.getGameStats();
    
    res.json({
      rooms: roomStats,
      games: gameStats,
      livekit: roomStats.livekit,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// WebSocket 연결 처리
wss.on('connection', (ws, req) => {
  console.log('새로운 WebSocket 연결:', req.socket.remoteAddress);
  
  let currentRoom = null;
  let currentPlayer = null;
  
  ws.on('message', (data) => {
    try {
      const message = JSON.parse(data);
      console.log('받은 메시지:', message.type);
      
      switch (message.type) {
        case 'join_room':
          handleJoinRoom(ws, message.data, currentRoom, currentPlayer);
          break;
          
        case 'leave_room':
          handleLeaveRoom(ws, message.data, currentRoom, currentPlayer);
          break;
          
        case 'start_game':
          handleStartGame(ws, message.data, currentRoom, currentPlayer);
          break;
          
        case 'submit_answer':
          handleSubmitAnswer(ws, message.data, currentRoom, currentPlayer);
          break;
          
        case 'end_game':
          handleEndGame(ws, message.data, currentRoom, currentPlayer);
          break;
          
        case 'media_status_changed':
          handleMediaStatusChanged(ws, message.data, currentRoom, currentPlayer);
          break;
          
        case 'get_livekit_token':
          handleGetLiveKitToken(ws, message.data, currentRoom, currentPlayer);
          break;
          
        default:
          console.warn('알 수 없는 메시지 타입:', message.type);
      }
    } catch (error) {
      console.error('메시지 처리 오류:', error);
      ws.send(JSON.stringify({
        type: 'error',
        data: { message: '메시지 처리 중 오류가 발생했습니다.' }
      }));
    }
  });
  
  ws.on('close', () => {
    console.log('WebSocket 연결 종료');
    if (currentRoom && currentPlayer) {
      handleLeaveRoom(ws, { roomCode: currentRoom.roomCode, playerId: currentPlayer.id }, currentRoom, currentPlayer);
    }
  });
  
  ws.on('error', (error) => {
    console.error('WebSocket 오류:', error);
  });
  
  // 방 입장 처리
  function handleJoinRoom(ws, data, room, player) {
    try {
      const { roomCode, nickname, role } = data;
      const joinedRoom = roomManager.getRoom(roomCode);
      
      if (!joinedRoom) {
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: '방을 찾을 수 없습니다.' }
        }));
        return;
      }
      
      const joinedPlayer = joinedRoom.players.find(p => p.nickname === nickname);
      if (!joinedPlayer) {
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: '플레이어를 찾을 수 없습니다.' }
        }));
        return;
      }
      
      currentRoom = joinedRoom;
      currentPlayer = joinedPlayer;
      
      // WebSocket을 방에 등록
      roomManager.addWebSocketToRoom(roomCode, joinedPlayer.id, ws);
      
      // 입장 성공 응답
      ws.send(JSON.stringify({
        type: 'room_joined',
        data: {
          roomCode: joinedRoom.roomCode,
          players: joinedRoom.players,
          gameState: joinedRoom.gameState,
          livekitUrl: livekitManager.livekitUrl
        }
      }));
      
      // 다른 플레이어들에게 입장 알림
      roomManager.broadcastToRoom(roomCode, {
        type: 'player_joined',
        data: { player: joinedPlayer }
      }, joinedPlayer.id);
      
    } catch (error) {
      console.error('방 입장 오류:', error);
      ws.send(JSON.stringify({
        type: 'error',
        data: { message: '방 입장 중 오류가 발생했습니다.' }
      }));
    }
  }
  
  // 방 퇴장 처리
  function handleLeaveRoom(ws, data, room, player) {
    try {
      const { roomCode, playerId } = data;
      
      if (room && player) {
        roomManager.removeWebSocketFromRoom(roomCode, playerId);
        roomManager.broadcastToRoom(roomCode, {
          type: 'player_left',
          data: { playerId: player.id }
        });
        
        currentRoom = null;
        currentPlayer = null;
      }
    } catch (error) {
      console.error('방 퇴장 오류:', error);
    }
  }
  
  // 게임 시작 처리
  function handleStartGame(ws, message, room, player) {
    try {
      const { roomCode, playerId } = message;
      
      if (!room || !player) {
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: '방에 입장하지 않았습니다.' }
        }));
        return;
      }
      
      if (player.role !== 'host') {
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: '호스트만 게임을 시작할 수 있습니다.' }
        }));
        return;
      }
      
      gameManager.startGame(roomCode);
      
    } catch (error) {
      console.error('게임 시작 오류:', error);
      ws.send(JSON.stringify({
        type: 'error',
        data: { message: '게임 시작 중 오류가 발생했습니다.' }
      }));
    }
  }
  
  // 정답 제출 처리
  function handleSubmitAnswer(ws, message, room, player) {
    try {
      const { roomCode, playerId, emotion, timestamp } = message;
      
      if (!room || !player) {
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: '방에 입장하지 않았습니다.' }
        }));
        return;
      }
      
      gameManager.submitAnswer(roomCode, playerId, emotion, timestamp);
      
    } catch (error) {
      console.error('정답 제출 오류:', error);
      ws.send(JSON.stringify({
        type: 'error',
        data: { message: '정답 제출 중 오류가 발생했습니다.' }
      }));
    }
  }
  
  // 게임 종료 처리
  function handleEndGame(ws, message, room, player) {
    try {
      const { roomCode, playerId } = message;
      
      if (!room || !player) {
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: '방에 입장하지 않았습니다.' }
        }));
        return;
      }
      
      if (player.role !== 'host') {
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: '호스트만 게임을 종료할 수 있습니다.' }
        }));
        return;
      }
      
      gameManager.endGame(roomCode);
      
    } catch (error) {
      console.error('게임 종료 오류:', error);
      ws.send(JSON.stringify({
        type: 'error',
        data: { message: '게임 종료 중 오류가 발생했습니다.' }
      }));
    }
  }
  
  // 미디어 상태 변경 처리
  function handleMediaStatusChanged(ws, message, room, player) {
    try {
      const { roomCode, playerId, isConnected } = message;
      
      if (!room || !player) return;
      
      // 다른 플레이어들에게 미디어 상태 변경 알림
      roomManager.broadcastToRoom(roomCode, {
        type: 'media_status_changed',
        data: { playerId, isConnected }
      }, playerId);
      
    } catch (error) {
      console.error('미디어 상태 변경 오류:', error);
    }
  }
  
  // LiveKit 토큰 요청 처리
  function handleGetLiveKitToken(ws, message, room, player) {
    try {
      const { roomCode, playerName } = message;
      
      if (!room || !player) {
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: '방에 입장하지 않았습니다.' }
        }));
        return;
      }
      
      const token = roomManager.getLiveKitToken(roomCode, playerName);
      if (!token) {
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: 'LiveKit 토큰을 찾을 수 없습니다.' }
        }));
        return;
      }
      
      ws.send(JSON.stringify({
        type: 'livekit_token',
        data: {
          roomCode,
          playerName,
          token,
          livekitUrl: livekitManager.livekitUrl
        }
      }));
      
    } catch (error) {
      console.error('LiveKit 토큰 요청 오류:', error);
      ws.send(JSON.stringify({
        type: 'error',
        data: { message: 'LiveKit 토큰 요청 중 오류가 발생했습니다.' }
      }));
    }
  }
});

// 서버 시작
const PORT = process.env.PORT || 8080;
server.listen(PORT, async () => {
  console.log(`GuessExpression 게임 서버가 포트 ${PORT}에서 실행 중입니다.`);
  console.log(`HTTP 서버: http://localhost:${PORT}`);
  console.log(`WebSocket 서버: ws://localhost:${PORT}`);
  
  // LiveKit 연결 상태 확인
  try {
    const isConnected = await roomManager.checkLiveKitConnection();
    console.log(`LiveKit 서버 연결 상태: ${isConnected ? '연결됨' : '연결 안됨'}`);
    console.log(`LiveKit 서버 URL: ${livekitManager.livekitUrl}`);
  } catch (error) {
    console.error('LiveKit 서버 연결 확인 실패:', error.message);
  }
});

// 정상 종료 처리
process.on('SIGINT', async () => {
  console.log('\n서버를 종료합니다...');
  
  // LiveKit 토큰 정리
  livekitManager.cleanupAllTokens();
  
  server.close(() => {
    console.log('서버가 정상적으로 종료되었습니다.');
    process.exit(0);
  });
});

process.on('SIGTERM', async () => {
  console.log('\n서버를 종료합니다...');
  
  // LiveKit 토큰 정리
  livekitManager.cleanupAllTokens();
  
  server.close(() => {
    console.log('서버가 정상적으로 종료되었습니다.');
    process.exit(0);
  });
});
