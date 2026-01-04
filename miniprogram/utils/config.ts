/**
 * 小程序配置文件
 */

// 环境配置
const ENV = {
  DEV: {
    //API_BASE_URL: 'http://172.207.161.77:8008'  // 开发环境 - 使用局域网IP，手机和电脑需在同一网络
    API_BASE_URL: 'http://localhost:8008'  // 本地开发
    // API_BASE_URL: 'https://www.resumeking.top'  // 生产服务器有 SSL 问题
  },
  PROD: {
    API_BASE_URL: 'https://resumeking.top'
  }
}

// 当前环境：'DEV' 或 'PROD'
const CURRENT_ENV: 'DEV' | 'PROD' = 'DEV'

// API 基础地址
export const API_BASE_URL = ENV[CURRENT_ENV].API_BASE_URL

// 存储 key
export const STORAGE_KEYS = {
  TOKEN: 'userToken',
  USER_INFO: 'userInfo',
  LOGS: 'logs'
}

// 请求超时时间（毫秒）
export const REQUEST_TIMEOUT = 10000

// 是否为开发环境
export const IS_DEV = CURRENT_ENV === 'DEV'
