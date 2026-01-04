/**
 * 网络请求封装
 */
import { API_BASE_URL, STORAGE_KEYS, REQUEST_TIMEOUT } from './config'

interface RequestOptions {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  data?: any
  header?: Record<string, string>
  needAuth?: boolean  // 是否需要携带 token
}

interface ApiResult<T = any> {
  status: number       // 后端使用 status 字段
  success: boolean     // 后端使用 success 字段
  msg: string          // 后端使用 msg 字段
  data: T
  time?: string
}

/**
 * 封装的请求方法
 */
export const request = <T = any>(options: RequestOptions): Promise<ApiResult<T>> => {
  return new Promise((resolve, reject) => {
    const { url, method = 'GET', data, header = {}, needAuth = true } = options

    // 构建请求头
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...header
    }

    // 如果需要认证，添加 token
    if (needAuth) {
      const token = wx.getStorageSync(STORAGE_KEYS.TOKEN)
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
    }

    wx.request({
      url: `${API_BASE_URL}${url}`,
      method,
      data,
      header: headers,
      timeout: REQUEST_TIMEOUT,
      success: (res) => {
        const statusCode = res.statusCode
        const responseData = res.data as ApiResult<T>

        if (statusCode >= 200 && statusCode < 300) {
          // 请求成功
          if (responseData.success || responseData.status === 200) {
            resolve(responseData)
          } else {
            // 业务错误
            reject(new Error(responseData.msg || '请求失败'))
          }
        } else if (statusCode === 401) {
          // token 过期或未登录
          wx.removeStorageSync(STORAGE_KEYS.TOKEN)
          wx.removeStorageSync(STORAGE_KEYS.USER_INFO)
          reject(new Error('登录已过期，请重新登录'))
        } else {
          reject(new Error(`请求失败: ${statusCode}`))
        }
      },
      fail: (err) => {
        console.error('请求失败:', err)
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}

/**
 * GET 请求
 */
export const get = <T = any>(url: string, data?: any, needAuth = true): Promise<ApiResult<T>> => {
  return request<T>({ url, method: 'GET', data, needAuth })
}

/**
 * POST 请求
 */
export const post = <T = any>(url: string, data?: any, needAuth = true): Promise<ApiResult<T>> => {
  return request<T>({ url, method: 'POST', data, needAuth })
}

/**
 * PUT 请求
 */
export const put = <T = any>(url: string, data?: any, needAuth = true): Promise<ApiResult<T>> => {
  return request<T>({ url, method: 'PUT', data, needAuth })
}

/**
 * DELETE 请求
 */
export const del = <T = any>(url: string, data?: any, needAuth = true): Promise<ApiResult<T>> => {
  return request<T>({ url, method: 'DELETE', data, needAuth })
}
