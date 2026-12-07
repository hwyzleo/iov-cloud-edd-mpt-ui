import request from '@/utils/request'

// 查询 AppKey 列表（只读，SEC-CIAM-DSN-CR-010）
// 权限点：user:account:app-key:view；后端只返回脱敏字段，不含 Secret 明文/密文
export function listAppKeys(query) {
  return request({
    url: '/sec-ciam/api/mpt/app-key/v1/app-keys',
    method: 'get',
    params: {
      ...query,
      page: query.pageNum ? query.pageNum - 1 : 0,
      size: query.pageSize || 20
    }
  })
}

// 吊销 AppKey（幂等，SEC-CIAM-DSN-CR-010）
// 权限点：user:account:app-key:revoke；前端可见性不替代后端授权
export function revokeAppKey(appId, reason) {
  return request({
    url: `/sec-ciam/api/mpt/app-key/v1/app-keys/${appId}/revoke`,
    method: 'post',
    data: { reason }
  })
}
