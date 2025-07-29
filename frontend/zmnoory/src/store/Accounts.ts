import { ref } from 'vue'
import { defineStore } from 'pinia'
import axios from 'axios'
import type { Member, SignupPayload, UpdatePayload } from '@/services/info'

export const useAccountStore = defineStore('account', () => {
  const API_URL = "https://ec2-3-38-95-2.ap-northeast-2.compute.amazonaws.com"

  // 전체 사용자 목록 조회
  const member_list = ref<Member[] | null>(null)
  const getMemberList = async () : Promise<void> => {
    try {
      const res = await axios.get<Member[]>(`${API_URL}/api/members`)
      console.log('전체 사용자 목록 get')
      member_list.value = res.data
    } catch (err) {
      console.log(err)
    }
  }

  // 단일 사용자 조회
  const member_detail = ref<Member | null>(null)
  const getMemberDetail = async (memberId: number) : Promise<void> => {
    try {
      const res = await axios.get<Member>(`${API_URL}/api/members/${memberId}`)
      console.log('단일 사용자 get')
      member_detail.value = res.data
    } catch (err) {
      console.log(err)
    }
  }

  // 사용자 비밀번호 수정
  interface PasswordUpdate  {
    originPassword: string
    updatedPassword: string
  }
  const passwordChange = async (payload: PasswordUpdate) : Promise<void> => {
    try {
      const res = await axios.patch(`${API_URL}/api/members/password`, payload)
      console.log('비밀번호 수정 patch', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 회원가입
  const signUp = async (member: SignupPayload) : Promise<void> => {
    try {
      const res = await axios.post(`${API_URL}/api/members/sign-up`, member)
      console.log('회원가입 post', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 회원정보 수정
  const Update = async (email: string, memberUpdateRequest: UpdatePayload) : Promise<void> => {
    try {
      const res = await axios.put(`${API_URL}/api/members/${email}`, memberUpdateRequest)
      console.log('회원정보 수정 put', res)
    } catch (err) {
      console.log(err)
    }
  }

  return {
    member_list,
    getMemberList,
    member_detail,
    getMemberDetail,
    passwordChange,
    signUp,
    Update
  }
})