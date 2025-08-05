// [FILEPATH] src/store/Products.ts
import { ref } from 'vue'
import { defineStore } from 'pinia'
import axios from '@/services/axios'
import type { Product } from '@/services/info'

export const useProductStore = defineStore('product', () => {
  const API_URL = "http://ec2-3-38-95-2.ap-northeast-2.compute.amazonaws.com"
  const LOCAL_URL = "http://localhost:8080"
  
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
  const product_list = ref<Product[] | null>(null)
  const getProductList = async(isTest?: boolean): Promise<void> => {
    const connect_url = isTest ? LOCAL_URL : API_URL
    try {
      const res = await axios.get(`${connect_url}/api/products`)
      console.log('상품 전체 목록 get')
      product_list.value = res.data.body.data
    } catch (err) {
      console.log(err)
    }
  }

  // 상품 등록
  const createProduct = async(payload: Product, isTest?: boolean): Promise<void> => {
    const connect_url = isTest ? LOCAL_URL : API_URL
    try {
      const res = axios.post(`${connect_url}/api/products`, payload)
      console.log('상품 등록 post', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 상품 수정
  const updateProduct = async(id: number, payload: Product, isTest?: boolean): Promise<void> => {
    const connect_url = isTest ? LOCAL_URL : API_URL
    try {
      const res = axios.put(`${connect_url}/api/products/${id}`, payload)
      console.log('상품 수정 put', res)
    } catch (err) {
      console.log(err)
    }
  }

  // 상품 구매
  const buyProduct = async (productTitle: string, isTest?: boolean): Promise<void> => {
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
    buyProduct,
  }
})