import { Room, RoomEvent, Track } from "livekit-client";
import { SignJWT } from "jose";
import { markRaw } from "vue";
import type {
  WebRTCParticipant,
  WebRTCLog,
  WebRTCConnectionConfig,
  WebRTCConnectionState,
  WebRTCEventHandlers,
  WebRTCVideoRefs,
  WebRTCRoomConfig,
  JWTTokenPayload,
  LiveKitRoom,
  LiveKitTrack,
  LiveKitPublication,
  LiveKitParticipant,
} from "./types";

export class WebRTCManager {
  private room: LiveKitRoom | null = null;
  private videoRefs: WebRTCVideoRefs = {};
  private state: WebRTCConnectionState = {
    isConnected: false,
    isConnecting: false,
    connectionStatus: "⚪ 연결 대기 중",
    participants: [],
    logs: [],
    audioEnabled: true,
    videoEnabled: true,
  };

  private eventHandlers: WebRTCEventHandlers = {};
  private config: WebRTCConnectionConfig;

  constructor(
    config: WebRTCConnectionConfig,
    eventHandlers?: WebRTCEventHandlers
  ) {
    this.config = config;
    if (eventHandlers) {
      this.eventHandlers = eventHandlers;
    }
  }

  /**
   * 방에 연결
   */
  async connect(): Promise<void> {
    if (this.state.isConnecting || this.state.isConnected) {
      return;
    }

    this.updateState({
      isConnecting: true,
      connectionStatus: "🔄 연결 중...",
    });

    this.addLog("info", `방 "${this.config.roomName}"에 연결을 시도합니다...`);

    try {
      // JWT 토큰 생성
      const token = await this.generateJWTToken();
      this.addLog("info", "JWT 토큰이 생성되었습니다.");

      // LiveKit Room 생성
      this.room = markRaw(
        new Room({
          adaptiveStream: true,
          dynacast: true,
          publishDefaults: {
            simulcast: true,
          },
        } as WebRTCRoomConfig)
      );

      this.setupRoomEvents();

      // 연결 시도
      await this.room.connect(this.config.wsUrl, token);

      this.updateState({
        isConnected: true,
        isConnecting: false,
        connectionStatus: "🟢 연결됨",
      });

      this.addLog("success", "방에 성공적으로 연결되었습니다!");

      // 이미 방에 있던 참가자들의 트랙 초기화
      await this.initializeExistingParticipants();

      // 로컬 미디어 스트림 시작
      await this.startLocalMedia();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "알 수 없는 오류";
      this.addLog("error", `연결 실패: ${errorMessage}`);
      this.updateState({
        isConnected: false,
        isConnecting: false,
        connectionStatus: "🔴 연결 실패",
      });
      this.eventHandlers.onError?.(
        error instanceof Error ? error : new Error(errorMessage)
      );
    }
  }

  /**
   * 방 연결 해제
   */
  disconnect(): void {
    if (this.room) {
      this.room.disconnect();
      this.room = null;
    }

    this.updateState({
      isConnected: false,
      isConnecting: false,
      connectionStatus: "⚪ 연결 대기 중",
      participants: [],
    });

    this.addLog("info", "연결이 해제되었습니다.");
  }

  /**
   * 오디오 토글
   */
  async toggleAudio(): Promise<void> {
    if (!this.room) return;

    try {
      this.state.audioEnabled = !this.state.audioEnabled;
      await this.room.localParticipant.setMicrophoneEnabled(
        this.state.audioEnabled
      );
      this.addLog(
        "info",
        `마이크가 ${this.state.audioEnabled ? "켜졌" : "꺼졌"}습니다.`
      );
      this.notifyStateChange();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "알 수 없는 오류";
      this.addLog("error", `마이크 토글 실패: ${errorMessage}`);
    }
  }

  /**
   * 비디오 토글
   */
  async toggleVideo(): Promise<void> {
    if (!this.room) return;

    try {
      this.state.videoEnabled = !this.state.videoEnabled;
      await this.room.localParticipant.setCameraEnabled(
        this.state.videoEnabled
      );
      this.addLog(
        "info",
        `카메라가 ${this.state.videoEnabled ? "켜졌" : "꺼졌"}습니다.`
      );
      this.notifyStateChange();
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "알 수 없는 오류";
      this.addLog("error", `카메라 토글 실패: ${errorMessage}`);
    }
  }

  /**
   * 비디오 요소 참조 설정
   */
  setVideoRef(identity: string, element: HTMLVideoElement | null): void {
    if (element) {
      this.videoRefs[identity] = element;
    } else {
      delete this.videoRefs[identity];
    }
  }

  /**
   * 현재 상태 반환
   */
  getState(): WebRTCConnectionState {
    return { ...this.state };
  }

  /**
   * 로그 지우기
   */
  clearLogs(): void {
    this.state.logs = [];
    this.addLog("info", "로그가 지워졌습니다.");
  }

