import request from '@/utils/request'

// AFS-ASC 服务网络管理（EDD-MPT-DSN-CR-012 / AFS-ASC-DSN-CR-001）
// 仅售后专属状态接口，不提供门店基础资料写入
const BASE = '/afs-asc/api/mpt/service-network/v1'

export function listServiceNetworks(params) {
  return request({
    url: BASE + '/list',
    method: 'get',
    params: params
  })
}

export function getServiceNetwork(dealershipCode) {
  return request({
    url: BASE + '/' + encodeURIComponent(dealershipCode),
    method: 'get'
  })
}

export function addServiceNetwork(data) {
  return request({
    url: BASE,
    method: 'post',
    data: data
  })
}

export function updateServiceNetwork(dealershipCode, data) {
  return request({
    url: BASE + '/' + encodeURIComponent(dealershipCode),
    method: 'put',
    data: data
  })
}

export function pauseAccept(dealershipCode, data) {
  return request({
    url: BASE + '/' + encodeURIComponent(dealershipCode) + '/accept/pause',
    method: 'post',
    data: data
  })
}

export function resumeAccept(dealershipCode, data) {
  return request({
    url: BASE + '/' + encodeURIComponent(dealershipCode) + '/accept/resume',
    method: 'post',
    data: data
  })
}

export function listCapabilities(params) {
  return request({
    url: BASE + '/capabilities',
    method: 'get',
    params: params
  })
}
