import { v4 as uuidv4 } from 'uuid';

export class RoomManager {
  constructor() {
    this.rooms = new Map(); // roomCode -> Room
    this.roomWebSockets = new Map(); // roomCode -> Map<playerId, WebSocket>
    this.livekitManager = null; // LiveKitManager 인스턴스
  }

  // LiveKitManager 설정
  setLiveKitManager(livekitManager) {
    this.livekitManager = livekitManager;
  }

  // 방 생성
  async createRoom(roomCode, hostNickname, maxPlayers = 6) {
    if (this.rooms.has(roomCode)) {
      throw new Error('이미 존재하는 방 코드입니다.');
    }

    const hostPlayer = {
      id: uuidv4(),
      nickname: hostNickname,
      role: 'host',
      score: 0,
      isConnected: false
    };

    const room = {
      roomCode,
      host: hostNickname,
      players: [hostPlayer],
      gameState: 'waiting',
      maxPlayers,
      createdAt: new Date(),
      currentEmoji: null,
      currentStage: null,
      remainingTime: 0,
      maxTime: 0
    };

    this.rooms.set(roomCode, room);
    this.roomWebSockets.set(roomCode, new Map());

    // LiveKit 방 생성 (중앙집중식 제어)
    if (this.livekitManager) {
      try {
        await this.livekitManager.createRoom(roomCode, maxPlayers);
        console.log(`LiveKit 방 생성 완료: ${roomCode}`);
        
        // 호스트용 토큰 생성
        const token = await this.livekitManager.generateToken(roomCode, hostNickname, 'host');
        hostPlayer.livekitToken = token;
        console.log(`호스트 LiveKit 토큰 생성됨: ${roomCode} - ${hostNickname}`);
      } catch (error) {
        console.error(`LiveKit 방 생성 실패: ${roomCode}`, error.message);
        // LiveKit 방 생성 실패해도 게임 방은 생성
      }
    }

    console.log(`방 생성됨: ${roomCode} (호스트: ${hostNickname})`);
    return room;
  }

  // 방 입장
  async joinRoom(roomCode, nickname) {
    const room = this.rooms.get(roomCode);
    if (!room) {
      throw new Error('존재하지 않는 방입니다.');
    }

    if (room.players.length >= room.maxPlayers) {
      throw new Error('방이 가득 찼습니다.');
    }

    // 이미 존재하는 닉네임인지 확인
    const existingPlayer = room.players.find(p => p.nickname === nickname);
    if (existingPlayer) {
      throw new Error('이미 사용 중인 닉네임입니다.');
    }

    const newPlayer = {
      id: uuidv4(),
      nickname,
      role: 'guest',
      score: 0,
      isConnected: false
    };

    room.players.push(newPlayer);

    // LiveKit 토큰 생성
    if (this.livekitManager) {
      try {
        const token = await this.livekitManager.generateToken(roomCode, nickname, 'guest');
        newPlayer.livekitToken = token;
        console.log(`LiveKit 토큰 생성됨: ${roomCode} - ${nickname}`);
      } catch (error) {
        console.error(`LiveKit 토큰 생성 실패: ${roomCode} - ${nickname}`, error.message);
      }
    }

    console.log(`플레이어 입장: ${nickname} -> ${roomCode}`);
    return room;
  }

  // 방 조회
  getRoom(roomCode) {
    return this.rooms.get(roomCode);
  }

  // 모든 방 조회
  getAllRooms() {
    return Array.from(this.rooms.values()).map(room => ({
      roomCode: room.roomCode,
      host: room.host,
      playerCount: room.players.length,
      maxPlayers: room.maxPlayers,
      gameState: room.gameState,
      createdAt: room.createdAt
    }));
  }

  // 방 삭제
  async deleteRoom(roomCode) {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    // 모든 WebSocket 연결 해제
    const webSockets = this.roomWebSockets.get(roomCode);
    if (webSockets) {
      webSockets.forEach(ws => {
        if (ws.readyState === 1) { // OPEN
          ws.close();
        }
      });
    }

    // LiveKit 방 삭제 (중앙집중식 제어)
    if (this.livekitManager) {
      try {
        await this.livekitManager.deleteRoom(roomCode);
        console.log(`LiveKit 방 삭제 완료: ${roomCode}`);
      } catch (error) {
        console.error(`LiveKit 방 삭제 실패: ${roomCode}`, error.message);
      }
    }

    this.rooms.delete(roomCode);
    this.roomWebSockets.delete(roomCode);

    console.log(`방 삭제됨: ${roomCode}`);
    return true;
  }

