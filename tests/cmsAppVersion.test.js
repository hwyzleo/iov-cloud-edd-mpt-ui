const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

const {
  APP_VERSION_PERMISSIONS,
  APP_VERSION_ERROR_CODES,
  DEFAULT_PLATFORMS,
  DEFAULT_CHANNELS,
  DEFAULT_UPDATE_TYPES,
  DEFAULT_STATUSES,
  ACTION_LABELS,
  OBJECT_TYPE_LABELS,
  STATUS_LABELS,
  UPDATE_TYPE_LABELS,
  LOG_STATUS_LABELS,
  normalizeAppVersionMetadata,
  platformLabel,
  channelLabel,
  channelsOfPlatform,
  updateTypeLabel,
  updateTypeTagType,
  statusLabel,
  statusTagType,
  actionLabel,
  actionTagType,
  objectTypeLabel,
  logStatusLabel,
  formatLogStatusTransition,
  codePointLength,
  utf8ByteLength,
  validateVersionName,
  parseVersionName,
  compareVersionNames,
  validateBuildNumber,
  validateReleaseNotesText,
  validateReleaseNotesMap,
  mergeReleaseNotes,
  validateStoreUrl,
  validateExt,
  validateVersionForm,
  buildVersionCreatePayload,
  buildVersionEditPayload,
  buildVersionListParams,
  validateVersionListQuery,
  buildOperationLogParams,
  normalizePolicy,
  validatePolicyForm,
  buildPolicyPayload,
  resolveRowActions,
  confirmChannelDisabledReason,
  publishDisabledReason,
  disableDisabledReason,
  extractAppVersionErrorCode,
  resolveAppVersionError,
  sanitizeAppVersionErrorText,
  isAppVersionErrorCode,
  formatSnapshotJson,
  snapshotSummary,
  formatAppVersionTime
} = require('../src/utils/cms/appVersion')

const ROOT = path.join(__dirname, '..')
const read = relative => fs.readFileSync(path.join(ROOT, relative), 'utf8')
const repeat = (char, count) => new Array(count + 1).join(char)

function axiosError(status, data, message) {
  const error = new Error(message || ('Request failed with status code ' + status))
  error.response = { status: status, data: data }
  return error
}

const METADATA = normalizeAppVersionMetadata({
  platforms: ['IOS'],
  channels: [{ platform: 'IOS', code: 'APP_STORE', label: 'App Store' }],
  updateTypes: ['OPTIONAL', 'FORCE'],
  statuses: ['DRAFT', 'PUBLISHED', 'DISABLED'],
  storeUrlAllowedHosts: ['apps.apple.com', 'itunes.apple.com'],
  limits: { releaseNotesMaxLength: 2000, buildNumberMaxLength: 64, extMaxBytes: 4096 }
})

