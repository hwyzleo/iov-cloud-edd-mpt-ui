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

// ==================== 3D 车模（MDM-DSN-CR-045） ====================

// 3D 车模组合过滤分页查询
export function listVehicleBodyModel3ds(query) {
  return request({
    url: BASE + '/models3d/list',
    method: 'get',
    params: query
  })
}

// 3D 车模详情
export function getVehicleBodyModel3d(id) {
  return request({
    url: BASE + '/models3d/' + id,
    method: 'get'
  })
}

// 创建 3D 车模并申请 GLB（必传）与可选 USDZ 上传票据
export function createVehicleBodyModel3dUpload(data) {
  return request({
    url: BASE + '/models3d/uploads',
    method: 'post',
    data: data
  })
}

// 完成 3D 车模上传确认
export function completeVehicleBodyModel3dUpload(id) {
  return request({
    url: BASE + '/models3d/' + id + '/complete',
    method: 'post'
  })
}

// 创建 3D 车模替换上传任务（GLB 或 USDZ 单独替换）
export function beginVehicleBodyModel3dReplacement(id, data) {
  return request({
    url: BASE + '/models3d/' + id + '/replacements',
    method: 'post',
    data: data
  })
}

// 完成 3D 车模替换并切换
// 若请求中缺省文件类型，服务端按待确认对象推断；前端固定传入以便审计与幂等
export function completeVehicleBodyModel3dReplacement(id, fileType) {
  return request({
    url: BASE + '/models3d/' + id + '/replacements/complete',
    method: 'post',
    params: fileType ? { fileType: fileType } : {}
  })
}

// 修改 3D 车模维度与展示元数据
export function updateVehicleBodyModel3d(id, data) {
  return request({
    url: BASE + '/models3d/' + id,
    method: 'put',
    data: data
  })
}

// 删除草稿 3D 车模
export function delVehicleBodyModel3d(id) {
  return request({
    url: BASE + '/models3d/' + id,
    method: 'delete'
  })
}

// 激活 3D 车模
export function activateVehicleBodyModel3d(id) {
  return request({
    url: BASE + '/models3d/' + id + '/activate',
    method: 'post'
  })
}

// 停用 3D 车模
export function deactivateVehicleBodyModel3d(id) {
  return request({
    url: BASE + '/models3d/' + id + '/deactivate',
    method: 'post'
  })
}

// 3D 车模版本降序历史快照
export function listVehicleBodyModel3dHistory(id) {
  return request({
    url: BASE + '/models3d/' + id + '/history',
    method: 'get'
  })
}

// 3D 车模预览（GLB/USDZ 短期下载地址）
export function getVehicleBodyModel3dPreview(id) {
  return request({
    url: BASE + '/models3d/' + id + '/preview',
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

// 浏览器按预签名 PUT 直传 3D 文件到私有资源包 Bucket（必须原样携带 OSS 下发的强制 headers，含 Content-Type 与 x-cos-meta-sha256）
export function putModel3dFileToCos(uploadUrl, file, headers) {
  return axios.put(uploadUrl, file, {
    headers: headers || {},
    transformRequest: [(data) => data],
    timeout: 300000
  })
}
