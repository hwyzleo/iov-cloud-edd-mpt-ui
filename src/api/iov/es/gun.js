import request from '@/utils/request'

// IOV-ES 能源服务管理端接口——充电枪（IOV-ES-DSN-CR-001 §3.2，权限点 iov:es:gun:*）
const BASE = '/iov-es/api/mpt/energy'

// 查询枪列表
export function listGun(query) {
  return request({
    url: BASE + '/gun/v1/list',
    method: 'get',
    params: query
  })
}

// 查询枪详情（iov:es:gun:query）
export function getGun(gunId) {
  return request({
    url: BASE + '/gun/v1/' + gunId,
    method: 'get'
  })
}

// 新增枪（iov:es:gun:add）
export function addGun(data) {
  return request({
    url: BASE + '/gun/v1',
    method: 'post',
    data: data
  })
}

// 编辑枪（iov:es:gun:edit）
export function updateGun(data) {
  return request({
    url: BASE + '/gun/v1',
    method: 'put',
    data: data
  })
}

// 启用枪（iov:es:gun:enable）
export function enableGun(gunId) {
  return request({
    url: BASE + '/gun/v1/' + gunId + '/enable',
    method: 'put'
  })
}

// 停用枪（iov:es:gun:disable）
export function disableGun(gunId) {
  return request({
    url: BASE + '/gun/v1/' + gunId + '/disable',
    method: 'put'
  })
}

// 删除枪（iov:es:gun:delete）
export function deleteGun(gunId) {
  return request({
    url: BASE + '/gun/v1/' + gunId,
    method: 'delete'
  })
}
