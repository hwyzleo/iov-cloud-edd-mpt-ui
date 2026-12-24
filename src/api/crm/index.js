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
