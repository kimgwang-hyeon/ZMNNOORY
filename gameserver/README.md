# GuessExpression 게임 서버

Node.js 24 버전으로 구현된 GuessExpression 게임을 위한 WebSocket 서버입니다. LiveKit과 연동하여 비디오/오디오 스트림과 게임 로직을 분리 관리합니다.

## 🚀 기능

- **실시간 멀티플레이어 게임**: WebSocket을 통한 실시간 통신
- **LiveKit 연동**: 비디오/오디오 스트림 전담 처리
- **방 관리**: 방 생성, 입장, 퇴장 관리
- **게임 로직**: 이모지 표시, 정답 제출, 점수 계산
- **타이머 시스템**: 각 게임 단계별 시간 관리
- **점수 시스템**: 정답 시 10점 획득
- **호스트 권한**: 호스트만 게임 시작/종료 가능
- **미디어 권한 관리**: 게임 상태에 따른 동적 권한 조정

## 📋 요구사항

- Node.js 24.0.0 이상
- npm 또는 yarn
- LiveKit 서버 (wss://zmnnoory.r-e.kr)

## 🛠️ 설치 및 실행

### 1. 의존성 설치
```bash
npm install
```

### 2. 환경 변수 설정
```bash
cp env.example .env
```

### 3. 서버 실행
```bash
# 개발 모드
npm run dev

# 프로덕션 모드
npm start
```

## 🌐 API 엔드포인트

### HTTP API

#### 방 관리
- `GET /health` - 서버 상태 확인
- `GET /rooms` - 모든 방 목록 조회
- `GET /rooms/:roomCode` - 특정 방 정보 조회
- `POST /rooms/create` - 방 생성
- `POST /rooms/:roomCode/join` - 방 입장
- `GET /stats` - 서버 통계 조회

#### LiveKit 연동
- `GET /rooms/:roomCode/token/:playerName` - LiveKit 토큰 조회
- `GET /livekit/health` - LiveKit 서버 연결 상태 확인

### WebSocket 이벤트

#### 클라이언트 → 서버
- `join_room` - 방 입장
- `leave_room` - 방 퇴장
- `start_game` - 게임 시작 (호스트만)
- `submit_answer` - 정답 제출
- `end_game` - 게임 종료 (호스트만)
- `media_status_changed` - 미디어 상태 변경
- `get_livekit_token` - LiveKit 토큰 요청

#### 서버 → 클라이언트
- `room_joined` - 방 입장 성공
- `player_joined` - 플레이어 입장 알림
- `player_left` - 플레이어 퇴장 알림
- `game_started` - 게임 시작 알림
- `stage_changed` - 게임 스테이지 변경
- `time_update` - 시간 업데이트
- `answer_result` - 정답 결과
- `game_ended` - 게임 종료
- `livekit_token` - LiveKit 토큰 응답

## 🎮 게임 규칙

### 게임 스테이지
1. **show_emoji** (10초): 이모지 표시
2. **answer_submit** (5초): 정답 선택
3. **answer_reveal** (5초): 정답 공개
4. **waiting** (5초): 다음 문제 준비

### 감정 매핑
- 😐 - 중립 (neutral)
- 😢 - 슬픔 (sad)
- 😊 - 행복 (happy)
- 😡 - 화남 (angry)
- 🤢 - 혐오 (disgusted)
- 😲 - 놀람 (surprised)
- 😨 - 두려움 (fearful)

### 점수 시스템
- 정답: +10점
- 오답: +0점

## 🔗 LiveKit 연동

### 역할 분담
- **LiveKit**: 비디오/오디오 스트림 처리
- **게임 서버**: 게임 로직 및 방 관리

### 미디어 권한 관리
- **대기 중**: 호스트만 비디오, 모든 참가자 오디오 끄기
- **게임 중**: 모든 참가자 비디오, 호스트만 오디오
- **게임 종료**: 모든 참가자 미디어 끄기

### 토큰 관리
- 방 생성 시 호스트용 토큰 자동 생성
- 플레이어 입장 시 개별 토큰 생성
- 역할 변경 시 토큰 자동 업데이트

## 📁 프로젝트 구조

```
gameserver/
├── src/
│   ├── server.js          # 메인 서버 파일
│   ├── RoomManager.js     # 방 관리 클래스 (LiveKit 연동)
│   ├── GameManager.js     # 게임 로직 클래스
│   └── LiveKitManager.js  # LiveKit 연동 관리 클래스
├── package.json
├── env.example
└── README.md
```

## 🔧 개발

### 개발 모드 실행
```bash
npm run dev
```

### 테스트 실행
```bash
npm test
```

## 📊 모니터링

서버 상태 및 통계는 `/stats` 엔드포인트를 통해 확인할 수 있습니다:

```json
{
  "rooms": {
    "totalRooms": 5,
    "totalPlayers": 15,
    "activeConnections": 12,
    "roomsByState": {
      "waiting": 3,
      "playing": 2,
      "finished": 0
    }
  },
  "games": {
    "activeGames": 2,
    "totalTimers": 2,
    "totalSubmissions": 8
  },
  "livekit": {
    "totalRooms": 5,
    "totalParticipants": 15,
    "rooms": [...]
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 🔐 환경 변수

### 필수 설정
- `LIVEKIT_URL`: LiveKit 서버 URL
- `LIVEKIT_API_KEY`: LiveKit API 키
- `LIVEKIT_API_SECRET`: LiveKit API 시크릿

### 선택 설정
- `PORT`: 서버 포트 (기본값: 8080)
- `NODE_ENV`: 환경 설정 (development/production)

## 🚨 주의사항

- 현재 메모리 기반으로 방과 게임 상태를 관리합니다
- 서버 재시작 시 모든 데이터가 초기화됩니다
- LiveKit 서버와의 연결이 필요합니다
- 프로덕션 환경에서는 Redis 등을 사용하여 상태를 영속화하는 것을 권장합니다

## 📝 라이선스

MIT License
