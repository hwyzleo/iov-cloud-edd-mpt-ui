/**
 * 销售车型展示视频与图片/视频互斥契约测试（OTD-VSO-DSN-CR-018 §6 / §7）
 * 仓库未内置 Vue 测试框架，这里使用 Node 自带 test runner：
 * 1) 用 @babel/plugin-transform-modules-commonjs 把 src/utils/otd/saleModelVideo.js 转成 CJS 后断言纯函数；
 * 2) 用 vue-template-compiler 对 SaleModelForm.vue 做模板编译，确保视频字段组模板合法；
 * 3) 对源码做契约断言（API 透传、字段绑定、互斥交互、白名单预校验）。
 * 执行：npm run test:unit
 */
const path = require('path')
const fs = require('fs')
const test = require('node:test')
const assert = require('node:assert')
const babel = require('@babel/core')
const compiler = require('vue-template-compiler')

const utilPath = path.resolve(__dirname, '../../src/utils/otd/saleModelVideo.js')
const formPath = path.resolve(__dirname, '../../src/views/otd/salemodel/components/SaleModelForm.vue')
const apiPath = path.resolve(__dirname, '../../src/api/otd/salemodel.js')

function loadUtil() {
  const transpiled = babel.transformFileSync(utilPath, {
    babelrc: false,
    configFile: false,
    plugins: ['@babel/plugin-transform-modules-commonjs']
  })
  const mod = { exports: {} }
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', transpiled.code)(mod, mod.exports, require)
  return mod.exports
}

const rules = loadUtil()
const formSource = fs.readFileSync(formPath, 'utf8')
const apiSource = fs.readFileSync(apiPath, 'utf8')

function fakeFile(name, type, size) {
  return { name, type, size }
}

test('常量：视频上限 500 MiB、封面上限 10 MiB，白名单与 EDD-OSS 一致', () => {
  assert.strictEqual(rules.MAX_VIDEO_SIZE, 500 * 1024 * 1024)
  assert.strictEqual(rules.MAX_COVER_SIZE, 10 * 1024 * 1024)
  assert.deepStrictEqual(Object.keys(rules.ALLOWED_VIDEO_EXTENSIONS).sort(), ['video/mp4', 'video/webm'])
  assert.deepStrictEqual(Object.keys(rules.ALLOWED_COVER_EXTENSIONS).sort(),
    ['image/jpeg', 'image/png', 'image/webp'])
  assert.deepStrictEqual(rules.ALLOWED_VIDEO_EXTENSIONS['video/mp4'], ['mp4'])
  assert.deepStrictEqual(rules.ALLOWED_COVER_EXTENSIONS['image/jpeg'], ['jpg', 'jpeg'])
})

test('上传阶段常量可区分申请凭证、视频直传、封面直传与完成确认', () => {
  assert.strictEqual(rules.UPLOAD_STAGE.TICKET, '申请上传凭证')
  assert.strictEqual(rules.UPLOAD_STAGE.VIDEO_COS, '视频直传 COS')
  assert.strictEqual(rules.UPLOAD_STAGE.COVER_COS, '封面直传 COS')
  assert.strictEqual(rules.UPLOAD_STAGE.COMPLETE, '完成确认')
})

test('resolveVideoContentType：合法 MIME 与扩展名，浏览器缺 MIME 时按扩展名推断', () => {
  assert.strictEqual(rules.resolveVideoContentType(fakeFile('a.mp4', 'video/mp4', 1)), 'video/mp4')
  assert.strictEqual(rules.resolveVideoContentType(fakeFile('a.WEBM', 'video/webm', 1)), 'video/webm')
  assert.strictEqual(rules.resolveVideoContentType(fakeFile('a.webm', '', 1)), 'video/webm')
})

test('resolveVideoContentType：MIME 与扩展名不一致、非白名单、无扩展名均拒绝', () => {
  assert.strictEqual(rules.resolveVideoContentType(fakeFile('a.mp4', 'video/webm', 1)), null)
  assert.strictEqual(rules.resolveVideoContentType(fakeFile('a.mov', 'video/quicktime', 1)), null)
  assert.strictEqual(rules.resolveVideoContentType(fakeFile('a', 'video/mp4', 1)), null)
  assert.strictEqual(rules.resolveVideoContentType(null), null)
})

