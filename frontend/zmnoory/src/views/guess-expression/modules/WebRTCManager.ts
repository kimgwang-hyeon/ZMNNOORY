import {
  Room,
  RoomEvent,
  Participant,
  ParticipantEvent,
  Track,
  TrackPublication,
  RemoteTrack,
  LocalTrack,
} from "livekit-client";
import { JwtPayload } from "./types";

export class WebRTCManager {
  private room: Room | null = null;
  private localParticipantName: string = "";
  private roomCode: string = "";
  private videoRefs: Map<string, HTMLVideoElement> = new Map();
  private state: any = {
    isConnected: false,
    isConnecting: false,
    participants: [],
    logs: [],
    error: null,
  };
  private eventHandlers: any = {};

  constructor() {
    this.setupDefaultEventHandlers();
  }

  async connect(roomCode: string, participantName: string): Promise<void> {
    try {
      this.roomCode = roomCode;
      this.localParticipantName = participantName;
      this.updateState({ isConnecting: true, error: null });

      // JWT 토큰 생성
      const token = this.generateJWTToken(roomCode, participantName);

      // LiveKit 방 생성 및 연결
      this.room = new Room({
        adaptiveStream: true,
        dynacast: true,
        publishDefaults: {
          simulcast: true,
        },
      });

      // 방 이벤트 설정
      this.setupRoomEvents();

      // 방에 연결
      await this.room.connect("wss://your-livekit-server.com", token, {
        autoSubscribe: true,
      });

      // 로컬 미디어 시작
      await this.startLocalMedia();

      this.updateState({
        isConnected: true,
        isConnecting: false,
        error: null,
      });

      this.addLog("연결 성공", "success");
    } catch (error) {
      this.updateState({
        isConnected: false,
        isConnecting: false,
        error: error.message,
      });
      this.addLog(`연결 실패: ${error.message}`, "error");
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.room) {
      await this.room.disconnect();
      this.room = null;
    }

    // 비디오 참조 정리
    this.videoRefs.clear();

    this.updateState({
      isConnected: false,
      isConnecting: false,
      participants: [],
      error: null,
    });

    this.addLog("연결 해제됨", "info");
  }

  async toggleAudio(): Promise<void> {
    if (!this.room) return;

    try {
      if (this.room.localParticipant.isMicrophoneEnabled) {
        await this.room.localParticipant.setMicrophoneEnabled(false);
        this.addLog("마이크 비활성화", "info");
      } else {
        await this.room.localParticipant.setMicrophoneEnabled(true);
        this.addLog("마이크 활성화", "info");
      }
    } catch (error) {
      this.addLog(`마이크 토글 실패: ${error.message}`, "error");
    }
  }

  async toggleVideo(): Promise<void> {
    if (!this.room) return;

    try {
      if (this.room.localParticipant.isCameraEnabled) {
        await this.room.localParticipant.setCameraEnabled(false);
        this.addLog("카메라 비활성화", "info");
      } else {
        await this.room.localParticipant.setCameraEnabled(true);
        this.addLog("카메라 활성화", "info");
      }
    } catch (error) {
      this.addLog(`카메라 토글 실패: ${error.message}`, "error");
    }
  }

  setVideoRef(
    participantId: string,
    videoElement: HTMLVideoElement | null
  ): void {
    if (videoElement) {
      this.videoRefs.set(participantId, videoElement);
      this.attachVideoElement(participantId, videoElement);
    } else {
      this.videoRefs.delete(participantId);
    }
  }

  getState(): any {
    return { ...this.state };
  }

  clearLogs(): void {
    this.updateState({ logs: [] });
  }

  private generateJWTToken(roomCode: string, participantName: string): string {
    // 실제 구현에서는 서버에서 JWT 토큰을 생성해야 합니다
    // 여기서는 임시로 더미 토큰을 반환합니다
    const payload: JwtPayload = {
      room: roomCode,
      participant: participantName,
      exp: Math.floor(Date.now() / 1000) + 3600, // 1시간 후 만료
      iat: Math.floor(Date.now() / 1000),
    };

    // 실제 JWT 생성 로직은 서버에서 처리해야 합니다
    return btoa(JSON.stringify(payload)); // 임시 인코딩
  }

  private setupRoomEvents(): void {
    if (!this.room) return;

    this.room.on(RoomEvent.ParticipantConnected, (participant: Participant) => {
      this.addLog(`${participant.identity} 참가자가 연결됨`, "info");
      this.ensureParticipantEntry(participant);
      this.setupParticipantEvents(participant);
    });

    this.room.on(
      RoomEvent.ParticipantDisconnected,
      (participant: Participant) => {
        this.addLog(`${participant.identity} 참가자가 연결 해제됨`, "info");
        this.removeParticipant(participant.identity);
        this.disconnectParticipantVideo(participant.identity);
      }
    );

    this.room.on(
      RoomEvent.TrackSubscribed,
      (
        track: RemoteTrack,
        publication: TrackPublication,
        participant: Participant
      ) => {
        this.addLog(
          `${participant.identity}의 ${track.kind} 트랙 구독됨`,
          "info"
        );
        this.attachVideoElement(
          participant.identity,
          this.videoRefs.get(participant.identity)
        );
      }
    );

    this.room.on(
      RoomEvent.TrackUnsubscribed,
      (
        track: RemoteTrack,
        publication: TrackPublication,
        participant: Participant
      ) => {
        this.addLog(
          `${participant.identity}의 ${track.kind} 트랙 구독 해제됨`,
          "info"
        );
      }
    );

    this.room.on(RoomEvent.Disconnected, () => {
      this.addLog("방에서 연결 해제됨", "warning");
      this.updateState({ isConnected: false });
    });

    this.room.on(RoomEvent.Reconnecting, () => {
      this.addLog("재연결 시도 중...", "warning");
    });

    this.room.on(RoomEvent.Reconnected, () => {
      this.addLog("재연결 성공", "success");
    });
  }

