/// <reference path="./types/index.d.ts" />

// 自定义用户信息类型（与后端对应）
interface AppUserInfo {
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

interface IAppOption {
  globalData: {
    userInfo?: AppUserInfo
    isLoggedIn: boolean
  }
  userInfoReadyCallback?: WechatMiniprogram.GetUserInfoSuccessCallback
  checkLoginStatus: () => void
  setLoginState: (userInfo: AppUserInfo) => void
  clearLoginState: () => void
  loginStateChangeCallback?: (isLoggedIn: boolean, userInfo: AppUserInfo | null) => void
  onLoginStateChange: (callback: (isLoggedIn: boolean, userInfo: AppUserInfo | null) => void) => void
}