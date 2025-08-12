import { WebRTCManager } from "./WebRTCManager";

interface GamePlayer {
  id: string;
  nickname: string;
  role: "host" | "guest";
  score: number;
  isConnected: boolean;
}

interface GameRoom {
  roomCode: string;
  host: string;
  players: GamePlayer[];
  gameState: "waiting" | "playing" | "finished";
  maxPlayers: number;
}

interface GameAction {
  type: "submit_answer" | "change_role" | "start_game" | "end_game";
  data: any;
}

export class GameServerManager {
  private gameServerUrl: string;
  private websocket: WebSocket | null = null;
  private webrtcManager: WebRTCManager;
  private currentRoom: GameRoom | null = null;
  private currentPlayer: GamePlayer | null = null;

  constructor(gameServerUrl: string = "ws://localhost:8080") {
    this.gameServerUrl = gameServerUrl;
    this.webrtcManager = new WebRTCManager();
  }

  // 1. 방 생성 (호스트만 가능)
  async createRoom(roomCode: string, hostNickname: string): Promise<GameRoom> {
    const response = await fetch(`${this.gameServerUrl}/rooms/create`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomCode,
        hostNickname,
        maxPlayers: 6,
      }),
    });

    if (!response.ok) {
      throw new Error("방 생성 실패");
    }

    const room = await response.json();
    this.currentRoom = room;
    this.currentPlayer =
      room.players.find((p) => p.nickname === hostNickname) || null;

    // LiveKit 방 연결
    await this.webrtcManager.connect(roomCode, hostNickname, "host");

    // WebSocket 연결
    this.connectWebSocket(roomCode);

    return room;
  }

  // 2. 방 입장 (게스트)
  async joinRoom(roomCode: string, nickname: string): Promise<GameRoom> {
    const response = await fetch(
      `${this.gameServerUrl}/rooms/${roomCode}/join`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname }),
      }
    );

    if (!response.ok) {
      throw new Error("방 입장 실패");
    }

    const room = await response.json();
    this.currentRoom = room;
    this.currentPlayer =
      room.players.find((p) => p.nickname === nickname) || null;

    // LiveKit 방 연결
    await this.webrtcManager.connect(roomCode, nickname, "guest");

    // WebSocket 연결
    this.connectWebSocket(roomCode);

    return room;
  }

  // 3. WebSocket 연결 (실시간 게임 상태 동기화)
  private connectWebSocket(roomCode: string): void {
    this.websocket = new WebSocket(
      `${this.gameServerUrl}/ws/rooms/${roomCode}`
    );

    this.websocket.onopen = () => {
      console.log("게임 서버 WebSocket 연결됨");
    };

    this.websocket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      this.handleGameMessage(message);
    };

    this.websocket.onclose = () => {
      console.log("게임 서버 WebSocket 연결 해제됨");
    };
  }

  // 4. 게임 메시지 처리
  private handleGameMessage(message: any): void {
    switch (message.type) {
      case "player_joined":
        this.handlePlayerJoined(message.player);
        break;
      case "player_left":
        this.handlePlayerLeft(message.playerId);
        break;
      case "game_state_changed":
        this.handleGameStateChanged(message.gameState);
        break;
      case "role_changed":
        this.handleRoleChanged(message.playerId, message.newRole);
        break;
      case "score_updated":
        this.handleScoreUpdated(message.playerId, message.newScore);
        break;
    }
  }

  // 5. 게임 액션 전송
  async sendGameAction(action: GameAction): Promise<void> {
    if (!this.websocket || !this.currentRoom) return;

    this.websocket.send(
      JSON.stringify({
        type: "game_action",
        roomCode: this.currentRoom.roomCode,
        playerId: this.currentPlayer?.id,
        action,
      })
    );
  }

  // 6. 정답 제출
  async submitAnswer(emotion: string): Promise<void> {
    await this.sendGameAction({
      type: "submit_answer",
      data: { emotion },
    });
  }

  // 7. 게임 시작 (호스트만)
  async startGame(): Promise<void> {
    if (this.currentPlayer?.role !== "host") {
      throw new Error("호스트만 게임을 시작할 수 있습니다");
    }

    await this.sendGameAction({
      type: "start_game",
      data: {},
    });
  }

  // 8. 역할 변경 (호스트만)
  async changePlayerRole(
    playerId: string,
    newRole: "host" | "guest"
  ): Promise<void> {
    if (this.currentPlayer?.role !== "host") {
      throw new Error("호스트만 역할을 변경할 수 있습니다");
    }

    await this.sendGameAction({
      type: "change_role",
      data: { playerId, newRole },
    });
  }

  // 9. 이벤트 핸들러들
  private handlePlayerJoined(player: GamePlayer): void {
    if (this.currentRoom) {
      this.currentRoom.players.push(player);
      // LiveKit에서 새 참가자 연결 처리
      this.webrtcManager.ensureParticipantEntry({
        identity: player.nickname,
        sid: player.id,
      } as any);
    }
  }

  private handlePlayerLeft(playerId: string): void {
    if (this.currentRoom) {
      this.currentRoom.players = this.currentRoom.players.filter(
        (p) => p.id !== playerId
      );
      // LiveKit에서 참가자 연결 해제 처리
      this.webrtcManager.removeParticipant(playerId);
    }
  }

  private handleGameStateChanged(gameState: any): void {
    if (this.currentRoom) {
      this.currentRoom.gameState = gameState.status;
      // 게임 상태 변경 이벤트 발생
      this.emit("gameStateChanged", gameState);
    }
  }

  private handleRoleChanged(playerId: string, newRole: "host" | "guest"): void {
    if (this.currentRoom) {
      const player = this.currentRoom.players.find((p) => p.id === playerId);
      if (player) {
        player.role = newRole;
        // 역할 변경 이벤트 발생
        this.emit("roleChanged", { playerId, newRole });
      }
    }
  }

  private handleScoreUpdated(playerId: string, newScore: number): void {
    if (this.currentRoom) {
      const player = this.currentRoom.players.find((p) => p.id === playerId);
      if (player) {
        player.score = newScore;
        // 점수 변경 이벤트 발생
        this.emit("scoreUpdated", { playerId, newScore });
      }
    }
  }

  // 10. 연결 해제
  async disconnect(): Promise<void> {
    // LiveKit 연결 해제
    await this.webrtcManager.disconnect();

    // WebSocket 연결 해제
    if (this.websocket) {
      this.websocket.close();
      this.websocket = null;
    }

    this.currentRoom = null;
    this.currentPlayer = null;
  }

  // 11. 상태 조회
  getCurrentRoom(): GameRoom | null {
    return this.currentRoom;
  }

  getCurrentPlayer(): GamePlayer | null {
    return this.currentPlayer;
  }

  getWebRTCManager(): WebRTCManager {
    return this.webrtcManager;
  }

  // 12. 이벤트 시스템
  private eventListeners: Map<string, Function[]> = new Map();

  on(event: string, callback: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(callback);
  }

  private emit(event: string, data: any): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach((callback) => callback(data));
    }
  }

  // 13. 미디어 스트림 관리
  async manageMediaStreams(): Promise<void> {
    if (!this.currentRoom || !this.currentPlayer) return;

    // 게임 서버에서 참가자별 미디어 권한 관리
    const mediaPermissions = this.getMediaPermissions();

    // LiveKit에 미디어 권한 적용
    await this.applyMediaPermissions(mediaPermissions);
  }

  // 14. 참가자별 미디어 권한 계산
  private getMediaPermissions(): Map<string, MediaPermissions> {
    const permissions = new Map<string, MediaPermissions>();

    this.currentRoom?.players.forEach((player) => {
      permissions.set(player.id, {
        canPublishVideo: this.canPublishVideo(player),
        canPublishAudio: this.canPublishAudio(player),
        canSubscribe: this.canSubscribe(player),
        videoQuality: this.getVideoQuality(player),
      });
    });

    return permissions;
  }

  // 15. 비디오 발행 권한 (게임 규칙에 따라)
  private canPublishVideo(player: GamePlayer): boolean {
    // 예: 게임 중에만 비디오 발행 가능
    if (this.currentRoom?.gameState === "playing") {
      return true;
    }

    // 예: 호스트는 항상 비디오 발행 가능
    if (player.role === "host") {
      return true;
    }

    return false;
  }

  // 16. 오디오 발행 권한
  private canPublishAudio(player: GamePlayer): boolean {
    // 예: 호스트만 오디오 발행 가능 (게임 진행용)
    return player.role === "host";
  }

  // 17. 구독 권한
  private canSubscribe(player: GamePlayer): boolean {
    // 모든 참가자가 다른 참가자의 스트림을 구독 가능
    return true;
  }

  // 18. 비디오 품질 설정
  private getVideoQuality(player: GamePlayer): "low" | "medium" | "high" {
    // 호스트는 고품질, 게스트는 중간 품질
    if (player.role === "host") {
      return "high";
    }
    return "medium";
  }

  // 19. LiveKit에 미디어 권한 적용
  private async applyMediaPermissions(
    permissions: Map<string, MediaPermissions>
  ): Promise<void> {
    const webrtc = this.webrtcManager;
    const currentPlayerId = this.currentPlayer?.id;

    if (!currentPlayerId) return;

    const myPermissions = permissions.get(currentPlayerId);
    if (!myPermissions) return;

    // 내 미디어 권한 적용
    if (myPermissions.canPublishVideo) {
      await webrtc.toggleVideo();
    } else {
      // 비디오 비활성화
      await webrtc.toggleVideo();
    }

    if (myPermissions.canPublishAudio) {
      await webrtc.toggleAudio();
    } else {
      // 오디오 비활성화
      await webrtc.toggleAudio();
    }
  }

  // 20. 게임 상태에 따른 미디어 제어
  async onGameStateChanged(
    newState: "waiting" | "playing" | "finished"
  ): Promise<void> {
    if (!this.currentRoom) return;

    this.currentRoom.gameState = newState;

    switch (newState) {
      case "waiting":
        // 대기 중: 호스트만 비디오, 모든 참가자 오디오 끄기
        await this.setWaitingMediaState();
        break;
      case "playing":
        // 게임 중: 모든 참가자 비디오 켜기, 호스트만 오디오
        await this.setPlayingMediaState();
        break;
      case "finished":
        // 게임 종료: 모든 참가자 미디어 끄기
        await this.setFinishedMediaState();
        break;
    }
  }

  // 21. 대기 중 미디어 상태
  private async setWaitingMediaState(): Promise<void> {
    if (!this.currentPlayer) return;

    const webrtc = this.webrtcManager;

    if (this.currentPlayer.role === "host") {
      // 호스트: 비디오 켜기, 오디오 끄기
      await webrtc.toggleVideo();
      await webrtc.toggleAudio();
    } else {
      // 게스트: 비디오 끄기, 오디오 끄기
      await webrtc.toggleVideo();
      await webrtc.toggleAudio();
    }
  }

  // 22. 게임 중 미디어 상태
  private async setPlayingMediaState(): Promise<void> {
    if (!this.currentPlayer) return;

    const webrtc = this.webrtcManager;

    // 모든 참가자: 비디오 켜기
    await webrtc.toggleVideo();

    if (this.currentPlayer.role === "host") {
      // 호스트: 오디오 켜기 (게임 진행용)
      await webrtc.toggleAudio();
    } else {
      // 게스트: 오디오 끄기 (시끄러움 방지)
      await webrtc.toggleAudio();
    }
  }

  // 23. 게임 종료 미디어 상태
  private async setFinishedMediaState(): Promise<void> {
    if (!this.currentPlayer) return;

    const webrtc = this.webrtcManager;

    // 모든 참가자: 미디어 끄기
    await webrtc.toggleVideo();
    await webrtc.toggleAudio();
  }

  // 24. 참가자 연결 상태 모니터링
  startMediaMonitoring(): void {
    if (!this.webrtcManager) return;

    // LiveKit 이벤트 리스너 설정
    this.webrtcManager.on("participantConnected", (participant: any) => {
      this.handleParticipantMediaConnected(participant);
    });

    this.webrtcManager.on(
      "participantDisconnected",
      (participantId: string) => {
        this.handleParticipantMediaDisconnected(participantId);
      }
    );

    this.webrtcManager.on("trackPublished", (track: any, participant: any) => {
      this.handleTrackPublished(track, participant);
    });

    this.webrtcManager.on(
      "trackUnpublished",
      (track: any, participant: any) => {
        this.handleTrackUnpublished(track, participant);
      }
    );
  }

  // 25. 참가자 미디어 연결 처리
  private handleParticipantMediaConnected(participant: any): void {
    console.log(`미디어 연결됨: ${participant.identity}`);

    // 게임 서버에 미디어 연결 상태 업데이트
    this.updatePlayerMediaStatus(participant.identity, true);
  }

  // 26. 참가자 미디어 연결 해제 처리
  private handleParticipantMediaDisconnected(participantId: string): void {
    console.log(`미디어 연결 해제됨: ${participantId}`);

    // 게임 서버에 미디어 연결 상태 업데이트
    this.updatePlayerMediaStatus(participantId, false);
  }

  // 27. 트랙 발행 처리
  private handleTrackPublished(track: any, participant: any): void {
    console.log(`트랙 발행됨: ${participant.identity} - ${track.kind}`);

    // 게임 서버에 트랙 상태 업데이트
    this.updatePlayerTrackStatus(participant.identity, track.kind, true);
  }

  // 28. 트랙 발행 해제 처리
  private handleTrackUnpublished(track: any, participant: any): void {
    console.log(`트랙 발행 해제됨: ${participant.identity} - ${track.kind}`);

    // 게임 서버에 트랙 상태 업데이트
    this.updatePlayerTrackStatus(participant.identity, track.kind, false);
  }

  // 29. 게임 서버에 미디어 상태 업데이트
  private updatePlayerMediaStatus(
    playerId: string,
    isConnected: boolean
  ): void {
    if (!this.currentRoom) return;

    const player = this.currentRoom.players.find((p) => p.id === playerId);
    if (player) {
      player.isConnected = isConnected;

      // 게임 서버에 상태 변경 알림
      this.sendGameAction({
        type: "media_status_changed",
        data: { playerId, isConnected },
      });
    }
  }

  // 30. 게임 서버에 트랙 상태 업데이트
  private updatePlayerTrackStatus(
    playerId: string,
    trackKind: string,
    isPublished: boolean
  ): void {
    // 게임 서버에 트랙 상태 변경 알림
    this.sendGameAction({
      type: "track_status_changed",
      data: { playerId, trackKind, isPublished },
    });
  }

  // 31. 미디어 품질 동적 조정
  async adjustMediaQuality(quality: "low" | "medium" | "high"): Promise<void> {
    if (!this.currentPlayer) return;

    const webrtc = this.webrtcManager;

    // LiveKit의 비디오 품질 설정
    // (실제 구현은 LiveKit API에 따라 다름)
    console.log(`미디어 품질 조정: ${quality}`);

    // 게임 서버에 품질 변경 알림
    this.sendGameAction({
      type: "quality_changed",
      data: { playerId: this.currentPlayer.id, quality },
    });
  }

  // 32. 네트워크 상태 모니터링
  startNetworkMonitoring(): void {
    if (!this.webrtcManager) return;

    // LiveKit의 네트워크 상태 이벤트 리스너
    this.webrtcManager.on("networkQualityChanged", (quality: any) => {
      this.handleNetworkQualityChanged(quality);
    });

    this.webrtcManager.on("connectionQualityChanged", (quality: any) => {
      this.handleConnectionQualityChanged(quality);
    });
  }

  // 33. 네트워크 품질 변경 처리
  private handleNetworkQualityChanged(quality: any): void {
    console.log(`네트워크 품질 변경: ${quality}`);

    // 품질이 낮으면 자동으로 비디오 품질 조정
    if (quality < 0.5) {
      this.adjustMediaQuality("low");
    }
  }

  // 34. 연결 품질 변경 처리
  private handleConnectionQualityChanged(quality: any): void {
    console.log(`연결 품질 변경: ${quality}`);

    // 게임 서버에 연결 품질 업데이트
    this.sendGameAction({
      type: "connection_quality_changed",
      data: {
        playerId: this.currentPlayer?.id,
        quality,
      },
    });
  }
}

// 미디어 권한 인터페이스
interface MediaPermissions {
  canPublishVideo: boolean;
  canPublishAudio: boolean;
  canSubscribe: boolean;
  videoQuality: "low" | "medium" | "high";
}
