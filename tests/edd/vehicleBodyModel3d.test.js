const test = require('node:test')
const assert = require('node:assert/strict')

const {
  MODEL3D_DEFAULT_MAX_SIZE_BYTES,
  MODEL3D_GLB_MIME,
  MODEL3D_USDZ_MIME,
  acceptOfFileType,
  buildModel3dCreatePayload,
  buildModel3dFileDeclaration,
  buildModel3dReplacePayload,
  contentTypeOfFileType,
  ensureModel3dFile,
  fileTypeOfName,
  sha256HexOfBuffer,
  sha256HexOfBytes,
  sha256HexOfFile
} = require('../../src/utils/edd/vehicleBodyModel3d.js')

test('仅按扩展名识别 GLB/USDZ，大小写不敏感且不依赖浏览器 file.type', () => {
  assert.equal(fileTypeOfName('Car.GLB'), 'GLB')
  assert.equal(fileTypeOfName('car.usdz'), 'USDZ')
  assert.equal(fileTypeOfName('car.zip'), null)
  assert.equal(fileTypeOfName(''), null)
  assert.equal(fileTypeOfName(undefined), null)
})

test('文件类型映射固定 MIME 与 accept', () => {
  assert.equal(contentTypeOfFileType('GLB'), MODEL3D_GLB_MIME)
  assert.equal(contentTypeOfFileType('USDZ'), MODEL3D_USDZ_MIME)
  assert.equal(contentTypeOfFileType('OTHER'), null)
  assert.equal(acceptOfFileType('GLB'), '.glb,model/gltf-binary')
  assert.equal(acceptOfFileType('USDZ'), '.usdz,model/vnd.usdz+zip')
})

test('ensureModel3dFile 校验缺失、扩展名、类型不匹配与空文件', () => {
  const glb = { name: 'car.glb', size: 1024 }
  assert.deepEqual(ensureModel3dFile(glb, 'GLB'), {
    fileType: 'GLB',
    contentType: MODEL3D_GLB_MIME,
    sizeBytes: 1024
  })
  assert.throws(() => ensureModel3dFile(null, 'GLB'), /请选择/)
  assert.throws(() => ensureModel3dFile({ name: 'car.zip', size: 1024 }, 'GLB'), /仅支持/)
  assert.throws(() => ensureModel3dFile({ name: 'car.usdz', size: 1024 }, 'GLB'), /文件类型不匹配/)
  assert.throws(() => ensureModel3dFile({ name: 'car.glb', size: 0 }, 'GLB'), /文件内容为空/)
})

test('buildModel3dFileDeclaration 生成后端要求的声明字段并校验 sha256 格式', () => {
  const sha = 'a'.repeat(64)
  const built = buildModel3dFileDeclaration({ name: 'Car.GLB', size: 2048 }, 'GLB', sha)
  assert.equal(built.fileType, 'GLB')
  assert.equal(built.contentType, MODEL3D_GLB_MIME)
  assert.deepEqual(built.declaration, {
    originalFilename: 'Car.GLB',
    contentType: MODEL3D_GLB_MIME,
    sizeBytes: 2048,
    sha256Hex: sha
  })
  assert.throws(() => buildModel3dFileDeclaration({ name: 'car.glb', size: 2048 }, 'GLB', 'xyz'), /SHA-256/)
  assert.equal(MODEL3D_DEFAULT_MAX_SIZE_BYTES, 128 * 1024 * 1024)
})

test('buildModel3dCreatePayload 保留可选字段并过滤空值；USDZ 可选', () => {
  const glb = { declaration: { originalFilename: 'car.glb', contentType: MODEL3D_GLB_MIME, sizeBytes: 10, sha256Hex: 'a'.repeat(64) } }
  const usdz = { declaration: { originalFilename: 'car.usdz', contentType: MODEL3D_USDZ_MIME, sizeBytes: 5, sha256Hex: 'b'.repeat(64) } }
  const onlyGlb = buildModel3dCreatePayload({ modelCode: 'MODEL_A', description: '' }, glb, null)
  assert.deepEqual(onlyGlb, {
    modelCode: 'MODEL_A',
    variantCode: undefined,
    bodyColorOptionCode: undefined,
    description: undefined,
    glb: glb.declaration
  })
  assert.equal(onlyGlb.usdz, undefined)

  const withUsdz = buildModel3dCreatePayload(
    { modelCode: 'MODEL_A', variantCode: 'V1', bodyColorOptionCode: 'COLOR', description: 'desc' },
    glb, usdz)
  assert.equal(withUsdz.variantCode, 'V1')
  assert.equal(withUsdz.bodyColorOptionCode, 'COLOR')
  assert.equal(withUsdz.description, 'desc')
  assert.deepEqual(withUsdz.usdz, usdz.declaration)
})

test('buildModel3dReplacePayload 携带 fileType 与声明字段', () => {
  const built = { declaration: { originalFilename: 'car.usdz', contentType: MODEL3D_USDZ_MIME, sizeBytes: 5, sha256Hex: 'b'.repeat(64) } }
  assert.deepEqual(buildModel3dReplacePayload('USDZ', built), {
    fileType: 'USDZ',
    originalFilename: 'car.usdz',
    contentType: MODEL3D_USDZ_MIME,
    sizeBytes: 5,
    sha256Hex: 'b'.repeat(64)
  })
})

test('sha256HexOfBuffer / sha256HexOfFile 与标准向量一致（小写十六进制）', async () => {
  const buffer = new TextEncoder().encode('hello').buffer
  const expected = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'
  assert.equal(await sha256HexOfBuffer(buffer), expected)
  const file = {
    name: 'hello.txt',
    arrayBuffer: async () => buffer
  }
  assert.equal(await sha256HexOfFile(file), expected)
  await assert.rejects(() => sha256HexOfFile(null), /缺少文件/)
})

test('纯 JS SHA-256 回退（无 WebCrypto / 非 HTTPS 场景）与标准向量一致', async () => {
  const encoder = new TextEncoder()
  assert.equal(sha256HexOfBytes(encoder.encode('')), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
  assert.equal(sha256HexOfBytes(encoder.encode('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  assert.equal(sha256HexOfBytes(encoder.encode('a'.repeat(1000))), '41edece42d63e8d9bf515a9ba6932e1c20cbc9f5a5d134645adb5db1b9737ea3')
  // 6 字节块（跨 64 字节分块边界）
  assert.equal(sha256HexOfBytes(encoder.encode('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')),
    '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1')
})

test('无 WebCrypto 时 sha256HexOfFile 分片回退可正确计算', async () => {
  const originalCrypto = globalThis.crypto
  try {
    // 模拟非 HTTPS 环境：crypto.subtle 不可用
    Object.defineProperty(globalThis, 'crypto', { value: {}, configurable: true })
    const content = new TextEncoder().encode('abc')
    const fakeFile = {
      name: 'car.glb',
      size: content.length,
      arrayBuffer: async () => content.buffer,
      slice: (start, end) => ({
        arrayBuffer: async () => content.subarray(start, end).buffer
      })
    }
    assert.equal(await sha256HexOfFile(fakeFile), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  } finally {
    Object.defineProperty(globalThis, 'crypto', { value: originalCrypto, configurable: true })
  }
})
