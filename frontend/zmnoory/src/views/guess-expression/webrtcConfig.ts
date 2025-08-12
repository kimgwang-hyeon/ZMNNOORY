// WebRTC 연결 설정

export const WEBRTC_CONFIG = {
  // LiveKit 서버 설정
  wsUrl: "wss://zmnnoory.r-e.kr/",
  apiKey: "devkey",
  apiSecret: "webrtc-dev-secret",

  // 방 설정
  defaultRoomName: "guess-expression-room",

  // 미디어 설정
  mediaConstraints: {
    video: {
      width: { ideal: 1280 },
      height: { ideal: 720 },
      frameRate: { ideal: 30 },
    },
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  },

  // 연결 설정
  connectionTimeout: 10000, // 10초
  reconnectAttempts: 3,
  reconnectDelay: 2000, // 2초

  // 비디오 품질 설정
  videoQuality: {
    low: {
      width: 640,
      height: 480,
      frameRate: 15,
    },
    medium: {
      width: 1280,
      height: 720,
      frameRate: 30,
    },
    high: {
      width: 1920,
      height: 1080,
      frameRate: 30,
    },
  },
};

// 환경별 설정
export const getWebRTCConfig = (
  environment: "development" | "production" = "development"
) => {
  if (environment === "production") {
    return {
      ...WEBRTC_CONFIG,
      wsUrl: "wss://your-production-server.com/",
      apiKey: process.env.VITE_LIVEKIT_API_KEY || WEBRTC_CONFIG.apiKey,
      apiSecret: process.env.VITE_LIVEKIT_API_SECRET || WEBRTC_CONFIG.apiSecret,
    };
  }

  return WEBRTC_CONFIG;
};

// 방 코드 생성 함수
export const generateRoomCode = (): string => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// 방 코드 유효성 검사
export const validateRoomCode = (code: string): boolean => {
  return /^[A-Z0-9]{6}$/.test(code);
};
