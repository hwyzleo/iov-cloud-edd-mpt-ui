import request from '@/utils/request'

// 查询设备列表
export function listDevice(query) {
  return request({
    url: '/sec-ciam/api/mpt/device/v1/devices',
    method: 'get',
    params: {
      ...query,
      page: query.pageNum ? query.pageNum - 1 : 0,
      size: query.pageSize || 20
    }
  })
}

// 查询设备详细
export function getDevice(deviceId) {
  return request({
    url: '/sec-ciam/api/mpt/device/v1/devices/detail',
    method: 'get',
    params: { deviceId }
  })
}

// 查询用户的设备列表
export function getUserDevices(userId) {
  return request({
    url: '/sec-ciam/api/mpt/device/v1/devices/user',
    method: 'get',
    params: { userId }
  })
}

// 查询用户的设备推送状态（只读，SEC-CIAM-DSN-CR-008 D008-09）
// 权限点：user:account:device:push:view；后端只返回脱敏后缀，不返回完整 token
export function getDevicePushTargets(userId) {
  return request({
    url: '/sec-ciam/api/mpt/device/v1/devices/push-targets',
    method: 'get',
    params: { userId }
  })
}

// 按设备批量查询当前归属账号与推送状态（只读，SEC-CIAM-DSN-CR-009 设备维度）
// 权限点同上；设备表一行仅一个当前归属账号，每台设备最多一条；列表页按当前页批量取一次
export function getDevicePushStatuses(deviceIds) {
  const ids = Array.isArray(deviceIds) ? deviceIds.filter(Boolean) : []
  return request({
    url: '/sec-ciam/api/mpt/device/v1/devices/push-status',
    method: 'get',
    params: { deviceIds: ids.join(',') }
  })
}
