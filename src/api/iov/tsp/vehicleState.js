import request from '@/utils/request'

/**
 * MPT 车辆状态快照接口（IOV-TSP-DSN-CR-026 D026-04 / D026-10）。
 * 路径前缀由网关按 /iov-tsp 路由；时间字段为后端输出的展示时区墙钟，
 * 前端只做排版（strip 时区标记后的秒级展示），禁止二次 UTC 换算。
 */

// 按 VIN 查询车辆状态快照（只查询，不唤醒车辆、不创建远程操作）
export function getVehicleStateSnapshot(vin) {
  return request({
    url: '/iov-tsp/api/mpt/vehicle-state/v1/vehicles/' + vin + '/snapshot',
    method: 'get'
  })
}

// 批量编辑测试覆盖（需 tsp:vehicle:status:edit 且服务端开关启用）
export function patchVehicleStateTestOverrides(vin, data) {
  return request({
    url: '/iov-tsp/api/mpt/vehicle-state/v1/vehicles/' + vin + '/snapshot/test-overrides',
    method: 'patch',
    data
  })
}

// 清除本 VIN 全部测试覆盖（恢复最新真实快照）
export function clearVehicleStateTestOverrides(vin) {
  return request({
    url: '/iov-tsp/api/mpt/vehicle-state/v1/vehicles/' + vin + '/snapshot/test-overrides',
    method: 'delete'
  })
}
