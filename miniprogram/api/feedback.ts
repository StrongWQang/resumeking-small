/**
 * 反馈相关 API
 */
import { get, post } from '../utils/request'

/**
 * 获取今日剩余反馈次数
 */
export const getRemainingFeedbackCount = () => {
  return get<{ remaining: number; max: number }>('/api/feedback/remaining')
}

/**
 * 提交反馈
 * @param content 反馈内容
 * @param images 图片列表（JSON字符串）
 */
export const submitFeedback = (content: string, images?: string) => {
  return post('/api/feedback/submit', { content, images })
}

/**
 * 获取用户的反馈列表
 */
export const getUserFeedbacks = () => {
  return get('/api/feedback/list')
}
