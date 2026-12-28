import request from '@/utils/request'

// IOV-ES 能源服务管理端接口——站点（IOV-ES-DSN-CR-001 §3.2，权限点 iov:es:station:*）
// 管理端前缀 /iov-es/api/mpt/energy（经 EDD-MPGW 转发）
const BASE = '/iov-es/api/mpt/energy'

// 分页查询站点列表：nameKeyword/stationCode/adcode/sourceId/status/businessStatus/pageNum/pageSize
export function listStation(query) {
  return request({
    url: BASE + '/station/v1/list',
    method: 'get',
    params: query
  })
}

// 查询站点详情（iov:es:station:query）
export function getStation(stationId) {
  return request({
    url: BASE + '/station/v1/' + stationId,
    method: 'get'
  })
}

// 新增站点（iov:es:station:add，草稿校验结构）
export function addStation(data) {
  return request({
    url: BASE + '/station/v1',
    method: 'post',
    data: data
  })
}

// 编辑站点（iov:es:station:edit）
export function updateStation(data) {
  return request({
    url: BASE + '/station/v1',
    method: 'put',
    data: data
  })
}

// 上架站点（iov:es:station:publish，强制校验）
export function publishStation(stationId) {
  return request({
    url: BASE + '/station/v1/' + stationId + '/publish',
    method: 'put'
  })
}

// 下架站点（iov:es:station:offline）
export function offlineStation(stationId) {
  return request({
    url: BASE + '/station/v1/' + stationId + '/offline',
    method: 'put'
  })
}

// 删除站点（iov:es:station:delete，须先下架且无子桩）
export function deleteStation(stationId) {
  return request({
    url: BASE + '/station/v1/' + stationId,
    method: 'delete'
  })
}
