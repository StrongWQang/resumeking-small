// login.ts
import { post } from '../../utils/request'
import { STORAGE_KEYS } from '../../utils/config'
import { LoginResponse, wxLogin as doWxLogin } from '../../utils/auth'

const app = getApp<IAppOption>()

Page({
    data: {
        phone: '',
        password: '',
        loading: false,
        showPassword: false,
        showAccountForm: false, // 是否显示账号密码表单
        loginType: '' // 当前登录类型
    },

    /**
     * 切换显示账号密码表单
     */
    toggleAccountLogin() {
        this.setData({
            showAccountForm: !this.data.showAccountForm
        })
    },

    /**
     * 输入手机号
     */
    onPhoneInput(e: any) {
        this.setData({ phone: e.detail.value })
    },

    /**
     * 输入密码
     */
    onPasswordInput(e: any) {
        this.setData({ password: e.detail.value })
    },

    /**
     * 切换密码显示/隐藏
     */
    togglePasswordVisibility() {
        this.setData({ showPassword: !this.data.showPassword })
    },

    /**
     * 手机号+密码登录
     */
    async phoneLogin() {
        const { phone, password } = this.data

        // 校验
        if (!phone || phone.length !== 11) {
            wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
            return
        }
        if (!password || password.length < 6) {
            wx.showToast({ title: '密码至少6位', icon: 'none' })
            return
        }

        this.setData({ loading: true, loginType: 'phone' })

        try {
            const response = await post<LoginResponse>('/api/phone/login', {
                phone,
                password
            }, false)

            // 保存 token 和用户信息
            const { token, userInfo } = response.data
            wx.setStorageSync(STORAGE_KEYS.TOKEN, token)
            wx.setStorageSync(STORAGE_KEYS.USER_INFO, userInfo)

            // 更新全局状态
            app.globalData.isLoggedIn = true
            app.globalData.userInfo = userInfo
            app.setLoginState(userInfo as any)

            wx.showToast({ title: '登录成功', icon: 'success' })

            // 返回上一页或跳转到首页
            setTimeout(() => {
                const pages = getCurrentPages()
                if (pages.length > 1) {
                    wx.navigateBack()
                } else {
                    wx.switchTab({ url: '/pages/profile/profile' })
                }
            }, 1000)

        } catch (error: any) {
            console.error('登录失败:', error)
            wx.showToast({ title: error.message || '登录失败', icon: 'none' })
        } finally {
            this.setData({ loading: false, loginType: '' })
        }
    },

    /**
     * 微信快捷登录
     */
    async wxLogin() {
        this.setData({ loading: true, loginType: 'wx' })

        try {
            const response = await doWxLogin()
            app.setLoginState(response.userInfo as any)
            wx.showToast({ title: '登录成功', icon: 'success' })

            setTimeout(() => {
                const pages = getCurrentPages()
                if (pages.length > 1) {
                    wx.navigateBack()
                } else {
                    wx.switchTab({ url: '/pages/profile/profile' })
                }
            }, 1000)

        } catch (error: any) {
            console.error('微信登录失败:', error)
            wx.showToast({ title: error.message || '登录失败', icon: 'none' })
        } finally {
            this.setData({ loading: false, loginType: '' })
        }
    },

    /**
     * 跳转到用户协议
     */
    goToAgreement() {
        wx.navigateTo({ url: '/pages/agreement/agreement' })
    },

    /**
     * 跳转到隐私政策
     */
    goToPrivacy() {
        wx.navigateTo({ url: '/pages/privacy/privacy' })
    }
})
