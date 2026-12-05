import request from '@/utils/request'

// 分页查询消息发送记录（EDD-UMR-DSN-CR-004 §5.3）
export function pageMessageRecord(query) {
  return request({
    url: '/edd-umr/api/mpt/message-record/v1/page',
    method: 'get',
    params: query
  })
}
