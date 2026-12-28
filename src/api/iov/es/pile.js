import request from '@/utils/request'

// IOV-ES 能源服务管理端接口——充电桩（IOV-ES-DSN-CR-001 §3.2，权限点 iov:es:pile:*）
const BASE = '/iov-es/api/mpt/energy'

// 查询桩列表
export function listPile(query) {
  return request({
    url: BASE + '/pile/v1/list',
    method: 'get',
    params: query
  })
}

// 查询桩详情（iov:es:pile:query）
export function getPile(pileId) {
  return request({
    url: BASE + '/pile/v1/' + pileId,
    method: 'get'
  })
}

// 新增桩（iov:es:pile:add）
export function addPile(data) {
  return request({
    url: BASE + '/pile/v1',
    method: 'post',
    data: data
  })
}

// 编辑桩（iov:es:pile:edit）
export function updatePile(data) {
  return request({
    url: BASE + '/pile/v1',
    method: 'put',
    data: data
  })
}

// 启用桩（iov:es:pile:enable）
export function enablePile(pileId) {
  return request({
    url: BASE + '/pile/v1/' + pileId + '/enable',
    method: 'put'
  })
}

// 停用桩（iov:es:pile:disable）
export function disablePile(pileId) {
  return request({
    url: BASE + '/pile/v1/' + pileId + '/disable',
    method: 'put'
  })
}

// 删除桩（iov:es:pile:delete，须其下无枪）
export function deletePile(pileId) {
  return request({
    url: BASE + '/pile/v1/' + pileId,
    method: 'delete'
  })
}
