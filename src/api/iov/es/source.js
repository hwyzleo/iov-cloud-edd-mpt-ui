import request from '@/utils/request'

// IOV-ES 能源服务管理端接口——来源登记（IOV-ES-DSN-CR-001 §3.2，权限点 iov:es:source:*）
const BASE = '/iov-es/api/mpt/energy'

// 查询来源列表
export function listSource(query) {
  return request({
    url: BASE + '/source/v1/list',
    method: 'get',
    params: query
  })
}

// 新增来源（iov:es:source:add）
export function addSource(data) {
  return request({
    url: BASE + '/source/v1',
    method: 'post',
    data: data
  })
}

// 编辑来源（iov:es:source:edit）
export function updateSource(data) {
  return request({
    url: BASE + '/source/v1',
    method: 'put',
    data: data
  })
}
