// [FILEPATH] src/services/axios.ts
import axios from 'axios'

const instance = axios.create({
  baseURL: '/v1',
})

instance.interceptors.request.use(
  config => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => Promise.reject(error)
)

export default instance