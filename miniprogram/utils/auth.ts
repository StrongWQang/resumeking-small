/**
 * 认证相关工具方法
 */
import { post, get } from './request'
import { STORAGE_KEYS } from './config'

// 用户信息类型
export interface UserInfo {
  id: number
  username: string
  nickName: string
  avatar: string
  email?: string
  phone?: string
  school?: string
  major?: string
  position?: string
  bio?: string
  userLevel: number
  experience: number
}

// 登录响应类型
export interface LoginResponse {
  token: string
  userInfo: UserInfo
}

/**
 * 微信登录
 * 静默登录，获取用户 openid 并建立会话
 */
export const wxLogin = (): Promise<LoginResponse> => {
  return new Promise((resolve, reject) => {
    // 1. 调用 wx.login 获取 code
    wx.login({
      success: async (res) => {
        if (res.code) {
          try {
            // 2. 将 code 发送到后端换取 token
            const response = await post<LoginResponse>('/api/wx/login', {
              code: res.code
            }, false)  // 登录接口不需要携带 token

            // 3. 保存 token 和用户信息到本地
            const { token, userInfo } = response.data
            wx.setStorageSync(STORAGE_KEYS.TOKEN, token)
            wx.setStorageSync(STORAGE_KEYS.USER_INFO, userInfo)

            console.log('微信登录成功:', userInfo)
            resolve(response.data)
          } catch (error: any) {
            console.error('登录失败:', error)
            reject(error)
          }
        } else {
          console.error('wx.login 失败:', res.errMsg)
          reject(new Error('获取登录凭证失败'))
        }
      },
      fail: (err) => {
        console.error('wx.login 调用失败:', err)
        reject(new Error('微信登录失败'))
      }
    })
  })
}

/**
 * 更新用户信息（昵称和头像）
 * 需要用户主动授权
 */
export const updateUserProfile = async (nickName: string, avatarUrl: string): Promise<LoginResponse> => {
  // 重新登录并携带用户信息
  return new Promise((resolve, reject) => {
    wx.login({
      success: async (res) => {
        if (res.code) {
          try {
            const response = await post<LoginResponse>('/api/wx/login', {
              code: res.code,
              nickName,
              avatarUrl
            }, false)

            // 更新本地存储
            const { token, userInfo } = response.data
            wx.setStorageSync(STORAGE_KEYS.TOKEN, token)
            wx.setStorageSync(STORAGE_KEYS.USER_INFO, userInfo)

            resolve(response.data)
          } catch (error: any) {
            reject(error)
          }
        } else {
          reject(new Error('获取登录凭证失败'))
        }
      },
      fail: (err) => {
        reject(new Error('微信登录失败'))
      }
    })
  })
}

/**
 * 检查是否已登录
 */
export const isLoggedIn = (): boolean => {
  const token = wx.getStorageSync(STORAGE_KEYS.TOKEN)
  return !!token
}

/**
 * 获取本地存储的用户信息
 */
export const getLocalUserInfo = (): UserInfo | null => {
  return wx.getStorageSync(STORAGE_KEYS.USER_INFO) || null
}

/**
 * 设置本地存储的用户信息
 */
export const setLocalUserInfo = (userInfo: Partial<UserInfo>): void => {
  wx.setStorageSync(STORAGE_KEYS.USER_INFO, userInfo)
}

/**
 * 登出
 */
export const logout = (): void => {
  wx.removeStorageSync(STORAGE_KEYS.TOKEN)
  wx.removeStorageSync(STORAGE_KEYS.USER_INFO)
}

/**
 * 获取 token
 */
export const getToken = (): string => {
  return wx.getStorageSync(STORAGE_KEYS.TOKEN) || ''
}

/**
 * 从服务器获取用户信息
 */
export const getUserInfo = async () => {
  return get<UserInfo>('/api/userinfo')
}
