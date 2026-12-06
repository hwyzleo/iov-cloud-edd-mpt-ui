import request from '@/utils/request'

// MKT-POINTS 积分管理（MPT）
// 权限点：mkt:points:account:query/status、ledger:query、rule:query/add/edit、
//        adjust:grant/deduct、expire:run
const BASE = '/mkt-points/api/mpt/points/v1'

// ---------------- 账户查询 ----------------
export function listPointsAccounts(params) {
  return request({
    url: BASE + '/accounts/list',
    method: 'get',
    params: params
  })
}

export function getPointsAccount(userId, pointsType) {
  return request({
    url: BASE + '/accounts/' + encodeURIComponent(userId),
    method: 'get',
    params: { pointsType: pointsType }
  })
}

export function changePointsAccountStatus(userId, data) {
  return request({
    url: BASE + '/accounts/' + encodeURIComponent(userId) + '/status',
    method: 'put',
    data: data
  })
}

// ---------------- 流水查询 ----------------
export function listPointsLedgers(params) {
  return request({
    url: BASE + '/ledgers/list',
    method: 'get',
    params: params
  })
}

// ---------------- 规则管理 ----------------
export function listPointsRules(params) {
  return request({
    url: BASE + '/rules/list',
    method: 'get',
    params: params
  })
}

export function createPointsRule(data) {
  return request({
    url: BASE + '/rules',
    method: 'post',
    data: data
  })
}

export function updatePointsRule(ruleCode, data) {
  return request({
    url: BASE + '/rules/' + encodeURIComponent(ruleCode),
    method: 'put',
    data: data
  })
}

export function changePointsRuleStatus(ruleCode, data) {
  return request({
    url: BASE + '/rules/' + encodeURIComponent(ruleCode) + '/status',
    method: 'put',
    data: data
  })
}

// ---------------- 人工调整 ----------------
export function grantPoints(data) {
  return request({
    url: BASE + '/adjustments/grant',
    method: 'post',
    data: data
  })
}

export function deductPoints(data) {
  return request({
    url: BASE + '/adjustments/deduct',
    method: 'post',
    data: data
  })
}

export function listPointsAdjustments(params) {
  return request({
    url: BASE + '/adjustments/list',
    method: 'get',
    params: params
  })
}

// ---------------- 到期清算 ----------------
export function runPointsExpiration(data) {
  return request({
    url: BASE + '/expirations/run',
    method: 'post',
    data: data
  })
}

export function listPointsExpirations(params) {
  return request({
    url: BASE + '/expirations/list',
    method: 'get',
    params: params
  })
}
