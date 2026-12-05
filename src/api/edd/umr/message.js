import request from '@/utils/request'

// 分页查询消息中心消息（EDD-UMR-DSN-CR-004 §5.3）
export function pageMessage(query) {
  return request({
    url: '/edd-umr/api/mpt/message/v1/page',
    method: 'get',
    params: query
  })
}

// 查询消息详情（草稿与撤回可见，逻辑删除不可见）
export function getMessage(id) {
  return request({
    url: '/edd-umr/api/mpt/message/v1/' + id,
    method: 'get'
  })
}

// 新增消息（后端落为 DRAFT）
export function addMessage(data) {
  return request({
    url: '/edd-umr/api/mpt/message/v1',
    method: 'post',
    data: data
  })
}

// 修改消息（仅 DRAFT，携带 id 与 rowVersion 乐观锁）
export function updateMessage(data) {
  return request({
    url: '/edd-umr/api/mpt/message/v1',
    method: 'put',
    data: data
  })
}

// 发布草稿（rowVersion 可选，缺省由后端使用当前版本）
export function publishMessage(id, rowVersion) {
  return request({
    url: '/edd-umr/api/mpt/message/v1/' + id + '/publish',
    method: 'post',
    params: { rowVersion: rowVersion }
  })
}

// 撤回已发布消息
export function revokeMessage(id, rowVersion) {
  return request({
    url: '/edd-umr/api/mpt/message/v1/' + id + '/revoke',
    method: 'post',
    params: { rowVersion: rowVersion }
  })
}

// 批量逻辑删除草稿（仅 DRAFT）
export function delMessage(ids) {
  return request({
    url: '/edd-umr/api/mpt/message/v1/' + ids,
    method: 'delete'
  })
}
