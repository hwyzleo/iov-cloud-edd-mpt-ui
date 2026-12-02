/**
 * 视频上传前端校验单元测试（EDD-OSS-DSN-CR-004 §43.1）
 * 使用 Node 自带 test runner，通过 @babel/plugin-transform-modules-commonjs 加载 ESM 源码。
 * 执行：npm run test:unit
 */
const path = require('path')
const test = require('node:test')
const assert = require('node:assert')
const babel = require('@babel/core')

const modulePath = path.resolve(__dirname, '../../../src/utils/edd/videoUpload.js')
const transpiled = babel.transformFileSync(modulePath, {
  babelrc: false,
  configFile: false,
  plugins: ['@babel/plugin-transform-modules-commonjs']
})

const rulesModule = { exports: {} }
// eslint-disable-next-line no-new-func
new Function('module', 'exports', 'require', transpiled.code)(rulesModule, rulesModule.exports, require)

const {
  MAX_VIDEO_SIZE,
  MAX_COVER_SIZE,
  VIDEO_ALLOWED_EXTENSIONS,
  COVER_ALLOWED_EXTENSIONS,
  UPLOAD_STAGE,
  resolveContentType,
  validateVideoFile,
  validateCoverFile
} = rulesModule.exports

function fakeFile(name, type, size) {
  return { name, type, size }
}

test('常量：视频 500 MiB、封面 10 MiB，格式白名单与后端一致', () => {
  assert.strictEqual(MAX_VIDEO_SIZE, 500 * 1024 * 1024)
  assert.strictEqual(MAX_COVER_SIZE, 10 * 1024 * 1024)
  assert.deepStrictEqual(Object.keys(VIDEO_ALLOWED_EXTENSIONS).sort(), ['video/mp4', 'video/webm'])
  assert.deepStrictEqual(Object.keys(COVER_ALLOWED_EXTENSIONS).sort(), ['image/jpeg', 'image/png', 'image/webp'])
})

test('上传阶段常量可区分申请、视频直传、封面直传与完成确认', () => {
  assert.strictEqual(UPLOAD_STAGE.TICKET, '申请上传')
  assert.strictEqual(UPLOAD_STAGE.VIDEO, '视频直传 COS')
  assert.strictEqual(UPLOAD_STAGE.COVER, '封面直传 COS')
  assert.strictEqual(UPLOAD_STAGE.COMPLETE, '完成确认')
})

test('resolveContentType：合法视频 MIME 与扩展名', () => {
  assert.strictEqual(resolveContentType(fakeFile('a.mp4', 'video/mp4', 1), VIDEO_ALLOWED_EXTENSIONS), 'video/mp4')
  assert.strictEqual(resolveContentType(fakeFile('a.WEBM', 'video/webm', 1), VIDEO_ALLOWED_EXTENSIONS), 'video/webm')
})

test('resolveContentType：浏览器未给 MIME 时按扩展名推断', () => {
  assert.strictEqual(resolveContentType(fakeFile('ad.mp4', '', 1), VIDEO_ALLOWED_EXTENSIONS), 'video/mp4')
  assert.strictEqual(resolveContentType(fakeFile('cover.PNG', '', 1), COVER_ALLOWED_EXTENSIONS), 'image/png')
})

test('resolveContentType：MIME 与扩展名不一致、非法类型、无扩展名均拒绝', () => {
  assert.strictEqual(resolveContentType(fakeFile('a.mp4', 'video/webm', 1), VIDEO_ALLOWED_EXTENSIONS), null)
  assert.strictEqual(resolveContentType(fakeFile('a.mov', 'video/quicktime', 1), VIDEO_ALLOWED_EXTENSIONS), null)
  assert.strictEqual(resolveContentType(fakeFile('noext', '', 1), VIDEO_ALLOWED_EXTENSIONS), null)
  assert.strictEqual(resolveContentType(fakeFile('a.gif', 'image/gif', 1), COVER_ALLOWED_EXTENSIONS), null)
})

test('validateVideoFile：合法 MP4/WebM 通过，返回解析后的 MIME', () => {
  const mp4 = validateVideoFile(fakeFile('model-x-ad.mp4', 'video/mp4', 1024))
  assert.strictEqual(mp4.valid, true)
  assert.strictEqual(mp4.contentType, 'video/mp4')
  const webm = validateVideoFile(fakeFile('model-x-ad.webm', '', 1024))
  assert.strictEqual(webm.valid, true)
  assert.strictEqual(webm.contentType, 'video/webm')
})

test('validateVideoFile：空文件、非法格式、超限均拒绝', () => {
  assert.strictEqual(validateVideoFile(null).valid, false)
  assert.strictEqual(validateVideoFile(fakeFile('a.mov', 'video/quicktime', 1024)).valid, false)
  assert.strictEqual(validateVideoFile(fakeFile('a.mp4', 'video/mp4', 0)).valid, false)
  assert.strictEqual(validateVideoFile(fakeFile('a.mp4', 'video/mp4', MAX_VIDEO_SIZE + 1)).valid, false)
  assert.strictEqual(validateVideoFile(fakeFile('a.mp4', 'video/mp4', MAX_VIDEO_SIZE)).valid, true)
})

test('validateCoverFile：合法封面通过，非法/超限拒绝', () => {
  assert.strictEqual(validateCoverFile(fakeFile('cover.jpg', 'image/jpeg', 1024)).valid, true)
  assert.strictEqual(validateCoverFile(fakeFile('cover.jpeg', 'image/jpeg', 1024)).valid, true)
  assert.strictEqual(validateCoverFile(fakeFile('cover.png', 'image/png', 1024)).valid, true)
  assert.strictEqual(validateCoverFile(fakeFile('cover.webp', 'image/webp', 1024)).valid, true)
  assert.strictEqual(validateCoverFile(fakeFile('cover.jpg', 'image/png', 1024)).valid, false)
  assert.strictEqual(validateCoverFile(fakeFile('cover.jpg', 'image/jpeg', MAX_COVER_SIZE + 1)).valid, false)
  assert.strictEqual(validateCoverFile(fakeFile('cover.jpg', 'image/jpeg', MAX_COVER_SIZE)).valid, true)
})
