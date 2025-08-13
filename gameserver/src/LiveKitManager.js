import { SignJWT } from 'jose';
import axios from 'axios';

export class LiveKitManager {
  constructor() {
    this.livekitUrl = process.env.LIVEKIT_URL || 'wss://zmnnoory.r-e.kr';
    this.apiKey = process.env.LIVEKIT_API_KEY || 'devkey';
    this.apiSecret = process.env.LIVEKIT_API_SECRET || 'webrtc-dev-secret';
    
    // 방별 LiveKit 토큰 관리
    this.roomTokens = new Map(); // roomCode -> Map<playerId, token>
  }

  // LiveKit 토큰 생성 (클라이언트용)
  async generateToken(roomCode, participantName, role = 'guest') {
    try {
      const key = new TextEncoder().encode(this.apiSecret);
      const now = Math.floor(Date.now() / 1000);

      const payload = {
        room: roomCode,
        video: {
          room: roomCode,
          roomJoin: true,
          canPublish: true,
          canSubscribe: true,
          canPublishData: true,
        },
      };

      const jwt = await new SignJWT(payload)
        .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
        .setIssuer(this.apiKey)
        .setSubject(participantName)
        .setIssuedAt(now)
        .setExpirationTime(now + 3600)
        .sign(key);

      // 토큰 저장
      if (!this.roomTokens.has(roomCode)) {
        this.roomTokens.set(roomCode, new Map());
      }
      this.roomTokens.get(roomCode).set(participantName, jwt);
      
      return jwt;
    } catch (error) {
      console.error('JWT 토큰 생성 실패:', error);
      throw error;
    }
  }

  // 서버 토큰 생성 (Twirp API 호출용)
  async generateServerToken() {
    try {
      const key = new TextEncoder().encode(this.apiSecret);
      const now = Math.floor(Date.now() / 1000);

      const payload = {
        room: '*',
        video: {
          room: '*',
          roomJoin: true,
          roomCreate: true,
          roomAdmin: true,
          canPublish: true,
          canSubscribe: true,
          canPublishData: true,
        },
      };

      const jwt = await new SignJWT(payload)
        .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
        .setIssuer(this.apiKey)
        .setSubject('game-server')
        .setIssuedAt(now)
        .setExpirationTime(now + 3600)
        .sign(key);

      return jwt;
    } catch (error) {
      console.error('서버 JWT 토큰 생성 실패:', error);
      throw error;
    }
  }

