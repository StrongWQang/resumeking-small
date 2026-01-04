// profile.ts
// 个人中心页面 - 对接后端接口
import { isLoggedIn, getLocalUserInfo, logout, getUserInfo } from '../../utils/auth'
import { getUserStats, type UserStatsDTO } from '../../api/user'
import { getUserPosts, getUserCollectedPosts, type ResumeSquarePostDTO } from '../../api/resume'
import { getRemainingFeedbackCount, submitFeedback } from '../../api/feedback'
import { getAllUnreadCounts } from '../../api/message'

const app = getApp<IAppOption>()
const defaultAvatar = '/images/default-avatar.png'

Page({
  data: {
    isLoggedIn: false,
    userInfo: {
      id: 0,
      nickName: '微信用户',
      avatar: defaultAvatar,
      username: '',
      email: '',
      phone: '',
      school: '',
      major: '',
      position: '',
      bio: '',
      userLevel: 1,
      experience: 0
    },
    // 用户统计
    stats: {
      likeCount: 0,
      fansCount: 0,
      followCount: 0,
      viewCount: 0,
      postCount: 0,
      commentCount: 0,
      collectCount: 0
    } as UserStatsDTO,
    // 当前选中的 Tab
    activeTab: 'posts',
    // 我的发布列表
    myPosts: [] as ResumeSquarePostDTO[],
    // 我的收藏列表
    myCollections: [] as ResumeSquarePostDTO[],
    // 加载状态
    loading: false,
    // 功能菜单
    menuItems: [
      { id: 'feedback', icon: '反馈', title: '意见反馈' },
      { id: 'message', icon: '消息', title: '消息中心', badge: 0 },
      { id: 'about', icon: '关于', title: '关于我们' }
    ],
    // 反馈弹窗
    feedbackVisible: false,
    feedbackContent: '',
    feedbackImages: [] as string[],
    feedbackRemaining: 3,
    feedbackSubmitting: false
  },

  onLoad() {
    this.checkLogin()
  },

  onShow() {
    this.checkLogin()
    // 每次显示页面时刷新未读消息数
    if (this.data.isLoggedIn) {
      this.loadUnreadCounts()
    }
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadAllData().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 检查登录状态
   */
  checkLogin() {
    const loggedIn = isLoggedIn()
    this.setData({ isLoggedIn: loggedIn })

    if (!loggedIn) {
      wx.redirectTo({
        url: '/pages/login/login'
      })
    } else {
      this.loadAllData()
    }
  },

  /**
   * 加载所有数据
   */
  async loadAllData() {
    await Promise.all([
      this.loadUserInfo(),
      this.loadUserStats(),
      this.loadTabData(),
      this.loadUnreadCounts()
    ])
  },

  /**
   * 加载未读消息数（只统计系统通知）
   */
  async loadUnreadCounts() {
    try {
      const res = await getAllUnreadCounts()
      console.log('[个人中心] 获取未读消息数响应:', res)
      
      if (res && res.success && res.data) {
        // 只使用系统通知的未读数
        const systemUnreadCount = Number(res.data.systemNotifications) || 0
        console.log('[个人中心] 系统通知未读数:', systemUnreadCount, '类型:', typeof systemUnreadCount)
        
        const menuItems = this.data.menuItems.map(item => {
          if (item.id === 'message') {
            const updatedItem = { ...item, badge: systemUnreadCount }
            console.log('[个人中心] 更新消息中心菜单项:', updatedItem)
            return updatedItem
          }
          return item
        })
        
        console.log('[个人中心] 更新前的菜单项:', this.data.menuItems)
        console.log('[个人中心] 更新后的菜单项:', menuItems)
        this.setData({ menuItems })
        
        // 验证设置是否成功
        setTimeout(() => {
          console.log('[个人中心] 设置后的菜单项:', this.data.menuItems)
        }, 100)
      } else {
        console.warn('[个人中心] 获取未读消息数失败，响应:', res)
      }
    } catch (error) {
      console.error('[个人中心] 加载未读消息数失败:', error)
    }
  },

  /**
   * 加载用户信息
   */
  async loadUserInfo() {
    // 先从本地获取
    const localUserInfo = getLocalUserInfo()
    if (localUserInfo) {
      this.setData({
        userInfo: {
          id: localUserInfo.id || 0,
          nickName: localUserInfo.nickName || '微信用户',
          avatar: localUserInfo.avatar || defaultAvatar,
          username: localUserInfo.username || '',
          email: localUserInfo.email || '',
          phone: localUserInfo.phone || '',
          school: localUserInfo.school || '',
          major: localUserInfo.major || '',
          position: localUserInfo.position || '',
          bio: localUserInfo.bio || '',
          userLevel: localUserInfo.userLevel || 1,
          experience: localUserInfo.experience || 0
        }
      })
    }

    // 从服务器获取最新信息
    try {
      const res = await getUserInfo()
      if (res && res.success && res.data) {
        const user = res.data
        this.setData({
          userInfo: {
            id: user.id || 0,
            nickName: user.nickName || '微信用户',
            avatar: user.avatar || defaultAvatar,
            username: user.username || '',
            email: user.email || '',
            phone: user.phone || '',
            school: user.school || '',
            major: user.major || '',
            position: user.position || '',
            bio: user.bio || '',
            userLevel: user.userLevel || 1,
            experience: user.experience || 0
          }
        })
      }
    } catch (error) {
      console.error('加载用户信息失败:', error)
    }
  },

  /**
   * 加载用户统计信息
   */
  async loadUserStats() {
    try {
      const res = await getUserStats()
      if (res && res.success && res.data) {
        this.setData({
          stats: res.data
        })
      }
    } catch (error) {
      console.error('加载用户统计失败:', error)
    }
  },


  /**
   * 根据当前 Tab 加载数据
   */
  async loadTabData() {
    const { activeTab } = this.data
    this.setData({ loading: true })

    try {
      if (activeTab === 'posts') {
        await this.loadMyPosts()
      } else if (activeTab === 'collections') {
        await this.loadMyCollections()
      }
    } catch (error) {
      console.error('加载数据失败:', error)
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 加载我的发布
   */
  async loadMyPosts() {
    try {
      const res = await getUserPosts({ page: 1, pageSize: 50 })
      if (res && res.success && res.data) {
        this.setData({
          myPosts: res.data.list || []
        })
      }
    } catch (error) {
      console.error('加载我的发布失败:', error)
    }
  },

  /**
   * 加载我的收藏
   */
  async loadMyCollections() {
    try {
      const res = await getUserCollectedPosts({ page: 1, pageSize: 50 })
      if (res && res.success && res.data) {
        this.setData({
          myCollections: res.data.list || []
        })
      }
    } catch (error) {
      console.error('加载我的收藏失败:', error)
    }
  },

  /**
   * 切换 Tab
   */
  onTabChange(e: any) {
    const tab = e.currentTarget.dataset.tab
    if (tab !== this.data.activeTab) {
      this.setData({ activeTab: tab })
      this.loadTabData()
    }
  },

  /**
   * 点击菜单项
   */
  onMenuTap(e: any) {
    const { id } = e.currentTarget.dataset
    switch (id) {
      case 'feedback':
        this.openFeedbackModal()
        break
      case 'message':
        wx.navigateTo({
          url: '/pages/message-center/message-center'
        })
        break
      case 'about':
        wx.showModal({
          title: '关于我们',
          content: '简历助手 - 让简历制作更简单\n\n版本：1.0.0',
          showCancel: false,
          confirmText: '知道了'
        })
        break
    }
  },

  /**
   * 打开反馈弹窗
   */
  async openFeedbackModal() {
    this.setData({
      feedbackVisible: true,
      feedbackContent: '',
      feedbackImages: []
    })
    // 获取剩余次数
    try {
      const res = await getRemainingFeedbackCount()
      if (res && res.success && res.data) {
        this.setData({
          feedbackRemaining: res.data.remaining
        })
      }
    } catch (error) {
      console.error('获取剩余次数失败:', error)
    }
  },

  /**
   * 关闭反馈弹窗
   */
  closeFeedbackModal() {
    this.setData({ feedbackVisible: false })
  },

  /**
   * 反馈内容输入
   */
  onFeedbackInput(e: any) {
    this.setData({ feedbackContent: e.detail.value })
  },

  /**
   * 选择反馈图片
   */
  chooseFeedbackImage() {
    const remaining = 3 - this.data.feedbackImages.length
    if (remaining <= 0) {
      wx.showToast({ title: '最多上传3张图片', icon: 'none' })
      return
    }

    wx.chooseMedia({
      count: remaining,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const fs = wx.getFileSystemManager()
        const newImages: string[] = []
        
        // 使用异步方式读取文件
        for (const file of res.tempFiles) {
          try {
            const base64 = await new Promise<string>((resolve, reject) => {
              fs.readFile({
                filePath: file.tempFilePath,
                encoding: 'base64',
                success: (readRes) => {
                  resolve(readRes.data as string)
                },
                fail: (err) => {
                  console.error('读取文件失败:', err)
                  reject(err)
                }
              })
            })
            newImages.push('data:image/png;base64,' + base64)
          } catch (error) {
            console.error('处理图片失败:', error)
          }
        }
        
        if (newImages.length > 0) {
          this.setData({
            feedbackImages: [...this.data.feedbackImages, ...newImages]
          })
        }
      }
    })
  },

  /**
   * 删除反馈图片
   */
  removeFeedbackImage(e: any) {
    const index = e.currentTarget.dataset.index
    const images = this.data.feedbackImages.filter((_, i) => i !== index)
    this.setData({ feedbackImages: images })
  },

  /**
   * 提交反馈
   */
  async submitFeedback() {
    const { feedbackContent, feedbackImages, feedbackRemaining, feedbackSubmitting } = this.data

    if (feedbackSubmitting) return

    if (!feedbackContent.trim()) {
      wx.showToast({ title: '请输入反馈内容', icon: 'none' })
      return
    }

    if (feedbackContent.length > 1000) {
      wx.showToast({ title: '反馈内容不能超过1000字', icon: 'none' })
      return
    }

    if (feedbackRemaining <= 0) {
      wx.showToast({ title: '今日反馈次数已用完', icon: 'none' })
      return
    }

    this.setData({ feedbackSubmitting: true })

    try {
      const imagesJson = feedbackImages.length > 0 ? JSON.stringify(feedbackImages) : undefined
      const res = await submitFeedback(feedbackContent.trim(), imagesJson)
      
      if (res && res.success) {
        wx.showToast({ title: '反馈提交成功', icon: 'success' })
        this.setData({
          feedbackVisible: false,
          feedbackContent: '',
          feedbackImages: [],
          feedbackRemaining: feedbackRemaining - 1
        })
      } else {
        wx.showToast({ title: (res && res.msg) || '提交失败', icon: 'none' })
      }
    } catch (error: any) {
      wx.showToast({ title: error.message || '提交失败', icon: 'none' })
    } finally {
      this.setData({ feedbackSubmitting: false })
    }
  },

  /**
   * 编辑资料
   */
  onEditProfile() {
    wx.navigateTo({
      url: '/pages/edit-profile/edit-profile'
    })
  },


  /**
   * 点击帖子（发布、收藏）
   */
  onPostTap(e: any) {
    const postId = e.currentTarget.dataset.id
    if (!postId) {
      wx.showToast({ title: '参数错误', icon: 'none' })
      return
    }
    
    wx.navigateTo({
      url: `/pages/resume-detail/resume-detail?id=${postId}`,
      success: () => {
        console.log('跳转到帖子详情成功')
      },
      fail: (err) => {
        console.error('跳转失败:', err)
        wx.showToast({ title: '跳转失败', icon: 'none' })
      }
    })
  },

  /**
   * 退出登录
   */
  onLogout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      confirmColor: '#44a32d',
      success: (res) => {
        if (res.confirm) {
          logout()
          app.clearLoginState()
          wx.redirectTo({
            url: '/pages/login/login'
          })
        }
      }
    })
  }
})
