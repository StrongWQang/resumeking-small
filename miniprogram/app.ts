// app.ts
import { isLoggedIn, getLocalUserInfo } from './utils/auth'
import { STORAGE_KEYS } from './utils/config'

App<IAppOption>({
  globalData: {
    userInfo: undefined,
    isLoggedIn: false
  },

  onLaunch() {
    // 记录访问日志
    const logs = wx.getStorageSync(STORAGE_KEYS.LOGS) || []
    logs.unshift(Date.now())
    wx.setStorageSync(STORAGE_KEYS.LOGS, logs)

    // 检查本地登录状态（不自动登录）
    this.checkLoginStatus()
  },

  /**
   * 检查本地登录状态
   */
  checkLoginStatus() {
    if (isLoggedIn()) {
      const userInfo = getLocalUserInfo()
      if (userInfo) {
        this.globalData.userInfo = userInfo as AppUserInfo
        this.globalData.isLoggedIn = true
        console.log('从本地恢复登录状态:', userInfo.nickName)
      }
    }
  },

  /**
   * 登录成功后更新全局状态
   */
  setLoginState(userInfo: AppUserInfo) {
    this.globalData.userInfo = userInfo
    this.globalData.isLoggedIn = true
    
    // 通知页面登录状态变化
    if (this.loginStateChangeCallback) {
      this.loginStateChangeCallback(true, userInfo)
    }
  },

  /**
   * 登出
   */
  clearLoginState() {
    this.globalData.userInfo = undefined
    this.globalData.isLoggedIn = false
    
    if (this.loginStateChangeCallback) {
      this.loginStateChangeCallback(false, null)
    }
  },

  /**
   * 登录状态变化回调
   */
  loginStateChangeCallback: undefined,

  /**
   * 注册登录状态变化监听
   */
  onLoginStateChange(callback: (isLoggedIn: boolean, userInfo: AppUserInfo | null) => void) {
    this.loginStateChangeCallback = callback
  }
})