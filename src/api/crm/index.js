import request from '@/utils/request'

// MKT-CRM 预约试驾管理（MPT）
// 权限点：mkt:crm:query 查询；mkt:crm:manage 预约动作与试驾车/时段配额配置
const BASE = '/mkt-crm/api/mpt/crm/v1/test-drive'

// ---------------- 预约单管理 ----------------
export function listCrmAppointments(params) {
  return request({
    url: BASE + '/appointments',
    method: 'get',
    params: params
  })
}

export function confirmCrmAppointment(appointmentNo, data) {
  return request({
    url: BASE + '/appointments/' + encodeURIComponent(appointmentNo) + '/action/confirm',
    method: 'post',
    data: data
  })
}

export function completeCrmAppointment(appointmentNo) {
  return request({
    url: BASE + '/appointments/' + encodeURIComponent(appointmentNo) + '/action/complete',
    method: 'post'
  })
}

export function noShowCrmAppointment(appointmentNo) {
  return request({
    url: BASE + '/appointments/' + encodeURIComponent(appointmentNo) + '/action/no-show',
    method: 'post'
  })
}

export function cancelCrmAppointment(appointmentNo, data) {
  return request({
    url: BASE + '/appointments/' + encodeURIComponent(appointmentNo) + '/action/cancel',
    method: 'post',
    data: data
  })
}

// ---------------- 试驾车资源 ----------------
export function listCrmVehicles(params) {
  return request({
    url: BASE + '/vehicles',
    method: 'get',
    params: params
  })
}

export function getCrmVehicle(id) {
  return request({
    url: BASE + '/vehicles/' + encodeURIComponent(id),
    method: 'get'
  })
}

export function createCrmVehicle(data) {
  return request({
    url: BASE + '/vehicles',
    method: 'post',
    data: data
  })
}

export function updateCrmVehicle(id, data) {
  return request({
    url: BASE + '/vehicles/' + encodeURIComponent(id),
    method: 'put',
    data: data
  })
}

export function deleteCrmVehicle(id) {
  return request({
    url: BASE + '/vehicles/' + encodeURIComponent(id),
    method: 'delete'
  })
}

// ---------------- 时段配额 ----------------
export function listCrmSlots(params) {
  return request({
    url: BASE + '/slots',
    method: 'get',
    params: params
  })
}

export function getCrmSlot(id) {
  return request({
    url: BASE + '/slots/' + encodeURIComponent(id),
    method: 'get'
  })
}

export function createCrmSlot(data) {
  return request({
    url: BASE + '/slots',
    method: 'post',
    data: data
  })
}

export function updateCrmSlot(id, data) {
  return request({
    url: BASE + '/slots/' + encodeURIComponent(id),
    method: 'put',
    data: data
  })
}

export function deleteCrmSlot(id) {
  return request({
    url: BASE + '/slots/' + encodeURIComponent(id),
    method: 'delete'
  })
}

// ---------------- 时段模板与规则（MKT-CRM-DSN-CR-002，端点 1~8） ----------------
export function listCrmSlotTemplates(params) {
  return request({
    url: BASE + '/slot-templates',
    method: 'get',
    params: params
  })
}

export function getCrmSlotTemplate(id) {
  return request({
    url: BASE + '/slot-templates/' + encodeURIComponent(id),
    method: 'get'
  })
}

export function createCrmSlotTemplate(data) {
  return request({
    url: BASE + '/slot-templates',
    method: 'post',
    data: data
  })
}

export function updateCrmSlotTemplate(id, data) {
  return request({
    url: BASE + '/slot-templates/' + encodeURIComponent(id),
    method: 'put',
    data: data
  })
}

export function deleteCrmSlotTemplate(id) {
  return request({
    url: BASE + '/slot-templates/' + encodeURIComponent(id),
    method: 'delete'
  })
}

export function createCrmSlotRule(templateId, data) {
  return request({
    url: BASE + '/slot-templates/' + encodeURIComponent(templateId) + '/rules',
    method: 'post',
    data: data
  })
}

export function updateCrmSlotRule(id, data) {
  return request({
    url: BASE + '/slot-rules/' + encodeURIComponent(id),
    method: 'put',
    data: data
  })
}

export function deleteCrmSlotRule(id) {
  return request({
    url: BASE + '/slot-rules/' + encodeURIComponent(id),
    method: 'delete'
  })
}

// ---------------- 时段批量生成 / 滚动生成 / 例外覆盖（CR-002，端点 9~13） ----------------
export function previewCrmSlotBatch(data) {
  return request({
    url: BASE + '/slots/batch/preview',
    method: 'post',
    data: data
  })
}

export function generateCrmSlotBatch(data) {
  return request({
    url: BASE + '/slots/batch/generate',
    method: 'post',
    data: data
  })
}

export function rollCrmSlotGeneration(data) {
  return request({
    url: BASE + '/slots/roll',
    method: 'post',
    data: data || {}
  })
}

export function overrideCrmSlot(data) {
  return request({
    url: BASE + '/slots/overrides',
    method: 'post',
    data: data
  })
}

export function listCrmMetaDealerships(params) {
  return request({
    url: BASE + '/meta/dealerships',
    method: 'get',
    params: params
  })
}

export function listCrmMetaSeries(params) {
  return request({
    url: BASE + '/meta/series',
    method: 'get',
    params: params
  })
}
