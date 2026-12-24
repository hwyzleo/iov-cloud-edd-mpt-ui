import request from '@/utils/request'

// 查询账号列表
export function listAccount(query, config) {
  return request({
    url: '/sec-ciam/api/mpt/account/v1/accounts',
    method: 'get',
    params: query,
    ...(config || {})
  })
}

// 查询账号详细
export function getAccount(userId) {
  return request({
    url: '/sec-ciam/api/mpt/account/v1/accounts/detail',
    method: 'get',
    params: { userId }
  })
}

// 新增账号
export function addAccount(data) {
  return request({
    url: '/sec-ciam/api/mpt/account/v1/accounts',
    method: 'post',
    data: {
      identityType: normalizeIdentityType(data.identityType),
      mobile: data.mobile,
      email: data.email,
      password: data.password,
      nickname: data.nickname,
      gender: data.gender,
      registerSource: data.registerSource,
      remark: data.remark,
      adminId: data.adminId
    }
  })
}

// 修改账号
export function updateAccount(data) {
  return request({
    url: '/sec-ciam/api/mpt/account/v1/accounts',
    method: 'put',
    data: {
      userId: data.userId,
      identityType: normalizeIdentityType(data.identityType),
      mobile: data.mobile,
      email: data.email,
      nickname: data.nickname,
      gender: data.gender,
      enabled: data.enabled,
      remark: data.remark,
      adminId: data.adminId
    }
  })
}

/**
 * 申请账号头像上传（SEC-CIAM-DSN-CR-012 §17.2）：返回预签名参数，浏览器直传 COS
 */
export function requestAccountAvatarUpload(userId, data) {
  return request({
    url: '/sec-ciam/api/mpt/account/v1/accounts/' + userId + '/avatar/upload',
    method: 'post',
    data: {
      originalFilename: data.originalFilename,
      contentType: data.contentType,
      size: data.size
    }
  })
}

/**
 * 确认账号头像上传（SEC-CIAM-DSN-CR-012 §17.2）：完成后写回 avatar_url
 */
export function completeAccountAvatarUpload(userId, uploadId) {
  return request({
    url: '/sec-ciam/api/mpt/account/v1/accounts/' + userId + '/avatar/' + uploadId + '/complete',
    method: 'post'
  })
}

/**
 * 账号类型统一为域标签值（兼容旧表单的大写 MOBILE/EMAIL）
 *
 * @param {string} identityType 表单值
 * @returns {string} mobile / email
 */
function normalizeIdentityType(identityType) {
  const value = (identityType || '').trim().toLowerCase()
  return value === 'email' ? 'email' : 'mobile'
}

// 删除账号（批量）
export function delAccount(userIds) {
  const ids = Array.isArray(userIds) ? userIds : [userIds]
  return request({
    url: '/sec-ciam/api/mpt/account/v1/accounts',
    method: 'delete',
    data: {
      userId: ids
    }
  })
}
