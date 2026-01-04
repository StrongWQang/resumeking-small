/**
 * 用户相关 API
 */
import { get, post, put } from '../utils/request'

/**
 * 用户统计信息
 */
export interface UserStatsDTO {
  userId: number
  nickname: string
  avatar: string
  school: string
  major: string
  position: string
  likeCount: number
  fansCount: number
  followCount: number
  viewCount: number
  postCount: number
  commentCount: number
  collectCount: number
}

/**
 * 获取用户统计信息
 */
export const getUserStats = () => {
  return get<UserStatsDTO>('/api/user/stats')
}

/**
 * 用户资料更新接口
 */
export interface UserProfileUpdateRequest {
  nickName?: string
  email?: string
  phone?: string
  avatar?: string
  school?: string
  major?: string
  position?: string
  bio?: string
}

/**
 * 更新用户资料
 */
export const updateUserProfile = (data: UserProfileUpdateRequest) => {
  return put('/api/user/profile', data)
}

/**
 * 获取用户等级信息
 */
export interface UserLevelInfo {
  userId: number
  userLevel: number
  experience: number
  nextLevelExp: number
}

export const getUserLevelInfo = () => {
  return get<UserLevelInfo>('/api/user/level/info')
}

/**
 * 获取用户关注列表
 */
export const getFollowingList = (userId: number) => {
  return get<any[]>(`/api/user/${userId}/following`)
}

/**
 * 获取用户粉丝列表
 */
export const getFollowersList = (userId: number) => {
  return get<any[]>(`/api/user/${userId}/followers`)
}

/**
 * 获取用户朋友列表（互相关注）
 */
export const getFriendsList = (userId: number) => {
  return get<any[]>(`/api/user/${userId}/friends`)
}

/**
 * 关注/取消关注用户
 */
export const toggleFollow = (userId: number) => {
  return post<boolean>(`/api/user/${userId}/follow`)
}
