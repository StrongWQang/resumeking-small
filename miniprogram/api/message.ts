/**
 * 消息相关 API
 */
import { get, post } from '../utils/request'

/**
 * 未读消息数
 */
export interface MessageUnreadCounts {
  systemNotifications: number
  likesAndCollects: number
  comments: number
  newFollowers: number
  privateMessages: number
  total: number
}

/**
 * 系统通知
 */
export interface SystemNotification {
  id: number
  statement: string
  title: string
  detail?: string
  status: number
  createTime: string
  updateTime: string
}

/**
 * 评论通知
 */
export interface CommentNotification {
  id: number
  postId: number
  postTitle: string
  postPreviewImage?: string
  commentUserId: number
  commentUserNickname: string
  commentUserAvatar?: string
  content: string
  replyTo?: string
  parentId?: number
  createTime: string
  likeCount: number
  replyCount: number
}

/**
 * 点赞/收藏通知
 */
export interface LikeCollectNotification {
  id: number
  postId: number
  postTitle: string
  postPreviewImage?: string
  userId: number
  userNickname: string
  userAvatar?: string
  notificationType: 'post_like' | 'comment_like' | 'post_collect'
  createTime: string
}

/**
 * 新增关注通知
 */
export interface FollowerNotification {
  id: number
  followerId: number
  followerNickname: string
  followerAvatar?: string
  followerSchool?: string
  followerMajor?: string
  createTime: string
}

/**
 * 分页结果
 */
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

/**
 * 获取所有类型的未读消息数
 */
export const getAllUnreadCounts = () => {
  return get<MessageUnreadCounts>('/api/messages/unread/counts')
}

/**
 * 获取系统通知列表（分页）
 */
export const getSystemNotifications = (page: number = 1, pageSize: number = 20) => {
  return get<PageResult<SystemNotification>>('/api/notification/page', { page, pageSize })
}

/**
 * 获取评论通知列表
 */
export const getCommentNotifications = (page: number = 1, pageSize: number = 20) => {
  return get<PageResult<CommentNotification>>('/api/square/comments/notifications', { page, pageSize })
}

/**
 * 获取点赞通知列表
 */
export const getLikeNotifications = (page: number = 1, pageSize: number = 20) => {
  return get<PageResult<LikeCollectNotification>>('/api/square/likes/notifications', { page, pageSize })
}

/**
 * 获取收藏通知列表
 */
export const getCollectNotifications = (page: number = 1, pageSize: number = 20) => {
  return get<PageResult<LikeCollectNotification>>('/api/square/collects/notifications', { page, pageSize })
}

/**
 * 标记系统通知为已读
 */
export const markSystemNotificationsAsRead = () => {
  return post('/api/messages/system-notifications/mark-read')
}

/**
 * 标记评论为已读
 */
export const markCommentsAsRead = () => {
  return post('/api/messages/mark-read/comments')
}

/**
 * 标记点赞和收藏为已读
 */
export const markLikesCollectsAsRead = () => {
  return post('/api/messages/mark-read/likes-collects')
}

/**
 * 标记新增关注为已读
 */
export const markFollowersAsRead = () => {
  return post('/api/messages/mark-read/followers')
}

