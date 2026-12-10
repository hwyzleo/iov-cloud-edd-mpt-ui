import request from '@/utils/request'

// MKT-CMS 文章管理（营销管理 → 内容管理 → 文章管理）
// 权限点沿用探索页：mkt:cms:explore:query / add / edit / publish / offline
const BASE = '/mkt-cms/api/mpt/explore/v1'

// 文章物理分页（列表不含正文与引用明细）
export function listArticles(query) {
  return request({
    url: BASE + '/articles/list',
    method: 'get',
    params: query
  })
}

// 文章详情（含最新草稿正文）
export function getArticle(articleId) {
  return request({
    url: BASE + '/articles/' + articleId,
    method: 'get'
  })
}

export function createArticle(data) {
  return request({
    url: BASE + '/articles',
    method: 'post',
    data: data
  })
}

export function updateArticle(articleId, data) {
  return request({
    url: BASE + '/articles/' + articleId,
    method: 'put',
    data: data
  })
}

// 发布草稿修订 / 已下线文章携带 currentRevisionId 恢复上线
export function publishArticle(articleId, revisionId) {
  return request({
    url: BASE + '/articles/' + articleId + '/action/publish',
    method: 'post',
    data: revisionId ? { revisionId: revisionId } : {}
  })
}

export function offlineArticle(articleId) {
  return request({
    url: BASE + '/articles/' + articleId + '/action/offline',
    method: 'post'
  })
}

// 删除未被引用且非已发布的文章（MKT-CMS-DSN-CR-011 D-029）
export function deleteArticle(articleId, lockVersion) {
  return request({
    url: BASE + '/articles/' + articleId,
    method: 'delete',
    params: { lockVersion: lockVersion }
  })
}

// 文章引用明细（四类引用：页面条目 / 页面跳转目标 / 卡片条目 / 卡片跳转目标）
export function getArticleReferences(articleId) {
  return request({
    url: BASE + '/articles/' + articleId + '/references',
    method: 'get'
  })
}
