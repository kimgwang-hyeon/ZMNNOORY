import { Room, RoomEvent, Participant, Track, TrackPublication, RemoteTrack, DataPacket_Kind } from 'livekit-client';
import * as jose from 'jose';

const GAME_SERVER_URL = (import.meta as any).env?.VITE_GAME_SERVER_URL || 'http://localhost:8080';

export class WebRTCManager {
  private room: Room | null = null;
  private videoRefs: Map<string, HTMLVideoElement> = new Map();
  private localVideoRef: HTMLVideoElement | null = null;
  private state: any = {
    isConnected: false,
    isConnecting: false,
    participants: [],
    logs: [],
    error: null,
  };
  private eventHandlers: any = {};
  private roomCode: string = "";
  private participantName: string = "";

  constructor() {
    this.setupDefaultEventHandlers();
  }

  async connect(
    roomCode: string,
    participantName: string,
    role: "host" | "guest" = "guest"
  ): Promise<void> {
    try {
      this.updateState({ isConnecting: true, error: null });
      this.roomCode = roomCode;
      this.participantName = participantName;

      // 서버에서 LiveKit 토큰과 URL 조회 시도
      let token: string | null = null;
      let serverUrl: string = 'wss://zmnnoory.r-e.kr/webrtc/livekit';

      try {
        const resp = await fetch(`${GAME_SERVER_URL}/rooms/${encodeURIComponent(roomCode)}/token/${encodeURIComponent(participantName)}`);
        if (resp.ok) {
          const data = await resp.json();
          token = data.token;
          if (data.livekitUrl) {
            serverUrl = data.livekitUrl;
          }
          this.addLog('서버 발급 LiveKit 토큰 사용', 'info');
        } else {
          this.addLog('서버 토큰 조회 실패, 로컬 토큰 생성으로 대체', 'warning');
        }
      } catch (_err) {
        this.addLog('서버 토큰 조회 오류, 로컬 토큰 생성으로 대체', 'warning');
      }

      // 서버 토큰이 없으면 (임시) 클라이언트에서 토큰 생성
      if (!token) {
        token = await this.generateJWTToken(roomCode, participantName);
      }

      // Room 생성 및 연결
      this.room = new Room({
        adaptiveStream: true,
        dynacast: true,
        publishDefaults: {
          simulcast: true,
        },
      });

      // Room 이벤트 설정
      this.setupRoomEvents();

      // LiveKit 서버에 연결
      await this.room.connect(serverUrl, token, {
        autoSubscribe: true,
        rtcConfig: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
          ]
        }
      });

      // 로컬 미디어 시작
      await this.startLocalMedia();

      // 기존 참가자들 초기화
      this.initializeExistingParticipants();

      this.updateState({
        isConnected: true,
        isConnecting: false,
        error: null,
      });

