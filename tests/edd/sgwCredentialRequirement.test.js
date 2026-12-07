const test = require('node:test')
const assert = require('node:assert/strict')

const {
  ACCESS_MODES,
  CREDENTIAL_REQUIREMENTS,
  credentialRequirementLabel,
  isSignatureOnly,
  labelOf,
  normalizeCredentialRequirement
} = require('../../src/views/edd/sgw/sgw-options.js')

test('凭据要求选项与后端 CredentialRequirement 枚举一致', () => {
  assert.deepEqual(CREDENTIAL_REQUIREMENTS.map(item => item.value), [
    'TOKEN',
    'SIGNATURE',
    'TOKEN_AND_SIGNATURE'
  ])
})

test('凭据要求展示标签：未知与缺省均回落「仅令牌」', () => {
  assert.equal(credentialRequirementLabel('TOKEN'), '仅令牌')
  assert.equal(credentialRequirementLabel('SIGNATURE'), '仅 APP 签名')
  assert.equal(credentialRequirementLabel('TOKEN_AND_SIGNATURE'), '令牌 + APP 签名')
  assert.equal(credentialRequirementLabel(undefined), '仅令牌')
  assert.equal(credentialRequirementLabel('FUTURE'), 'FUTURE')
})

test('非认证访问模式不得提交签名要求', () => {
  assert.equal(normalizeCredentialRequirement('ANONYMOUS', 'SIGNATURE'), 'TOKEN')
  assert.equal(normalizeCredentialRequirement('ANONYMOUS', 'TOKEN_AND_SIGNATURE'), 'TOKEN')
})

test('未知凭据要求回落 TOKEN，已认证的合法组合原样保留', () => {
  assert.equal(normalizeCredentialRequirement('AUTHENTICATED', 'FUTURE'), 'TOKEN')
  assert.equal(normalizeCredentialRequirement('AUTHENTICATED', undefined), 'TOKEN')
  assert.equal(normalizeCredentialRequirement('AUTHENTICATED', 'SIGNATURE'), 'SIGNATURE')
  assert.equal(normalizeCredentialRequirement('AUTHENTICATED', 'TOKEN_AND_SIGNATURE'), 'TOKEN_AND_SIGNATURE')
})

test('仅签名策略不建立身份，禁止声明客户端类型/scope/权限点', () => {
  assert.equal(isSignatureOnly('AUTHENTICATED', 'SIGNATURE'), true)
  assert.equal(isSignatureOnly('AUTHENTICATED', 'TOKEN_AND_SIGNATURE'), false)
  assert.equal(isSignatureOnly('ANONYMOUS', 'SIGNATURE'), false)
})

test('访问模式文案明确区分「需要凭据」与「匿名」，避免把仅签名误认为匿名', () => {
  assert.equal(labelOf(ACCESS_MODES, 'AUTHENTICATED'), '需要凭据（令牌/签名）')
  assert.equal(labelOf(ACCESS_MODES, 'ANONYMOUS'), '匿名访问（无凭据）')
})
