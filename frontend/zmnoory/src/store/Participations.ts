import { ref } from 'vue'
import { defineStore } from 'pinia'
import axios from '@/services/axios'
import type { ParticipatedPayload, StartPayload, ParticipateReward, UrlPayload } from '@/services/info' 

export const useParticipationStore = defineStore('participation', () => {
  const API_URL = "http://ec2-3-38-95-2.ap-northeast-2.compute.amazonaws.com"

  // 로그인한 유저 게임 참여내역 조회
  const participated_game = ref<ParticipatedPayload[] | null>(null)
  const getParticipatedGame = async (): Promise<void> => {
    try {
      const res = await axios.get<ParticipatedPayload[]>(`${API_URL}/api/participations/member/me`)
      console.log('참여 내역 조희 get', res)
      participated_game.value = res.data
    } catch (err) {
      console.log(err)
    }
  }

  // 게임 참여 시작
  const gameStart = async (payload: StartPayload): Promise<void> => {
    try {
      const res = await axios.post(`${API_URL}/participations/start`, payload)
      console.log('게임 시작 post', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 영상 업로드용 Presigned URL 생성
  const createUrl = async (payload: UrlPayload): Promise<void> => {
    try {
      const res = await axios.post(`${API_URL}/api/participations/presigned-url`, payload)
      console.log('URL 생성 post', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 참여 완료 및 리워드 지급
  const gameEnd = async (payload: ParticipateReward): Promise<void> => {
    try {
      const res = await axios.put(`${API_URL}/api/participations/complete`, payload)
      console.log('리워드 지급 put', res)
    } catch (err) {
      console.log(err)
    }
  }

  return {
    participated_game,
    getParticipatedGame,
    gameStart,
    createUrl,
    gameEnd,
  }
})