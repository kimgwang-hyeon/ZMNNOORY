// [FILEPATH] src/services/games.ts
import axios from 'axios';

const http = axios.create({
  baseURL: '/api', // 실제 백엔드 주소로 교체
  timeout: 8000
});

export interface Game {
  id: number;
  title: string;
  category: string;
  imageUrl: string;
  status: '참여완료' | '미참여' | '심사중';
  difficulty: string; // 'easy' | ...
  reward: number;
}

export async function fetchGames(params?: {
  keyword?: string;
  difficulty?: string;
  reward?: string;
}): Promise<Game[]> {
  // 실제 연동 시
  // const { data } = await http.get('/games', { params });
  // return data;

  // ---- Mock 데이터 (프론트 테스트용) ----
  return [
    {
      id: 1,
      title: '이모지 게임',
      category: '표정 데이터',
      imageUrl: '/assets/sample-game-thumb.png',
      status: '참여완료',
      difficulty: 'easy',
      reward: 30
    },
    {
      id: 2,
      title: '이모지 게임',
      category: '표정 데이터',
      imageUrl: '/assets/sample-game-thumb.png',
      status: '미참여',
      difficulty: 'normal',
      reward: 70
    },
    {
      id: 3,
      title: '이모지 게임',
      category: '표정 데이터',
      imageUrl: '/assets/sample-game-thumb.png',
      status: '심사중',
      difficulty: 'hard',
      reward: 120
    },
    {
      id: 4,
      title: '이모지 게임',
      category: '표정 데이터',
      imageUrl: '/assets/sample-game-thumb.png',
      status: '심사중',
      difficulty: 'hard',
      reward: 120
    },
    {
      id: 5,
      title: '이모지 게임',
      category: '표정 데이터',
      imageUrl: '/assets/sample-game-thumb.png',
      status: '심사중',
      difficulty: 'hard',
      reward: 120
    },
    {
      id: 6,
      title: '이모지 게임',
      category: '표정 데이터',
      imageUrl: '/assets/sample-game-thumb.png',
      status: '심사중',
      difficulty: 'hard',
      reward: 120
    }
  ];
}