test('resolveCoverContentType：仅 JPEG/PNG/WebP，且扩展名需匹配', () => {
  assert.strictEqual(rules.resolveCoverContentType(fakeFile('c.jpg', 'image/jpeg', 1)), 'image/jpeg')
  assert.strictEqual(rules.resolveCoverContentType(fakeFile('c.PNG', 'image/png', 1)), 'image/png')
  assert.strictEqual(rules.resolveCoverContentType(fakeFile('c.webp', '', 1)), 'image/webp')
  assert.strictEqual(rules.resolveCoverContentType(fakeFile('c.jpg', 'image/png', 1)), null)
  assert.strictEqual(rules.resolveCoverContentType(fakeFile('c.gif', 'image/gif', 1)), null)
})

test('validateVideoFile：类型、扩展名、大小三项预校验', () => {
  assert.deepStrictEqual(rules.validateVideoFile(fakeFile('a.mp4', 'video/mp4', 1024)),
    { ok: true, contentType: 'video/mp4' })
  assert.strictEqual(rules.validateVideoFile(null).ok, false)
  assert.strictEqual(rules.validateVideoFile(fakeFile('a.avi', 'video/avi', 1024)).ok, false)
  assert.strictEqual(rules.validateVideoFile(fakeFile('a.mp4', 'video/mp4', 0)).ok, false)
  assert.strictEqual(rules.validateVideoFile(fakeFile('a.mp4', 'video/mp4', rules.MAX_VIDEO_SIZE + 1)).ok, false)
})

test('validateCoverFile：类型、扩展名、大小三项预校验', () => {
  assert.deepStrictEqual(rules.validateCoverFile(fakeFile('c.jpg', 'image/jpeg', 1024)),
    { ok: true, contentType: 'image/jpeg' })
  assert.strictEqual(rules.validateCoverFile(null).ok, false)
  assert.strictEqual(rules.validateCoverFile(fakeFile('c.gif', 'image/gif', 1024)).ok, false)
  assert.strictEqual(rules.validateCoverFile(fakeFile('c.jpg', 'image/jpeg', rules.MAX_COVER_SIZE + 1)).ok, false)
})

test('isPreviewableVideoUrl：允许 http(s)、协议相对与 blob，拒绝空值与非视频协议', () => {
  assert.strictEqual(rules.isPreviewableVideoUrl('https://cdn.example.com/a.mp4'), true)
  assert.strictEqual(rules.isPreviewableVideoUrl('//cdn.example.com/a.webm'), true)
  assert.strictEqual(rules.isPreviewableVideoUrl('blob:https://mpt/a'), true)
  assert.strictEqual(rules.isPreviewableVideoUrl(''), false)
  assert.strictEqual(rules.isPreviewableVideoUrl(null), false)
  assert.strictEqual(rules.isPreviewableVideoUrl('ftp://cdn/a.mp4'), false)
})

test('effectiveImages：忽略空白占位，与后端“空白视为未配置”一致', () => {
  assert.deepStrictEqual(rules.effectiveImages(['', '  ', 'https://a/1.jpg']), ['https://a/1.jpg'])
  assert.deepStrictEqual(rules.effectiveImages(undefined), [])
  assert.deepStrictEqual(rules.effectiveImages(null), [])
})

test('hasMediaConflict：图片与视频同时非空才冲突', () => {
  assert.strictEqual(rules.hasMediaConflict(['https://a/1.jpg'], 'https://a/v.mp4'), true)
  assert.strictEqual(rules.hasMediaConflict(['', '  '], 'https://a/v.mp4'), false)
  assert.strictEqual(rules.hasMediaConflict(['https://a/1.jpg'], ''), false)
  assert.strictEqual(rules.hasMediaConflict([], 'https://a/v.mp4'), false)
})

test('validateMediaSelection：互斥、封面伴随、皆空允许', () => {
  assert.strictEqual(rules.validateMediaSelection(['https://a/1.jpg'], 'https://a/v.mp4', 'https://a/c.jpg').ok, false)
  assert.strictEqual(rules.validateMediaSelection([], 'https://a/v.mp4', '').ok, false)
  assert.strictEqual(rules.validateMediaSelection([], '', 'https://a/c.jpg').ok, false)
  assert.strictEqual(rules.validateMediaSelection([], 'https://a/v.mp4', 'https://a/c.jpg').ok, true)
  assert.strictEqual(rules.validateMediaSelection(['https://a/1.jpg'], '', '').ok, true)
  assert.strictEqual(rules.validateMediaSelection([], '', '').ok, true)
})

