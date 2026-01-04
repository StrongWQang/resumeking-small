// edit-profile.ts
import { getLocalUserInfo, setLocalUserInfo } from '../../utils/auth'
import { put, get } from '../../utils/request'

const defaultAvatar = '/images/default-avatar.png'

Page({
  data: {
    userInfo: {
      avatar: defaultAvatar,
      nickName: '',
      email: '',
      phone: '',
      school: '',
      major: '',
      position: '',
      bio: ''
    },
    loading: false,
    saving: false,
    // 专业和岗位选项
    majors: [] as any[],
    positions: [] as any[],
    majorIndex: -1,
    positionIndex: -1
  },

  onLoad() {
    this.loadUserInfo()
    this.loadOptions()
  },

  /**
   * 加载用户信息
   */
  loadUserInfo() {
    const userInfo = getLocalUserInfo()
    if (userInfo) {
      this.setData({
        userInfo: {
          avatar: userInfo.avatar || defaultAvatar,
          nickName: userInfo.nickName || '',
          email: userInfo.email || '',
          phone: userInfo.phone || '',
          school: userInfo.school || '',
          major: userInfo.major || '',
          position: userInfo.position || '',
          bio: userInfo.bio || ''
        }
      })
    }
  },

  /**
   * 加载专业和岗位选项
   */
  async loadOptions() {
    try {
      // 并行加载专业和岗位
      const [majorRes, positionRes] = await Promise.all([
        get('/api/major/list'),
        get('/api/job-position/list')
      ])

      // 处理专业数据
      if (majorRes && majorRes.success && majorRes.data) {
        const allMajors: any[] = []
        const majorsByCategory = majorRes.data.majorsByCategory || {}
        Object.values(majorsByCategory).forEach((majors: any) => {
          majors.forEach((m: any) => {
            allMajors.push({ id: m.id, name: m.name })
          })
        })
        
        // 找到当前选中的索引
        const currentMajor = this.data.userInfo.major
        const majorIndex = allMajors.findIndex(m => m.name === currentMajor)
        
        this.setData({ 
          majors: allMajors,
          majorIndex: majorIndex >= 0 ? majorIndex : -1
        })
      }

      // 处理岗位数据
      if (positionRes && positionRes.success && positionRes.data) {
        const positions = positionRes.data.map((p: any) => ({
          id: p.id,
          name: p.name
        }))
        
        // 找到当前选中的索引
        const currentPosition = this.data.userInfo.position
        const positionIndex = positions.findIndex((p: any) => p.name === currentPosition)
        
        this.setData({ 
          positions,
          positionIndex: positionIndex >= 0 ? positionIndex : -1
        })
      }
    } catch (error) {
      console.error('加载选项失败:', error)
    }
  },

  /**
   * 选择头像
   */
  onChooseAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        this.uploadAvatar(tempFilePath)
      }
    })
  },

  /**
   * 上传头像
   */
  uploadAvatar(filePath: string) {
    wx.showLoading({ title: '上传中...' })
    
    // 先转为 base64 暂存本地，正式项目应上传到服务器
    const fs = wx.getFileSystemManager()
    fs.readFile({
      filePath,
      encoding: 'base64',
      success: (res) => {
        wx.hideLoading()
        const base64 = `data:image/png;base64,${res.data}`
        this.setData({ 'userInfo.avatar': base64 })
      },
      fail: () => {
        wx.hideLoading()
        wx.showToast({ title: '上传失败', icon: 'none' })
      }
    })
  },

  /**
   * 输入昵称
   */
  onNickNameInput(e: any) {
    this.setData({ 'userInfo.nickName': e.detail.value })
  },

  /**
   * 输入邮箱
   */
  onEmailInput(e: any) {
    this.setData({ 'userInfo.email': e.detail.value })
  },

  /**
   * 输入手机号
   */
  onPhoneInput(e: any) {
    this.setData({ 'userInfo.phone': e.detail.value })
  },

  /**
   * 输入学校
   */
  onSchoolInput(e: any) {
    this.setData({ 'userInfo.school': e.detail.value })
  },

  /**
   * 选择专业
   */
  onMajorChange(e: any) {
    const index = parseInt(e.detail.value)
    const major = this.data.majors[index]
    this.setData({ 
      majorIndex: index,
      'userInfo.major': major ? major.name : ''
    })
  },

  /**
   * 选择岗位
   */
  onPositionChange(e: any) {
    const index = parseInt(e.detail.value)
    const position = this.data.positions[index]
    this.setData({ 
      positionIndex: index,
      'userInfo.position': position ? position.name : ''
    })
  },

  /**
   * 输入个人简介
   */
  onBioInput(e: any) {
    this.setData({ 'userInfo.bio': e.detail.value })
  },

  /**
   * 保存资料
   */
  async onSave() {
    if (this.data.saving) return

    const { userInfo } = this.data

    // 验证
    if (!userInfo.nickName.trim()) {
      wx.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }

    this.setData({ saving: true })

    try {
      const res = await put('/api/user/profile', {
        nickName: userInfo.nickName.trim(),
        email: userInfo.email.trim(),
        phone: userInfo.phone.trim(),
        avatar: userInfo.avatar,
        school: userInfo.school.trim(),
        major: userInfo.major,
        position: userInfo.position,
        bio: userInfo.bio.trim()
      })

      if (res && res.success) {
        // 更新本地存储
        const localInfo = getLocalUserInfo() || {}
        setLocalUserInfo({
          ...localInfo,
          ...userInfo
        })

        wx.showToast({ title: '保存成功', icon: 'success' })
        
        setTimeout(() => {
          wx.navigateBack()
        }, 1000)
      } else {
        wx.showToast({ title: (res && res.msg) || '保存失败', icon: 'none' })
      }
    } catch (error) {
      console.error('保存失败:', error)
      wx.showToast({ title: '保存失败', icon: 'none' })
    } finally {
      this.setData({ saving: false })
    }
  }
})
