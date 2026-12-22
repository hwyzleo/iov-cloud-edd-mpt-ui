import request from '@/utils/request'
import { parseStrEmpty } from "@/utils/ruoyi";

// 查询用户列表
export function listUser(query) {
  return request({
    url: '/system/user/list',
    method: 'get',
    params: query
  })
}

// 查询用户详细
export function getUser(userId) {
  return request({
    url: '/system/user/' + parseStrEmpty(userId),
    method: 'get'
  })
}

// 新增用户
export function addUser(data) {
  return request({
    url: '/system/user',
    method: 'post',
    data: data
  })
}

// 修改用户
export function updateUser(data) {
  return request({
    url: '/system/user',
    method: 'put',
    data: data
  })
}

// 删除用户
export function delUser(userId) {
  return request({
    url: '/system/user/' + userId,
    method: 'delete'
  })
}

// 用户密码重置
export function resetUserPwd(userId, password) {
  const data = {
    userId,
    password
  }
  return request({
    url: '/system/user/resetPwd',
    method: 'put',
    data: data
  })
}

// 用户状态修改
export function changeUserStatus(userId, status) {
  const data = {
    userId,
    status
  }
  return request({
    url: '/system/user/changeStatus',
    method: 'put',
    data: data
  })
}

// 保存账号语言偏好（EDD-MPT-DSN-CR-003）
export function updateUserLang(lang) {
  return request({
    url: '/system/user/profile/lang',
    method: 'put',
    data: { lang: lang }
  })
}

// 保存账号时区偏好（EDD-MPT-DSN-CR-004）
export function updateUserTimezone(timezone) {
  return request({
    url: '/system/user/profile/timezone',
    method: 'put',
    data: { timezone: timezone }
  })
}

// 查询用户个人信息
export function getUserProfile() {
  return request({
    url: '/system/user/profile',
    method: 'get'
  })
}

// 修改用户个人信息
export function updateUserProfile(data) {
  return request({
    url: '/system/user/profile',
    method: 'put',
    data: data
  })
}

// 用户密码重置
export function updateUserPwd(oldPassword, newPassword) {
  const data = {
    oldPassword: oldPassword,
    newPassword: newPassword
  }
  return request({
    url: '/system/user/profile/updatePwd',
    method: 'put',
    data: data
  })
}

// 申请头像上传凭证（EDD-MPT-DSN-CR-001 §5.4）
export function createAvatarUploadTicket(data) {
  return request({
    url: '/system/user/profile/avatar/tickets',
    method: 'post',
    data: data
  })
}

// 完成头像上传确认（EDD-MPT-DSN-CR-001 §5.4）
export function completeAvatarUpload(objectId, data) {
  return request({
    url: '/system/user/profile/avatar/tickets/' + objectId + '/complete',
    method: 'post',
    data: data
  })
}

// 查询授权角色
export function getAuthRole(userId) {
  return request({
    url: '/system/user/authRole/' + userId,
    method: 'get'
  })
}

// 保存授权角色
export function updateAuthRole(data) {
  return request({
    url: '/system/user/authRole',
    method: 'put',
    params: data
  })
}

// 查询部门下拉树结构
export function deptTreeSelect() {
  return request({
    url: '/system/user/deptTree',
    method: 'get'
  })
}

// 可绑定账号的在职员工选项（EDD-MPT-DSN-CR-002）
export function listEmployeeOptions(key) {
  return request({
    url: '/system/user/employee/options',
    method: 'get',
    params: { key: key }
  })
}

// 解绑账号与员工的关联
export function unbindEmployee(userId) {
  return request({
    url: '/system/user/' + userId + '/employee/unbind',
    method: 'put'
  })
}
