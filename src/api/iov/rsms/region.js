import request from '@/utils/request'

/**
 * IOV-RSMS 自有行政区划选项 API（IOV-RSMS CR-005 / EDD-MPT CR-014）
 * GET /iov-rsms/api/mpt/rsms/v1/regions/options
 * 请求参数：
 * - level 必填：PROVINCE | CITY | COUNTY；
 * - parentCode 可选：6 位上级码（CITY 传省 6 位码，COUNTY 传市 6 位码）；
 * - keyword 可选；limit 默认 20，上限 50。
 * 响应 ApiResponse<List<RegionOption>>，元素 code 均为 6 位。
 * 失败返回业务信封 { code: '610004' }（HTTP 200，表示 EDD-DICT 不可用），
 * 关闭全局错误通知，由 RegionSelect 展示友好提示并支持手动输入 6 位码兜底。
 */
export const RSMS_REGION_BASE_URL = '/iov-rsms/api/mpt/rsms/v1'

export function listRegionOptions(query) {
  return request({
    url: '/iov-rsms/api/mpt/rsms/v1/regions/options',
    method: 'get',
    params: query,
    silent: true
  })
}
