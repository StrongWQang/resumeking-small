// scan-login.ts
// 网页端扫码登录确认页面
import { post, get } from '../../utils/request'

Page({
  data: {
    uuid: '',
    loading: false,
    checking: true,  // 正在检查二维码状态
    confirmed: false,
    error: ''
  },

  onLoad(options: Record<string, string>) {
    // 从二维码参数中获取 uuid
    // 小程序码的 scene 参数需要 decodeURIComponent
    if (options.scene) {
      const scene = decodeURIComponent(options.scene)
      console.log('扫码参数 scene:', scene)
      
      // 二维码内容格式: wxlogin:uuid
      if (scene.startsWith('wxlogin:')) {
        this.setData({
          uuid: scene.replace('wxlogin:', '')
        })
      } else {
        // 直接是 uuid
        this.setData({
          uuid: scene
        })
      }
    } else if (options.uuid) {
      // 直接传递的 uuid 参数（用于测试）
      this.setData({
        uuid: options.uuid
      })
    }

    // 如果没有获取到 uuid，显示错误
    if (!this.data.uuid) {
      this.setData({
        checking: false,
        error: '二维码无效或已过期'
      })
    } else {
      // 检查二维码是否有效
      this.checkQrCodeStatus()
    }
  },

  /**
   * 检查二维码状态
   */
  async checkQrCodeStatus() {
    try {
      console.log('=== 开始检查二维码状态 ===')
      console.log('uuid:', this.data.uuid)
      console.log('请求URL: /api/wx/login/status?uuid=' + this.data.uuid)
      
      const res = await get('/api/wx/login/status', { uuid: this.data.uuid }, false)
      
      console.log('二维码状态响应:', JSON.stringify(res))
      
      if (res && res.success && res.data) {
        const status = res.data.status
        console.log('二维码状态:', status)
        
        if (status === 'expired') {
          this.setData({
            checking: false,
            error: '二维码已过期，请重新扫描'
          })
        } else if (status === 'waiting' || status === 'scanned') {
          // 二维码有效，可以确认登录
          console.log('二维码有效，显示确认按钮')
          this.setData({
            checking: false,
            error: ''
          })
        } else if (status === 'success') {
          // 已经登录成功了
          this.setData({
            checking: false,
            confirmed: true
          })
        } else {
          console.log('未知状态:', status)
          this.setData({
            checking: false,
            error: '二维码状态异常'
          })
        }
      } else {
        console.log('响应格式异常或success为false')
        this.setData({
          checking: false,
          error: '二维码已过期，请重新扫描'
        })
      }
    } catch (error: any) {
      console.error('检查二维码状态失败:', error)
      console.error('错误详情:', JSON.stringify(error))
      this.setData({
        checking: false,
        error: error.message || '网络错误，请重试'
      })
    }
  },

  /**
   * 确认登录
   */
  async confirmLogin() {
    if (!this.data.uuid || this.data.loading) return

    this.setData({ loading: true, error: '' })

    try {
      // 1. 调用 wx.login 获取 code
      const loginRes = await new Promise<WechatMiniprogram.LoginSuccessCallbackResult>((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject
        })
      })

      if (!loginRes.code) {
        throw new Error('获取登录凭证失败')
      }

      console.log('获取到 code:', loginRes.code)

      // 2. 调用后端接口确认登录
      await post('/api/wx/login/confirm', {
        uuid: this.data.uuid,
        code: loginRes.code
      }, false)  // 不需要携带 token

      this.setData({ confirmed: true })

      wx.showToast({
        title: '登录成功',
        icon: 'success',
        duration: 2000
      })

      // 延迟后关闭页面或跳转
      setTimeout(() => {
        // 如果是从其他页面跳转来的，返回上一页
        const pages = getCurrentPages()
        if (pages.length > 1) {
          wx.navigateBack()
        } else {
          // 否则跳转到首页
          wx.switchTab({
            url: '/pages/square/square'
          })
        }
      }, 2000)

    } catch (error: any) {
      console.error('确认登录失败:', error)
      this.setData({
        error: error.message || '登录失败，请重试'
      })
      wx.showToast({
        title: error.message || '登录失败',
        icon: 'none'
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  /**
   * 取消登录
   */
  cancelLogin() {
    const pages = getCurrentPages()
    if (pages.length > 1) {
      wx.navigateBack()
    } else {
      wx.switchTab({
        url: '/pages/square/square'
      })
    }
  }
})
