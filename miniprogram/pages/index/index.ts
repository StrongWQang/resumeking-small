// index.ts
import { updateUserProfile, logout } from '../../utils/auth'

// 获取应用实例
const app = getApp<IAppOption>()
const defaultAvatarUrl = 'https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0'

Component({
  data: {
    motto: '简历助手',
    userInfo: {
      avatarUrl: defaultAvatarUrl,
      nickName: '',
    },
    isLoggedIn: false,
    hasUserInfo: false,
    canIUseNicknameComp: wx.canIUse('input.type.nickname'),
    loading: false,
  },

  lifetimes: {
    attached() {
      // 页面加载时检查登录状态
      this.checkLoginStatus()
      
      // 监听登录状态变化
      app.onLoginStateChange((isLoggedIn, userInfo) => {
        this.setData({
          isLoggedIn,
          hasUserInfo: isLoggedIn && !!userInfo,
          userInfo: userInfo ? {
            avatarUrl: userInfo.avatar || defaultAvatarUrl,
            nickName: userInfo.nickName || '微信用户',
          } : {
            avatarUrl: defaultAvatarUrl,
            nickName: '',
          }
        })
      })
    }
  },

  methods: {
    /**
     * 检查登录状态
     */
    checkLoginStatus() {
      const globalData = app.globalData
      if (globalData.isLoggedIn && globalData.userInfo) {
        this.setData({
          isLoggedIn: true,
          hasUserInfo: true,
          userInfo: {
            avatarUrl: globalData.userInfo.avatar || defaultAvatarUrl,
            nickName: globalData.userInfo.nickName || '微信用户',
          }
        })
      }
    },

    /**
     * 点击头像跳转到日志页面
     */
    bindViewTap() {
      wx.navigateTo({
        url: '../logs/logs',
      })
    },

    /**
     * 选择头像
     */
    onChooseAvatar(e: any) {
      const { avatarUrl } = e.detail
      this.setData({
        "userInfo.avatarUrl": avatarUrl,
      })
    },

    /**
     * 输入昵称
     */
    onInputChange(e: any) {
      const nickName = e.detail.value
      this.setData({
        "userInfo.nickName": nickName,
      })
    },

    /**
     * 确认更新用户信息
     */
    async confirmUserInfo() {
      const { avatarUrl, nickName } = this.data.userInfo
      
      if (!nickName || nickName.trim() === '') {
        wx.showToast({
          title: '请输入昵称',
          icon: 'none'
        })
        return
      }

      this.setData({ loading: true })

      try {
        await updateUserProfile(nickName, avatarUrl)
        this.setData({
          hasUserInfo: true,
          loading: false
        })
        wx.showToast({
          title: '更新成功',
          icon: 'success'
        })
      } catch (error: any) {
        console.error('更新用户信息失败:', error)
        this.setData({ loading: false })
        wx.showToast({
          title: error.message || '更新失败',
          icon: 'none'
        })
      }
    },

    /**
     * 重新登录
     */
    reLogin() {
      logout()
      this.setData({
        isLoggedIn: false,
        hasUserInfo: false,
        userInfo: {
          avatarUrl: defaultAvatarUrl,
          nickName: '',
        }
      })
      // 重新执行登录
      app.doLogin()
    },

    /**
     * 登出
     */
    handleLogout() {
      wx.showModal({
        title: '确认登出',
        content: '确定要退出登录吗？',
        success: (res) => {
          if (res.confirm) {
            this.reLogin()
          }
        }
      })
    }
  },
})