  private setupParticipantEvents(participant: Participant): void {
    participant.on(
      ParticipantEvent.TrackMuted,
      (publication: TrackPublication) => {
        this.addLog(
          `${participant.identity}의 ${publication.track?.kind} 음소거됨`,
          "info"
        );
      }
    );

    participant.on(
      ParticipantEvent.TrackUnmuted,
      (publication: TrackPublication) => {
        this.addLog(
          `${participant.identity}의 ${publication.track?.kind} 음소거 해제됨`,
          "info"
        );
      }
    );

    participant.on(
      ParticipantEvent.TrackPublished,
      (publication: TrackPublication) => {
        this.addLog(
          `${participant.identity}의 ${publication.track?.kind} 트랙 발행됨`,
          "info"
        );
      }
    );

    participant.on(
      ParticipantEvent.TrackUnpublished,
      (publication: TrackPublication) => {
        this.addLog(
          `${participant.identity}의 ${publication.track?.kind} 트랙 발행 해제됨`,
          "info"
        );
      }
    );
  }

  private ensureParticipantEntry(participant: Participant): void {
    const existingIndex = this.state.participants.findIndex(
      (p: any) => p.identity === participant.identity
    );

    if (existingIndex === -1) {
      const newParticipant = {
        identity: participant.identity,
        name: participant.identity,
        isLocal: participant.identity === this.room?.localParticipant.identity,
        videoReady: false,
        audioReady: false,
        score: 0,
      };

      this.updateState({
        participants: [...this.state.participants, newParticipant],
      });
    }
  }

  private removeParticipant(participantId: string): void {
    this.updateState({
      participants: this.state.participants.filter(
        (p: any) => p.identity !== participantId
      ),
    });
  }

  private initializeExistingParticipants(): void {
    if (!this.room) return;

    this.room.participants.forEach((participant) => {
      this.ensureParticipantEntry(participant);
      this.setupParticipantEvents(participant);
    });
  }

  private attachExistingVideo(): void {
    if (!this.room) return;

    this.room.participants.forEach((participant) => {
      const videoElement = this.videoRefs.get(participant.identity);
      if (videoElement) {
        this.attachVideoElement(participant.identity, videoElement);
      }
    });
  }

  private attachVideoElement(
    participantId: string,
    videoElement: HTMLVideoElement | null
  ): void {
    if (!videoElement || !this.room) return;

    const participant = this.room.participants.get(participantId);
    if (!participant) return;

    const videoTrack = participant.getTrack(Track.Source.Camera);
    if (videoTrack && videoTrack.kind === Track.Kind.Video) {
      videoTrack.attach(videoElement);

      // 참가자 상태 업데이트
      this.updateParticipantVideoStatus(participantId, true);
    }
  }

  private detachVideoElement(participantId: string): void {
    const videoElement = this.videoRefs.get(participantId);
    if (videoElement) {
      videoElement.srcObject = null;
      this.updateParticipantVideoStatus(participantId, false);
    }
  }

  private disconnectParticipantVideo(participantId: string): void {
    this.detachVideoElement(participantId);
    this.videoRefs.delete(participantId);
  }

  private async startLocalMedia(): Promise<void> {
    if (!this.room) return;

    try {
      await this.room.localParticipant.setCameraEnabled(true);
      await this.room.localParticipant.setMicrophoneEnabled(true);
      this.addLog("로컬 미디어 시작됨", "success");
    } catch (error) {
      this.addLog(`로컬 미디어 시작 실패: ${error.message}`, "error");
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

    // 이벤트 핸들러 호출
    if (this.eventHandlers.onLog) {
      this.eventHandlers.onLog(log);
    }
  }

  private updateState(newState: any): void {
    this.state = { ...this.state, ...newState };

    // 상태 변경 이벤트 핸들러 호출
    if (this.eventHandlers.onStateChange) {
      this.eventHandlers.onStateChange(this.state);
    }
  }

  private updateParticipantVideoStatus(
    participantId: string,
    videoReady: boolean
  ): void {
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

  // 이벤트 핸들러 설정 메서드
  setEventHandlers(handlers: any): void {
    this.eventHandlers = { ...this.eventHandlers, ...handlers };
  }

  // 현재 상태 반환
  getCurrentState(): any {
    return this.state;
  }
}