  // 방 생성 (Twirp API 사용)
  async createRoom(roomCode, maxParticipants = 6) {
    try {
      const serverToken = await this.generateServerToken();
      
      const response = await axios.post(
        `${this.livekitUrl.replace('wss://', 'https://')}/twirp/livekit.RoomService/CreateRoom`,
        {
          name: roomCode,
          empty_timeout: 300, // 5분
          max_participants: maxParticipants,
          metadata: JSON.stringify({
            gameType: 'guess-expression',
            createdAt: new Date().toISOString()
          })
        },
        {
          headers: {
            'Authorization': `Bearer ${serverToken}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );

      console.log(`LiveKit 방 생성됨: ${roomCode}`);
      return response.data;
    } catch (error) {
      console.error(`LiveKit 방 생성 실패: ${roomCode}`, error.message);
      // 방이 이미 존재하는 경우는 성공으로 처리
      if (error.response?.status === 409) {
        console.log(`LiveKit 방이 이미 존재함: ${roomCode}`);
        return { name: roomCode };
      }
      throw error;
    }
  }

  // 방 삭제 (Twirp API 사용)
  async deleteRoom(roomCode) {
    try {
      const serverToken = await this.generateServerToken();
      
      await axios.post(
        `${this.livekitUrl.replace('wss://', 'https://')}/twirp/livekit.RoomService/DeleteRoom`,
        {
          room: roomCode
        },
        {
          headers: {
            'Authorization': `Bearer ${serverToken}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );

      // 토큰 정리
      this.roomTokens.delete(roomCode);
      
      console.log(`LiveKit 방 삭제됨: ${roomCode}`);
      return true;
    } catch (error) {
      console.error(`LiveKit 방 삭제 실패: ${roomCode}`, error.message);
      return false;
    }
  }

  // 방 정보 조회 (Twirp API 사용)
  async getRoomInfo(roomCode) {
    try {
      const serverToken = await this.generateServerToken();
      
      const response = await axios.post(
        `${this.livekitUrl.replace('wss://', 'https://')}/twirp/livekit.RoomService/ListRooms`,
        {},
        {
          headers: {
            'Authorization': `Bearer ${serverToken}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );

      const room = response.data.rooms?.find(r => r.name === roomCode);
      return room || null;
    } catch (error) {
      console.error(`LiveKit 방 정보 조회 실패: ${roomCode}`, error.message);
      return null;
    }
  }

  // 참가자 목록 조회 (Twirp API 사용)
  async getParticipants(roomCode) {
    try {
      const serverToken = await this.generateServerToken();
      
      const response = await axios.post(
        `${this.livekitUrl.replace('wss://', 'https://')}/twirp/livekit.RoomService/ListParticipants`,
        {
          room: roomCode
        },
        {
          headers: {
            'Authorization': `Bearer ${serverToken}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );

      return response.data.participants || [];
    } catch (error) {
      console.error(`LiveKit 참가자 목록 조회 실패: ${roomCode}`, error.message);
      return [];
    }
  }

  // 참가자 퇴장 처리 (Twirp API 사용)
  async removeParticipant(roomCode, participantIdentity) {
    try {
      const serverToken = await this.generateServerToken();
      
      await axios.post(
        `${this.livekitUrl.replace('wss://', 'https://')}/twirp/livekit.RoomService/RemoveParticipant`,
        {
          room: roomCode,
          participant: participantIdentity
        },
        {
          headers: {
            'Authorization': `Bearer ${serverToken}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );

      console.log(`LiveKit 참가자 퇴장: ${roomCode} - ${participantIdentity}`);
      return true;
    } catch (error) {
      console.error(`LiveKit 참가자 퇴장 실패: ${roomCode} - ${participantIdentity}`, error.message);
      return false;
    }
  }

  // 방별 미디어 권한 설정
  setMediaPermissions(roomCode, participantName, permissions) {
    const {
      canPublishVideo = true,
      canPublishAudio = true,
      canSubscribe = true,
      videoQuality = 'medium'
    } = permissions;

    // 토큰에 미디어 권한 정보 추가
    if (this.roomTokens.has(roomCode)) {
      const roomTokenMap = this.roomTokens.get(roomCode);
      const token = roomTokenMap.get(participantName);
      
      if (token) {
        // 토큰에 메타데이터로 권한 정보 저장
        const tokenData = {
          token,
          permissions: {
            canPublishVideo,
            canPublishAudio,
            canSubscribe,
            videoQuality
          }
        };
        roomTokenMap.set(participantName, tokenData);
      }
    }
  }

  // 게임 상태에 따른 미디어 권한 설정
  async setGameStateMediaPermissions(roomCode, gameState) {
    try {
      const participants = await this.getParticipants(roomCode);
      
      participants.forEach(participant => {
        const isHost = participant.metadata?.role === 'host';
        
        let permissions = {
          canPublishVideo: true,
          canPublishAudio: false,
          canSubscribe: true,
          videoQuality: 'medium'
        };

        // 게임 상태에 따른 권한 조정
        switch (gameState) {
          case 'waiting':
            permissions.canPublishVideo = isHost;
            permissions.canPublishAudio = false;
            break;
          case 'playing':
            permissions.canPublishVideo = true;
            permissions.canPublishAudio = isHost; // 호스트만 오디오
            break;
          case 'finished':
            permissions.canPublishVideo = false;
            permissions.canPublishAudio = false;
            break;
        }

        this.setMediaPermissions(roomCode, participant.identity, permissions);
      });
    } catch (error) {
      console.error(`미디어 권한 설정 실패: ${roomCode}`, error.message);
    }
  }

  // 방 통계 조회 (Twirp API 사용)
  async getRoomStats() {
    try {
      const serverToken = await this.generateServerToken();
      
      const response = await axios.post(
        `${this.livekitUrl.replace('wss://', 'https://')}/twirp/livekit.RoomService/ListRooms`,
        {},
        {
          headers: {
            'Authorization': `Bearer ${serverToken}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );

      const rooms = response.data.rooms || [];
      const gameRooms = rooms.filter(room => 
        room.metadata && JSON.parse(room.metadata).gameType === 'guess-expression'
      );

      return {
        totalRooms: gameRooms.length,
        totalParticipants: gameRooms.reduce((sum, room) => sum + (room.num_participants || 0), 0),
        rooms: gameRooms.map(room => ({
          name: room.name,
          participants: room.num_participants || 0,
          createdAt: room.metadata ? JSON.parse(room.metadata).createdAt : null
        }))
      };
    } catch (error) {
      console.error('LiveKit 방 통계 조회 실패:', error.message);
      return {
        totalRooms: 0,
        totalParticipants: 0,
        rooms: []
      };
    }
  }

  // 연결 상태 확인 (Twirp API 사용)
  async checkConnection() {
    try {
      const serverToken = await this.generateServerToken();
      
      console.log('생성된 서버 토큰:', serverToken.substring(0, 50) + '...');
      console.log('LiveKit URL:', this.livekitUrl);
      
      const response = await axios.post(
        `${this.livekitUrl.replace('wss://', 'https://')}/twirp/livekit.RoomService/ListRooms`,
        {},
        {
          headers: {
            'Authorization': `Bearer ${serverToken}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          timeout: 5000
        }
      );
      
      console.log('LiveKit API 응답:', response.status, response.data);
      return response.status === 200;
    } catch (error) {
      console.error('LiveKit 서버 연결 확인 실패:', error.message);
      console.error('응답 상태:', error.response?.status);
      console.error('응답 데이터:', error.response?.data);
      
      if (error.response?.status === 401 || error.response?.status === 403) {
        console.log('LiveKit 서버에 연결되었지만 인증에 실패했습니다.');
        return true; // 연결은 되었지만 인증 문제
      }
      
      return false;
    }
  }

  // 토큰 정리
  cleanupTokens(roomCode) {
    this.roomTokens.delete(roomCode);
  }

  // 모든 토큰 정리
  cleanupAllTokens() {
    this.roomTokens.clear();
  }

  // LiveKit 토큰 조회
  getLiveKitToken(roomCode, participantName) {
    if (!this.roomTokens.has(roomCode)) {
      return null;
    }
    
    const roomTokenMap = this.roomTokens.get(roomCode);
    const tokenData = roomTokenMap.get(participantName);
    
    return tokenData?.token || null;
  }
}
