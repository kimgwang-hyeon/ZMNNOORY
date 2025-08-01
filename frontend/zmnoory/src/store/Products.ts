import { ref } from 'vue'
import { defineStore } from 'pinia'
import axios from '@/services/axios'
import type { Product } from '@/services/info'

export const useProductStore = defineStore('product', () => {
  const API_URL = "http://ec2-3-38-95-2.ap-northeast-2.compute.amazonaws.com"
  
  // 상품 삭제
  const deleteProduct = async (id: number): Promise<void> => {
    try {
      const res = await axios.delete(`${API_URL}/api/products/${id}`)
      console.log('게임 삭제 delete', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 상품 단건 조회
  const product_detail = ref<Product | null>(null)
  const getProductDetail = async (id: number): Promise<void> => {
    try {
      const res = await axios.get<Product>(`${API_URL}/api/products/${id}`)
      console.log('상품 단건 조회 get')
      product_detail.value = res.data
    } catch (err) {
      console.log(err)
    }
  }

  // 상품 전체 목록 조회
  const product_list = ref<Product[] | null>(null)
  const getProductList = async(): Promise<void> => {
    try {
      const res = await axios.get<Product[]>(`${API_URL}/api/products`)
      console.log('상품 전체 목록 get')
      product_list.value = res.data
    } catch (err) {
      console.log(err)
    }
  }

  // 상품 등록
  const createProduct = async(payload: Product): Promise<void> => {
    try {
      const res = axios.post(`${API_URL}/api/products`, payload)
      console.log('상품 등록 post', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 상품 수정
  const updateProduct = async(id: number, payload: Product): Promise<void> => {
    try {
      const res = axios.put(`${API_URL}/api/products/${id}`, payload)
      console.log('상품 수정 put', res)
    } catch (err) {
      console.log(err)
    }
  }

  return {
    deleteProduct,
    product_detail,
    getProductDetail,
    product_list,
    getProductList,
    createProduct,
    updateProduct,
  }
})