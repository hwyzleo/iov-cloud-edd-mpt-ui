import request from '@/utils/request'

// MKT-CMS App 版本管理（MPT，EDD-MPT-DSN-CR-013 / MKT-CMS-DSN-CR-017）
// 权限点：mkt:cms:appVersion:list / query / add / edit / publish / disable / history
// 管理面沿用 EDD-MPGW 前缀，不新增 EDD-SGW 管理面路由
const BASE = '/mkt-cms/api/mpt/app-version/v1'

// 管理元数据（平台/渠道/更新类型/状态/版本号格式/多语言/商店域名白名单/限制）
export function getAppVersionMetadata() {
  return request({
    url: BASE + '/app-version-metadata',
    method: 'get',
    silent: true
  })
}

// 版本列表（分页；按 platform/channel/status/keyword 过滤）
export function listAppVersions(params) {
  return request({
    url: BASE + '/app-versions',
    method: 'get',
    params: params,
    silent: true
  })
}

// 版本详情（含 releaseNotes/storeUrl/ext 与确认/发布/停用信息）
export function getAppVersion(versionId) {
  return request({
    url: BASE + '/app-versions/' + encodeURIComponent(versionId),
    method: 'get',
    silent: true
  })
}

// 新增版本（初始 DRAFT，lockVersion=0）
export function addAppVersion(data) {
  return request({
    url: BASE + '/app-versions',
    method: 'post',
    data: data,
    silent: true
  })
}

// 编辑版本（携带 lockVersion；平台/渠道/版本号不可变）
export function editAppVersion(versionId, data) {
  return request({
    url: BASE + '/app-versions/' + encodeURIComponent(versionId),
    method: 'put',
    data: data,
    silent: true
  })
}

// 确认渠道已在应用商店可下载（权限 edit；携带 lockVersion）
export function confirmAppVersionChannel(versionId, data) {
  return request({
    url: BASE + '/app-versions/' + encodeURIComponent(versionId) + '/action/confirm-channel',
    method: 'post',
    data: data,
    silent: true
  })
}

// 发布版本（DRAFT/DISABLED -> PUBLISHED；携带 lockVersion）
export function publishAppVersion(versionId, data) {
  return request({
    url: BASE + '/app-versions/' + encodeURIComponent(versionId) + '/action/publish',
    method: 'post',
    data: data,
    silent: true
  })
}

// 停用版本（PUBLISHED -> DISABLED；携带 lockVersion）
export function disableAppVersion(versionId, data) {
  return request({
    url: BASE + '/app-versions/' + encodeURIComponent(versionId) + '/action/disable',
    method: 'post',
    data: data,
    silent: true
  })
}

// 读取平台+渠道更新策略（无记录返回默认空策略，不报 404）
export function getAppVersionPolicy(platform, channel) {
  return request({
    url: BASE + '/policies/' + encodeURIComponent(platform) + '/' + encodeURIComponent(channel),
    method: 'get',
    silent: true
  })
}

// 保存/更新平台+渠道更新策略（携带 lockVersion；无记录必须为 0）
export function saveAppVersionPolicy(platform, channel, data) {
  return request({
    url: BASE + '/policies/' + encodeURIComponent(platform) + '/' + encodeURIComponent(channel),
    method: 'put',
    data: data,
    silent: true
  })
}

// 操作记录查询（分页；只读，不提供修改/删除接口）
export function listAppVersionLogs(params) {
  return request({
    url: BASE + '/operation-logs',
    method: 'get',
    params: params,
    silent: true
  })
}
