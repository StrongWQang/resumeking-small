// resume-detail.ts
import { getPostDetail, toggleLike, toggleCollect } from '../../api/resume'
import { isLoggedIn } from '../../utils/auth'

Page({
  data: {
    postId: 0,
    loading: true,
    postDetail: null as any,
    isLiked: false,
    isCollected: false,
    likeCount: 0,
    collectCount: 0
  },

  onLoad(options: any) {
    const postId = parseInt(options.id)
    if (!postId) {
      wx.showToast({ title: '参数错误', icon: 'none' })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }
    
    this.setData({ postId })
    this.loadPostDetail()
  },

  /**
   * 加载帖子详情
   */
  async loadPostDetail() {
    try {
      this.setData({ loading: true })
      
      const res = await getPostDetail(this.data.postId)
      
      if (res && res.success && res.data) {
        const post = res.data
        // 处理富文本描述，确保是字符串格式
        let description = post.description || ''
        if (typeof description !== 'string') {
          description = String(description)
        }
        
        this.setData({
          postDetail: {
            ...post,
            description: description
          },
          isLiked: post.isLiked || false,
          isCollected: post.isCollected || false,
          likeCount: post.likeCount || 0,
          collectCount: post.collectCount || 0,
          loading: false
        })
      } else {
        wx.showToast({ title: res.msg || '加载失败', icon: 'none' })
        this.setData({ loading: false })
        setTimeout(() => {
          wx.navigateBack()
        }, 1500)
      }
    } catch (error: any) {
      console.error('加载详情失败:', error)
      wx.showToast({ title: error.message || '加载失败', icon: 'none' })
      this.setData({ loading: false })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
    }
  },

  /**
   * 点赞/取消点赞
   */
  async onLikeTap() {
    if (!isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }

    try {
      const res = await toggleLike(this.data.postId)
      
      if (res && res.success) {
        const newIsLiked = !this.data.isLiked
        const newLikeCount = newIsLiked 
          ? this.data.likeCount + 1 
          : Math.max(0, this.data.likeCount - 1)
        
        this.setData({
          isLiked: newIsLiked,
          likeCount: newLikeCount
        })
        
        // 更新详情数据
        if (this.data.postDetail) {
          this.setData({
            'postDetail.isLiked': newIsLiked,
            'postDetail.likeCount': newLikeCount
          })
        }
      } else {
        wx.showToast({ title: res.msg || '操作失败', icon: 'none' })
      }
    } catch (error: any) {
      console.error('点赞失败:', error)
      wx.showToast({ title: error.message || '操作失败', icon: 'none' })
    }
  },

  /**
   * 收藏/取消收藏
   */
  async onCollectTap() {
    if (!isLoggedIn()) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      wx.navigateTo({ url: '/pages/login/login' })
      return
    }

    try {
      const res = await toggleCollect(this.data.postId)
      
      if (res && res.success) {
        const newIsCollected = !this.data.isCollected
        const newCollectCount = newIsCollected 
          ? this.data.collectCount + 1 
          : Math.max(0, this.data.collectCount - 1)
        
        this.setData({
          isCollected: newIsCollected,
          collectCount: newCollectCount
        })
        
        // 更新详情数据
        if (this.data.postDetail) {
          this.setData({
            'postDetail.isCollected': newIsCollected,
            'postDetail.collectCount': newCollectCount
          })
        }
      } else {
        wx.showToast({ title: res.msg || '操作失败', icon: 'none' })
      }
    } catch (error: any) {
      console.error('收藏失败:', error)
      wx.showToast({ title: error.message || '操作失败', icon: 'none' })
    }
  },

  /**
   * 分享
   */
  onShareTap() {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    })
  },

  /**
   * 分享给好友
   */
  onShareAppMessage() {
    const { postDetail } = this.data
    return {
      title: postDetail?.title || '简历分享',
      path: `/pages/resume-detail/resume-detail?id=${this.data.postId}`,
      imageUrl: postDetail?.thumbnail || ''
    }
  }
})