  /**
   * JWT 토큰 생성
   */
  private async generateJWTToken(): Promise<string> {
    const key = new TextEncoder().encode(this.config.apiSecret);
    const now = Math.floor(Date.now() / 1000);
    const payload: JWTTokenPayload = {
      room: this.config.roomName,
      video: {
        room: this.config.roomName,
        roomJoin: true,
        canPublish: true,
        canSubscribe: true,
        canUpdateOwnMetadata: true,
      },
    };

    const jwt = await new SignJWT(payload)
      .setProtectedHeader({ alg: "HS256", typ: "JWT" })
      .setIssuer(this.config.apiKey)
      .setSubject(`user-${Date.now()}`)
      .setIssuedAt(now)
      .setExpirationTime(now + 3600)
      .sign(key);

    return jwt;
  }

  /**
   * 방 이벤트 설정
   */
  private setupRoomEvents(): void {
    if (!this.room) return;

    this.room.on(RoomEvent.Connected, () => {
      this.addLog("success", "방에 연결되었습니다.");
    });

    this.room.on(
      RoomEvent.ParticipantConnected,
      (participant: LiveKitParticipant) => {
        const newParticipant: WebRTCParticipant = {
          identity: participant.identity,
          name: participant.identity,
          score: 0,
          videoReady: false,
        };

        this.state.participants.push(newParticipant);
        this.addLog("info", `${participant.identity}님이 입장했습니다.`);
        this.setupParticipantEvents(participant);
        this.eventHandlers.onParticipantJoined?.(newParticipant);
        this.notifyStateChange();
      }
    );

    this.room.on(
      RoomEvent.ParticipantDisconnected,
      (participant: LiveKitParticipant) => {
        const leftParticipant = this.state.participants.find(
          (p) => p.identity === participant.identity
        );
        this.state.participants = this.state.participants.filter(
          (p) => p.identity !== participant.identity
        );
        this.addLog("info", `${participant.identity}님이 퇴장했습니다.`);
        this.disconnectParticipantVideo(participant.identity);

        if (leftParticipant) {
          this.eventHandlers.onParticipantLeft?.(leftParticipant);
        }
        this.notifyStateChange();
      }
    );

    this.room.on(RoomEvent.Disconnected, () => {
      this.addLog("warning", "방 연결이 끊어졌습니다.");
      this.disconnect();
    });

    this.room.on(RoomEvent.Error, (error: any) => {
      this.addLog("error", `방 오류: ${error.message}`);
      this.eventHandlers.onError?.(error);
    });

    // 트랙 이벤트
    this.room.on(
      RoomEvent.TrackPublished,
      async (pub: LiveKitPublication, participant: LiveKitParticipant) => {
        try {
          if (
            pub?.isSubscribed === false &&
            typeof pub.setSubscribed === "function"
          ) {
            await pub.setSubscribed(true).catch(() => {});
            this.addLog(
              "info",
              `${participant.identity}의 ${pub.track?.kind} 트랙 구독 요청`
            );
          }
        } catch (_) {}
      }
    );

    this.room.on(
      RoomEvent.TrackSubscribed,
      async (
        track: LiveKitTrack,
        publication: LiveKitPublication,
        participant: LiveKitParticipant
      ) => {
        const identity = participant?.identity;
        this.addLog("info", `TrackSubscribed: ${identity} / ${track.kind}`);
        if (track.kind !== "video" || !identity) return;
        this.ensureParticipantEntry(participant);
        this.attachVideoElement(identity, track);
      }
    );

    this.room.on(
      RoomEvent.TrackUnsubscribed,
      (
        track: LiveKitTrack,
        publication: LiveKitPublication,
        participant: LiveKitParticipant
      ) => {
        const identity = participant?.identity;
        if (track.kind !== "video" || !identity) return;
        this.addLog("info", `TrackUnsubscribed: ${identity}`);
        this.detachVideoElement(identity, track);
      }
    );
  }

  /**
   * 참가자 이벤트 설정
   */
  private setupParticipantEvents(participant: LiveKitParticipant): void {
    participant.on(
      "trackSubscribed",
      async (track: LiveKitTrack, publication: LiveKitPublication) => {
        const identity = participant.identity;
        this.addLog("info", `${identity}의 ${track.kind} 트랙을 구독했습니다.`);
        if (track.kind !== "video") return;
        this.attachVideoElement(identity, track);
      }
    );

    participant.on("trackPublished", (pub: LiveKitPublication) => {
      try {
        if (
          pub?.isSubscribed === false &&
          typeof pub.setSubscribed === "function"
        ) {
          pub.setSubscribed(true).catch(() => {});
        }
      } catch (_) {}
    });

    participant.on("trackUnsubscribed", (track: LiveKitTrack) => {
      if (track.kind !== "video") return;
      const identity = participant.identity;
      this.detachVideoElement(identity, track);
    });
  }

  /**
   * 참가자 엔트리 보장
   */
  private ensureParticipantEntry(participant: LiveKitParticipant): void {
    if (
      !this.state.participants.find((p) => p.identity === participant.identity)
    ) {
      this.state.participants.push({
        identity: participant.identity,
        name: participant.identity,
        score: 0,
        videoReady: false,
      });
    }
  }

