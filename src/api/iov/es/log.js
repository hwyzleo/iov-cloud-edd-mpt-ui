import request from '@/utils/request'

// IOV-ES 能源服务管理端接口——操作记录（IOV-ES-DSN-CR-001 §3.2，权限点 iov:es:log:query）
const BASE = '/iov-es/api/mpt/energy'

// 分页查询操作记录：objectType/objectId/operatorId/时间范围/pageNum/pageSize
export function listLog(query) {
  return request({
    url: BASE + '/log/v1/list',
    method: 'get',
    params: query
  })
}
