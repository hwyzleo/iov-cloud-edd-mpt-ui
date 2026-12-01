import request from '@/utils/request'

// 分页查询消息模板（EDD-UMR-DSN-CR-003 §5.1）
export function pageTemplate(query) {
  return request({
    url: '/edd-umr/api/mpt/template/v1/page',
    method: 'get',
    params: query
  })
}

// 查询消息模板详情
export function getTemplate(id) {
  return request({
    url: '/edd-umr/api/mpt/template/v1/' + id,
    method: 'get'
  })
}

// 新增消息模板
export function addTemplate(data) {
  return request({
    url: '/edd-umr/api/mpt/template/v1',
    method: 'post',
    data: data
  })
}

// 修改消息模板（携带 id 与 rowVersion 乐观锁）
export function updateTemplate(data) {
  return request({
    url: '/edd-umr/api/mpt/template/v1',
    method: 'put',
    data: data
  })
}

// 批量逻辑删除消息模板（ids 以逗号拼接）
export function delTemplate(ids) {
  return request({
    url: '/edd-umr/api/mpt/template/v1/' + ids,
    method: 'delete'
  })
}

// 模板测试推送（仅 accountId）
export function testPushTemplate(id, data) {
  return request({
    url: '/edd-umr/api/mpt/template/v1/' + id + '/test-push',
    method: 'post',
    data: data
  })
}
