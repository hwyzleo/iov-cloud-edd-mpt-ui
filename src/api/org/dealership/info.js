import request from '@/utils/request'

// EDD-ORG 门店基础资料（EDD-MPT-DSN-CR-010）
// 前缀与接口契约见 EDD-ORG-DSN-CR-005 最终版
const BASE = '/edd-org/api/mpt/dealership/v1'

export const EXPORT_URL = BASE + '/export'
export const IMPORT_TEMPLATE_URL = BASE + '/importTemplate'

// 查询门店列表
export function listDealership(query) {
  return request({
    url: BASE + '/list',
    method: 'get',
    params: query
  })
}

// 查询门店详细
export function getDealership(dealershipId) {
  return request({
    url: BASE + '/' + dealershipId,
    method: 'get'
  })
}

// 新增门店
export function addDealership(data) {
  return request({
    url: BASE,
    method: 'post',
    data: data
  })
}

// 修改门店
export function updateDealership(data) {
  return request({
    url: BASE,
    method: 'put',
    data: data
  })
}

// 删除门店（逻辑删除，批量逗号分隔）
export function delDealership(dealershipIds) {
  return request({
    url: BASE + '/' + dealershipIds,
    method: 'delete'
  })
}

// 查询组织下拉树结构
export function orgTreeSelect(query) {
  return request({
    url: BASE + '/orgTree',
    method: 'get',
    params: query
  })
}

// 查询省市区选项（EDD-ORG 复用 EDD-DICT 行政区划字典）
export function listRegionOptions(params) {
  return request({
    url: BASE + '/regionOptions',
    method: 'get',
    params: params
  })
}

// 导入门店（仅新增，仅上传 file）
export function importDealership(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: BASE + '/import',
    method: 'post',
    data: formData,
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}
