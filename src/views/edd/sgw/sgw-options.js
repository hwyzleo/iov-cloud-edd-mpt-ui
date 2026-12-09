// 服务网关管理端共用枚举与展示辅助（EDD-SGW-DSN-CR-001）

// 客户端类型与 framework-common ClientType 保持一致；
// IOV-TSP-DSN-CR-017：车辆车机类型由历史 IDCM 调整为 IVI。
export const CLIENT_TYPES = [
  { value: 'MOBILE', label: 'MOBILE' },
  { value: 'IVI', label: 'IVI' },
  { value: 'ADCM', label: 'ADCM' },
  { value: 'TBOX', label: 'TBOX' },
  { value: 'CCP', label: 'CCP' },
  { value: 'MPT', label: 'MPT' }
]

export const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS']

export const MATCH_TYPES = [
  { value: 'EXACT', label: '精确匹配' },
  { value: 'REGEX', label: '正则匹配' }
]

export const TARGET_TYPES = [
  { value: 'SERVICE', label: '服务发现' },
  { value: 'HTTP', label: 'HTTP 直连' },
  { value: 'HTTPS', label: 'HTTPS 直连' }
]

// EDD-SGW-DSN-CR-006：新增「可选认证（OPTIONAL）」——同一路由无 Bearer 走匿名语义，
// 带 Bearer 必须验签成功（失败 401 不降级），仅适用于内容型双向语义路由。
export const ACCESS_MODES = [
  { value: 'AUTHENTICATED', label: '需要凭据' },
  { value: 'ANONYMOUS', label: '匿名访问' },
  { value: 'OPTIONAL', label: '匿名或已登录（可选认证）' }
]

// 凭据要求（EDD-SGW-DSN-CR-005）：与「是否受保护」正交，仅已认证路由可要求签名
export const CREDENTIAL_REQUIREMENTS = [
  { value: 'TOKEN', label: '仅令牌' },
  { value: 'SIGNATURE', label: '仅 APP 签名' },
  { value: 'TOKEN_AND_SIGNATURE', label: '令牌 + APP 签名' }
]

export const RATE_DIMENSIONS = [
  { value: 'ROUTE', label: '按路由' },
  { value: 'CLIENT_TYPE', label: '按客户端类型' },
  { value: 'CLIENT_ID', label: '按客户端ID' },
  { value: 'AUTHENTICATED_SUBJECT', label: '按认证主体' },
  { value: 'VEHICLE_ID', label: '按车辆标识' },
  { value: 'SOURCE_IP', label: '按来源IP' }
]

export const FAILURE_MODES = [
  { value: 'FAIL_CLOSED', label: 'FAIL_CLOSED（拒绝）' },
  { value: 'FAIL_OPEN', label: 'FAIL_OPEN（放行）' }
]

export const STABLE_KEYS = [
  { value: 'VEHICLE_ID', label: '车辆标识' },
  { value: 'AUTHENTICATED_SUBJECT', label: '认证主体' },
  { value: 'DEVICE_ID', label: '设备标识' },
  { value: 'CLIENT_ID', label: '客户端ID' },
  { value: 'SOURCE_IP', label: '来源IP' }
]

export const PUBLICATION_TYPES = {
  PUBLISH: '发布',
  ROLLBACK: '回滚',
  RETRY: '重试'
}

export const PUBLICATION_STATUS = {
  VALIDATING: '校验中',
  DISPATCHING: '分发中',
  WAITING_ACK: '等待实例确认',
  SUCCEEDED: '成功',
  PARTIAL_FAILED: '部分失败',
  FAILED: '失败'
}

export const INSTANCE_STATUS = {
  PENDING: '待确认',
  SUCCEEDED: '成功',
  FAILED: '失败',
  TIMEOUT: '超时'
}

export const CONFIG_OPERATIONS = {
  PUBLISH: '发布',
  ROLLBACK: '回滚'
}

export const CHANGE_TYPES = {
  ADDED: '新增',
  MODIFIED: '修改',
  REMOVED: '删除'
}

export const OBJECT_TYPES = {
  ROUTE: '路由',
  AUTH_POLICY: '认证授权策略',
  TRAFFIC_POLICY: '流量治理策略',
  CANARY_POLICY: '灰度策略'
}

export const POLICY_TYPE_LABELS = {
  auth: '认证授权策略',
  traffic: '流量治理策略',
  canary: '灰度策略'
}

export function labelOf(options, value) {
  const item = options.find(option => option.value === value)
  return item ? item.label : value
}

export function credentialRequirementLabel(value) {
  return labelOf(CREDENTIAL_REQUIREMENTS, value || 'TOKEN')
}

/**
 * 归一化凭据要求：未知取值与「非已认证」访问模式一律回落 TOKEN。
 * 后端仍会 fail-closed 拒绝未知取值，此处只保证 UI 不提交非法组合。
 */
export function normalizeCredentialRequirement(accessMode, requirement) {
  if (accessMode !== 'AUTHENTICATED') {
    return 'TOKEN'
  }
  return CREDENTIAL_REQUIREMENTS.some(item => item.value === requirement) ? requirement : 'TOKEN'
}

/** 仅签名策略不建立用户身份，无法校验客户端类型/scope/权限点 */
export function isSignatureOnly(accessMode, requirement) {
  return accessMode === 'AUTHENTICATED' && requirement === 'SIGNATURE'
}

/** 可选认证（EDD-SGW-DSN-CR-006）：无令牌按匿名处理，带令牌必须验签成功 */
export function isOptional(accessMode) {
  return accessMode === 'OPTIONAL'
}

/**
 * 是否允许声明 scope 或权限点：仅「需要凭据」具备网关侧授权语义；
 * 匿名与可选认证的授权由下游按身份自行判定。
 */
export function allowsAuthorizationRules(accessMode) {
  return accessMode === 'AUTHENTICATED'
}

export function statusTagType(status) {
  if (status === 'SUCCEEDED') {
    return 'success'
  }
  if (status === 'PARTIAL_FAILED') {
    return 'warning'
  }
  if (status === 'FAILED') {
    return 'danger'
  }
  if (status === 'WAITING_ACK' || status === 'DISPATCHING' || status === 'VALIDATING') {
    return 'primary'
  }
  return 'info'
}

export function publicationStatusLabel(status) {
  return PUBLICATION_STATUS[status] || status
}

export function isActiveStatus(status) {
  return status === 'WAITING_ACK' || status === 'DISPATCHING' || status === 'VALIDATING'
}

export function isRetryableStatus(status) {
  return status === 'FAILED' || status === 'PARTIAL_FAILED'
}

export function safeArray(value) {
  return Array.isArray(value) ? value : []
}

export function toNumberOrNull(value) {
  if (value === '' || value === null || value === undefined) {
    return null
  }
  const number = Number(value)
  return Number.isNaN(number) ? null : number
}
