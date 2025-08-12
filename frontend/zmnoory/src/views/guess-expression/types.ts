// WebRTC 연결 관련 타입 정의

export interface WebRTCParticipant {
  identity: string;
  name?: string;
  score?: number;
  videoReady?: boolean;
  isLocal?: boolean;
}

export interface WebRTCLog {
  type: "info" | "success" | "warning" | "error";
  message: string;
  time: string;
}

export interface WebRTCConnectionConfig {
  wsUrl: string;
  apiKey: string;
  apiSecret: string;
  roomName: string;
  participantName: string;
}

export interface WebRTCConnectionState {
  isConnected: boolean;
  isConnecting: boolean;
  connectionStatus: string;
  participants: WebRTCParticipant[];
  logs: WebRTCLog[];
  audioEnabled: boolean;
  videoEnabled: boolean;
}

export interface WebRTCEventHandlers {
  onParticipantJoined?: (participant: WebRTCParticipant) => void;
  onParticipantLeft?: (participant: WebRTCParticipant) => void;
  onConnectionStateChanged?: (state: WebRTCConnectionState) => void;
  onError?: (error: Error) => void;
  onLog?: (log: WebRTCLog) => void;
}

export interface WebRTCVideoRefs {
  [identity: string]: HTMLVideoElement | null;
}

export interface WebRTCRoomConfig {
  adaptiveStream?: boolean;
  dynacast?: boolean;
  publishDefaults?: {
    simulcast?: boolean;
  };
}

export interface JWTTokenPayload {
  room: string;
  video: {
    room: string;
    roomJoin: boolean;
    canPublish: boolean;
    canSubscribe: boolean;
    canUpdateOwnMetadata: boolean;
  };
}

// LiveKit 관련 타입 (필요시 확장)
export interface LiveKitRoom {
  connect: (url: string, token: string) => Promise<void>;
  disconnect: () => void;
  localParticipant: {
    identity: string;
    setCameraEnabled: (enabled: boolean) => Promise<void>;
    setMicrophoneEnabled: (enabled: boolean) => Promise<void>;
    getTrackPublication: (source: any) => any;
  };
  participants: Map<string, any> | { [key: string]: any };
  on: (event: string, handler: (...args: any[]) => void) => void;
  engine: {
    connectedServerAddr?: string;
  };
}

export interface LiveKitTrack {
  kind: "video" | "audio";
  attach: (element: HTMLVideoElement) => void;
  detach: (element: HTMLVideoElement) => void;
}

export interface LiveKitPublication {
  track?: LiveKitTrack;
  isSubscribed: boolean;
  setSubscribed: (subscribed: boolean) => Promise<void>;
}

export interface LiveKitParticipant {
  identity: string;
  isLocal?: boolean;
  videoTracks?: Map<string, LiveKitPublication>;
  tracks?: Map<string, LiveKitPublication>;
  getTrackPublication: (source: any) => LiveKitPublication | undefined;
  on: (event: string, handler: (...args: any[]) => void) => void;
}
