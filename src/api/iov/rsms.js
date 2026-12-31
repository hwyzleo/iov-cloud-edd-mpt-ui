import request from '@/utils/request'

/**
 * IOV-RSMS 国地标监管后台管理 API（IOV-RSMS-CR-001 / EDD-MPT-CR-014）
 * 统一前缀：/iov-rsms/api/mpt/rsms/v1
 * 统一响应信封：{ code, message, data }；分页 data 约定 records/total（页面通过
 * src/utils/iov/rsms.js 的 normalizePageResponse 兼容 items/list/rows 等形态）。
 */
export const RSMS_BASE_URL = '/iov-rsms/api/mpt/rsms/v1'

function base() {
  return RSMS_BASE_URL
}

// ==================== 服务端平台 /server-platforms ====================

// 分页查询服务端平台：pageNum,pageSize,keyword,regionCode,enabled,accessStatus
export function listServerPlatforms(query) {
  return request({
    url: base() + '/server-platforms',
    method: 'get',
    params: query
  })
}

// 服务端平台详情
export function getServerPlatform(id) {
  return request({
    url: base() + '/server-platforms/' + id,
    method: 'get'
  })
}

// 新增服务端平台
export function addServerPlatform(data) {
  return request({
    url: base() + '/server-platforms',
    method: 'post',
    data: data
  })
}

// 修改服务端平台
export function updateServerPlatform(id, data) {
  return request({
    url: base() + '/server-platforms/' + id,
    method: 'put',
    data: data
  })
}

// 删除服务端平台
export function deleteServerPlatform(id) {
  return request({
    url: base() + '/server-platforms/' + id,
    method: 'delete'
  })
}

// 服务端平台连通性测试，返回 { success, message, testedAt }
export function testServerPlatform(id) {
  return request({
    url: base() + '/server-platforms/' + id + '/action/test',
    method: 'post'
  })
}

// ==================== 客户端平台 /client-platforms ====================

// 分页查询客户端平台：在上述筛选基础上增加 platformType（NATIONAL/LOCAL）
export function listClientPlatforms(query) {
  return request({
    url: base() + '/client-platforms',
    method: 'get',
    params: query
  })
}

// 客户端平台详情
export function getClientPlatform(id) {
  return request({
    url: base() + '/client-platforms/' + id,
    method: 'get'
  })
}

// 新增客户端平台
export function addClientPlatform(data) {
  return request({
    url: base() + '/client-platforms',
    method: 'post',
    data: data
  })
}

// 修改客户端平台
export function updateClientPlatform(id, data) {
  return request({
    url: base() + '/client-platforms/' + id,
    method: 'put',
    data: data
  })
}

// 删除客户端平台
export function deleteClientPlatform(id) {
  return request({
    url: base() + '/client-platforms/' + id,
    method: 'delete'
  })
}

// 客户端平台连通性测试，返回 { success, message, testedAt }
export function testClientPlatform(id) {
  return request({
    url: base() + '/client-platforms/' + id + '/action/test',
    method: 'post'
  })
}

// ==================== 上报车辆 /vehicles ====================

// 分页查询上报车辆：pageNum,pageSize,vin,modelCode,terminalId,regionCode,accessStatus,reportStatus
export function listVehicles(query) {
  return request({
    url: base() + '/vehicles',
    method: 'get',
    params: query
  })
}

// 车辆详情：基础+准入+目标关联+最近采样/接收/转发/确认时间+异常原因+准入/目标历史
export function getVehicle(vin) {
  return request({
    url: base() + '/vehicles/' + vin,
    method: 'get'
  })
}

// 新增/登记车辆准入
export function addVehicle(data) {
  return request({
    url: base() + '/vehicles',
    method: 'post',
    data: data
  })
}

// 维护车辆准入/目标关系/协议版本/生效时间（保留历史）
export function updateVehicle(vin, data) {
  return request({
    url: base() + '/vehicles/' + vin,
    method: 'put',
    data: data
  })
}

// 准入与目标关联历史
export function getVehicleHistory(vin, query) {
  return request({
    url: base() + '/vehicles/' + vin + '/history',
    method: 'get',
    params: query
  })
}

