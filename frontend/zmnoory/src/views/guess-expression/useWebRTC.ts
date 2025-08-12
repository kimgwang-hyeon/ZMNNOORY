import { ref, reactive, onMounted, onUnmounted, watch } from "vue";
import { WebRTCManager } from "./WebRTCManager";
import {
  getWebRTCConfig,
  generateRoomCode,
  validateRoomCode,
} from "./webrtcConfig";
import type {
  WebRTCParticipant,
  WebRTCLog,
  WebRTCConnectionState,
  WebRTCEventHandlers,
} from "./types";

export function useWebRTC(roomCode?: string, participantName?: string) {
  // 반응형 상태
  const isConnected = ref(false);
  const isConnecting = ref(false);
  const connectionStatus = ref("⚪ 연결 대기 중");
  const participants = ref<WebRTCParticipant[]>([]);
  const logs = ref<WebRTCLog[]>([]);
  const audioEnabled = ref(true);
  const videoEnabled = ref(true);

  // WebRTC 매니저 인스턴스
  let webrtcManager: WebRTCManager | null = null;

  // 비디오 참조 관리
  const videoRefs = reactive<{ [key: string]: HTMLVideoElement | null }>({});

  // 설정
  const config = getWebRTCConfig();
  const currentRoomCode = ref(roomCode || generateRoomCode());
  const currentParticipantName = ref(participantName || "참가자");

  // 이벤트 핸들러
  const eventHandlers: WebRTCEventHandlers = {
    onParticipantJoined: (participant: WebRTCParticipant) => {
      participants.value.push(participant);
      console.log("참가자 입장:", participant);
    },

    onParticipantLeft: (participant: WebRTCParticipant) => {
      participants.value = participants.value.filter(
        (p) => p.identity !== participant.identity
      );
      console.log("참가자 퇴장:", participant);
    },

    onConnectionStateChanged: (state: WebRTCConnectionState) => {
      isConnected.value = state.isConnected;
      isConnecting.value = state.isConnecting;
      connectionStatus.value = state.connectionStatus;
      participants.value = state.participants;
      logs.value = state.logs;
      audioEnabled.value = state.audioEnabled;
      videoEnabled.value = state.videoEnabled;
    },

    onError: (error: Error) => {
      console.error("WebRTC 오류:", error);
    },

    onLog: (log: WebRTCLog) => {
      logs.value.unshift(log);
      if (logs.value.length > 50) {
        logs.value = logs.value.slice(0, 50);
      }
    },
  };

  /**
   * WebRTC 연결 초기화
   */
  const initializeWebRTC = () => {
    if (webrtcManager) {
      webrtcManager.disconnect();
    }

    webrtcManager = new WebRTCManager(
      {
        wsUrl: config.wsUrl,
        apiKey: config.apiKey,
        apiSecret: config.apiSecret,
        roomName: currentRoomCode.value,
        participantName: currentParticipantName.value,
      },
      eventHandlers
    );
  };

  /**
   * 방에 연결
   */
  const connect = async () => {
    if (!webrtcManager) {
      initializeWebRTC();
    }

    if (webrtcManager) {
      await webrtcManager.connect();
    }
  };

  /**
   * 연결 해제
   */
  const disconnect = () => {
    if (webrtcManager) {
      webrtcManager.disconnect();
    }
  };

  /**
   * 오디오 토글
   */
  const toggleAudio = async () => {
    if (webrtcManager) {
      await webrtcManager.toggleAudio();
    }
  };

  /**
   * 비디오 토글
   */
  const toggleVideo = async () => {
    if (webrtcManager) {
      await webrtcManager.toggleVideo();
    }
  };

  /**
   * 비디오 참조 설정
   */
  const setVideoRef = (identity: string, element: HTMLVideoElement | null) => {
    videoRefs[identity] = element;
    if (webrtcManager) {
      webrtcManager.setVideoRef(identity, element);
    }
  };

  /**
   * 로그 지우기
   */
  const clearLogs = () => {
    if (webrtcManager) {
      webrtcManager.clearLogs();
    }
  };

  /**
   * 방 코드 변경
   */
  const setRoomCode = (code: string) => {
    if (validateRoomCode(code)) {
      currentRoomCode.value = code;
      return true;
    }
    return false;
  };

  /**
   * 참가자 이름 변경
   */
  const setParticipantName = (name: string) => {
    currentParticipantName.value = name;
  };

  /**
   * 새로운 방 코드 생성
   */
  const generateNewRoomCode = () => {
    currentRoomCode.value = generateRoomCode();
    return currentRoomCode.value;
  };

  /**
   * 현재 상태 가져오기
   */
  const getState = () => {
    if (webrtcManager) {
      return webrtcManager.getState();
    }
    return {
      isConnected: isConnected.value,
      isConnecting: isConnecting.value,
      connectionStatus: connectionStatus.value,
      participants: participants.value,
      logs: logs.value,
      audioEnabled: audioEnabled.value,
      videoEnabled: videoEnabled.value,
    };
  };

  // 컴포넌트 마운트 시 초기화
  onMounted(() => {
    initializeWebRTC();
  });

  // 컴포넌트 언마운트 시 정리
  onUnmounted(() => {
    disconnect();
  });

  // 방 코드 변경 감지
  watch(currentRoomCode, (newCode) => {
    if (isConnected.value) {
      console.log("방 코드가 변경되었습니다. 재연결이 필요합니다.");
      disconnect();
    }
  });

  return {
    // 상태
    isConnected,
    isConnecting,
    connectionStatus,
    participants,
    logs,
    audioEnabled,
    videoEnabled,
    currentRoomCode,
    currentParticipantName,
    videoRefs,

    // 메서드
    connect,
    disconnect,
    toggleAudio,
    toggleVideo,
    setVideoRef,
    clearLogs,
    setRoomCode,
    setParticipantName,
    generateNewRoomCode,
    getState,

    // 유틸리티
    validateRoomCode,
    generateRoomCode,
  };
}