      this.addLog("LiveKit 서버 연결 성공", "success");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.updateState({
        isConnected: false,
        isConnecting: false,
        error: message,
      });
      this.addLog(`LiveKit 연결 실패: ${message}`, "error");
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.room) {
      this.room.disconnect();
      this.room = null;
    }

    // 비디오 참조 정리
    this.videoRefs.clear();
    this.localVideoRef = null;

    this.updateState({
      isConnected: false,
      isConnecting: false,
      participants: [],
      error: null,
    });

    this.addLog("LiveKit 연결 해제됨", "info");
  }

  async toggleAudio(): Promise<void> {
    if (!this.room) return;

    const localParticipant = this.room.localParticipant;
    if (localParticipant.isMicrophoneEnabled) {
      await localParticipant.setMicrophoneEnabled(false);
      this.addLog("마이크 비활성화", "info");
    } else {
      await localParticipant.setMicrophoneEnabled(true);
      this.addLog("마이크 활성화", "info");
    }
  }

  async toggleVideo(): Promise<void> {
    if (!this.room) return;

    const localParticipant = this.room.localParticipant;
    if (localParticipant.isCameraEnabled) {
      await localParticipant.setCameraEnabled(false);
      this.addLog("카메라 비활성화", "info");
    } else {
      await localParticipant.setCameraEnabled(true);
      this.addLog("카메라 활성화", "info");
    }
  }

  // 데이터 패킷 전송 (게임 상태 동기화용)
  async sendDataPacket(data: any): Promise<void> {
    if (!this.room) return;

    try {
      const dataBuffer = new TextEncoder().encode(JSON.stringify(data));
      await this.room.localParticipant.publishData(dataBuffer);
      this.addLog("데이터 패킷 전송됨", "info");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.addLog(`데이터 패킷 전송 실패: ${message}`, "error");
    }
  }

  setVideoRef(
    participantId: string,
    videoElement: HTMLVideoElement | null
  ): void {
    if (videoElement) {
      this.videoRefs.set(participantId, videoElement);
      this.attachExistingVideoForParticipant(participantId);
    } else {
      this.videoRefs.delete(participantId);
    }
  }

  setLocalVideoRef(videoElement: HTMLVideoElement | null): void {
    this.localVideoRef = videoElement;
    this.tryAttachLocalVideo();
  }

  getState(): any {
    return { ...this.state };
  }

  clearLogs(): void {
    this.updateState({ logs: [] });
  }

  private async generateJWTToken(roomName: string, participantName: string): Promise<string> {
    const encoder = new TextEncoder();
    const keyData = encoder.encode('devkey');
    const key = await crypto.subtle.importKey('raw', keyData, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);

    const payload = {
      room: roomName,
      video: {
        room: roomName,
        roomJoin: true,
        canPublish: true,
        canSubscribe: true,
        canPublishData: true,
      },
      iss: 'devkey',
      sub: participantName,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    };

    const token = await new jose.SignJWT(payload)
      .setProtectedHeader({ alg: 'HS256' })
      .sign(key);

    return token;
  }

  private setupRoomEvents(): void {
    if (!this.room) return;

    this.room.on(RoomEvent.ParticipantConnected, (participant: Participant) => {
      this.addLog(`${participant.identity} 참가자가 연결됨`, "info");
      this.ensureParticipantEntry(participant);
      this.setupParticipantEvents(participant);
    });

    this.room.on(RoomEvent.ParticipantDisconnected, (participant: Participant) => {
      this.addLog(`${participant.identity} 참가자가 연결 해제됨`, "info");
      this.removeParticipant(participant);
    });

    this.room.on(RoomEvent.DataReceived, (payload: Uint8Array, participant?: any) => {
      try {
        const data = JSON.parse(new TextDecoder().decode(payload));
        this.addLog(`${participant?.identity || 'Unknown'}로부터 데이터 수신: ${JSON.stringify(data)}`, "info");
        this.handleGameEvent(data, participant?.identity || 'Unknown');
      } catch (error) {
        console.error("데이터 패킷 파싱 실패:", error);
      }
    });
  }

  private setupParticipantEvents(participant: Participant): void {
    participant.on('trackSubscribed', (track: RemoteTrack, publication: TrackPublication) => {
      this.attachRemoteVideoElement(participant.identity, track);
    });

    participant.on('trackUnsubscribed', (track: RemoteTrack) => {
      this.disconnectParticipantVideo(participant.identity);
    });
  }

  private ensureParticipantEntry(participant: Participant): void {
    const existingParticipant = this.state.participants.find((p: any) => p.identity === participant.identity);
    if (!existingParticipant) {
      const newParticipant = {
        identity: participant.identity,
        name: participant.identity,
        isLocal: participant.isLocal,
        videoReady: false,
        audioReady: false,
        score: 0,
      };
      this.updateState({
        participants: [...this.state.participants, newParticipant],
      });
    }
  }

  private removeParticipant(participant: Participant): void {
    this.updateState({
      participants: this.state.participants.filter((p: any) => p.identity !== participant.identity),
    });
    this.disconnectParticipantVideo(participant.identity);
  }

  private initializeExistingParticipants(): void {
    if (!this.room) return;

    this.room.participants.forEach((participant) => {
      this.ensureParticipantEntry(participant);
      this.setupParticipantEvents(participant);
      this.attachExistingVideoForParticipant(participant.identity);
    });
  }

  private attachExistingVideoForParticipant(participantId: string): void {
    if (!this.room) return;

    const participant = this.room.participants.get(participantId);
    if (participant) {
      const videoTrack = participant.getTrack(Track.Source.Camera);
      if (videoTrack) {
        videoTrack.attach();
      }
    }
  }

  private attachRemoteVideoElement(participantId: string, track: RemoteTrack): void {
    const videoElement = this.videoRefs.get(participantId);
    if (videoElement && track.kind === Track.Kind.Video) {
      track.attach(videoElement);
      this.updateParticipantVideoStatus(participantId, true);
      this.addLog(`${participantId} 원격 비디오 연결됨`, "success");
    }
  }

  private disconnectParticipantVideo(participantId: string): void {
    const videoElement = this.videoRefs.get(participantId);
    if (videoElement) {
      videoElement.srcObject = null;
      this.updateParticipantVideoStatus(participantId, false);
    }
  }

  private async startLocalMedia(): Promise<void> {
    if (!this.room) return;

    try {
      await this.room.localParticipant.enableCameraAndMicrophone();
      this.addLog("로컬 미디어 활성화됨", "success");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.addLog(`로컬 미디어 활성화 실패: ${message}`, "error");
      throw error;
    }
  }

  private tryAttachLocalVideo(): void {
    if (!this.localVideoRef || !this.room) return;

    const localParticipant = this.room.localParticipant;
    const videoTrack = localParticipant.getTrack(Track.Source.Camera);
    if (videoTrack) {
      videoTrack.attach(this.localVideoRef);
    }
  }

  private handleGameEvent(data: any, senderId: string): void {
    switch (data.type) {
      case 'game_start':
        this.addLog(`게임 시작 - ${senderId}`, "info");
        break;
      case 'answer_submit':
        this.addLog(`${senderId} 답변 제출: ${data.answer}`, "info");
        break;
      case 'game_end':
        this.addLog(`게임 종료 - ${senderId}`, "info");
        break;
      default:
        this.addLog(`알 수 없는 게임 이벤트: ${data.type}`, "warning");
    }
  }

  private addLog(
    message: string,
    type: "info" | "success" | "warning" | "error" = "info"
  ): void {
    const log = {
      id: Date.now(),
      message,
      type,
      timestamp: new Date().toISOString(),
    };

    this.updateState({
      logs: [...this.state.logs, log],
    });

    if (this.eventHandlers.onLog) {
      this.eventHandlers.onLog(log);
    }
  }

  private updateState(newState: any): void {
    this.state = { ...this.state, ...newState };

    if (this.eventHandlers.onStateChange) {
      this.eventHandlers.onStateChange(this.state);
    }
  }

  private updateParticipantVideoStatus(participantId: string, videoReady: boolean): void {
    this.updateState({
      participants: this.state.participants.map((p: any) =>
        p.identity === participantId ? { ...p, videoReady } : p
      ),
    });
  }

  private setupDefaultEventHandlers(): void {
    this.eventHandlers = {
      onStateChange: null,
      onLog: null,
    };
  }

  setEventHandlers(handlers: any): void {
    this.eventHandlers = { ...this.eventHandlers, ...handlers };
  }

  getCurrentState(): any {
    return this.state;
  }
}
