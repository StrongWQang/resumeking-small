/**
 * 简历相关 API
 */
import { get, post, del } from '../utils/request'

/**
 * 简历数据接口
 */
export interface Resume {
  id: number
  userId: number
  title: string
  templateId?: number
  content: string
  thumbnail?: string
  createTime: string
  updateTime: string
}

/**
 * 获取用户简历列表
 */
export const getUserResumes = () => {
  return get<Resume[]>('/api/resume/user-resumes')
}

/**
 * 删除简历
 */
export const deleteResume = (id: number) => {
  return post(`/api/resume/delete/${id}`)
}

/**
 * 简历广场帖子DTO
 */
export interface ResumeSquarePostDTO {
  id: number
  resumeId: number
  title: string
  description: string
  thumbnail?: string
  category: string
  majorId?: number
  categoryId?: number
  majorName?: string
  categoryName?: string
  jobPosition?: string
  likeCount: number
  collectCount: number
  commentCount: number
  viewCount: number
  heatScore: number
  createTime: string
  userId: number
  userNickname: string
  userAvatar: string
  userSchool: string
  userMajor: string
  userPosition?: string
  userLevel?: number
  isLiked?: boolean
  isCollected?: boolean
  status?: number
  isPinned?: number
  isPublic?: boolean
}

/**
 * 分页结果
 */
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

/**
 * 获取用户发布的帖子列表
 */
export const getUserPosts = (params: { page: number; pageSize: number }) => {
  return get<PageResult<ResumeSquarePostDTO>>('/api/square/user/posts', params)
}

/**
 * 获取用户评论的帖子列表
 */
export const getUserCommentedPosts = (params: { page: number; pageSize: number }) => {
  return get<PageResult<ResumeSquarePostDTO>>('/api/square/user/commented', params)
}

/**
 * 获取用户收藏的帖子列表
 */
export const getUserCollectedPosts = (params: { page: number; pageSize: number }) => {
  return get<PageResult<ResumeSquarePostDTO>>('/api/square/user/collected', params)
}

/**
 * 获取帖子详情
 */
export const getPostDetail = (postId: number) => {
  return get<ResumeSquarePostDTO>(`/api/square/post/${postId}?platform=miniprogram`)
}

/**
 * 根据简历ID获取帖子ID
 */
export const getPostIdByResumeId = (resumeId: number) => {
  return get<number>(`/api/square/post-by-resume/${resumeId}`)
}

/**
 * 点赞/取消点赞
 */
export const toggleLike = (postId: number) => {
  return post(`/api/square/like/${postId}`)
}

/**
 * 收藏/取消收藏
 */
export const toggleCollect = (postId: number) => {
  return post(`/api/square/collect/${postId}`)
}

/**
 * 删除帖子
 */
export const deleteSquarePost = (postId: number) => {
  return del(`/api/square/post/${postId}`)
}

/**
 * 置顶/取消置顶帖子
 */
export const togglePin = (postId: number) => {
  return post(`/api/square/post/${postId}/pin`)
}

/**
 * 设置帖子公开/私密
 */
export const setVisibility = (postId: number, isPublic: boolean) => {
  return post(`/api/square/post/${postId}/visibility?isPublic=${isPublic}`)
}

/**
 * 导出简历为PDF
 * @param resumeId 简历ID
 * @param fileName 导出的文件名
 * @returns PDF文件的ArrayBuffer
 */
export const exportResumeToPdf = (resumeId: number, fileName: string): Promise<ArrayBuffer> => {
  return new Promise((resolve, reject) => {
    // 动态导入配置
    const { API_BASE_URL, STORAGE_KEYS } = require('../utils/config')
    const token = wx.getStorageSync(STORAGE_KEYS.TOKEN)
    
    wx.request({
      url: `${API_BASE_URL}/api/resume/export-pdf`,
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
      },
      data: {
        resumeId,
        fileName
      },
      responseType: 'arraybuffer',
      timeout: 60000, // PDF生成可能需要较长时间，设置60秒超时
      success: (res) => {
        if (res.statusCode === 200) {
          resolve(res.data as ArrayBuffer)
        } else {
          reject(new Error(`导出失败: ${res.statusCode}`))
        }
      },
      fail: (err) => {
        reject(new Error(err.errMsg || '网络请求失败'))
      }
    })
  })
}