  // 플레이어 제거
  async removePlayer(roomCode, playerId) {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    const playerIndex = room.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) return false;

    const removedPlayer = room.players[playerIndex];
    room.players.splice(playerIndex, 1);

    // WebSocket 연결 제거
    this.removeWebSocketFromRoom(roomCode, playerId);

    // LiveKit 참가자 퇴장 처리 (중앙집중식 제어)
    if (this.livekitManager) {
      try {
        await this.livekitManager.removeParticipant(roomCode, removedPlayer.nickname);
        console.log(`LiveKit 참가자 퇴장 완료: ${roomCode} - ${removedPlayer.nickname}`);
      } catch (error) {
        console.error(`LiveKit 참가자 퇴장 실패: ${roomCode} - ${removedPlayer.nickname}`, error.message);
      }
    }

    // 호스트가 나간 경우 새로운 호스트 지정
    if (removedPlayer.role === 'host' && room.players.length > 0) {
      room.players[0].role = 'host';
      room.host = room.players[0].nickname;
      
      // 새로운 호스트의 LiveKit 토큰 업데이트
      if (this.livekitManager) {
        try {
          const token = await this.livekitManager.generateToken(roomCode, room.players[0].nickname, 'host');
          room.players[0].livekitToken = token;
        } catch (error) {
          console.error(`새 호스트 LiveKit 토큰 생성 실패: ${roomCode}`, error.message);
        }
      }
    }

    // 방에 플레이어가 없으면 방 삭제
    if (room.players.length === 0) {
      await this.deleteRoom(roomCode);
    }

