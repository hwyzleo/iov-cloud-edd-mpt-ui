// 可选认证（OPTIONAL）访问模式契约（EDD-SGW-DSN-CR-006 / EDD-SGW-REQ-CR-006）
const test = require('node:test')
const assert = require('node:assert/strict')

const {
  ACCESS_MODES,
  allowsAuthorizationRules,
  isOptional,
  isSignatureOnly,
  labelOf,
  normalizeCredentialRequirement
} = require('../../src/views/edd/sgw/sgw-options.js')

test('访问模式选项与后端 AccessMode 枚举一致（含 OPTIONAL）', () => {
  assert.deepEqual(ACCESS_MODES.map(item => item.value), [
    'AUTHENTICATED',
    'ANONYMOUS',
    'OPTIONAL'
  ])
})

test('可选认证文案明确「匿名或已登录」，避免被误认为匿名', () => {
  assert.equal(labelOf(ACCESS_MODES, 'OPTIONAL'), '匿名或已登录（可选认证）')
  assert.equal(labelOf(ACCESS_MODES, 'ANONYMOUS'), '匿名访问')
  assert.equal(labelOf(ACCESS_MODES, 'AUTHENTICATED'), '需要凭据')
})

test('可选认证判定仅匹配 OPTIONAL', () => {
  assert.equal(isOptional('OPTIONAL'), true)
  assert.equal(isOptional('ANONYMOUS'), false)
  assert.equal(isOptional('AUTHENTICATED'), false)
  assert.equal(isOptional(undefined), false)
})

test('仅「需要凭据」允许声明 scope 或权限点', () => {
  assert.equal(allowsAuthorizationRules('AUTHENTICATED'), true)
  assert.equal(allowsAuthorizationRules('ANONYMOUS'), false)
  assert.equal(allowsAuthorizationRules('OPTIONAL'), false)
})

test('可选认证不得提交签名凭据维度，回落 TOKEN', () => {
  assert.equal(normalizeCredentialRequirement('OPTIONAL', 'SIGNATURE'), 'TOKEN')
  assert.equal(normalizeCredentialRequirement('OPTIONAL', 'TOKEN_AND_SIGNATURE'), 'TOKEN')
  assert.equal(normalizeCredentialRequirement('OPTIONAL', 'TOKEN'), 'TOKEN')
  assert.equal(normalizeCredentialRequirement('OPTIONAL', 'FUTURE'), 'TOKEN')
})

test('仅签名联动不适用于可选认证', () => {
  assert.equal(isSignatureOnly('OPTIONAL', 'SIGNATURE'), false)
})
