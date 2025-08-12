// [FILEPATH] src/store/Products.ts
import { ref } from 'vue'
import { defineStore } from 'pinia'
import axios from '@/services/axios'
import type { Product, CreateProductPayload } from '@/services/info'

export const useProductStore = defineStore('product', () => {
  const LOCAL_URL = "http://localhost:8080"
    const API_URL   =
    window.location.hostname === "localhost"
      ? LOCAL_URL                // 로컬 프론트 → 로컬 백엔드
      : "https://zmnoory.vercel.app/v1"
  
  // 상품 삭제
  const deleteProduct = async (id: number, isTest?: boolean): Promise<void> => {
    const connect_url = isTest ? LOCAL_URL : API_URL
    try {
      const res = await axios.delete(`${connect_url}/api/products/${id}`)
      console.log('게임 삭제 delete', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 상품 단건 조회
  const product_detail = ref<Product | null>(null)
  const getProductDetail = async (id: number, isTest?: boolean): Promise<void> => {
    const connect_url = isTest ? LOCAL_URL : API_URL
    try {
      const res = await axios.get(`${connect_url}/api/products/${id}`)
      console.log('상품 단건 조회 get')
      product_detail.value = res.data.body.data
    } catch (err) {
      console.log(err)
    }
  }

  // 상품 전체 목록 조회
  const product_list = ref<Product[]>([]) // null 대신 빈 배열로 시작 권장
  const getProductList = async (isTest?: boolean): Promise<Product[]> => {
    const connect_url = isTest ? LOCAL_URL : API_URL
    const res = await axios.get(`${connect_url}/api/products`, {
      params: { _ts: Date.now() },                 // ← 캐시 버스터
      headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }, // ← 프록시/브라우저 캐시 회피
    })
    const list = res.data.body?.data ?? []
    product_list.value = list.slice()              // ← 새 배열로 교체(렌더 트리거 확실)
    return product_list.value
  }

  // 상품 등록
  const createProduct = async(payload: CreateProductPayload, isTest?: boolean): Promise<void> => {
    const connect_url = isTest ? LOCAL_URL : API_URL
    try {
      const res = await axios.post(`${connect_url}/api/products`, payload)
      console.log('상품 등록 post', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 상품 수정
  const updateProduct = async(id: number, payload: Product, isTest?: boolean): Promise<void> => {
    const connect_url = isTest ? LOCAL_URL : API_URL
    try {
      const res = await axios.put(`${connect_url}/api/products/${id}`, payload)
      console.log('상품 수정 put', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 상품 구매
  const orderProduct = async(productTitle: string, isTest?: boolean): Promise<void> => {
    const connect_url = isTest ? LOCAL_URL : API_URL
    try {
      const res = await axios.post(`${connect_url}/api/orders`, productTitle)
      console.log('상품 구매 post', res)
    } catch(err) {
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
    orderProduct,
  }
})