    console.log(`플레이어 제거됨: ${removedPlayer.nickname} -> ${roomCode}`);
    return true;
  }

  // WebSocket을 방에 추가
  addWebSocketToRoom(roomCode, playerId, ws) {
    const webSockets = this.roomWebSockets.get(roomCode);
    if (!webSockets) return false;

    webSockets.set(playerId, ws);

    // 플레이어 연결 상태 업데이트
    const room = this.rooms.get(roomCode);
    if (room) {
      const player = room.players.find(p => p.id === playerId);
      if (player) {
        player.isConnected = true;
      }
    }

    console.log(`WebSocket 추가됨: ${playerId} -> ${roomCode}`);
    return true;
  }

  // WebSocket을 방에서 제거
  removeWebSocketFromRoom(roomCode, playerId) {
    const webSockets = this.roomWebSockets.get(roomCode);
    if (!webSockets) return false;

    webSockets.delete(playerId);

    // 플레이어 연결 상태 업데이트
    const room = this.rooms.get(roomCode);
    if (room) {
      const player = room.players.find(p => p.id === playerId);
      if (player) {
        player.isConnected = false;
      }
    }

    console.log(`WebSocket 제거됨: ${playerId} -> ${roomCode}`);
    return true;
  }

  // 방에 메시지 브로드캐스트
  broadcastToRoom(roomCode, message, excludePlayerId = null) {
    const webSockets = this.roomWebSockets.get(roomCode);
    if (!webSockets) return;

    const messageStr = JSON.stringify(message);
    let sentCount = 0;

    webSockets.forEach((ws, playerId) => {
      if (playerId !== excludePlayerId && ws.readyState === 1) { // OPEN
        try {
          ws.send(messageStr);
          sentCount++;
        } catch (error) {
          console.error(`메시지 전송 실패 (${playerId}):`, error);
          // 연결이 끊어진 WebSocket 제거
          this.removeWebSocketFromRoom(roomCode, playerId);
        }
      }
    });

    console.log(`브로드캐스트 완료: ${roomCode} -> ${sentCount}개 클라이언트`);
  }

  // 특정 플레이어에게 메시지 전송
  sendToPlayer(roomCode, playerId, message) {
    const webSockets = this.roomWebSockets.get(roomCode);
    if (!webSockets) return false;

    const ws = webSockets.get(playerId);
    if (!ws || ws.readyState !== 1) return false; // OPEN

    try {
      ws.send(JSON.stringify(message));
      return true;
    } catch (error) {
      console.error(`플레이어 메시지 전송 실패 (${playerId}):`, error);
      this.removeWebSocketFromRoom(roomCode, playerId);
      return false;
    }
  }

  // 방 상태 업데이트
  updateRoomState(roomCode, updates) {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    Object.assign(room, updates);
    
    // LiveKit 미디어 권한 업데이트
    if (this.livekitManager && updates.gameState) {
      try {
        this.livekitManager.setGameStateMediaPermissions(roomCode, updates.gameState);
      } catch (error) {
        console.error(`LiveKit 미디어 권한 업데이트 실패: ${roomCode}`, error.message);
      }
    }
    
    return true;
  }

  // 플레이어 점수 업데이트
  updatePlayerScore(roomCode, playerId, newScore) {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    const player = room.players.find(p => p.id === playerId);
    if (!player) return false;

    player.score = newScore;
    return true;
  }

  // 플레이어 역할 변경
  async changePlayerRole(roomCode, playerId, newRole) {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    const player = room.players.find(p => p.id === playerId);
    if (!player) return false;

    player.role = newRole;

    // 호스트 변경인 경우
    if (newRole === 'host') {
      room.host = player.nickname;
    }

    // LiveKit 토큰 업데이트
    if (this.livekitManager) {
      try {
        const token = await this.livekitManager.generateToken(roomCode, player.nickname, newRole);
        player.livekitToken = token;
        console.log(`LiveKit 토큰 업데이트됨: ${roomCode} - ${player.nickname} (${newRole})`);
      } catch (error) {
        console.error(`LiveKit 토큰 업데이트 실패: ${roomCode} - ${player.nickname}`, error.message);
      }
    }

    return true;
  }

  // 연결이 끊어진 플레이어 정리
  async cleanupDisconnectedPlayers() {
    for (const [roomCode, webSockets] of this.roomWebSockets) {
      const disconnectedPlayers = [];

      webSockets.forEach((ws, playerId) => {
        if (ws.readyState !== 1) { // OPEN이 아닌 경우
          disconnectedPlayers.push(playerId);
        }
      });

      for (const playerId of disconnectedPlayers) {
        await this.removePlayer(roomCode, playerId);
      }
    }
  }

  // 방 통계 조회
  async getRoomStats() {
    const stats = {
      totalRooms: this.rooms.size,
      totalPlayers: 0,
      activeConnections: 0,
      roomsByState: {
        waiting: 0,
        playing: 0,
        finished: 0
      }
    };

    this.rooms.forEach(room => {
      stats.totalPlayers += room.players.length;
      stats.roomsByState[room.gameState]++;
    });

    this.roomWebSockets.forEach(webSockets => {
      webSockets.forEach(ws => {
        if (ws.readyState === 1) { // OPEN
          stats.activeConnections++;
        }
      });
    });

    // LiveKit 통계 추가
    if (this.livekitManager) {
      try {
        const livekitStats = await this.livekitManager.getRoomStats();
        stats.livekit = livekitStats;
      } catch (error) {
        console.error('LiveKit 통계 조회 실패:', error.message);
        stats.livekit = { totalRooms: 0, totalParticipants: 0, rooms: [] };
      }
    }

    return stats;
  }

  // LiveKit 토큰 조회
  getLiveKitToken(roomCode, playerName) {
    if (!this.livekitManager) return null;
    
    const room = this.rooms.get(roomCode);
    if (!room) return null;
    
    const player = room.players.find(p => p.nickname === playerName);
    if (!player) return null;
    
    return player.livekitToken;
  }

  // LiveKit 연결 상태 확인
  async checkLiveKitConnection() {
    if (!this.livekitManager) return false;
    
    try {
      return await this.livekitManager.checkConnection();
    } catch (error) {
      console.error('LiveKit 연결 상태 확인 실패:', error.message);
      return false;
    }
  }
}
