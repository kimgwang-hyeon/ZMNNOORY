import { ref } from 'vue'
import { defineStore } from 'pinia'
import axios from '@/services/axios'
import type { Comment } from '@/services/info'

export const useProductStore = defineStore('product', () => {
  const API_URL = "http://ec2-3-38-95-2.ap-northeast-2.compute.amazonaws.com"
  
  // 댓글 삭제
  const deleteComment = async(commentId: number): Promise<void> => {
    try {
      const res = await axios.delete(`${API_URL}/api/comments/${commentId}`)
      console.log('댓글 삭제 delelte', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 비디오 댓글 목록 조회
  const comment_list = ref<Comment[] | null>(null)
  const getCommentList = async(videoId: number): Promise<void> => {
    try {
      const res = await axios.get<Comment[]>(`${API_URL}/api/comments/videos/${videoId}`)
      console.log('댓글 목록 get')
      comment_list.value = res.data
    } catch (err) {
      console.log(err)
    }
  }

  // 비디오 댓글 수 조회
  const comment_amount = ref<number>()
  const getCommentAmount = async(videoId: number): Promise<void> => {
    try {
      const res = await axios.get<number>(`${API_URL}/api/comments/videos/${videoId}/count`)
      console.log('댓글 수 get')
      comment_amount.value = res.data
    } catch (err) {
      console.log(err)
    }
  }

  // 댓글 작성
  const createComment = async(videoId: number, content: string): Promise<void> => {
    try {
      const res = await axios.post(`${API_URL}/api/comments/videos/${videoId}`, content)
      console.log('댓글 작성 post', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 댓글 수정
  const updateComment = async(commentId: number, content: string): Promise<void> => {
    try {
      const res = await axios.put(`${API_URL}/api/comments/${commentId}`, content)
      console.log('댓글 수정 put', res)
    } catch (err) {
      console.log(err)
    }
  }

  return {
    deleteComment,
    comment_list,
    getCommentList,
    comment_amount,
    getCommentAmount,
    createComment,
    updateComment,
  }
})