// 按过滤条件导出（返回列表 JSON，由前端生成 CSV）
export function exportVehicles(query) {
  return request({
    url: base() + '/vehicles/export',
    method: 'get',
    params: query
  })
}

// ==================== 国标消息历史 /messages ====================

// 分页查询消息：pageNum,pageSize,vin,messageType,protocolVersion,samplingTimeStart,
// samplingTimeEnd,targetId,deliveryStatus,errorCode,keyword
export function listMessages(query) {
  return request({
    url: base() + '/messages',
    method: 'get',
    params: query
  })
}

// 消息详情：原始报文 hex/base64、解析字段、校验/异常信息、逐跳与逐目标发送应答记录
export function getMessage(id) {
  return request({
    url: base() + '/messages/' + id,
    method: 'get'
  })
}

// 按过滤条件导出消息列表 JSON（权限 export）
export function exportMessages(query) {
  return request({
    url: base() + '/messages/export',
    method: 'get',
    params: query
  })
}

// ==================== 补报任务 /resend-tasks ====================

// 新建补报任务（perm resend）：{ vin, messageIds?, startTime, endTime, targetIds?, reason }
export function addResendTask(data) {
  return request({
    url: base() + '/resend-tasks',
    method: 'post',
    data: data
  })
}

// 分页查询补报任务：pageNum,pageSize,vin,status,targetId
export function listResendTasks(query) {
  return request({
    url: base() + '/resend-tasks',
    method: 'get',
    params: query
  })
}

// 补报任务详情（items 逐报文/目标结果）
export function getResendTask(id) {
  return request({
    url: base() + '/resend-tasks/' + id,
    method: 'get'
  })
}

// ==================== 国标报警历史 /alarms ====================

// 分页查询报警：pageNum,pageSize,vin,level,alarmType,occurStart,occurEnd,
// clearStart,clearEnd,deliveryStatus,handled
export function listAlarms(query) {
  return request({
    url: base() + '/alarms',
    method: 'get',
    params: query
  })
}

// 报警详情：触发/等级/发生解除时间/前后数据/关联报文/转发确认/处理记录
export function getAlarm(id) {
  return request({
    url: base() + '/alarms/' + id,
    method: 'get'
  })
}

// 标记处理（perm handle）：body { handled, note }；不改变原始报警事实/监管回执
export function handleAlarm(id, data) {
  return request({
    url: base() + '/alarms/' + id + '/action/handle',
    method: 'post',
    data: data
  })
}

// 按过滤条件导出报警列表 JSON（权限 export）
export function exportAlarms(query) {
  return request({
    url: base() + '/alarms/export',
    method: 'get',
    params: query
  })
}

// ==================== 国标检测报告 /reports ====================

// 分页查询检测报告：pageNum,pageSize,standardVersion,testObject,modelCode,reportType,result,keyword
export function listReports(query) {
  return request({
    url: base() + '/reports',
    method: 'get',
    params: query
  })
}

// 检测报告详情
export function getReport(id) {
  return request({
    url: base() + '/reports/' + id,
    method: 'get'
  })
}

// 新增检测报告（perm add）
export function addReport(data) {
  return request({
    url: base() + '/reports',
    method: 'post',
    data: data
  })
}

// 修改检测报告（perm edit）
export function updateReport(id, data) {
  return request({
    url: base() + '/reports/' + id,
    method: 'put',
    data: data
  })
}

// 删除检测报告（perm delete）
export function deleteReport(id) {
  return request({
    url: base() + '/reports/' + id,
    method: 'delete'
  })
}

// 按过滤条件导出检测报告 JSON（权限 export）
export function exportReports(query) {
  return request({
    url: base() + '/reports/export',
    method: 'get',
    params: query
  })
}

// ==================== 运维总览 /ops ====================

// 运维总览：平台连接状态、上报积压、失败率、车辆离线数、证书到期数、补报任务统计
// （权限 iov:rsms:vehicle:list）
export function getOpsOverview() {
  return request({
    url: base() + '/ops/overview',
    method: 'get'
  })
}

// 别名，便于调用方使用语义化名称
export const createResendTask = addResendTask
export const getRsmsOpsOverview = getOpsOverview