test('API 契约：新增视频凭证与完成确认接口，路径与 MPT 后端口径一致', () => {
  assert.match(apiSource, /export function createSaleModelVideoTicket\(data\)/)
  assert.match(apiSource, /export function completeSaleModelVideo\(objectId, data\)/)
  assert.match(apiSource, /'\/otd-vso\/api\/mpt\/saleModel\/v1\/upload\/video\/tickets'/)
  assert.match(apiSource, /'\/otd-vso\/api\/mpt\/saleModel\/v1\/upload\/video\/tickets\/' \+ objectId \+ '\/complete'/)
  assert.match(apiSource, /createSaleModelVideoTicket[\s\S]*?method: 'post'/)
  assert.match(apiSource, /completeSaleModelVideo[\s\S]*?method: 'post'/)
})

test('表单契约：video 与 video_cover 字段随既有保存契约提交', () => {
  assert.match(formSource, /video: undefined/)
  assert.match(formSource, /video_cover: undefined/)
  assert.match(formSource, /video_cover: data\.video_cover \|\| undefined/)
  assert.match(formSource, /video: this\.form\.video \|\| null/)
  assert.match(formSource, /video_cover: this\.form\.video_cover \|\| null/)
  assert.match(formSource, /<video[\s\S]*?:src="form\.video"[\s\S]*?:poster="form\.video_cover"/)
})

test('表单契约：视频上传走一次凭证申请 + 视频/封面分别直传 + 完成确认', () => {
  assert.match(formSource, /createSaleModelVideoTicket\(\{[\s\S]*?coverOriginalFilename: pendingCover\.name/)
  assert.match(formSource, /putObjectToCos\(ticket\.uploadUrl, pendingVideo/)
  assert.match(formSource, /putObjectToCos\(ticket\.coverUploadUrl, pendingCover/)
  assert.match(formSource, /completeSaleModelVideo\(ticket\.objectId, \{ uploadToken: ticket\.uploadToken \}\)/)
  assert.match(formSource, /this\.\$set\(this\.form, 'video', result\.accessUrl\)/)
  assert.match(formSource, /this\.\$set\(this\.form, 'video_cover', result\.coverAccessUrl\)/)
})

test('表单契约：图片/视频互斥交互与保存前置校验', () => {
  assert.match(formSource, /已设置展示视频，请先清空视频再添加车型图片/)
  assert.match(formSource, /已设置展示视频，请先清空视频再上传车型图片/)
  assert.match(formSource, /保存展示视频需要清空已维护的车型图片/)
  assert.match(formSource, /封面必须伴随展示视频，请先上传或填写视频地址/)
  assert.match(formSource, /validateMediaSelection\(this\.form\.images, this\.form\.video, this\.form\.video_cover\)/)
})

test('表单契约：上传视频按钮不因已维护图片而被禁死，改为点击时确认清空', () => {
  // 回归：曾有 canUploadVideo 依赖 !hasImageMedia，导致编辑既有车型（必有图片）时按钮永久不可点
  assert.doesNotMatch(formSource, /:disabled="!canUploadVideo"/)
  assert.match(formSource, /icon="el-icon-upload2"[\s\S]{0,200}:disabled="uploadingKey !== null"[\s\S]{0,120}@click="uploadVideoWithCover"/)
  assert.match(formSource, /上传视频将清空已维护的/)
  assert.match(formSource, /this\.\$set\(this\.form, 'images', \[\]\)\s*\n\s*this\.doUploadVideoWithCover\(\)/)
  assert.match(formSource, /doUploadVideoWithCover\(\) \{/)
  assert.match(formSource, /video-field__notice/)
})

test('表单契约：上传失败按阶段提示且不覆盖原值、删除只清字段', () => {
  assert.match(formSource, /notifyVideoUploadFailure\(stage, error\)/)
  assert.match(formSource, /Bucket CORS 未允许当前站点执行 PUT/)
  assert.match(formSource, /removeVideo\(\) \{[\s\S]*?\$set\(this\.form, 'video', undefined\)[\s\S]*?\$set\(this\.form, 'video_cover', undefined\)/)
})

test('表单模板：模板可编译且不含编译错误', () => {
  const sfc = compiler.parseComponent(formSource)
  assert.ok(sfc.template, 'SaleModelForm.vue 必须包含 template')
  const compiled = compiler.compile(sfc.template.content)
  assert.deepStrictEqual(compiled.errors, [])
})
