// my-resume.ts
import { isLoggedIn } from '../../utils/auth'
import { get, del } from '../../utils/request'
import { exportResumeToPdf } from '../../api/resume'

Page({
  data: {
    isLoggedIn: false,
    loading: false,
    resumes: [] as any[],
    // 全屏预览
    showPreview: false,
    previewImage: '',
    // 导出弹窗
    showExportModal: false,
    exportFileName: '',
    exportingResumeId: null as number | null,
    exportingImage: ''
  },

  onLoad() {
    this.checkLogin()
  },

  onShow() {
    this.checkLogin()
  },

  checkLogin() {
    const loggedIn = isLoggedIn()
    this.setData({ isLoggedIn: loggedIn })
    
    if (!loggedIn) {
      wx.redirectTo({ url: '/pages/login/login' })
    } else {
      this.loadResumes()
    }
  },

  /**
   * 加载简历列表
   */
  async loadResumes() {
    if (this.data.loading) return
    this.setData({ loading: true })

    try {
      const res = await get('/api/resume/user-resumes')
      
      if (res && res.success && res.data) {
        // 格式化数据（后端返回 ResumeListItemDTO，只包含 thumbnail 不包含 content）
        const resumes = res.data.map((item: any) => ({
          id: item.id,
          name: item.title || '未命名简历',
          previewImage: item.thumbnail || '',  // 使用 thumbnail 字段
          createTime: this.formatDate(item.createTime),
          updateTime: this.formatDate(item.updateTime)
        }))
        this.setData({ resumes, loading: false })
      } else {
        this.setData({ resumes: [], loading: false })
      }
    } catch (error) {
      console.error('加载简历失败:', error)
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  /**
   * 格式化日期
   */
  formatDate(dateStr: string) {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}/${month}/${day}`
  },

  /**
   * 点击简历卡片 - 全屏预览
   */
  onResumeTap(e: any) {
    const { image } = e.currentTarget.dataset
    if (image) {
      this.setData({
        showPreview: true,
        previewImage: image
      })
    }
  },

  /**
   * 关闭全屏预览
   */
  onClosePreview() {
    this.setData({
      showPreview: false,
      previewImage: ''
    })
  },

  /**
   * 删除简历
   */
  onDelete(e: any) {
    const { id } = e.currentTarget.dataset
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这份简历吗？',
      confirmColor: '#44a32d',
      success: async (res) => {
        if (res.confirm) {
          try {
            const result = await del(`/api/resume/${id}`)
            if (result && result.success) {
              const resumes = this.data.resumes.filter(item => item.id !== id)
              this.setData({ resumes })
              wx.showToast({ title: '删除成功', icon: 'success' })
            } else {
              wx.showToast({ title: (result && result.msg) || '删除失败', icon: 'none' })
            }
          } catch (error) {
            wx.showToast({ title: '删除失败', icon: 'none' })
          }
        }
      }
    })
  },

  /**
   * 点击导出按钮 - 显示文件名输入弹窗
   */
  onExport(e: any) {
    const { id, image, name } = e.currentTarget.dataset
    
    if (!image) {
      wx.showToast({ title: '暂无简历图片', icon: 'none' })
      return
    }

    // 使用简历名称作为默认文件名
    const defaultFileName = name || '我的简历'
    
    this.setData({
      showExportModal: true,
      exportFileName: defaultFileName,
      exportingResumeId: id,
      exportingImage: image
    })
  },

  /**
   * 文件名输入变化
   */
  onFileNameInput(e: any) {
    this.setData({
      exportFileName: e.detail.value
    })
  },

  /**
   * 关闭导出弹窗
   */
  onCloseExportModal() {
    this.setData({
      showExportModal: false,
      exportFileName: '',
      exportingResumeId: null,
      exportingImage: ''
    })
  },

  /**
   * 阻止弹窗内容区域的点击事件冒泡
   */
  preventClose() {
    // 空函数，用于阻止事件冒泡
  },

  /**
   * 确认导出PDF
   */
  async onConfirmExport() {
    const { exportFileName, exportingResumeId } = this.data
    
    if (!exportFileName.trim()) {
      wx.showToast({ title: '请输入文件名', icon: 'none' })
      return
    }

    if (!exportingResumeId) {
      wx.showToast({ title: '简历信息错误', icon: 'none' })
      return
    }

    // 关闭弹窗
    this.setData({ showExportModal: false })
    
    wx.showLoading({ title: '正在生成PDF...' })

    try {
      // 调用后端API，通过简历ID生成PDF
      const pdfBuffer = await exportResumeToPdf(exportingResumeId, exportFileName.trim())
      
      // 将ArrayBuffer保存为临时文件
      const fs = wx.getFileSystemManager()
      const filePath = `${wx.env.USER_DATA_PATH}/${exportFileName.trim()}.pdf`
      
      fs.writeFile({
        filePath,
        data: pdfBuffer,
        encoding: 'binary',
        success: () => {
          wx.hideLoading()
          
          // 打开文档预览或分享
          wx.openDocument({
            filePath,
            fileType: 'pdf',
            showMenu: true, // 显示右上角菜单，可以转发、保存等
            success: () => {
              console.log('PDF打开成功')
            },
            fail: (err) => {
              console.error('打开PDF失败:', err)
              // 如果无法打开，尝试保存到本地
              this.saveToLocal(filePath, exportFileName.trim())
            }
          })
        },
        fail: (err) => {
          wx.hideLoading()
          console.error('保存PDF失败:', err)
          wx.showToast({ title: '保存失败', icon: 'none' })
        }
      })
    } catch (error: any) {
      wx.hideLoading()
      console.error('导出PDF失败:', error)
      wx.showToast({ title: error.message || '导出失败', icon: 'none' })
    } finally {
      // 清理状态
      this.setData({
        exportFileName: '',
        exportingResumeId: null,
        exportingImage: ''
      })
    }
  },

  /**
   * 保存文件到本地（备用方案）
   */
  saveToLocal(filePath: string, fileName: string) {
    wx.saveFileToDisk({
      filePath,
      success: () => {
        wx.showToast({ title: '已保存到本地', icon: 'success' })
      },
      fail: (err: any) => {
        console.error('保存到本地失败:', err)
        // 如果saveFileToDisk不可用，提示用户
        wx.showModal({
          title: '导出成功',
          content: `PDF文件"${fileName}.pdf"已生成，请通过右上角菜单保存或分享`,
          showCancel: false,
          confirmText: '知道了'
        })
      }
    })
  },

  /**
   * 下拉刷新
   */
  onPullDownRefresh() {
    this.loadResumes().finally(() => {
      wx.stopPullDownRefresh()
    })
  }
})
