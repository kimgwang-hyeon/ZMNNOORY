import { SignJWT } from 'jose';

export class LiveKitManager {
  constructor() {
    this.livekitUrl = process.env.LIVEKIT_URL || 'wss://zmnnoory.r-e.kr/webrtc/livekit';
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

  // 방별 미디어 권한 설정 (클라이언트에서 처리)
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

  // 게임 상태에 따른 미디어 권한 설정 (클라이언트에서 처리)
  setGameStateMediaPermissions(roomCode, gameState) {
    // 클라이언트에서 게임 상태에 따라 미디어 권한을 조정
    // 서버에서는 토큰만 제공하고, 실제 권한 조정은 클라이언트에서 처리
    console.log(`게임 상태 변경: ${roomCode} -> ${gameState}`);
  }

  // 방 통계 조회 (클라이언트에서 처리)
  async getRoomStats() {
    // 클라이언트에서 LiveKit 연결 상태를 직접 확인
    return {
      totalRooms: 0,
      totalParticipants: 0,
      rooms: []
    };
  }

  // 연결 상태 확인 (클라이언트에서 처리)
  async checkConnection() {
    // 클라이언트에서 LiveKit 연결 상태를 직접 확인
    console.log('LiveKit 연결 상태는 클라이언트에서 확인됩니다.');
    return true; // 클라이언트에서 실제 연결 상태 확인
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
