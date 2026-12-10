import request from '@/utils/request'

// MKT-COMM 社区管理（MPT）
// 权限点：mkt:comm:query / review / report / manage / user / topic / sensitive / publish
const BASE = '/mkt-comm/api/mpt/comm/v1'

// ---------------- 帖子审核 ----------------
export function listCommPostReviews(query) {
  return request({
    url: BASE + '/post/review/list',
    method: 'get',
    params: query
  })
}

export function getCommPost(postId) {
  return request({
    url: BASE + '/post/' + postId,
    method: 'get'
  })
}

export function reviewCommPost(postId, data) {
  return request({
    url: BASE + '/post/' + postId + '/review',
    method: 'post',
    data: data
  })
}

export function batchReviewCommPosts(data) {
  return request({
    url: BASE + '/post/review/batch',
    method: 'post',
    data: data
  })
}

export function offlineCommPost(postId) {
  return request({
    url: BASE + '/post/' + postId + '/offline',
    method: 'post'
  })
}

export function restoreCommPost(postId) {
  return request({
    url: BASE + '/post/' + postId + '/restore',
    method: 'post'
  })
}

export function forceDeleteCommPost(postId) {
  return request({
    url: BASE + '/post/' + postId + '/force-delete',
    method: 'post'
  })
}

// ---------------- 运营发帖（MKT-COMM-DSN-CR-006 US-037） ----------------
export function createCommPost(data) {
  return request({
    url: BASE + '/post',
    method: 'post',
    data: data
  })
}

// 运营编辑自己发布的帖子（仅正文/图片，保持已发布）
export function updateCommPost(postId, data) {
  return request({
    url: BASE + '/post/' + postId,
    method: 'put',
    data: data
  })
}

// ---------------- 发帖图片上传（EDD-OSS 直传） ----------------
// 页面上直接选图上传：申请预签名 PUT → 浏览器直传 COS → 完成确认取 accessUrl
export function generateCommImage(data) {
  return request({
    url: BASE + '/image/uploads',
    method: 'post',
    data: data
  })
}

export function completeCommImage(objectId) {
  return request({
    url: BASE + '/image/uploads/' + objectId + '/complete',
    method: 'post'
  })
}

// ---------------- 评论审核 ----------------
export function listCommCommentReviews(query) {
  return request({
    url: BASE + '/comment/review/list',
    method: 'get',
    params: query
  })
}

export function reviewCommComment(commentId, data) {
  return request({
    url: BASE + '/comment/' + commentId + '/review',
    method: 'post',
    data: data
  })
}

export function batchReviewCommComments(data) {
  return request({
    url: BASE + '/comment/review/batch',
    method: 'post',
    data: data
  })
}

export function offlineCommComment(commentId) {
  return request({
    url: BASE + '/comment/' + commentId + '/offline',
    method: 'post'
  })
}

export function restoreCommComment(commentId) {
  return request({
    url: BASE + '/comment/' + commentId + '/restore',
    method: 'post'
  })
}

export function forceDeleteCommComment(commentId) {
  return request({
    url: BASE + '/comment/' + commentId + '/force-delete',
    method: 'post'
  })
}

// ---------------- 举报处理 ----------------
export function listCommReports(query) {
  return request({
    url: BASE + '/report/list',
    method: 'get',
    params: query
  })
}

export function handleCommReport(reportId, data) {
  return request({
    url: BASE + '/report/' + reportId + '/handle',
    method: 'post',
    data: data
  })
}

// ---------------- 用户管理 ----------------
export function listCommBans(query) {
  return request({
    url: BASE + '/user/ban/list',
    method: 'get',
    params: query
  })
}

export function banCommUser(userId, data) {
  return request({
    url: BASE + '/user/' + userId + '/ban',
    method: 'post',
    data: data
  })
}

export function unbanCommUser(userId) {
  return request({
    url: BASE + '/user/' + userId + '/unban',
    method: 'post'
  })
}

// ---------------- 话题管理 ----------------
export function listCommTopics(query) {
  return request({
    url: BASE + '/topic/list',
    method: 'get',
    params: query
  })
}

export function createCommTopic(data) {
  return request({
    url: BASE + '/topic',
    method: 'post',
    data: data
  })
}

export function updateCommTopic(topicId, data) {
  return request({
    url: BASE + '/topic/' + topicId,
    method: 'put',
    data: data
  })
}

export function topCommTopic(topicId, top) {
  return request({
    url: BASE + '/topic/' + topicId + '/top',
    method: 'post',
    data: { top: top }
  })
}

export function banCommTopic(topicId) {
  return request({
    url: BASE + '/topic/' + topicId + '/ban',
    method: 'post'
  })
}

// ---------------- 敏感词管理 ----------------
export function listCommSensitiveWords(query) {
  return request({
    url: BASE + '/sensitive-word',
    method: 'get',
    params: query
  })
}

export function createCommSensitiveWord(data) {
  return request({
    url: BASE + '/sensitive-word',
    method: 'post',
    data: data
  })
}

export function updateCommSensitiveWord(word, data) {
  return request({
    url: BASE + '/sensitive-word/' + encodeURIComponent(word),
    method: 'put',
    data: data
  })
}

export function deleteCommSensitiveWord(word) {
  return request({
    url: BASE + '/sensitive-word/' + encodeURIComponent(word),
    method: 'delete'
  })
}

// ---------------- 数据看板 ----------------
export function getCommDashboard(query) {
  return request({
    url: BASE + '/dashboard',
    method: 'get',
    params: query
  })
}

// ---------------- 群组管理（MKT-COMM-DSN-CR-002） ----------------
export function listCommGroups(query) {
  return request({
    url: BASE + '/group/list',
    method: 'get',
    params: query
  })
}

export function createCommGroup(data) {
  return request({
    url: BASE + '/group',
    method: 'post',
    data: data
  })
}

export function updateCommGroup(groupId, data) {
  return request({
    url: BASE + '/group/' + groupId,
    method: 'put',
    data: data
  })
}

export function banCommGroup(groupId) {
  return request({
    url: BASE + '/group/' + groupId + '/ban',
    method: 'post'
  })
}

export function unbanCommGroup(groupId) {
  return request({
    url: BASE + '/group/' + groupId + '/unban',
    method: 'post'
  })
}

export function disbandCommGroup(groupId) {
  return request({
    url: BASE + '/group/' + groupId + '/disband',
    method: 'post'
  })
}

export function listCommGroupPosts(groupId, query) {
  return request({
    url: BASE + '/group/' + groupId + '/posts',
    method: 'get',
    params: query
  })
}
