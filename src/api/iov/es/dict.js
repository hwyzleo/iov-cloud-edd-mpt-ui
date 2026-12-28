import request from '@/utils/request'

// IOV-ES 能源服务管理端接口——接口标准字典选项（IOV-ES-DSN-CR-001 §3.2，登录态即可访问）
const BASE = '/iov-es/api/mpt/energy'

// 查询接口标准选项（管理端下拉：GB/T 20234.2、GB/T 20234.3、OTHER 等）
export function getInterfaceStandardOptions() {
  return request({
    url: BASE + '/dict/interface-standard/options',
    method: 'get'
  })
}
