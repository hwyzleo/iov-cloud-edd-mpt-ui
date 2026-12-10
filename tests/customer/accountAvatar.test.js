/**
 * MPT 账号头像上传单元测试（SEC-CIAM-DSN-CR-012 §17.2 / §17.7、T-012-6）
 *
 * 与个人中心头像测试同一套路：Node 自带 test runner + @babel/plugin-transform-modules-commonjs，
 * 在内存中按相对路径加载 ESM 模块（不新增依赖）。
 * 执行：npm run test:unit
 */
const path = require('path')
const test = require('node:test')
const assert = require('node:assert')
const babel = require('@babel/core')

const cache = new Map()

function loadModule(filePath) {
  const abs = filePath.endsWith('.js') ? filePath : filePath + '.js'
  if (cache.has(abs)) {
    return cache.get(abs).exports
  }
  const transformed = babel.transformFileSync(abs, {
    babelrc: false,
    configFile: false,
    plugins: ['@babel/plugin-transform-modules-commonjs']
  })
  const module = { exports: {}}
  cache.set(abs, module)
  const localRequire = request => {
    if (request.startsWith('.')) {
      return loadModule(path.resolve(path.dirname(abs), request))
    }
    return require(request)
  }
  // eslint-disable-next-line no-new-func
  new Function('module', 'exports', 'require', transformed.code)(module, module.exports, localRequire)
  return module.exports
}

const accountAvatar = loadModule(path.resolve(__dirname, '../../src/views/customer/account/info/accountAvatar.js'))
const { normalizeIdentityType, validateAccountAvatarFile, uploadAccountAvatar, describeAvatarFailure } = accountAvatar

function fakeFile(name, type, size) {
  return { name, type, size }
}

function okResponse(body) {
  return { ok: true, status: 200, body }
}

test('账号类型归一：兼容旧表单大写 MOBILE/EMAIL，非法值回退 mobile', () => {
  assert.strictEqual(normalizeIdentityType('MOBILE'), 'mobile')
  assert.strictEqual(normalizeIdentityType('EMail'), 'email')
  assert.strictEqual(normalizeIdentityType(' email '), 'email')
  assert.strictEqual(normalizeIdentityType('mobile'), 'mobile')
  assert.strictEqual(normalizeIdentityType(''), 'mobile')
  assert.strictEqual(normalizeIdentityType(undefined), 'mobile')
  assert.strictEqual(normalizeIdentityType('wechat'), 'mobile')
})

test('文件前置校验：仅图片、非空、不超过 10 MiB', () => {
  assert.strictEqual(validateAccountAvatarFile(fakeFile('a.png', 'image/png', 1024)).ok, true)
  assert.strictEqual(validateAccountAvatarFile(fakeFile('a.txt', 'text/plain', 1024)).ok, false)
  assert.strictEqual(validateAccountAvatarFile(fakeFile('a.png', 'image/png', 0)).ok, false)
  assert.strictEqual(validateAccountAvatarFile(fakeFile('a.png', 'image/png', 10 * 1024 * 1024 + 1)).ok, false)
  assert.strictEqual(validateAccountAvatarFile(null).ok, false)
})

test('上传成功：申请凭证 → 直传 COS → 完成确认，返回已生效头像地址', async () => {
  const calls = []
  const file = fakeFile('avatar.png', 'image/png', 204800)
  const fetchCalls = []

  const result = await uploadAccountAvatar({
    userId: 'U-1',
    file,
    requestTicket: (userId, payload) => {
      calls.push(['ticket', userId, payload])
      return Promise.resolve({
        data: {
          uploadId: 'up-1',
          uploadUrl: 'https://cos.example.com/presigned',
          httpMethod: 'PUT',
          contentType: 'image/png'
        }
      })
    },
    completeUpload: (userId, uploadId) => {
      calls.push(['complete', userId, uploadId])
      return Promise.resolve({ data: { avatarUrl: 'https://cdn/avatar.png', objectId: 'up-1' } })
    },
    fetchImpl: (url, init) => {
      fetchCalls.push([url, init.method, init.headers['Content-Type']])
      return Promise.resolve(okResponse())
    }
  })

  assert.deepStrictEqual(calls, [
    ['ticket', 'U-1', { originalFilename: 'avatar.png', contentType: 'image/png', size: 204800 }],
    ['complete', 'U-1', 'up-1']
  ])
  assert.deepStrictEqual(fetchCalls, [['https://cos.example.com/presigned', 'PUT', 'image/png']])
  assert.strictEqual(result.avatarUrl, 'https://cdn/avatar.png')
  assert.strictEqual(result.uploadId, 'up-1')
})

test('直传 COS 失败：不调用完成确认，错误带阶段', async () => {
  let completed = false
  await assert.rejects(
    () => uploadAccountAvatar({
      userId: 'U-1',
      file: fakeFile('avatar.jpg', 'image/jpeg', 1024),
      requestTicket: () => Promise.resolve({ data: { uploadId: 'up-2', uploadUrl: 'https://cos.example.com/p' } }),
      completeUpload: () => {
        completed = true
        return Promise.resolve({})
      },
      fetchImpl: () => Promise.resolve({ ok: false, status: 403 })
    }),
    error => {
      assert.strictEqual(error.stage, '头像直传 COS')
      assert.match(error.message, /403/)
      return true
    }
  )
  assert.strictEqual(completed, false)
})

test('申请凭证失败：不直传、不确认，错误带阶段', async () => {
  let putCalled = false
  await assert.rejects(
    () => uploadAccountAvatar({
      userId: 'U-1',
      file: fakeFile('avatar.webp', 'image/webp', 1024),
      requestTicket: () => Promise.reject(new Error('701110')),
      completeUpload: () => Promise.resolve({}),
      fetchImpl: () => {
        putCalled = true
        return Promise.resolve(okResponse())
      }
    }),
    error => {
      assert.strictEqual(error.stage, '申请上传凭证')
      return true
    }
  )
  assert.strictEqual(putCalled, false)
})

test('非法文件或缺少 userId：前置拒绝，不发起任何请求', async () => {
  let requested = false
  const deps = {
    requestTicket: () => {
      requested = true
      return Promise.resolve({ data: {} })
    },
    completeUpload: () => Promise.resolve({}),
    fetchImpl: () => Promise.resolve(okResponse())
  }

  await assert.rejects(
    () => uploadAccountAvatar({ userId: 'U-1', file: fakeFile('a.txt', 'text/plain', 100), ...deps }),
    /文件格式错误/
  )
  await assert.rejects(
    () => uploadAccountAvatar({ userId: '', file: fakeFile('a.png', 'image/png', 100), ...deps }),
    /缺少账号ID/
  )
  assert.strictEqual(requested, false)
})

test('阶段失败提示复用个人中心口径（COS 提示 CORS/预签名）', () => {
  const failure = describeAvatarFailure('头像直传 COS', new Error('Network Error'))
  assert.match(failure.message, /CORS|预签名/)
  assert.strictEqual(failure.alreadyNotified, false)

  const ticketFailure = describeAvatarFailure('申请上传凭证', { message: '701110', response: { status: 200 } })
  assert.strictEqual(ticketFailure.alreadyNotified, true)
})