  /**
   * 기존 참가자들 초기화
   */
  private async initializeExistingParticipants(): Promise<void> {
    if (!this.room) return;

    const participantsMap = this.room.participants;
    if (participantsMap) {
      const list =
        participantsMap instanceof Map
          ? Array.from(participantsMap.values())
          : Object.values(participantsMap);

      for (const participant of list) {
        this.ensureParticipantEntry(participant);
        this.setupParticipantEvents(participant);
        await this.attachExistingVideo(participant);
      }
    }
  }

  /**
   * 기존 비디오 트랙 연결
   */
  private async attachExistingVideo(
    participant: LiveKitParticipant
  ): Promise<void> {
    let pubs: LiveKitPublication[] = [];

    if (participant?.videoTracks?.values) {
      pubs = pubs.concat(Array.from(participant.videoTracks.values()));
    }
    if (!pubs.length && participant?.tracks?.values) {
      pubs = pubs.concat(Array.from(participant.tracks.values()));
    }

    // 카메라 소스 우선 조회
    const camPub = participant?.getTrackPublication?.(Track.Source.Camera);
    if (camPub) pubs = [camPub, ...pubs];

    for (const pub of pubs) {
      const track = pub?.track;
      // 구독 보장
      if (!pub?.isSubscribed && typeof pub?.setSubscribed === "function") {
        try {
          await pub.setSubscribed(true);
        } catch (_) {}
      }
      if (!track || track.kind !== "video") continue;
      this.attachVideoElement(participant.identity, track);
    }
  }

  /**
   * 비디오 요소에 트랙 연결
   */
  private attachVideoElement(
    identity: string,
    track: LiveKitTrack,
    attempt: number = 0
  ): void {
    const el = this.videoRefs[identity];
    if (!el) {
      if (attempt < 3) {
        setTimeout(
          () => this.attachVideoElement(identity, track, attempt + 1),
          150
        );
      } else {
        this.addLog("warning", `attach 지연: ${identity} 엘리먼트 없음`);
      }
      return;
    }

    try {
      el.playsInline = true;
      el.autoplay = true;
      el.muted = true;
      track.attach(el);
      if (typeof el.play === "function") el.play().catch(() => {});

      // 참가자 비디오 준비 상태 업데이트
      const participant = this.state.participants.find(
        (p) => p.identity === identity
      );
      if (participant) {
        participant.videoReady = true;
        this.notifyStateChange();
      }
    } catch (e) {
      console.warn("attachVideoElement error", e);
    }
  }

  /**
   * 비디오 요소에서 트랙 분리
   */
  private detachVideoElement(identity: string, track: LiveKitTrack): void {
    const el = this.videoRefs[identity];
    if (!el) return;

    try {
      track.detach(el);
    } catch (_) {}
  }

  /**
   * 참가자 비디오 연결 해제
   */
  private disconnectParticipantVideo(identity: string): void {
    const el = this.videoRefs[identity];
    if (el) {
      try {
        el.srcObject = null;
      } catch (_) {}
      delete this.videoRefs[identity];
    }
  }

  /**
   * 로컬 미디어 스트림 시작
   */
  private async startLocalMedia(): Promise<void> {
    if (!this.room) return;

    try {
      await this.room.localParticipant.setCameraEnabled(
        this.state.videoEnabled
      );
      await this.room.localParticipant.setMicrophoneEnabled(
        this.state.audioEnabled
      );

      const attachLocalVideo = () => {
        const pub = this.room?.localParticipant?.getTrackPublication?.(
          Track.Source.Camera
        );
        const videoEl = this.videoRefs["local"];
        if (pub?.track && videoEl) {
          pub.track.attach(videoEl);
          this.addLog("success", "로컬 미디어 스트림이 시작되었습니다.");
          return true;
        }
        return false;
      };

      if (!attachLocalVideo()) {
        this.room.on(
          RoomEvent.LocalTrackPublished,
          (_pub: LiveKitPublication, participant: LiveKitParticipant) => {
            if (participant?.isLocal) {
              attachLocalVideo();
            }
          }
        );
        // 혹시 이벤트가 안 오는 경우를 대비한 짧은 재시도
        setTimeout(() => attachLocalVideo(), 500);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "알 수 없는 오류";
      this.addLog("error", `미디어 시작 실패: ${errorMessage}`);
    }
  }

  /**
   * 로그 추가
   */
  private addLog(type: WebRTCLog["type"], message: string): void {
    const now = new Date();
    const time = now.toLocaleTimeString();
    const log: WebRTCLog = { type, message, time };

    this.state.logs.unshift(log);

    // 최대 50개 로그만 유지
    if (this.state.logs.length > 50) {
      this.state.logs = this.state.logs.slice(0, 50);
    }

    this.eventHandlers.onLog?.(log);
  }

  /**
   * 상태 업데이트
   */
  private updateState(updates: Partial<WebRTCConnectionState>): void {
    this.state = { ...this.state, ...updates };
    this.notifyStateChange();
  }

  /**
   * 상태 변경 알림
   */
  private notifyStateChange(): void {
    this.eventHandlers.onConnectionStateChanged?.(this.getState());
  }
}
