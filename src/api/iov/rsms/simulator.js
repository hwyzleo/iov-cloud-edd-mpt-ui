import request from '@/utils/request'

/**
 * IOV-RSMS 模拟平台代理 API（IOV-RSMS-CR-004 / EDD-MPT-CR-015）
 * 统一前缀：/iov-rsms/api/mpt/rsms/v1/simulator
 * 模拟器离线响应为 HTTP 200 业务态 data.online=false + message，并非 HTTP 500。
 */
export const SIMULATOR_BASE_URL = '/iov-rsms/api/mpt/rsms/v1/simulator'

function base() {
  return SIMULATOR_BASE_URL
}

// 运行状态：data { online, config, stats, checkedAt } 或离线 data { online:false, message, config:null, stats:null, checkedAt }
export function getSimulatorStatus() {
  return request({
    url: base() + '/status',
    method: 'get'
  })
}

// 当前配置：data { online, config } 或离线 data { online:false, message, config:null }
export function getSimulatorConfig() {
  return request({
    url: base() + '/config',
    method: 'get'
  })
}

// 修改策略配置（权限 iov:rsms:simulator:config）：
// body { policy, delayMs, rateLimitMaxPerWindow, rateLimitWindowMs, invalidFrameAction }
export function updateSimulatorConfig(data) {
  return request({
    url: base() + '/config',
    method: 'put',
    data: data
  })
}

// 运行统计：data { online, stats, checkedAt } 或离线 data { online:false, message, stats:null }
export function getSimulatorStats() {
  return request({
    url: base() + '/stats',
    method: 'get'
  })
}

// 帧留痕分页查询：pageNum,pageSize,vin,messageType,protocolVersion,validationStatus,sourceIp,startTime,endTime
export function listSimulatorFrames(query) {
  return request({
    url: base() + '/frames',
    method: 'get',
    params: query
  })
}

// 帧详情：data { online, frame } / { online:true, frame:null, notFound:true, message } / 离线 data { online:false, message, frame:null }
export function getSimulatorFrame(id) {
  return request({
    url: base() + '/frames/' + id,
    method: 'get'
  })
}

// 校验结果：params vin,validationStatus,messageType；data { online, records }
export function listSimulatorCheckResults(query) {
  return request({
    url: base() + '/check-results',
    method: 'get',
    params: query
  })
}

// 会话列表：data { online, records }
export function listSimulatorSessions() {
  return request({
    url: base() + '/sessions',
    method: 'get'
  })
}

// 按过滤条件导出帧列表 JSON（权限 iov:rsms:simulator:query，前端生成 CSV）
// params vin,messageType,validationStatus,protocolVersion,sourceIp,startTime,endTime
export function exportSimulatorFrames(query) {
  return request({
    url: base() + '/export',
    method: 'get',
    params: query
  })
}
