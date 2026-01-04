// square.ts
import { isLoggedIn } from '../../utils/auth'
import { get } from '../../utils/request'

Page({
  data: {
    isLoggedIn: false,
    loading: false,
    refreshing: false,
    // 广告和热门
    bannerUrl: '',
    hotTitle: '精选简历模板推荐',
    hotTitleList: [] as string[],  // 热门模板标题列表
    hotTitleIndex: 0,              // 当前显示的热门模板索引
    // 筛选状态
    currentTab: 'all',        // 只保留 all，移除 follow
    currentSort: 'heat',      // heat | latest
    selectedMajorId: null as number | null,   // 选中的专业ID
    selectedMajor: '',        // 选中的专业名称
    selectedPosition: '',     // 选中的岗位
    // 筛选弹窗
    showFilterModal: false,
    filterType: 'major',      // major | position
    filterSearchText: '',
    tempSelectedMajorId: null as number | null,
    tempSelectedMajor: '',
    tempSelectedPosition: '',
    majorCategories: [] as any[],  // 专业分类列表
    majorsByCategory: {} as any,   // 按分类分组的专业
    allMajors: [] as any[],        // 所有专业平铺列表
    positionList: [] as any[],     // 岗位列表
    // 简历列表
    resumes: [] as any[],
    page: 1,
    pageSize: 10,
    hasMore: true
  },

  hotTitleTimer: null as any,  // 热门模板轮播定时器

  onLoad() {
    this.checkLogin()
  },

  onShow() {
    this.checkLogin()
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
      this.loadInitData()
    }
  },

  /**
   * 加载初始化数据（热门模板、专业、岗位列表）
   */
  async loadInitData() {
    try {
      // 并行请求热门模板榜单、专业列表和岗位列表
      const [trendingRes, majorRes, positionRes] = await Promise.all([
        get('/api/square/trending').catch(() => null),
        get('/api/major/list').catch(() => null),
        get('/api/job-position/list').catch(() => null)
      ])

      // 处理热门模板榜单（取前10条标题循环播放）
      let hotTitleList: string[] = []
      if (trendingRes && trendingRes.success && trendingRes.data && trendingRes.data.length > 0) {
        hotTitleList = trendingRes.data.slice(0, 10).map((item: any) => item.title)
      }

      // 处理专业列表
      let majorCategories: any[] = []
      let majorsByCategory: any = {}
      let allMajors: any[] = []
      if (majorRes && majorRes.success && majorRes.data) {
        majorCategories = majorRes.data.categories || []
        majorsByCategory = majorRes.data.majorsByCategory || {}
        // 将所有专业平铺成列表
        Object.values(majorsByCategory).forEach((majors: any) => {
          allMajors = allMajors.concat(majors)
        })
      }

      // 处理岗位列表
      let positionList: any[] = []
      if (positionRes && positionRes.success && positionRes.data) {
        positionList = positionRes.data
      }

      this.setData({
        hotTitleList,
        hotTitle: hotTitleList[0] || '精选简历模板推荐',
        majorCategories,
        majorsByCategory,
        allMajors,
        positionList
      })

      // 启动热门模板标题轮播
      this.startHotTitleRotation()
    } catch (error) {
      console.error('加载初始化数据失败:', error)
    }
    
    // 加载简历列表
    this.loadData()
  },

  /**
   * 启动热门模板标题轮播
   */
  startHotTitleRotation() {
    // 清除旧定时器
    if (this.hotTitleTimer) {
      clearInterval(this.hotTitleTimer)
    }

    const { hotTitleList } = this.data
    if (hotTitleList.length <= 1) return

    // 每3秒切换一次
    this.hotTitleTimer = setInterval(() => {
      let nextIndex = (this.data.hotTitleIndex + 1) % this.data.hotTitleList.length
      this.setData({
        hotTitleIndex: nextIndex,
        hotTitle: this.data.hotTitleList[nextIndex]
      })
    }, 3000)
  },

  /**
   * 页面卸载时清除定时器
   */
  onUnload() {
    if (this.hotTitleTimer) {
      clearInterval(this.hotTitleTimer)
    }
  },

  /**
   * 页面隐藏时暂停定时器
   */
  onHide() {
    if (this.hotTitleTimer) {
      clearInterval(this.hotTitleTimer)
      this.hotTitleTimer = null
    }
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.setData({ refreshing: true })
    this.loadData().finally(() => {
      this.setData({ refreshing: false })
      wx.stopPullDownRefresh()
    })
  },

  /**
   * 加载简历列表数据
   */
  async loadData(loadMore = false) {
    if (this.data.loading) return
    this.setData({ loading: true })

    try {
      const { currentTab, currentSort, selectedMajorId, selectedPosition, page, pageSize } = this.data
      
      // 根据 tab 选择不同的接口
      let apiUrl = '/api/square/posts'
      const params: Record<string, any> = {
        sortType: currentSort === 'heat' ? 'heat' : 'latest',
        page: loadMore ? page : 1,
        pageSize
      }
      
      // 添加筛选参数
      if (selectedMajorId) params.majorId = selectedMajorId
      if (selectedPosition) params.jobPosition = selectedPosition

      // 移除关注功能，只使用全部接口

      // 调用后端 API
      const res = await get(apiUrl, params)
      
      if (res && res.success) {
        const list = (res.data && res.data.list) || []
        // 转换数据格式以适配前端显示
        const resumes = list.map((item: any) => ({
          id: item.id,
          postId: item.id,
          userId: item.userId,
          userNickname: item.userNickname,
          avatar: item.userAvatar || '',
          position: item.jobPosition || item.userPosition || '',
          school: item.userSchool || '',
          major: item.userMajor || '',
          previewImage: item.thumbnail || '',  // 支持 base64 格式
          isOnline: false,  // 后端暂不支持在线状态
          title: item.title,
          description: item.description,
          likeCount: item.likeCount || 0,
          collectCount: item.collectCount || 0,
          commentCount: item.commentCount || 0
        }))

        if (loadMore) {
          this.setData({
            resumes: [...this.data.resumes, ...resumes],
            page: page + 1,
            hasMore: list.length >= pageSize,
            loading: false
          })
        } else {
          this.setData({
            resumes,
            page: 2,
            hasMore: list.length >= pageSize,
            loading: false
          })
        }
      } else {
        this.setData({ loading: false })
        if (!loadMore) {
          this.setData({ resumes: [] })
        }
      }
    } catch (error) {
      console.error('加载失败:', error)
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  /**
   * 上拉加载更多
   */
  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.loadData(true)
    }
  },

  /**
   * 点击广告
   */
  onBannerTap() {
    // TODO: 跳转到广告详情
    console.log('点击广告')
  },

  /**
   * 查看热帖榜单
   */
  onViewHot() {
    wx.navigateTo({
      url: '/pages/hot-posts/hot-posts'
    })
  },

  /**
   * 切换 Tab（已移除关注功能）
   */
  onTabChange(e: any) {
    // 已移除关注功能，此方法保留但不执行任何操作
    // 如果需要，可以用于其他Tab切换
  },

  /**
   * 切换排序（推荐/最新）
   */
  onSortChange(e: any) {
    const { sort } = e.currentTarget.dataset
    if (sort === this.data.currentSort) return
    // heat 对应推荐，latest 对应最新
    const sortType = sort === 'recommend' ? 'heat' : 'latest'
    this.setData({ currentSort: sortType, resumes: [], page: 1, hasMore: true })
    this.loadData()
  },

  /**
   * 打开专业筛选弹窗
   */
  onMajorFilter() {
    this.setData({
      showFilterModal: true,
      filterType: 'major',
      filterSearchText: '',
      tempSelectedMajorId: this.data.selectedMajorId,
      tempSelectedMajor: this.data.selectedMajor
    })
  },

  /**
   * 打开岗位筛选弹窗
   */
  onPositionFilter() {
    this.setData({
      showFilterModal: true,
      filterType: 'position',
      filterSearchText: '',
      tempSelectedPosition: this.data.selectedPosition
    })
  },

  /**
   * 关闭筛选弹窗
   */
  onCloseFilter() {
    this.setData({ showFilterModal: false })
  },

  /**
   * 阻止事件冒泡
   */
  stopPropagation() {
    // 空方法，用于阻止事件冒泡
  },

  /**
   * 筛选搜索
   */
  onFilterSearch(e: any) {
    this.setData({ filterSearchText: e.detail.value })
  },

  /**
   * 选择筛选选项
   */
  onSelectFilterOption(e: any) {
    const { value, id, name } = e.currentTarget.dataset
    if (this.data.filterType === 'major') {
      // 专业选项包含 id 和 name
      this.setData({ 
        tempSelectedMajorId: id || null,
        tempSelectedMajor: name || value || ''
      })
    } else {
      // 岗位选项包含 name
      this.setData({ tempSelectedPosition: name || value || '' })
    }
  },

  /**
   * 重置筛选
   */
  onResetFilter() {
    if (this.data.filterType === 'major') {
      this.setData({ tempSelectedMajorId: null, tempSelectedMajor: '' })
    } else {
      this.setData({ tempSelectedPosition: '' })
    }
  },

  /**
   * 确认筛选
   */
  onConfirmFilter() {
    const { filterType, tempSelectedMajorId, tempSelectedMajor, tempSelectedPosition } = this.data
    
    if (filterType === 'major') {
      this.setData({
        selectedMajorId: tempSelectedMajorId,
        selectedMajor: tempSelectedMajor,
        showFilterModal: false,
        resumes: [],
        page: 1,
        hasMore: true
      })
    } else {
      this.setData({
        selectedPosition: tempSelectedPosition,
        showFilterModal: false,
        resumes: [],
        page: 1,
        hasMore: true
      })
    }
    
    this.loadData()
  },

  /**
   * 点击简历卡片
   */
  onResumeTap(e: any) {
    const { id } = e.currentTarget.dataset
    console.log('点击简历卡片，ID:', id)
    
    if (!id) {
      console.error('简历ID为空')
      wx.showToast({ title: '参数错误', icon: 'none' })
      return
    }
    
    wx.navigateTo({
      url: `/pages/resume-detail/resume-detail?id=${id}`,
      success: () => {
        console.log('跳转成功')
      },
      fail: (err) => {
        console.error('跳转失败:', err)
        wx.showToast({ title: '跳转失败', icon: 'none' })
      }
    })
  }
})
