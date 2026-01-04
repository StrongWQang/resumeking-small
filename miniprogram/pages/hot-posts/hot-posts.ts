// hot-posts.ts
import { get } from '../../utils/request'

Page({
  data: {
    loading: false,
    hotList: [] as any[]
  },

  onLoad() {
    this.loadHotPosts()
  },

  /**
   * 加载热门模板列表
   */
  async loadHotPosts() {
    if (this.data.loading) return
    this.setData({ loading: true })

    try {
      const res = await get('/api/square/trending')
      
      if (res && res.success && res.data) {
        // 取前15条
        const hotList = res.data.slice(0, 15).map((item: any, index: number) => ({
          rank: index + 1,
          postId: item.postId || item.id,
          title: item.title,
          heatScore: item.heatScore || item.likeCount || 0
        }))
        this.setData({ hotList, loading: false })
      } else {
        this.setData({ loading: false })
      }
    } catch (error) {
      console.error('加载热门模板失败:', error)
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  /**
   * 点击热门模板
   */
  onPostTap(e: any) {
    const { postId } = e.currentTarget.dataset
    if (postId) {
      wx.navigateTo({
        url: `/pages/resume-detail/resume-detail?id=${postId}`
      })
    }
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadHotPosts().finally(() => {
      wx.stopPullDownRefresh()
    })
  }
})
