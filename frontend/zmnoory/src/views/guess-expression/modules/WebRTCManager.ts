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
      // attachExistingVideo는 약간 지연시켜서 참가자가 등록된 후에 호출
      setTimeout(() => {
        this.attachExistingVideo();
      }, 500);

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
    console.log(
      `[DEBUG] setVideoRef 호출: ${participantId}, videoElement: ${!!videoElement}`
    );

    if (videoElement) {
      // 이미 설정된 경우 중복 호출 방지
      const existingElement = this.videoRefs.get(participantId);
      if (existingElement === videoElement) {
        console.log(
          `[DEBUG] 이미 동일한 videoElement가 설정됨: ${participantId}`
        );
        return;
      }

      this.videoRefs.set(participantId, videoElement);
      console.log(`[DEBUG] videoRefs에 추가됨: ${participantId}`);

      // 원격 참가자의 경우 기존 발행된 트랙이 있는지 확인
      // LiveKit의 올바른 participants 접근 방법
      let participant: any = null;

      // 방법 1: room.participants.values() 사용
      if ((this.room as any)?.participants?.values) {
        const participants = Array.from(
          (this.room as any).participants.values()
        );
        console.log(
          `[DEBUG] room.participants.values() 결과:`,
          participants.map((p: any) => p.identity)
        );

        participant = participants.find(
          (p: any) => p.identity === participantId
        );
        if (participant) {
          console.log(
            `[DEBUG] room.participants.values()로 찾음: ${participantId}`
          );
        }
      }

      // 방법 2: room.participants 직접 접근 (Map 형태)
      if (!participant && (this.room as any)?.participants) {
        const participantsMap = (this.room as any).participants;
        console.log(`[DEBUG] participantsMap 존재: ${!!participantsMap}`);
        console.log(`[DEBUG] participantsMap 타입: ${typeof participantsMap}`);
        console.log(
          `[DEBUG] participantsMap 크기: ${participantsMap?.size || "N/A"}`
        );

        if (participantsMap) {
          console.log(
            `[DEBUG] participants 맵 키들:`,
            Array.from(participantsMap.keys())
          );
          console.log(
            `[DEBUG] participants 맵 값들:`,
            Array.from(participantsMap.values()).map((p: any) => p.identity)
          );

          // 직접 키로 찾기
          participant = participantsMap.get(participantId);

          // identity로 찾기
          if (!participant) {
            for (const [key, p] of participantsMap.entries()) {
              if ((p as any).identity === participantId) {
                participant = p;
                console.log(
                  `[DEBUG] identity로 찾음: ${key} -> ${participantId}`
                );
                break;
              }
            }
          }
        }
      }

      // 방법 3: room.getParticipant() 사용
      if (!participant && (this.room as any)?.getParticipant) {
        participant = (this.room as any).getParticipant(participantId);
        if (participant) {
          console.log(`[DEBUG] room.getParticipant()로 찾음: ${participantId}`);
        }
      }

      console.log(
        `[DEBUG] participant 찾음: ${!!participant}, identity: ${participant?.identity}`
      );

      if (participant) {
        console.log(
          `[DEBUG] attachExistingVideoForParticipant 호출 예정: ${participant.identity}`
        );
        this.attachExistingVideoForParticipant(participant);
      } else {
        console.log(`[DEBUG] participant를 찾을 수 없음: ${participantId}`);
      }
    } else {
      this.videoRefs.delete(participantId);
      console.log(`[DEBUG] videoRefs에서 제거됨: ${participantId}`);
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

    // 룸 레벨 트랙 이벤트(후입장 이벤트 누락 방지) - WebRTCTestView에서 가져온 핵심 로직
    this.room.on(RoomEvent.TrackPublished, async (pub, participant) => {
      try {
        if (
          pub?.isSubscribed === false &&
          typeof pub.setSubscribed === "function"
        ) {
          await pub.setSubscribed(true);
          this.addLog(
            `${participant.identity}의 ${pub.kind} 트랙 구독 요청`,
            "info"
          );
        }
      } catch (_) {}
    });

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
    console.log(`[DEBUG] attachExistingVideo 시작`);

    if (!this.room) {
      console.log(`[DEBUG] room이 없음`);
      return;
    }

    // LiveKit의 올바른 participants 접근 방법
    let participants: any[] = [];

    // 방법 1: room.participants.values() 사용
    if ((this.room as any)?.participants?.values) {
      participants = Array.from((this.room as any).participants.values());
      console.log(
        `[DEBUG] room.participants.values()로 ${participants.length}개 참가자 찾음`
      );
    }

    // 방법 2: room.participants 직접 접근
    if (participants.length === 0 && (this.room as any)?.participants) {
      const participantsMap = (this.room as any).participants;
      participants = Array.from(participantsMap.values());
      console.log(
        `[DEBUG] participantsMap으로 ${participants.length}개 참가자 찾음`
      );
    }

    console.log(`[DEBUG] 기존 참가자 수: ${participants.length}`);
    console.log(
      `[DEBUG] 참가자 목록:`,
      participants.map((p: any) => p.identity)
    );

    participants.forEach((participant: any) => {
      console.log(`[DEBUG] 기존 참가자 처리: ${participant.identity}`);
      // WebRTCTestView처럼 직접 participant 객체를 전달
      this.attachExistingVideoForParticipant(participant);
    });
  }

  private attachExistingVideoForParticipant(participant: Participant): void {
    console.log(
      `[DEBUG] attachExistingVideoForParticipant 시작: ${participant.identity}`
    );

    const videoElement = this.videoRefs.get(participant.identity);
    if (!videoElement) {
      console.log(
        `[DEBUG] videoElement 없음, 재시도 예정: ${participant.identity}`
      );
      // videoRefs가 아직 설정되지 않았으면 나중에 다시 시도
      setTimeout(() => {
        this.attachExistingVideoForParticipant(participant);
      }, 100);
      return;
    }

    console.log(`[DEBUG] videoElement 찾음: ${participant.identity}`);

    // WebRTCTestView의 강력한 attachExistingVideo 로직 적용
    let pubs: any[] = [];
    if ((participant as any)?.videoTracks?.values) {
      pubs = pubs.concat(Array.from((participant as any).videoTracks.values()));
      console.log(`[DEBUG] videoTracks에서 ${pubs.length}개 트랙 찾음`);
    }
    if (!pubs.length && (participant as any)?.tracks?.values) {
      pubs = pubs.concat(Array.from((participant as any).tracks.values()));
      console.log(`[DEBUG] tracks에서 ${pubs.length}개 트랙 찾음`);
    }

    // 카메라 소스 우선 조회
    const camPub = (participant as any)?.getTrackPublication?.(
      Track.Source.Camera
    );
    if (camPub) {
      pubs = [camPub, ...pubs];
      console.log(`[DEBUG] 카메라 소스 트랙 추가됨`);
    }

    console.log(`[DEBUG] 총 ${pubs.length}개 트랙 발견`);

    for (const pub of pubs) {
      const track = pub?.track;
      console.log(
        `[DEBUG] 트랙 검사: kind=${track?.kind}, isSubscribed=${pub?.isSubscribed}`
      );

      // 구독 보장
      if (!pub?.isSubscribed && typeof pub?.setSubscribed === "function") {
        try {
          console.log(`[DEBUG] 구독 요청: ${participant.identity}`);
          pub.setSubscribed(true);
        } catch (error: unknown) {
          const message =
            error instanceof Error ? error.message : String(error);
          console.error(`[DEBUG] 구독 실패: ${message}`);
        }
      }

      if (!track || track.kind !== Track.Kind.Video) {
        console.log(`[DEBUG] 비디오 트랙 아님, 건너뜀`);
        continue;
      }

      try {
        console.log(`[DEBUG] 비디오 attach 시도: ${participant.identity}`);
        videoElement.playsInline = true;
        videoElement.autoplay = true;
        videoElement.muted = true;
        track.attach(videoElement);
        this.updateParticipantVideoStatus(participant.identity, true);
        this.addLog(
          `${participant.identity} 기존 원격 비디오 연결됨`,
          "success"
        );
        console.log(`[DEBUG] 비디오 attach 성공: ${participant.identity}`);
        break; // 첫 번째 비디오 트랙만 attach
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`[DEBUG] 비디오 attach 실패: ${message}`);
        this.addLog(`기존 원격 비디오 attach 실패: ${message}`, "error");
      }
    }

    if (pubs.length === 0) {
      console.log(`[DEBUG] 발견된 트랙이 없음: ${participant.identity}`);
    }
  }

  private tryAttachExistingRemoteVideo(participantId: string): void {
    if (!this.room) return;

    const participant = (this.room as any).participants?.get?.(participantId);
    if (!participant) return;

    const videoElement = this.videoRefs.get(participantId);
    if (!videoElement) return;

    // WebRTCTestView의 강력한 attachExistingVideo 로직 적용
    let pubs: any[] = [];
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
          pub.setSubscribed(true);
        } catch (_) {}
      }
      if (!track || track.kind !== Track.Kind.Video) continue;

      try {
        videoElement.playsInline = true;
        videoElement.autoplay = true;
        videoElement.muted = true;
        track.attach(videoElement);
        this.updateParticipantVideoStatus(participantId, true);
        this.addLog(`${participantId} 기존 원격 비디오 연결됨`, "success");
        break; // 첫 번째 비디오 트랙만 attach
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        this.addLog(`기존 원격 비디오 attach 실패: ${message}`, "error");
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
