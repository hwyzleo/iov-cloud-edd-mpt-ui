import request from '@/utils/request'
import axios from 'axios'

const BASE = '/edd-mdm/api/mpt/vehicleBody/v1'

// ==================== 车体图资源 ====================

// 组合过滤分页查询车体图资源
export function listVehicleBodyAssets(query) {
  return request({
    url: BASE + '/assets/list',
    method: 'get',
    params: query
  })
}

// 资源详情
export function getVehicleBodyAsset(id) {
  return request({
    url: BASE + '/assets/' + id,
    method: 'get'
  })
}

// 创建资源及 EDD-OSS 上传任务
export function createVehicleBodyAssetUpload(data) {
  return request({
    url: BASE + '/assets/uploads',
    method: 'post',
    data: data
  })
}

// 完成初次上传确认
export function completeVehicleBodyAssetUpload(id) {
  return request({
    url: BASE + '/assets/' + id + '/complete',
    method: 'post'
  })
}

// 创建替换上传任务
export function beginVehicleBodyAssetReplacement(id, data) {
  return request({
    url: BASE + '/assets/' + id + '/replacements',
    method: 'post',
    data: data
  })
}

// 完成替换并切换 current
export function completeVehicleBodyAssetReplacement(id) {
  return request({
    url: BASE + '/assets/' + id + '/replacements/complete',
    method: 'post'
  })
}

// 修改维度或展示元数据
export function updateVehicleBodyAsset(id, data) {
  return request({
    url: BASE + '/assets/' + id,
    method: 'put',
    data: data
  })
}

// 删除草稿资源
export function delVehicleBodyAsset(id) {
  return request({
    url: BASE + '/assets/' + id,
    method: 'delete'
  })
}

// 激活资源
export function activateVehicleBodyAsset(id) {
  return request({
    url: BASE + '/assets/' + id + '/activate',
    method: 'post'
  })
}

// 停用资源
export function deactivateVehicleBodyAsset(id) {
  return request({
    url: BASE + '/assets/' + id + '/deactivate',
    method: 'post'
  })
}

// 版本降序历史快照
export function listVehicleBodyAssetHistory(id) {
  return request({
    url: BASE + '/assets/' + id + '/history',
    method: 'get'
  })
}

// 当前对象预览信息
export function getVehicleBodyAssetPreview(id) {
  return request({
    url: BASE + '/assets/' + id + '/preview',
    method: 'get'
  })
}

// ==================== 离线资源包 ====================

// 资源包分页列表
export function listVehicleBodyPackages(query) {
  return request({
    url: BASE + '/packages/list',
    method: 'get',
    params: query
  })
}

// 资源包详情（含快照项与失败原因）
export function getVehicleBodyPackage(packageId) {
  return request({
    url: BASE + '/packages/' + packageId,
    method: 'get'
  })
}

// 显式发布资源包
export function publishVehicleBodyPackage(data) {
  return request({
    url: BASE + '/packages/publish',
    method: 'post',
    data: data
  })
}

// 叠加层适用选装条件的可选范围（服务端白名单驱动）
export function getVehicleBodyOverlayScope() {
  return request({
    url: BASE + '/overlay/scope',
    method: 'get'
  })
}

// ==================== EDD-OSS 直传 ====================

// 浏览器按预签名 PUT 直传原图到 COS（不经过 MDM，不携带业务 token）
export function putToCos(uploadUrl, file, contentType) {
  return axios.put(uploadUrl, file, {
    headers: { 'Content-Type': contentType },
    transformRequest: [(data) => data],
    timeout: 60000
  })
}
