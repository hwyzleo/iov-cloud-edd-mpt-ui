import request from '@/utils/request'

// 活动管理 API（MKT-CMS-DSN-CR-008）

export function listActivities(params) {
  return request({
    url: '/mkt-cms/api/mpt/activity/v1/activities/list',
    method: 'get',
    params
  })
}

export function getActivity(activityId) {
  return request({
    url: '/mkt-cms/api/mpt/activity/v1/activities/' + activityId,
    method: 'get'
  })
}

export function createActivity(data) {
  return request({
    url: '/mkt-cms/api/mpt/activity/v1/activities',
    method: 'post',
    data
  })
}

export function updateActivity(activityId, data) {
  return request({
    url: '/mkt-cms/api/mpt/activity/v1/activities/' + activityId,
    method: 'put',
    data
  })
}

export function publishActivity(activityId, data) {
  return request({
    url: '/mkt-cms/api/mpt/activity/v1/activities/' + activityId + '/action/publish',
    method: 'post',
    data
  })
}

export function offlineActivity(activityId, lockVersion) {
  return request({
    url: '/mkt-cms/api/mpt/activity/v1/activities/' + activityId + '/action/offline',
    method: 'post',
    params: { lockVersion }
  })
}

export function getActivityMetadata() {
  return request({
    url: '/mkt-cms/api/mpt/activity/v1/activity-metadata',
    method: 'get'
  })
}
