import request from '@/utils/request'

// IOV-ES 能源服务管理端接口——行政区划远程选项（IOV-ES-DSN-CR-002 §1.3，登录态、无独立权限点）
const BASE = '/iov-es/api/mpt/energy'

// 查询行政区划选项：keyword（区划代码或名称，可空=默认目录）/ limit（默认 20、上限 50）
export function listRegionOptions(query) {
  return request({
    url: BASE + '/region/v1/options',
    method: 'get',
    params: query
  })
}