test('API 模块：网关前缀、11 个端点、方法、路径编码与 silent 配置', () => {
  const api = read('src/api/cms/appVersion.js')
  assert.match(api, /const BASE = '\/mkt-cms\/api\/mpt\/app-version\/v1'/)
  const methods = [
    'getAppVersionMetadata',
    'listAppVersions',
    'getAppVersion',
    'addAppVersion',
    'editAppVersion',
    'confirmAppVersionChannel',
    'publishAppVersion',
    'disableAppVersion',
    'getAppVersionPolicy',
    'saveAppVersionPolicy',
    'listAppVersionLogs'
  ]
  methods.forEach(name => {
    assert.match(api, new RegExp('export function ' + name + '\\('), '缺少 API 方法 ' + name)
  })
  assert.match(api, /url: BASE \+ '\/app-version-metadata',\s*method: 'get'/)
  assert.match(api, /url: BASE \+ '\/app-versions',\s*method: 'get',\s*params: params/)
  assert.match(api, /url: BASE \+ '\/app-versions\/' \+ encodeURIComponent\(versionId\),\s*method: 'get'/)
  assert.match(api, /url: BASE \+ '\/app-versions',\s*method: 'post',\s*data: data/)
  assert.match(api, /url: BASE \+ '\/app-versions\/' \+ encodeURIComponent\(versionId\),\s*method: 'put',\s*data: data/)
  assert.match(api, /\/action\/confirm-channel',\s*method: 'post',\s*data: data/)
  assert.match(api, /\/action\/publish',\s*method: 'post',\s*data: data/)
  assert.match(api, /\/action\/disable',\s*method: 'post',\s*data: data/)
  assert.match(api, /url: BASE \+ '\/policies\/' \+ encodeURIComponent\(platform\) \+ '\/' \+ encodeURIComponent\(channel\),\s*method: 'get'/)
  assert.match(api, /url: BASE \+ '\/policies\/' \+ encodeURIComponent\(platform\) \+ '\/' \+ encodeURIComponent\(channel\),\s*method: 'put',\s*data: data/)
  assert.match(api, /url: BASE \+ '\/operation-logs',\s*method: 'get',\s*params: params/)
  const silentCount = (api.match(/silent: true/g) || []).length
  assert.equal(silentCount, 11)
  assert.equal(api.includes('delete'), false)
  assert.equal(api.includes('/api/mobile'), false)
})

test('权限码：7 个权限点与页面/组件 v-hasPermi 指令一致，根节点 list 权限', () => {
  assert.deepEqual(APP_VERSION_PERMISSIONS, {
    list: 'mkt:cms:appVersion:list',
    query: 'mkt:cms:appVersion:query',
    add: 'mkt:cms:appVersion:add',
    edit: 'mkt:cms:appVersion:edit',
    publish: 'mkt:cms:appVersion:publish',
    disable: 'mkt:cms:appVersion:disable',
    history: 'mkt:cms:appVersion:history'
  })
  const indexSource = read('src/views/cms/appVersion/index.vue')
  const componentsDir = path.join(ROOT, 'src/views/cms/appVersion/components')
  const componentSources = fs.readdirSync(componentsDir).map(name => fs.readFileSync(path.join(componentsDir, name), 'utf8'))
  const allSources = [indexSource].concat(componentSources).join('\n')
  Object.keys(APP_VERSION_PERMISSIONS).forEach(key => {
    const code = APP_VERSION_PERMISSIONS[key]
    assert.equal(allSources.includes("v-hasPermi=\"['" + code + "'"), true, '缺少权限指令 ' + code)
  })
  assert.match(indexSource, /class="app-container app-version-page"[\s\S]*?v-hasPermi="\['mkt:cms:appVersion:list'\]"|v-hasPermi="\['mkt:cms:appVersion:list'\]"[^>]*class="app-container app-version-page"/)
  assert.equal(/mkt:cms:(service|explore|agreement|activity):/.test(allSources), false)
  assert.equal(/10503[1-5]/.test(allSources), false, '页面与组件不直接展示原始错误码')
})

test('页面文案：确认渠道/发布/停用/策略关键提示完整', () => {
  const indexSource = read('src/views/cms/appVersion/index.vue')
  const confirmSource = read('src/views/cms/appVersion/components/ConfirmChannelDialog.vue')
  const publishSource = read('src/views/cms/appVersion/components/PublishDialog.vue')
  const disableSource = read('src/views/cms/appVersion/components/DisableDialog.vue')
  const policySource = read('src/views/cms/appVersion/components/PolicyPanel.vue')
  const formSource = read('src/views/cms/appVersion/components/VersionFormDialog.vue')
  const logSource = read('src/views/cms/appVersion/components/OperationLogPanel.vue')
  assert.match(confirmSource, /确认该版本已在应用商店可下载/)
  assert.match(publishSource, /强制更新版本发布前需先确认渠道可下载/)
  assert.match(publishSource, /已启用强制策略/)
  assert.match(disableSource, /停用后客户端不再获取该版本更新/)
  assert.match(disableSource, /已安装 App 不会自动降级/)
  assert.match(policySource, /最高已发布版本号不低于最低支持版本/)
  assert.match(policySource, /已安装 App 不会自动降级/)
  assert.match(policySource, /不会代替应用商店上架或用户安装/)
  assert.match(formSource, /仅展示\/记录，不参与版本比较/)
  assert.match(formSource, /平台\/渠道\/版本号创建后不可修改/)
  assert.match(formSource, /ext.*原样透传/)
  assert.match(logSource, /查看快照/)
  assert.match(logSource, /操作时间/)
  assert.match(indexSource, /版本列表/)
  assert.match(indexSource, /更新策略/)
  assert.match(indexSource, /操作记录/)
})

test('metadata 归一：缺省回退与后端下发优先', () => {
  const fallback = normalizeAppVersionMetadata(null)
  assert.equal(fallback.metadataLoaded, false)
  assert.deepEqual(fallback.platforms, DEFAULT_PLATFORMS)
  assert.deepEqual(fallback.channels, DEFAULT_CHANNELS)
  assert.deepEqual(fallback.updateTypes, DEFAULT_UPDATE_TYPES)
  assert.deepEqual(fallback.statuses, DEFAULT_STATUSES)
  assert.deepEqual(fallback.releaseNotesLocales, ['zh-CN'])
  assert.deepEqual(fallback.storeUrlAllowedHosts, ['apps.apple.com', 'itunes.apple.com'])
  assert.equal(fallback.limits.releaseNotesMaxLength, 2000)
  assert.equal(fallback.limits.buildNumberMaxLength, 64)
  assert.equal(fallback.limits.extMaxBytes, 4096)
  assert.equal(fallback.platformOptions[0].label, 'iOS')
  assert.equal(fallback.channelsByPlatform.IOS[0].code, 'APP_STORE')

  const custom = normalizeAppVersionMetadata({
    platforms: ['IOS', 'ANDROID'],
    channels: [
      { platform: 'IOS', code: 'APP_STORE', label: 'Apple Store' },
      { platform: 'ANDROID', code: 'GOOGLE_PLAY', label: 'Google Play' }
    ],
    updateTypes: ['OPTIONAL'],
    statuses: ['DRAFT', 'PUBLISHED'],
    storeUrlAllowedHosts: ['stores.example.com'],
    limits: { releaseNotesMaxLength: 100, buildNumberMaxLength: 20, extMaxBytes: 512 }
  })
  assert.equal(custom.metadataLoaded, true)
  assert.deepEqual(custom.platforms, ['IOS', 'ANDROID'])
  assert.deepEqual(custom.channelsByPlatform.ANDROID.map(item => item.code), ['GOOGLE_PLAY'])
  assert.deepEqual(custom.updateTypes, ['OPTIONAL'])
  assert.deepEqual(custom.statuses, ['DRAFT', 'PUBLISHED'])
  assert.deepEqual(custom.storeUrlAllowedHosts, ['stores.example.com'])
  assert.equal(custom.limits.extMaxBytes, 512)
  assert.equal(platformLabel('IOS', custom), 'iOS')
  assert.equal(platformLabel('ANDROID', custom), 'ANDROID')
  assert.equal(channelLabel('APP_STORE', 'IOS', custom), 'Apple Store')
  assert.equal(channelLabel('UNKNOWN', 'IOS', custom), 'UNKNOWN')
  assert.deepEqual(channelsOfPlatform(custom, 'ANDROID').map(item => item.code), ['GOOGLE_PLAY'])
  assert.deepEqual(channelsOfPlatform(custom, 'OTHER'), [])
})

test('枚举标签与 tag 映射：未知值安全回退', () => {
  assert.equal(updateTypeLabel('OPTIONAL'), '可选更新')
  assert.equal(updateTypeLabel('FORCE'), '强制更新')
  assert.equal(updateTypeLabel(null), '-')
  assert.equal(updateTypeTagType('FORCE'), 'danger')
  assert.equal(updateTypeTagType('UNKNOWN'), 'info')
  assert.equal(statusLabel('DRAFT'), '草稿')
  assert.equal(statusLabel('PUBLISHED'), '已发布')
  assert.equal(statusLabel('DISABLED'), '已停用')
  assert.equal(statusTagType('PUBLISHED'), 'success')
  assert.equal(actionLabel('CONFIRM_CHANNEL'), '确认渠道')
  assert.equal(actionLabel('POLICY_UPDATE'), '策略更新')
  assert.equal(actionLabel(undefined), '-')
  assert.equal(actionTagType('DISABLE'), 'danger')
  assert.equal(objectTypeLabel('APP_VERSION'), '版本')
  assert.equal(objectTypeLabel('POLICY'), '策略')
  assert.equal(logStatusLabel('ABSENT'), '未配置')
  assert.equal(logStatusLabel('ENABLED'), '已启用')
  assert.equal(logStatusLabel(null), '—')
  assert.equal(formatLogStatusTransition('DRAFT', 'PUBLISHED'), '草稿 → 已发布')
  assert.equal(formatLogStatusTransition('ABSENT', 'ENABLED'), '未配置 → 已启用')
  assert.deepEqual(ACTION_LABELS, {
    CREATE: '创建',
    EDIT: '编辑',
    CONFIRM_CHANNEL: '确认渠道',
    PUBLISH: '发布',
    DISABLE: '停用',
    POLICY_UPDATE: '策略更新'
  })
  assert.deepEqual(OBJECT_TYPE_LABELS, { APP_VERSION: '版本', POLICY: '策略' })
  assert.deepEqual(STATUS_LABELS, { DRAFT: '草稿', PUBLISHED: '已发布', DISABLED: '已停用' })
  assert.deepEqual(UPDATE_TYPE_LABELS, { OPTIONAL: '可选更新', FORCE: '强制更新' })
  assert.equal(LOG_STATUS_LABELS.UNKNOWN, undefined)
})

test('版本号校验与比较：三段数字/无前导零/长度/数值比较，不静默纠正', () => {
  assert.equal(validateVersionName('1.2.3', METADATA).valid, true)
  assert.equal(validateVersionName(' 0.0.0 ', METADATA).valid, true)
  assert.equal(validateVersionName(' 1.2.3 ', METADATA).value, '1.2.3')
  assert.equal(validateVersionName('1.2.3.4', METADATA).valid, false)
  assert.equal(validateVersionName('01.2.3', METADATA).valid, false)
  assert.equal(validateVersionName('1.02.3', METADATA).valid, false)
  assert.equal(validateVersionName('1.2', METADATA).valid, false)
  assert.equal(validateVersionName('1.2.-', METADATA).valid, false)
  assert.equal(validateVersionName('1.2.a', METADATA).valid, false)
  assert.equal(validateVersionName('1.2.1000000', METADATA).valid, false)
  assert.equal(validateVersionName('', METADATA).valid, false)
  assert.equal(validateVersionName('1.2.3' + repeat('0', 40), METADATA).valid, false)
  assert.equal(validateVersionName('1.2').value, '1.2')
  assert.deepEqual(parseVersionName('1.10.2', METADATA), [1, 10, 2])
  assert.equal(parseVersionName('1.2', METADATA), null)
  assert.equal(compareVersionNames('1.10.0', '1.9.0', METADATA), 1)
  assert.equal(compareVersionNames('1.9.0', '1.10.0', METADATA), -1)
  assert.equal(compareVersionNames('1.2.3', '1.2.3', METADATA), 0)
  assert.equal(compareVersionNames('1.2', '1.2.3', METADATA), null)
  assert.equal(codePointLength('中文ab'), 4)
})

test('构建号校验：必填/长度/允许字符，trim 后提交', () => {
  assert.equal(validateBuildNumber(' 120 ', METADATA).valid, true)
  assert.equal(validateBuildNumber(' 120 ', METADATA).value, '120')
  assert.equal(validateBuildNumber('2026.12.30_beta-1', METADATA).valid, true)
  assert.equal(validateBuildNumber('', METADATA).valid, false)
  assert.equal(validateBuildNumber('   ', METADATA).valid, false)
  assert.equal(validateBuildNumber('bad space', METADATA).valid, false)
  assert.equal(validateBuildNumber('bad/slash', METADATA).valid, false)
  assert.equal(validateBuildNumber(repeat('a', 65), METADATA).valid, false)
  assert.equal(validateBuildNumber(repeat('a', 64), METADATA).valid, true)
})

test('更新说明校验与 payload 合并：zh-CN 必填、1~2000、保留其他语言键', () => {
  assert.equal(validateReleaseNotesText('修复已知问题', METADATA).valid, true)
  assert.equal(validateReleaseNotesText('   ', METADATA).valid, false)
  assert.equal(validateReleaseNotesText(repeat('中', 2000), METADATA).valid, true)
  assert.equal(validateReleaseNotesText(repeat('中', 2001), METADATA).valid, false)
  assert.equal(validateReleaseNotesMap({ 'zh-CN': '中文', en: 'English' }, METADATA).valid, true)
  assert.equal(validateReleaseNotesMap({ en: 'English' }, METADATA).valid, false)
  assert.equal(validateReleaseNotesMap([], METADATA).valid, false)
  const tooManyLocales = { 'zh-CN': '中文' }
  for (let index = 0; index < 10; index += 1) {
    tooManyLocales['lang-' + index] = 'text'
  }
  assert.equal(validateReleaseNotesMap(tooManyLocales, METADATA).valid, false)
  assert.match(validateReleaseNotesMap(tooManyLocales, METADATA).message, /最多包含/)
  const merged = mergeReleaseNotes({ 'zh-CN': '旧中文', en: 'Old', 'zh-Hant': '繁體' }, ' 新中文 ')
  assert.deepEqual(merged, { en: 'Old', 'zh-Hant': '繁體', 'zh-CN': '新中文' })
  const created = buildVersionCreatePayload({
    platform: ' IOS ',
    channel: ' APP_STORE ',
    versionName: ' 1.2.3 ',
    buildNumber: ' 120 ',
    updateType: 'FORCE',
    releaseNotesText: ' 修复已知问题 ',
    storeUrl: ' https://apps.apple.com/app/id123 '
  })
  assert.deepEqual(created, {
    platform: 'IOS',
    channel: 'APP_STORE',
    versionName: '1.2.3',
    buildNumber: '120',
    updateType: 'FORCE',
    releaseNotes: { 'zh-CN': '修复已知问题' },
    storeUrl: 'https://apps.apple.com/app/id123'
  })
})

test('商店地址校验：HTTPS/白名单/禁止凭据/长度，ext 对象与大小校验', () => {
  assert.equal(validateStoreUrl('https://apps.apple.com/app/id123', METADATA).valid, true)
  assert.equal(validateStoreUrl('https://itunes.apple.com/cn/app/id1', METADATA).valid, true)
  assert.equal(validateStoreUrl('http://apps.apple.com/app/id123', METADATA).valid, false)
  assert.equal(validateStoreUrl('https://user:pass@apps.apple.com/app/id123', METADATA).valid, false)
  assert.equal(validateStoreUrl('https://evil.example.com/app', METADATA).valid, false)
  assert.equal(validateStoreUrl('apps.apple.com/app', METADATA).valid, false)
  assert.equal(validateStoreUrl('https://apps.apple.com/app id', METADATA).valid, false)
  assert.equal(validateStoreUrl('', METADATA).valid, false)
  assert.equal(validateStoreUrl('https://apps.apple.com/' + repeat('a', 1100), METADATA).valid, false)
  const custom = normalizeAppVersionMetadata({ storeUrlAllowedHosts: ['stores.example.com'] })
  assert.equal(validateStoreUrl('https://stores.example.com/app', custom).valid, true)
  assert.equal(validateStoreUrl('https://apps.apple.com/app', custom).valid, false)
  assert.equal(validateExt({}, METADATA).valid, true)
  assert.equal(validateExt(null, METADATA).valid, true)
  assert.equal(validateExt([], METADATA).valid, false)
  assert.equal(validateExt('bad', METADATA).valid, false)
  assert.equal(validateExt({ note: repeat('中', 1400) }, METADATA).valid, false)
  assert.equal(validateExt({ note: repeat('中', 1300) }, METADATA).valid, true)
  assert.equal(utf8ByteLength('a中'), 4)
})

test('版本表单校验与新增/编辑 payload：lockVersion、多语言合并、ext 透传、不可变字段不提交', () => {
  const createForm = {
    platform: 'IOS',
    channel: 'APP_STORE',
    versionName: '1.2.3',
    buildNumber: '120',
    updateType: 'OPTIONAL',
    releaseNotesText: '修复已知问题',
    storeUrl: 'https://apps.apple.com/app/id123'
  }
  assert.equal(validateVersionForm(createForm, { mode: 'create', metadata: METADATA }).valid, true)
  const invalidCreate = validateVersionForm({
    platform: 'ANDROID',
    channel: 'APP_STORE',
    versionName: '01.2.3',
    buildNumber: '',
    updateType: 'BAD',
    releaseNotesText: '',
    storeUrl: 'http://apps.apple.com/app'
  }, { mode: 'create', metadata: METADATA })
  assert.equal(invalidCreate.valid, false)
  assert.ok(invalidCreate.errors.platform)
  assert.ok(invalidCreate.errors.versionName)
  assert.ok(invalidCreate.errors.buildNumber)
  assert.ok(invalidCreate.errors.updateType)
  assert.ok(invalidCreate.errors.releaseNotesText)
  assert.ok(invalidCreate.errors.storeUrl)

  const original = {
    versionId: 'av_1',
    platform: 'IOS',
    channel: 'APP_STORE',
    versionName: '1.2.3',
    buildNumber: '120',
    updateType: 'OPTIONAL',
    releaseNotes: { 'zh-CN': '旧中文', en: 'Old' },
    storeUrl: 'https://apps.apple.com/app/id123',
    ext: { campaign: 'x' },
    lockVersion: 5
  }
  const editForm = {
    platform: 'IOS',
    channel: 'APP_STORE',
    versionName: '1.2.3',
    buildNumber: '121',
    updateType: 'FORCE',
    releaseNotesText: '新中文',
    storeUrl: 'https://apps.apple.com/app/id123'
  }
  assert.equal(validateVersionForm(editForm, { mode: 'edit', metadata: METADATA, original }).valid, true)
  const noLockOriginal = { ...original, lockVersion: undefined }
  const missingLock = validateVersionForm(editForm, { mode: 'edit', metadata: METADATA, original: noLockOriginal })
  assert.equal(missingLock.valid, false)
  assert.ok(missingLock.errors.lockVersion)
  const editPayload = buildVersionEditPayload(editForm, original)
  assert.deepEqual(editPayload, {
    lockVersion: 5,
    buildNumber: '121',
    updateType: 'FORCE',
    releaseNotes: { en: 'Old', 'zh-CN': '新中文' },
    storeUrl: 'https://apps.apple.com/app/id123',
    ext: { campaign: 'x' }
  })
  assert.equal(Object.prototype.hasOwnProperty.call(editPayload, 'platform'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(editPayload, 'channel'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(editPayload, 'versionName'), false)
})

test('策略归一/校验/payload：无记录默认空策略、启用必须最低版本、携带 lockVersion', () => {
  const empty = normalizePolicy(null, 'IOS', 'APP_STORE')
  assert.deepEqual(empty, {
    platform: 'IOS',
    channel: 'APP_STORE',
    policyId: null,
    minSupportedVersion: null,
    enabled: false,
    lockVersion: 0,
    exists: false
  })
  const loaded = normalizePolicy({
    policyId: 'ap_1', platform: 'IOS', channel: 'APP_STORE',
    minSupportedVersion: '1.2.0', enabled: true, lockVersion: 2
  }, 'IOS', 'APP_STORE')
  assert.equal(loaded.exists, true)
  assert.equal(loaded.lockVersion, 2)
  assert.equal(validatePolicyForm({ minSupportedVersion: '1.2.0', enabled: true }, METADATA).valid, true)
  assert.equal(validatePolicyForm({ minSupportedVersion: '', enabled: true }, METADATA).valid, false)
  assert.equal(validatePolicyForm({ minSupportedVersion: '1.2', enabled: true }, METADATA).valid, false)
  assert.equal(validatePolicyForm({ minSupportedVersion: '', enabled: false }, METADATA).valid, true)
  assert.equal(validatePolicyForm({ minSupportedVersion: '1.2.0', enabled: false }, METADATA).valid, true)
  assert.deepEqual(buildPolicyPayload({ minSupportedVersion: ' 1.2.0 ', enabled: true, lockVersion: 3 }), {
    minSupportedVersion: '1.2.0', enabled: true, lockVersion: 3
  })
  assert.deepEqual(buildPolicyPayload({ minSupportedVersion: '  ', enabled: false, lockVersion: 0 }), {
    minSupportedVersion: null, enabled: false, lockVersion: 0
  })
})

test('错误码映射 105031~105035：可读文案、无原始码/traceId/堆栈、动作提示', () => {
  assert.deepEqual(Object.keys(APP_VERSION_ERROR_CODES).map(Number).sort((a, b) => a - b), [105031, 105032, 105033, 105034, 105035])
  const cases = [
    [105031, 400, /参数校验失败/],
    [105032, 404, /版本不存在/],
    [105033, 409, /渠道未确认或强制策略前提不满足/],
    [105034, 409, /数据已变更/],
    [105035, 409, /状态或版本号冲突/]
  ]
  cases.forEach(([code, status, pattern]) => {
    const error = axiosError(status, {
      code: String(code),
      message: '后端原始消息 错误码 ' + code + ' traceId=abc123\n    at Foo.bar(Foo.java:10)',
      traceId: 'trace-xyz',
      stack: 'java.lang.RuntimeException\n at Foo.bar(Foo.java:10)'
    })
    assert.equal(extractAppVersionErrorCode(error), code)
    assert.equal(isAppVersionErrorCode(error, code), true)
    const resolved = resolveAppVersionError(error)
    assert.equal(resolved.code, code)
    assert.match(resolved.title, pattern)
    assert.match(resolved.displayText, pattern)
    assert.equal(resolved.displayText.includes(String(code)), false)
    assert.equal(resolved.displayText.includes('traceId'), false)
    assert.equal(resolved.displayText.includes('trace-xyz'), false)
    assert.equal(resolved.displayText.includes('at Foo.bar'), false)
  })
  const conflict = resolveAppVersionError(axiosError(409, { code: 105034, message: 'lockVersion 冲突' }))
  assert.equal(conflict.shouldKeepForm, true)
  assert.equal(conflict.shouldRefreshList, true)
  assert.match(conflict.displayText, /刷新后重试/)
  assert.equal(conflict.displayText.includes('105034'), false)
  const notFound = resolveAppVersionError(axiosError(404, { code: 105032 }))
  assert.equal(notFound.shouldCloseDialog, true)
  assert.equal(notFound.shouldRefreshList, true)
  const unconfirmed = resolveAppVersionError(axiosError(409, {
    code: 105033,
    message: '最高已发布版本未确认渠道'
  }))
  assert.match(unconfirmed.displayText, /最高已发布版本未确认渠道/)
  assert.match(unconfirmed.displayText, /先确认/)
  assert.equal(unconfirmed.displayText.includes('105033'), false)
  const fallback = resolveAppVersionError(new Error('Network Error'), '网络异常')
  assert.equal(fallback.code, null)
  assert.equal(fallback.message, '网络异常')
  assert.equal(fallback.displayText.includes('10503'), false)
  const unknownCode = resolveAppVersionError(axiosError(403, { code: 802003, message: '无权限 802003 traceId=zzz' }))
  assert.equal(unknownCode.code, null)
  assert.equal(unknownCode.message, '操作失败，请稍后重试')
  assert.equal(unknownCode.displayText.includes('802003'), false)
  assert.equal(unknownCode.displayText.includes('traceId'), false)
  assert.equal(sanitizeAppVersionErrorText('a\n at X.y(X.java:1)\n b traceId=z 105031').includes('at X.y'), false)
})

test('行按钮可用性矩阵：状态/更新类型/渠道确认/策略提示与禁用原因', () => {
  assert.deepEqual(resolveRowActions({ status: 'DRAFT', updateType: 'OPTIONAL', channelConfirmed: false }), {
    view: true,
    edit: true,
    confirmChannel: true,
    publish: true,
    disable: false,
    history: true,
    publishPolicyWarning: ''
  })
  assert.equal(resolveRowActions({ status: 'DRAFT', updateType: 'FORCE', channelConfirmed: false }).publish, false)
  assert.equal(resolveRowActions({ status: 'DRAFT', updateType: 'FORCE', channelConfirmed: true }).publish, true)
  assert.equal(resolveRowActions({ status: 'DISABLED', updateType: 'OPTIONAL', channelConfirmed: false }).publish, true)
  assert.equal(resolveRowActions({ status: 'PUBLISHED', updateType: 'OPTIONAL', channelConfirmed: true }).publish, false)
  assert.equal(resolveRowActions({ status: 'PUBLISHED', updateType: 'OPTIONAL', channelConfirmed: true }).disable, true)
  assert.equal(resolveRowActions({ status: 'DRAFT', channelConfirmed: true }).confirmChannel, false)
  const withPolicy = resolveRowActions({ status: 'DRAFT', updateType: 'OPTIONAL', channelConfirmed: false }, { policyActive: true })
  assert.equal(withPolicy.publish, true)
  assert.match(withPolicy.publishPolicyWarning, /已启用强制策略/)
  assert.equal(resolveRowActions({ status: 'DRAFT', updateType: 'FORCE', channelConfirmed: false }, { policyActive: true }).publish, false)
  assert.equal(publishDisabledReason({ status: 'PUBLISHED', updateType: 'OPTIONAL', channelConfirmed: true }), '已发布版本无需重复发布')
  assert.equal(publishDisabledReason({ status: 'DRAFT', updateType: 'FORCE', channelConfirmed: false }), '强制更新版本发布前需先确认渠道可下载')
  assert.equal(publishDisabledReason({ status: 'DRAFT', updateType: 'OPTIONAL', channelConfirmed: false }), '')
  assert.equal(confirmChannelDisabledReason({ channelConfirmed: true, channelConfirmedBy: 'ops', channelConfirmedAt: '2026-12-30T00:00:00Z' }).includes('渠道已确认'), true)
  assert.equal(confirmChannelDisabledReason({ channelConfirmed: false }), '')
  assert.equal(disableDisabledReason({ status: 'DRAFT' }), '仅已发布版本可停用')
  assert.equal(disableDisabledReason({ status: 'PUBLISHED' }), '')
})

test('列表与操作记录查询参数：分页归一、空筛选省略、时间范围 ISO/非法返回 null', () => {
  assert.deepEqual(buildVersionListParams({
    platform: ' IOS ',
    channel: 'APP_STORE',
    status: '',
    keyword: ' 1.2 ',
    pageNum: 2,
    pageSize: 20
  }), {
    pageNum: 2,
    pageSize: 20,
    platform: 'IOS',
    channel: 'APP_STORE',
    keyword: '1.2'
  })
  assert.deepEqual(buildVersionListParams({ pageNum: 0, pageSize: 1000 }), { pageNum: 1, pageSize: 100 })
  assert.deepEqual(buildVersionListParams({ pageNum: 'bad', pageSize: 'bad' }), { pageNum: 1, pageSize: 10 })
  assert.equal(validateVersionListQuery({ keyword: repeat('a', 64) }).valid, true)
  assert.equal(validateVersionListQuery({ keyword: repeat('a', 65) }).valid, false)
  assert.deepEqual(buildOperationLogParams({
    objectType: ' APP_VERSION ',
    objectId: ' av_1 ',
    action: 'PUBLISH',
    operator: ' ops ',
    pageNum: 1,
    pageSize: 10
  }, ['2026-12-30T00:00:00Z', '2026-12-30T23:59:59Z']), {
    pageNum: 1,
    pageSize: 10,
    objectType: 'APP_VERSION',
    objectId: 'av_1',
    action: 'PUBLISH',
    operator: 'ops',
    startTime: '2026-12-30T00:00:00.000Z',
    endTime: '2026-12-30T23:59:59.000Z'
  })
  assert.deepEqual(buildOperationLogParams({}, []), { pageNum: 1, pageSize: 10 })
  assert.equal(buildOperationLogParams({}, ['bad-date', '2026-12-30T00:00:00Z']), null)
  assert.equal(buildOperationLogParams({}, ['2026-12-30T23:00:00Z', '2026-12-30T00:00:00Z']), null)
  assert.equal(buildOperationLogParams({}, 'bad'), null)
  const wall = buildOperationLogParams({}, ['2026-12-30 10:00:00', '2026-12-30 11:00:00'])
  assert.equal(wall.startTime.endsWith('Z'), true)
  assert.equal(new Date(wall.endTime).getTime() - new Date(wall.startTime).getTime(), 3600000)
})

test('操作记录快照格式化/摘要与时间展示：只读 JSON、空快照、门户时区', () => {
  assert.equal(formatSnapshotJson(null), '无快照')
  assert.equal(formatSnapshotJson(''), '无快照')
  const text = formatSnapshotJson({ versionName: '1.2.3', status: 'DRAFT' })
  assert.match(text, /\n {2}"versionName": "1\.2\.3"/)
  assert.equal(formatSnapshotJson('{"a":1}'), '{\n  "a": 1\n}')
  assert.equal(formatSnapshotJson('plain text'), 'plain text')
  assert.equal(snapshotSummary(null), '无快照')
  assert.match(snapshotSummary({ versionName: '1.2.3', buildNumber: '120', status: 'DRAFT' }), /versionName=1\.2\.3/)
  assert.match(snapshotSummary({ minSupportedVersion: '1.2.0', enabled: true }), /minSupportedVersion=1\.2\.0/)
  assert.equal(formatAppVersionTime(null), '-')
  assert.equal(formatAppVersionTime('not-a-time'), '-')
  assert.match(formatAppVersionTime('2026-12-30T00:00:00Z'), /^2026-12-30 /)
})
