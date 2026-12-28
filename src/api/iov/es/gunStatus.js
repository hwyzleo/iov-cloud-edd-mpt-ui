import request from '@/utils/request'

// IOV-ES 能源服务管理端接口——枪状态（IOV-ES-DSN-CR-001 §3.2，权限点 iov:es:gunStatus:*）
const BASE = '/iov-es/api/mpt/energy'

// 分页查询枪状态列表
export function listGunStatus(query) {
  return request({
    url: BASE + '/gunStatus/v1/list',
    method: 'get',
    params: query
  })
}

// 设置枪状态（iov:es:gunStatus:edit，body: { status }，写 GUN_STATUS_SET 操作日志）
export function setGunStatus(gunId, status) {
  return request({
    url: BASE + '/gunStatus/v1/' + gunId,
    method: 'put',
    data: { status: status }
  })
}
