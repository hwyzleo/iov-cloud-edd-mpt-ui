import request from '@/utils/request'

// 分页查询推送投递记录（EDD-UMR-DSN-CR-003 §5.1）
export function pagePushRecord(query) {
  return request({
    url: '/edd-umr/api/mpt/push-record/v1/page',
    method: 'get',
    params: query
  })
}

// 查询推送投递记录详情（按数据库 id，只读白名单字段）
export function getPushRecord(id) {
  return request({
    url: '/edd-umr/api/mpt/push-record/v1/' + id,
    method: 'get'
  })
}
