import request from '@/utils/request'

// MKT-CRM 意见反馈管理（MPT，EDD-MPT-DSN-CR-008 / MKT-CRM-DSN-CR-003）
// 权限点：mkt:crm:feedback:query 查询；mkt:crm:feedback:handle 整理/开始处理/完成处理
const BASE = '/mkt-crm/api/mpt/crm/v1/feedback'

export function listFeedback(params) {
  return request({
    url: BASE,
    method: 'get',
    params: params
  })
}

export function getFeedbackDetail(feedbackNo) {
  return request({
    url: BASE + '/' + encodeURIComponent(feedbackNo),
    method: 'get'
  })
}

export function organizeFeedback(feedbackNo, data) {
  return request({
    url: BASE + '/' + encodeURIComponent(feedbackNo) + '/organize',
    method: 'put',
    data: data
  })
}

export function startFeedback(feedbackNo, data) {
  return request({
    url: BASE + '/' + encodeURIComponent(feedbackNo) + '/action/start',
    method: 'post',
    data: data
  })
}

export function completeFeedback(feedbackNo, data) {
  return request({
    url: BASE + '/' + encodeURIComponent(feedbackNo) + '/action/complete',
    method: 'post',
    data: data
  })
}
