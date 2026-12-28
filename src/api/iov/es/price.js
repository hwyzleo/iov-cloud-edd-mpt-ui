import request from '@/utils/request'

// IOV-ES 能源服务管理端接口——站点价格（IOV-ES-DSN-CR-001 §3.2，权限点 iov:es:price:query/edit）
const BASE = '/iov-es/api/mpt/energy'

// 查询站点当前价格（iov:es:price:query）
export function getStationPrice(stationId) {
  return request({
    url: BASE + '/price/v1/' + stationId,
    method: 'get'
  })
}

// 维护站点当前价格（iov:es:price:edit）
export function updateStationPrice(stationId, data) {
  return request({
    url: BASE + '/price/v1/' + stationId,
    method: 'put',
    data: data
  })
}
