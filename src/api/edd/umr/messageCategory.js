import request from '@/utils/request'

// 分页查询消息分类（EDD-UMR-DSN-CR-004 §5.3）
export function pageMessageCategory(query) {
  return request({
    url: '/edd-umr/api/mpt/message-category/v1/page',
    method: 'get',
    params: query
  })
}

// 查询消息分类详情
export function getMessageCategory(id) {
  return request({
    url: '/edd-umr/api/mpt/message-category/v1/' + id,
    method: 'get'
  })
}

// 新增消息分类
export function addMessageCategory(data) {
  return request({
    url: '/edd-umr/api/mpt/message-category/v1',
    method: 'post',
    data: data
  })
}

// 修改消息分类（携带 id 与 rowVersion 乐观锁，code 不可改）
export function updateMessageCategory(data) {
  return request({
    url: '/edd-umr/api/mpt/message-category/v1',
    method: 'put',
    data: data
  })
}

// 批量逻辑删除消息分类（被消息引用时后端拒绝）
export function delMessageCategory(ids) {
  return request({
    url: '/edd-umr/api/mpt/message-category/v1/' + ids,
    method: 'delete'
  })
}
