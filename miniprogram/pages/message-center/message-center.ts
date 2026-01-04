// message-center.ts
// 消息中心页面
import { isLoggedIn } from '../../utils/auth'
import {
  getAllUnreadCounts,
  getSystemNotifications,
  markSystemNotificationsAsRead,
  type SystemNotification
} from '../../api/message'

Page({
  data: {
    isLoggedIn: false,
    loading: false,
    // 未读消息数
    unreadCount: 0,
    // 系统通知
    systemNotifications: [] as SystemNotification[],
    // 按日期分组的通知
    groupedNotifications: [] as any[],
    systemPage: 1,
    systemTotal: 0
  },

  onLoad() {
    this.checkLogin()
  },

  onShow() {
    this.checkLogin()
    if (this.data.isLoggedIn) {
      this.loadUnreadCounts()
      this.loadSystemNotifications()
    }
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
      this.loadUnreadCounts()
      this.loadSystemNotifications()
    }
  },

  /**
   * 加载未读消息数
   */
  async loadUnreadCounts() {
    try {
      const res = await getAllUnreadCounts()
      if (res && res.success && res.data) {
        this.setData({ unreadCount: res.data.systemNotifications || 0 })
      }
    } catch (error) {
      console.error('加载未读消息数失败:', error)
    }
  },

  /**
   * 加载系统通知
   */
  async loadSystemNotifications() {
    this.setData({ loading: true })
    try {
      const res = await getSystemNotifications(this.data.systemPage, 20)
      if (res && res.success && res.data) {
        // 获取已读通知ID列表（从本地存储）
        const readIds = this.getReadNotificationIds()
        
        const notifications = res.data.list.map(item => {
          const isUnread = !readIds.includes(item.id)
          const isUrl = this.isUrl(item.detail || '')
          const dateTime = this.formatDateTime(item.createTime)
          const dateKey = this.getDateKey(item.createTime)
          return {
            ...item,
            formattedTime: this.formatTime(item.createTime),
            dateTime: dateTime,
            dateKey: dateKey,
            isUnread: isUnread,
            isUrl: isUrl
          }
        })
        
        // 按日期分组
        const groupedNotifications = this.groupNotificationsByDate(notifications)
        
        this.setData({
          systemNotifications: notifications,
          groupedNotifications: groupedNotifications,
          systemTotal: res.data.total
        })
      }
    } catch (error) {
      console.error('加载系统通知失败:', error)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 格式化日期时间（用于分组显示）
   */
  formatDateTime(timeStr: string): string {
    if (!timeStr) return ''
    
    // 将 "2025-12-27 16:19:57" 格式转换为 iOS 支持的格式
    let normalizedTimeStr = timeStr
    if (timeStr.includes(' ') && !timeStr.includes('T')) {
      normalizedTimeStr = timeStr.replace(' ', 'T')
    }
    
    let time: Date
    try {
      time = new Date(normalizedTimeStr)
      if (isNaN(time.getTime())) {
        normalizedTimeStr = timeStr.replace(/-/g, '/')
        time = new Date(normalizedTimeStr)
      }
    } catch (error) {
      return timeStr
    }
    
    if (isNaN(time.getTime())) {
      return timeStr
    }
    
    const year = time.getFullYear()
    const month = String(time.getMonth() + 1).padStart(2, '0')
    const day = String(time.getDate()).padStart(2, '0')
    const hour = String(time.getHours()).padStart(2, '0')
    const minute = String(time.getMinutes()).padStart(2, '0')
    
    return `${year}-${month}-${day} ${hour}:${minute}`
  },

  /**
   * 获取日期键（用于分组）
   */
  getDateKey(timeStr: string): string {
    if (!timeStr) return ''
    
    let normalizedTimeStr = timeStr
    if (timeStr.includes(' ') && !timeStr.includes('T')) {
      normalizedTimeStr = timeStr.replace(' ', 'T')
    }
    
    let time: Date
    try {
      time = new Date(normalizedTimeStr)
      if (isNaN(time.getTime())) {
        normalizedTimeStr = timeStr.replace(/-/g, '/')
        time = new Date(normalizedTimeStr)
      }
    } catch (error) {
      return ''
    }
    
    if (isNaN(time.getTime())) {
      return ''
    }
    
    const year = time.getFullYear()
    const month = String(time.getMonth() + 1).padStart(2, '0')
    const day = String(time.getDate()).padStart(2, '0')
    
    return `${year}-${month}-${day}`
  },

  /**
   * 按日期分组通知
   */
  groupNotificationsByDate(notifications: any[]): any[] {
    const groups: { [key: string]: any[] } = {}
    
    notifications.forEach(notification => {
      const dateKey = notification.dateKey
      if (!groups[dateKey]) {
        groups[dateKey] = []
      }
      groups[dateKey].push(notification)
    })
    
    // 转换为数组并按日期倒序排序
    return Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .map(dateKey => ({
        dateKey: dateKey,
        dateTime: groups[dateKey][0].dateTime,
        notifications: groups[dateKey]
      }))
  },

  /**
   * 获取已读通知ID列表（从本地存储）
   */
  getReadNotificationIds(): number[] {
    try {
      const readIds = wx.getStorageSync('read_notification_ids') || []
      return readIds
    } catch (error) {
      return []
    }
  },

  /**
   * 保存已读通知ID
   */
  saveReadNotificationId(id: number) {
    try {
      const readIds = this.getReadNotificationIds()
      if (!readIds.includes(id)) {
        readIds.push(id)
        wx.setStorageSync('read_notification_ids', readIds)
      }
    } catch (error) {
      console.error('保存已读通知失败:', error)
    }
  },

  /**
   * 判断是否为URL
   */
  isUrl(str: string): boolean {
    if (!str) return false
    return str.startsWith('http://') || str.startsWith('https://')
  },

  /**
   * 点击通知项
   */
  onNotificationTap(e: any) {
    const id = e.currentTarget.dataset.id
    if (id) {
      // 标记为已读
      this.saveReadNotificationId(id)
      // 刷新列表
      this.loadSystemNotifications()
      this.loadUnreadCounts()
      
      // 通知个人中心页面刷新未读数
      try {
        const pages = getCurrentPages()
        if (pages && pages.length > 1) {
          const prevPage = pages[pages.length - 2]
          if (prevPage && prevPage.route === 'pages/profile/profile') {
            if (typeof prevPage.loadUnreadCounts === 'function') {
              prevPage.loadUnreadCounts()
            }
          }
        }
      } catch (error) {
        console.error('通知个人中心刷新失败:', error)
      }
    }
  },

  /**
   * 点击链接
   */
  onLinkTap(e: any) {
    e.stopPropagation() // 阻止事件冒泡
    const url = e.currentTarget.dataset.url
    if (url) {
      wx.setClipboardData({
        data: url,
        success: () => {
          wx.showToast({
            title: '链接已复制',
            icon: 'success'
          })
        }
      })
    }
  },


  /**
   * 标记全部已读
   */
  async onMarkAllRead() {
    try {
      await markSystemNotificationsAsRead()
      // 将所有通知ID标记为已读
      const allIds = this.data.systemNotifications.map(item => item.id)
      const readIds = this.getReadNotificationIds()
      allIds.forEach(id => {
        if (!readIds.includes(id)) {
          readIds.push(id)
        }
      })
      wx.setStorageSync('read_notification_ids', readIds)
      
      wx.showToast({ title: '已全部标记为已读', icon: 'success' })
      // 刷新未读数和列表
      await this.loadUnreadCounts()
      await this.loadSystemNotifications()
      
      // 通知个人中心页面刷新未读数
      try {
        const pages = getCurrentPages()
        if (pages && pages.length > 1) {
          const prevPage = pages[pages.length - 2]
          if (prevPage && prevPage.route === 'pages/profile/profile') {
            if (typeof prevPage.loadUnreadCounts === 'function') {
              prevPage.loadUnreadCounts()
            }
          }
        }
      } catch (error) {
        console.error('通知个人中心刷新失败:', error)
      }
    } catch (error) {
      console.error('标记已读失败:', error)
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  },


  /**
   * 格式化时间（兼容 iOS）
   */
  formatTime(timeStr: string): string {
    if (!timeStr) return ''
    
    // 将 "2025-12-27 16:19:57" 格式转换为 iOS 支持的格式
    // 转换为 "2025-12-27T16:19:57" 或 "2025/12/27 16:19:57"
    let normalizedTimeStr = timeStr
    if (timeStr.includes(' ') && !timeStr.includes('T')) {
      // 将空格替换为 T，使其符合 ISO 8601 格式
      normalizedTimeStr = timeStr.replace(' ', 'T')
    }
    
    let time: Date
    try {
      time = new Date(normalizedTimeStr)
      // 如果解析失败，尝试其他格式
      if (isNaN(time.getTime())) {
        // 尝试 "yyyy/MM/dd HH:mm:ss" 格式
        normalizedTimeStr = timeStr.replace(/-/g, '/')
        time = new Date(normalizedTimeStr)
      }
    } catch (error) {
      console.error('日期解析失败:', timeStr, error)
      return timeStr // 如果解析失败，返回原始字符串
    }
    
    if (isNaN(time.getTime())) {
      return timeStr
    }
    
    const now = new Date()
    const diff = now.getTime() - time.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return '刚刚'
    if (minutes < 60) return `${minutes}分钟前`
    if (hours < 24) return `${hours}小时前`
    if (days < 7) return `${days}天前`

    const month = String(time.getMonth() + 1).padStart(2, '0')
    const day = String(time.getDate()).padStart(2, '0')
    const hour = String(time.getHours()).padStart(2, '0')
    const minute = String(time.getMinutes()).padStart(2, '0')
    return `${month}-${day} ${hour}:${minute}`
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    Promise.all([
      this.loadUnreadCounts(),
      this.loadSystemNotifications()
    ]).finally(() => {
      wx.stopPullDownRefresh()
    })
  }
})

