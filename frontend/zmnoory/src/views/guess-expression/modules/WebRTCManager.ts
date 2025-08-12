import {
  Room,
  RoomEvent,
  Participant,
  ParticipantEvent,
  Track,
  TrackPublication,
  RemoteTrack,
} from "livekit-client";
import { SignJWT } from "jose";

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

      // JWT 토큰 생성 (개발용: 클라이언트 서명)
      const token = await this.generateJWTToken(
        roomCode,
        participantName,
        role
      );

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

      // 방에 연결 (개발용 LiveKit 엔드포인트)
      await this.room.connect("wss://zmnnoory.r-e.kr/", token, {
        autoSubscribe: true,
      });

      // 기존 참가자/비디오 초기화 (후입장 대비)
      this.initializeExistingParticipants();
      this.attachExistingVideo();

      // 로컬 미디어 시작
      await this.startLocalMedia();

      this.updateState({
        isConnected: true,
        isConnecting: false,
        error: null,
      });

      this.addLog("연결 성공", "success");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.updateState({
        isConnected: false,
        isConnecting: false,
        error: message,
      });
      this.addLog(`연결 실패: ${message}`, "error");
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
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.addLog(`마이크 토글 실패: ${message}`, "error");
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
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.addLog(`카메라 토글 실패: ${message}`, "error");
    }
  }

  setVideoRef(
    participantId: string,
    videoElement: HTMLVideoElement | null
  ): void {
    if (videoElement) {
      this.videoRefs.set(participantId, videoElement);
      // 원격 참가자의 경우 기존 발행된 트랙이 있는지 확인
      this.tryAttachExistingRemoteVideo(participantId);
    } else {
      this.videoRefs.delete(participantId);
    }
  }

  setLocalVideoRef(videoElement: HTMLVideoElement | null): void {
    this.localVideoRef = videoElement;
    // 로컬 비디오가 늦게 바인딩되는 경우를 대비해 즉시 attach 시도
    this.tryAttachLocalVideo();
  }

  getState(): any {
    return { ...this.state };
  }

  clearLogs(): void {
    this.updateState({ logs: [] });
  }

  private async generateJWTToken(
    roomCode: string,
    participantName: string,
    role: "host" | "guest" = "guest"
  ): Promise<string> {
    // 개발용 더미 키 (보안상 위험, 운영 전 서버 발급으로 교체 필요)
    const apiKey = "devkey";
    const apiSecret = "webrtc-dev-secret";
    const key = new TextEncoder().encode(apiSecret);
    const now = Math.floor(Date.now() / 1000);

    const payload: any = {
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
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setIssuer(apiKey)
      .setSubject(participantName)
      .setIssuedAt(now)
      .setExpirationTime(now + 3600)
      .sign(key);

    return jwt;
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
        _publication: TrackPublication,
        participant: Participant
      ) => {
        this.addLog(
          `${participant.identity}의 ${track.kind} 트랙 구독됨`,
          "info"
        );
        if (track.kind === Track.Kind.Video) {
          this.attachRemoteVideoElement(participant.identity, track);
        }
      }
    );

    this.room.on(
      RoomEvent.TrackUnsubscribed,
      (
        track: RemoteTrack,
        _publication: TrackPublication,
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
    const participantsMap: Map<string, Participant> =
      (this.room as any).participants ?? new Map();
    participantsMap.forEach((participant: Participant) => {
      this.ensureParticipantEntry(participant);
      this.setupParticipantEvents(participant);
    });
  }

  private attachExistingVideo(): void {
    if (!this.room) return;
    const participantsMap: Map<string, Participant> =
      (this.room as any).participants ?? new Map();
    participantsMap.forEach((participant: Participant) => {
      this.tryAttachExistingRemoteVideo(participant.identity);
    });
  }

  private tryAttachExistingRemoteVideo(participantId: string): void {
    if (!this.room) return;

    const participant = (this.room as any).participants?.get?.(participantId);
    if (!participant) return;

    const videoElement = this.videoRefs.get(participantId);
    if (!videoElement) return;

    // 이미 발행된 비디오 트랙이 있는지 확인하고 구독 요청
    const videoTracks = participant.videoTracks;
    if (videoTracks && videoTracks.size > 0) {
      const firstVideoTrack = videoTracks.values().next().value;
      if (firstVideoTrack && !firstVideoTrack.isSubscribed) {
        // 구독이 안 되어 있으면 구독 요청
        firstVideoTrack
          .setSubscribed(true)
          .then(() => {
            this.addLog(
              `${participantId} 기존 비디오 트랙 구독 요청됨`,
              "info"
            );
          })
          .catch((error: unknown) => {
            const message =
              error instanceof Error ? error.message : String(error);
            this.addLog(`기존 비디오 트랙 구독 실패: ${message}`, "error");
          });
      } else if (firstVideoTrack && firstVideoTrack.track) {
        // 이미 구독되어 있으면 바로 attach
        try {
          videoElement.playsInline = true;
          videoElement.autoplay = true;
          videoElement.muted = true;
          firstVideoTrack.track.attach(videoElement);
          this.updateParticipantVideoStatus(participantId, true);
          this.addLog(`${participantId} 기존 원격 비디오 연결됨`, "success");
        } catch (error: unknown) {
          const message =
            error instanceof Error ? error.message : String(error);
          this.addLog(`기존 원격 비디오 attach 실패: ${message}`, "error");
        }
      }
    }
  }

  private attachVideoElement(
    participantId: string,
    videoElement: HTMLVideoElement | null
  ): void {
    if (!videoElement || !this.room) return;

    const participant = (this.room as any).participants?.get?.(participantId);
    if (!participant) return;

    const videoTrack = participant.getTrack(Track.Source.Camera);
    if (videoTrack && videoTrack.kind === Track.Kind.Video) {
      videoTrack.attach(videoElement);

      // 참가자 상태 업데이트
      this.updateParticipantVideoStatus(participantId, true);
    }
  }

  private attachRemoteVideoElement(
    participantId: string,
    track: RemoteTrack
  ): void {
    const videoElement = this.videoRefs.get(participantId);
    if (!videoElement) return;

    try {
      videoElement.playsInline = true;
      videoElement.autoplay = true;
      videoElement.muted = true;
      track.attach(videoElement);

      // 참가자 상태 업데이트
      this.updateParticipantVideoStatus(participantId, true);
      this.addLog(`${participantId} 원격 비디오 연결됨`, "success");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.addLog(`원격 비디오 attach 실패: ${message}`, "error");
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
      // 로컬 비디오 attach 시도 및 발행 이벤트 대응
      this.tryAttachLocalVideo();
      this.room.on(RoomEvent.LocalTrackPublished, () => {
        this.tryAttachLocalVideo();
      });
      this.addLog("로컬 미디어 시작됨", "success");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.addLog(`로컬 미디어 시작 실패: ${message}`, "error");
    }
  }

  private tryAttachLocalVideo(): void {
    if (!this.room || !this.localVideoRef) return;
    const pub = (this.room as any)?.localParticipant?.getTrackPublication?.(
      Track.Source.Camera
    );
    const track = pub?.track;
    if (!track) {
      // 발행이 아직 안 된 경우 짧게 재시도
      setTimeout(() => this.tryAttachLocalVideo(), 150);
      return;
    }
    try {
      this.localVideoRef.playsInline = true;
      this.localVideoRef.autoplay = true;
      this.localVideoRef.muted = true;
      track.attach(this.localVideoRef);
    } catch (attachError: unknown) {
      const msg =
        attachError instanceof Error
          ? attachError.message
          : String(attachError);
      this.addLog(`로컬 비디오 attach 실패: ${msg}`);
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
