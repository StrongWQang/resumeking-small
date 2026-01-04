// follow-list.ts
// 粉丝/关注列表页面
import { getFollowingList, getFollowersList, toggleFollow } from '../../api/user'
import { getLocalUserInfo } from '../../utils/auth'

interface UserItem {
  id: number
  nickName: string
  avatar: string
  levelName?: string
  levelColor?: string
  isFollowed?: boolean
}

Page({
  data: {
    type: 'followers' as 'followers' | 'following',
    title: '我的粉丝',
    list: [] as UserItem[],
    loading: true,
    userId: 0
  },

  onLoad(options: any) {
    const type = options.type || 'followers'
    const title = type === 'followers' ? '我的粉丝' : '我的关注'
    
    // 获取当前用户ID
    const userInfo = getLocalUserInfo()
    const userId = (userInfo && userInfo.id) ? userInfo.id : 0

    this.setData({ 
      type, 
      title,
      userId
    })

    wx.setNavigationBarTitle({ title })
    this.loadList()
  },

  onPullDownRefresh() {
    this.loadList().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  async loadList() {
    const { type, userId } = this.data
    if (!userId) {
      this.setData({ loading: false })
      return
    }

    this.setData({ loading: true })

    try {
      let res
      if (type === 'followers') {
        res = await getFollowersList(userId)
      } else {
        res = await getFollowingList(userId)
      }

      if (res && res.success && res.data) {
        // 处理用户列表数据
        const list = res.data.map((user: any) => ({
          id: user.id,
          nickName: user.nickName || user.nickname || '用户',
          avatar: user.avatar || '/images/default-avatar.png',
          levelName: this.getLevelName(user.userLevel || 1),
          levelColor: this.getLevelColor(user.userLevel || 1),
          isFollowed: user.isFollowed || false
        }))
        this.setData({ list })
      }
    } catch (error) {
      console.error('加载列表失败:', error)
      wx.showToast({ title: '加载失败', icon: 'none' })
    } finally {
      this.setData({ loading: false })
    }
  },

  // 获取等级名称
  getLevelName(level: number): string {
    const levelNames: { [key: number]: string } = {
      1: '小白牛',
      2: '进阶牛',
      3: '飞黄腾达',
      4: '出师牛',
      5: '大牛'
    }
    return levelNames[level] || '小白牛'
  },

  // 获取等级颜色
  getLevelColor(level: number): string {
    const levelColors: { [key: number]: string } = {
      1: '#52c41a',  // 绿色
      2: '#1890ff',  // 蓝色
      3: '#faad14',  // 橙色
      4: '#722ed1',  // 紫色
      5: '#f5222d'   // 红色
    }
    return levelColors[level] || '#52c41a'
  },

  // 点击用户
  onUserTap(e: any) {
    const userId = e.currentTarget.dataset.id
    // 可以跳转到用户主页
    wx.showToast({ title: '用户主页开发中', icon: 'none' })
  },

  // 关注/取消关注
  async onToggleFollow(e: any) {
    const userId = e.currentTarget.dataset.id
    const index = e.currentTarget.dataset.index

    try {
      const res = await toggleFollow(userId)
      if (res && res.success) {
        const list = this.data.list
        list[index].isFollowed = !list[index].isFollowed
        this.setData({ list })
        
        wx.showToast({ 
          title: list[index].isFollowed ? '已关注' : '已取消关注', 
          icon: 'none' 
        })
      }
    } catch (error) {
      console.error('操作失败:', error)
      wx.showToast({ title: '操作失败', icon: 'none' })
    }
  }
})
