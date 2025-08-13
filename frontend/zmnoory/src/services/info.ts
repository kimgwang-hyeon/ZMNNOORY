// [FILEPATH] src/services/info.ts
import blankThumbnail from '@/assets/blank_game_thumbnail.png'

export interface Video {
  id: number;
  participationId: number;
  memberNickname: string,
  gameTitle: string,
  title: string;
  description: string;
  isPublic: boolean;
  videoUrl: string;
  thumbnailUrl: string;
  isUploaded?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface VideoList {
  id: number;
  participationId: number;
  memberNickname: string;
  gameTitle: string;
  title: string;
  description: string;
  isPublic: boolean;
  videoUrl: string;
  thumbnailUrl: string;
  createdAt: string;
}

export interface VideoUpdatePayload {
  title: string;
  description: string;
  isPublic: boolean;
  videoUrl: string;
  thumbnailUrl: string;
}

export interface Game {
  id: number,
  title: string,
  description : string,
  explanation: string,
  difficulty: string,
  point: number,
  thumbnail: string,
  requireDataType: string,
  created_at: string,
  updated_at: string
}

export interface Product {
  id: number
  title: string
  category: string
  price: number
  thumbnail: string
}

export interface CreateProductPayload {
  title: string
  category: string
  price: number
  thumbnail: string
}

export type Gender = 'MALE' | 'FEMALE'
export type Role = 'USER' | 'ADMIN' | 'BUYER'

export interface Member {
  id: number
  email: string
  password: string
  nickname: string
  birthday: string
  gender: Gender
  role: Role
  created_at: string
  updated_at: string
  point: number
  recommender_id?: number
  profileImageUrl?: string
}

export interface ImagePayload {
    fileName: string;
    data: string;  // base64 encoded string
}

export interface ImageUploadRequest {
  videoId: number;
  images: ImagePayload[];
}

export interface RewardResponase{
  gameTitle : string,
  status  : string
  videoId : number
}


export interface MyMember{
  email: string;
  nickname: string;
  birthday: string;
  gender: string;
  recommenderEmail: string;
  optionalConsent : boolean;
  point: number;
  role: string;
}

// 회원가입용
export interface SignupPayload {
  email: string
  password: string
  nickname: string
  birthday: string
  gender: Gender
  role: Role
}

// 정보수정용
export interface UpdatePayload {
  email: string
  nickname: string
  birthday: string
  gender: Gender
}

// 게임 등록용
export interface GameRegisterPayload {
  title: string,
  description: string,
  explanation: string,
  difficulty: string,
  point: number,
  thumbnail: string,
  requiredDataType: string,
}

// 로그인용
export interface LoginPayload {
  email: string,
  password: string,
}

// 비밀번호 수정용
export interface PasswordUpdate  {
    originPassword: string
    updatedPassword: string
}

// 참여한 게임 목록 불러오기 용
export interface ParticipatedPayload {
    gameTitle: string
    status: string
}

// 게임시작용
export interface StartPayload {
  email: string
  gameTitle: string
}

export interface ParticipateReward {
  email: string
  gameTitle: string
  videoObjectKey: string
  thumbnailObjectKey: string
  title: string
  description: string
  isPublic : true
}

export interface UrlPayload {
  email: string
  gameTitle: string
  fileName: string
  contentType: string
}

export interface PublicUrlPayload{
  email : string,
  gameTitle : string
}

export interface UrlResponse {
  participationId: number
  uploadUrl: string
  objectKey: string
  message: string
}

export interface PublicUrlResponse {
  participationId: number
  videoUploadUrl: string
  videoObjectKey: string
  thumbnailUploadUrl: string
  thumbnailObjectKey: string
  message: string
}

export interface Comment {
  memberNickname: string
  content: string
  createdAt: string
}

// 추가 예정 게임
export const blankGame: Game = {
  id: 0,
  title: '추가 예정',
  description: '표정을 인식해 따라하는 게임',
  explanation: '화면에 나오는 이모지를 따라 표정을 지어보세요.',
  difficulty: '',
  point: 0,
  thumbnail: blankThumbnail,
  requireDataType: '미수집',
  created_at: '2025-07-01T12:00:00Z',
  updated_at: '2025-07-01T12:00:00Z',
}

// export const dummyGames: Game[] = [
//   {
//     id: 1,
//     title: '표정 따라하기',
//     description: '이모지를 보고 표정을 따라해보세요.',
//     explanation: '카메라를 보고 화면의 이모지와 같은 표정을 지으면 됩니다.',
//     difficulty: '쉬움',
//     point: 10,
//     thumbnail: 'https://picsum.photos/787/560',
//     requireDataType: '표정',
//     created_at: '2025-08-01T10:00:00Z',
//     updated_at: '2025-08-01T10:00:00Z',
//   },
//   {
//     id: 2,
//     title: '음성 감정 퀴즈',
//     description: '주어진 문장을 감정에 맞게 말해보세요.',
//     explanation: '제시된 감정에 따라 음성을 녹음해 보세요.',
//     difficulty: '중간',
//     point: 15,
//     thumbnail: 'https://example.com/thumbnails/game2.png',
//     requireDataType: '음성',
//     created_at: '2025-08-01T11:00:00Z',
//     updated_at: '2025-08-01T11:00:00Z',
//   },
//   {
//     id: 3,
//     title: '속담 완성하기',
//     description: '속담을 듣고 빈칸을 채워보세요.',
//     explanation: '녹음된 속담에서 빠진 단어를 유추해 말하세요.',
//     difficulty: '어려움',
//     point: 20,
//     thumbnail: 'https://example.com/thumbnails/game3.png',
//     requireDataType: '음성',
//     created_at: '2025-08-01T12:00:00Z',
//     updated_at: '2025-08-01T12:00:00Z',
//   },
//   {
//     id: 4,
//     title: '표정 퀴즈',
//     description: '감정을 보고 해당 표정을 지어보세요.',
//     explanation: '화면에 뜨는 감정 단어를 보고 그에 맞는 표정을 지으세요.',
//     difficulty: '쉬움',
//     point: 10,
//     thumbnail: 'https://example.com/thumbnails/game4.png',
//     requireDataType: '표정',
//     created_at: '2025-08-02T09:00:00Z',
//     updated_at: '2025-08-02T09:00:00Z',
//   },
//   {
//     id: 5,
//     title: '발음 따라하기',
//     description: '단어를 정확하게 발음해보세요.',
//     explanation: '제시된 단어를 또박또박 따라 말해보세요.',
//     difficulty: '중간',
//     point: 15,
//     thumbnail: 'https://example.com/thumbnails/game5.png',
//     requireDataType: '음성',
//     created_at: '2025-08-02T10:00:00Z',
//     updated_at: '2025-08-02T10:00:00Z',
//   },
//   {
//     id: 6,
//     title: '감정 연기',
//     description: '제시된 상황에 맞는 감정 연기를 해보세요.',
//     explanation: '상황을 보고 카메라 앞에서 표정과 음성으로 연기해보세요.',
//     difficulty: '어려움',
//     point: 25,
//     thumbnail: 'https://example.com/thumbnails/game6.png',
//     requireDataType: '표정, 음성',
//     created_at: '2025-08-02T11:00:00Z',
//     updated_at: '2025-08-02T11:00:00Z',
//   },
//   {
//     id: 7,
//     title: '단어 맞추기',
//     description: '입모양만 보고 단어를 맞혀보세요.',
//     explanation: '무음 영상에서 단어를 유추해보세요.',
//     difficulty: '매우 어려움',
//     point: 30,
//     thumbnail: 'https://example.com/thumbnails/game7.png',
//     requireDataType: '입모양',
//     created_at: '2025-08-02T12:00:00Z',
//     updated_at: '2025-08-02T12:00:00Z',
//   },
//   {
//     id: 8,
//     title: '노래 부르기',
//     description: '짧은 노래를 따라 불러보세요.',
//     explanation: '제시된 가사를 멜로디에 맞춰 불러보세요.',
//     difficulty: '중간',
//     point: 20,
//     thumbnail: 'https://example.com/thumbnails/game8.png',
//     requireDataType: '음성',
//     created_at: '2025-08-03T10:00:00Z',
//     updated_at: '2025-08-03T10:00:00Z',
//   },
//   {
//     id: 9,
//     title: '이모지 따라하기',
//     description: '화면에 나오는 이모지를 흉내내 보세요.',
//     explanation: '카메라를 보며 이모지의 표정을 최대한 비슷하게 지으세요.',
//     difficulty: '쉬움',
//     point: 10,
//     thumbnail: 'https://example.com/thumbnails/game9.png',
//     requireDataType: '표정',
//     created_at: '2025-08-03T11:00:00Z',
//     updated_at: '2025-08-03T11:00:00Z',
//   },
//   {
//     id: 10,
//     title: '감정 분류 게임',
//     description: '다양한 감정 표현을 보고 이름을 맞히세요.',
//     explanation: '표정이나 음성을 듣고 어떤 감정인지 선택하세요.',
//     difficulty: '중간',
//     point: 15,
//     thumbnail: 'https://example.com/thumbnails/game10.png',
//     requireDataType: '표정, 음성',
//     created_at: '2025-08-03T12:00:00Z',
//     updated_at: '2025-08-03T12:00:00Z',
//   }
// ]

// export const dummyVideoList: VideoList[] = [
//   {
//     id: 1,
//     participationId: 101,
//     memberNickname: "react_pro",
//     gameTitle: "React 챌린지",
//     title: "JSX 덕분에 드디어 컴포넌트 이해함ㅋㅋ",
//     description: "React의 기초 개념과 JSX 문법 소개",
//     isPublic: true,
//     videoUrl: "https://www.youtube.com/watch?v=_pPYyEJtGGc&list=RD_pPYyEJtGGc&start_radio=1",
//     thumbnailUrl: "https://picsum.photos/200/200?random=1",
//     createdAt: "2025-07-30T09:00:00.000Z"
//   },
//   {
//     id: 2,
//     participationId: 102,
//     memberNickname: "vue_dev",
//     gameTitle: "Vue 3 퀘스트",
//     title: "Eminem - Godzilla ft. Juice WRLD (Official Music Video)",
//     description: "Composition API를 활용한 실전 예제 만들기",
//     isPublic: true,
//     videoUrl: "https://example.com/videos/vue3-example.mp4",
//     thumbnailUrl: "https://picsum.photos/200/200?random=2",
//     createdAt: "2025-07-30T09:20:00.000Z"
//   },
//   {
//     id: 3,
//     participationId: 103,
//     memberNickname: "ts_master",
//     gameTitle: "TS 마스터",
//     title: "타입 지옥 탈출기 (feat. any 금지)",
//     description: "타입 시스템의 이해와 실습",
//     isPublic: false,
//     videoUrl: "https://example.com/videos/typescript-basics.mp4",
//     thumbnailUrl: "https://picsum.photos/200/200?random=3",
//     createdAt: "2025-07-30T09:30:00.000Z"
//   },
//   {
//     id: 4,
//     participationId: 104,
//     memberNickname: "node_ninja",
//     gameTitle: "Node API 챌린지",
//     title: "서버 처음 만들어봤는데 진짜 돌아감;;",
//     description: "Express를 이용한 REST API 서버 개발",
//     isPublic: true,
//     videoUrl: "https://example.com/videos/node-api.mp4",
//     thumbnailUrl: "https://picsum.photos/200/200?random=4",
//     createdAt: "2025-07-30T10:00:00.000Z"
//   },
//   {
//     id: 5,
//     participationId: 105,
//     memberNickname: "py_coder",
//     gameTitle: "파이썬 기초 챌린지",
//     title: "파이썬은 진짜 쉬운 줄 알았는데 말이죠...",
//     description: "Python 문법과 간단한 실습 예제",
//     isPublic: false,
//     videoUrl: "https://example.com/videos/python-basic.mp4",
//     thumbnailUrl: "https://picsum.photos/200/200?random=5",
//     createdAt: "2025-07-30T10:20:00.000Z"
//   },
//   {
//     id: 6,
//     participationId: 106,
//     memberNickname: "ai_thinker",
//     gameTitle: "AI 윤리 탐험",
//     title: "AI가 사람보다 착해야 되는 이유",
//     description: "AI 시대에서 고려해야 할 윤리적 이슈",
//     isPublic: true,
//     videoUrl: "https://example.com/videos/ai-ethics.mp4",
//     thumbnailUrl: "https://picsum.photos/200/200?random=6",
//     createdAt: "2025-07-30T10:30:00.000Z"
//   }
// ];


export const dummyComments: Comment[] = [
  {
    memberNickname: "구완현",
    content: "첫 댓글입니다.",
    createdAt: "2025.05.05"
  },
  {
    memberNickname: "리액트마스터",
    content: "진짜 멋진 영상이네요!",
    createdAt: "2025.05.06"
  },
  {
    memberNickname: "뷰좋아",
    content: "이 게임 저도 해봤어요ㅋㅋ 재밌죠",
    createdAt: "2025.05.07"
  },
  {
    memberNickname: "코딩하자",
    content: "표정 따라하기 힘들었겠어요 ㅋㅋ",
    createdAt: "2025.05.08"
  },
  {
    memberNickname: "개발집사",
    content: "이 영상은 진짜 레전드다",
    createdAt: "2025.05.08"
  },
  {
    memberNickname: "프론트조아",
    content: "이거 보고 도전해봐야겠네요!",
    createdAt: "2025.05.09"
  },
  {
    memberNickname: "디버그왕",
    content: "배경음악이랑 찰떡이네요",
    createdAt: "2025.05.10"
  },
  {
    memberNickname: "김코딩",
    content: "추천 눌렀습니다~",
    createdAt: "2025.05.11"
  },
  {
    memberNickname: "이모지신",
    content: "이모지 표현력 미쳤다 ㄷㄷ",
    createdAt: "2025.05.11"
  },
  {
    memberNickname: "코딩새",
    content: "화이팅입니다! 응원해요 🙌",
    createdAt: "2025.05.12"
  }
]
