import request from '@/utils/request'

// MKT-CMS 服务页编排（MPT）——MKT-CMS-DSN-CR-013
// 权限点：mkt:cms:service:query / add / edit / publish / offline
const BASE = '/mkt-cms/api/mpt/service/v1'
const PAGE_PATH = '/pages/SERVICE'

// 管理元数据（组件类型/目标/图标资源 key 白名单/条件维度/约束/契约版本）
export function getServiceMetadata() {
  return request({
    url: BASE + '/service-metadata',
    method: 'get',
    silent: true
  })
}

// 服务页草稿读取（单页 SERVICE，不存在时返回空草稿/初始 lockVersion=0）
export function getServicePage() {
  return request({
    url: BASE + PAGE_PATH,
    method: 'get',
    silent: true
  })
}

// 服务页草稿保存（必须携带 lockVersion）
export function saveServicePage(data) {
  return request({
    url: BASE + PAGE_PATH,
    method: 'put',
    data: data,
    silent: true
  })
}

// 发布（立即/定时）：requestId / expectedReleaseId / lockVersion / publishType / effectiveAt / expireAt
export function publishServicePage(data) {
  return request({
    url: BASE + PAGE_PATH + '/action/publish',
    method: 'post',
    data: data,
    silent: true
  })
}

// 立即下线（同时取消待生效版本）
export function offlineServicePage() {
  return request({
    url: BASE + PAGE_PATH + '/action/offline',
    method: 'post',
    silent: true
  })
}

// 取消待生效版本
export function cancelServiceSchedule() {
  return request({
    url: BASE + PAGE_PATH + '/action/cancel-schedule',
    method: 'post',
    silent: true
  })
}

// 发布历史（物理分页）
export function listServiceReleases(query) {
  return request({
    url: BASE + PAGE_PATH + '/releases/list',
    method: 'get',
    params: query,
    silent: true
  })
}

// 发布版本不可变快照
export function getServiceRelease(releaseId) {
  return request({
    url: BASE + '/page-releases/' + encodeURIComponent(releaseId),
    method: 'get',
    silent: true
  })
}

// 复制历史版本为草稿（回滚语义，不改写历史版本）
export function copyServiceReleaseToDraft(releaseId) {
  return request({
    url: BASE + '/page-releases/' + encodeURIComponent(releaseId) + '/action/copy-to-draft',
    method: 'post',
    silent: true
  })
}

// 草稿预览（必须带 preview=true；只读草稿，不触碰线上、不触发发布）
export function previewServiceDraft(pageId, params) {
  return request({
    url: BASE + '/page-drafts/' + encodeURIComponent(pageId) + '/preview',
    method: 'get',
    params: Object.assign({}, params || {}, { preview: true }),
    silent: true
  })
}
