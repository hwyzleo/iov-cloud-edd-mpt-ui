// 车型 3D 车模前端文件声明与摘要工具（MDM-DSN-CR-045）
// GLB 必传、USDZ 可选；MDM 不做 GLB→USDZ 自动转码。

export const MODEL3D_GLB_MIME = 'model/gltf-binary'
export const MODEL3D_USDZ_MIME = 'model/vnd.usdz+zip'
export const MODEL3D_FILE_TYPES = ['GLB', 'USDZ']

const MIME_BY_TYPE = {
  GLB: MODEL3D_GLB_MIME,
  USDZ: MODEL3D_USDZ_MIME
}

// 默认声明大小上限（以服务端 edd.mdm.vehicle-body.model3d.* 配置为准）
export const MODEL3D_DEFAULT_MAX_SIZE_BYTES = 128 * 1024 * 1024

/**
 * 按文件名后缀识别 3D 文件类型（浏览器对 .glb/.usdz 的 file.type 常为空，不依赖 file.type）。
 * @param {string} filename 文件名
 * @returns {'GLB'|'USDZ'|null} 文件类型
 */
export function fileTypeOfName(filename) {
  if (!filename || typeof filename !== 'string') {
    return null
  }
  const lower = filename.trim().toLowerCase()
  if (lower.endsWith('.glb')) {
    return 'GLB'
  }
  if (lower.endsWith('.usdz')) {
    return 'USDZ'
  }
  return null
}

/**
 * 文件类型对应的固定 MIME。
 * @param {'GLB'|'USDZ'} fileType 文件类型
 * @returns {string|null} MIME
 */
export function contentTypeOfFileType(fileType) {
  return MIME_BY_TYPE[fileType] || null
}

/**
 * 文件类型对应的 input accept 值。
 * @param {'GLB'|'USDZ'} fileType 文件类型
 * @returns {string} accept
 */
export function acceptOfFileType(fileType) {
  if (fileType === 'GLB') {
    return '.glb,model/gltf-binary'
  }
  if (fileType === 'USDZ') {
    return '.usdz,model/vnd.usdz+zip'
  }
  return '.glb,.usdz,model/gltf-binary,model/vnd.usdz+zip'
}

/**
 * 校验并归一化 3D 文件（仅按扩展名识别类型，大小必须大于 0）。
 * @param {File} file 浏览器文件对象
 * @param {'GLB'|'USDZ'} expectedType 期望类型
 * @returns {{fileType: string, contentType: string, sizeBytes: number}} 归一化结果
 */
export function ensureModel3dFile(file, expectedType) {
  if (!file) {
    throw new Error('请选择' + (expectedType === 'USDZ' ? ' USDZ ' : ' GLB ') + '文件')
  }
  const fileType = fileTypeOfName(file.name)
  if (!fileType) {
    throw new Error('仅支持 .glb 或 .usdz 文件: ' + file.name)
  }
  if (expectedType && fileType !== expectedType) {
    throw new Error('文件类型不匹配：需要 ' + expectedType + '，实际为 ' + fileType)
  }
  if (!file.size || file.size <= 0) {
    throw new Error('文件内容为空: ' + file.name)
  }
  return {
    fileType: fileType,
    contentType: contentTypeOfFileType(fileType),
    sizeBytes: file.size
  }
}

/**
 * 生成上传/替换请求中的文件声明。
 * @param {File} file 浏览器文件对象
 * @param {'GLB'|'USDZ'} expectedType 期望类型
 * @param {string} sha256Hex 文件 SHA-256（64 位小写十六进制）
 * @returns {{fileType: string, contentType: string, declaration: {originalFilename: string, contentType: string, sizeBytes: number, sha256Hex: string}}} 声明
 */
export function buildModel3dFileDeclaration(file, expectedType, sha256Hex) {
  const checked = ensureModel3dFile(file, expectedType)
  if (!sha256Hex || !/^[0-9a-f]{64}$/.test(sha256Hex)) {
    throw new Error('文件 SHA-256 计算失败或格式非法')
  }
  return {
    fileType: checked.fileType,
    contentType: checked.contentType,
    declaration: {
      originalFilename: file.name,
      contentType: checked.contentType,
      sizeBytes: checked.sizeBytes,
      sha256Hex: sha256Hex
    }
  }
}

/**
 * 组装 3D 车模创建上传请求体（不含文件二进制）。
 * @param {{modelCode: string, variantCode?: string, bodyColorOptionCode?: string, description?: string}} form 表单
 * @param {{declaration: object}} glb 已计算摘要的 GLB 声明
 * @param {{declaration: object}|null} usdz 可选 USDZ 声明
 * @returns {object} 请求体
 */
export function buildModel3dCreatePayload(form, glb, usdz) {
  const payload = {
    modelCode: form.modelCode,
    variantCode: form.variantCode || undefined,
    bodyColorOptionCode: form.bodyColorOptionCode || undefined,
    description: form.description || undefined,
    glb: glb ? glb.declaration : undefined
  }
  if (usdz) {
    payload.usdz = usdz.declaration
  }
  return payload
}

/**
 * 组装 3D 车模替换上传请求体。
 * @param {'GLB'|'USDZ'} fileType 目标文件类型
 * @param {{declaration: object}} built 已计算摘要的声明
 * @returns {object} 请求体
 */
export function buildModel3dReplacePayload(fileType, built) {
  return {
    fileType: fileType,
    originalFilename: built.declaration.originalFilename,
    contentType: built.declaration.contentType,
    sizeBytes: built.declaration.sizeBytes,
    sha256Hex: built.declaration.sha256Hex
  }
}

// ==================== 纯 JS SHA-256 回退（兼容非 HTTPS/旧浏览器无 crypto.subtle 场景） ====================

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]

function rotr(value, bits) {
  return (value >>> bits) | (value << (32 - bits))
}

class PureSha256 {
  constructor() {
    this.h = [
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ]
    this.buffer = new Uint8Array(64)
    this.bufferLen = 0
    this.totalLength = 0
  }

  update(bytes) {
    if (!bytes || !bytes.length) {
      return
    }
    this.totalLength += bytes.length
    let offset = 0
    while (offset < bytes.length) {
      const take = Math.min(64 - this.bufferLen, bytes.length - offset)
      this.buffer.set(bytes.subarray(offset, offset + take), this.bufferLen)
      this.bufferLen += take
      offset += take
      if (this.bufferLen === 64) {
        this.compress(this.buffer, 0)
        this.bufferLen = 0
      }
    }
  }

  compress(chunk, chunkOffset) {
    const w = new Uint32Array(64)
    for (let i = 0; i < 16; i++) {
      const idx = chunkOffset + i * 4
      w[i] = ((chunk[idx] << 24) | (chunk[idx + 1] << 16) | (chunk[idx + 2] << 8) | chunk[idx + 3]) >>> 0
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }
    let a = this.h[0]
    let b = this.h[1]
    let c = this.h[2]
    let d = this.h[3]
    let e = this.h[4]
    let f = this.h[5]
    let g = this.h[6]
    let h = this.h[7]
    for (let i = 0; i < 64; i++) {
      const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ ((~e) & g)
      const temp1 = (h + s1 + ch + SHA256_K[i] + w[i]) >>> 0
      const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (s0 + maj) >>> 0
      h = g
      g = f
      f = e
      e = (d + temp1) >>> 0
      d = c
      c = b
      b = a
      a = (temp1 + temp2) >>> 0
    }
    this.h[0] = (this.h[0] + a) >>> 0
    this.h[1] = (this.h[1] + b) >>> 0
    this.h[2] = (this.h[2] + c) >>> 0
    this.h[3] = (this.h[3] + d) >>> 0
    this.h[4] = (this.h[4] + e) >>> 0
    this.h[5] = (this.h[5] + f) >>> 0
    this.h[6] = (this.h[6] + g) >>> 0
    this.h[7] = (this.h[7] + h) >>> 0
  }

  hex() {
    const finalLen = this.bufferLen < 56 ? 64 : 128
    const pad = new Uint8Array(finalLen)
    pad.set(this.buffer.subarray(0, this.bufferLen))
    pad[this.bufferLen] = 0x80
    const view = new DataView(pad.buffer)
    const bitLenHigh = Math.floor(this.totalLength / 536870912)
    const bitLenLow = (this.totalLength * 8) >>> 0
    view.setUint32(finalLen - 8, bitLenHigh)
    view.setUint32(finalLen - 4, bitLenLow)
    this.compress(pad, 0)
    if (finalLen === 128) {
      this.compress(pad, 64)
    }
    return this.h.map(v => v.toString(16).padStart(8, '0')).join('')
  }
}

/**
 * 纯 JS 计算字节数组 SHA-256（不依赖 WebCrypto，兼容 HTTP/旧浏览器）。
 * @param {Uint8Array} bytes 字节内容
 * @returns {string} SHA-256（64 位小写十六进制）
 */
export function sha256HexOfBytes(bytes) {
  const hasher = new PureSha256()
  hasher.update(bytes)
  return hasher.hex()
}

function readBlobAsArrayBuffer(blob) {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer()
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = event => resolve(event.target.result)
    reader.onerror = () => reject(new Error('读取文件失败'))
    reader.readAsArrayBuffer(blob)
  })
}

/**
 * 计算 ArrayBuffer 的 SHA-256（小写十六进制）；优先 WebCrypto，不可用时回落纯 JS。
 * @param {ArrayBuffer} buffer 文件内容
 * @returns {Promise<string>} SHA-256
 */
export async function sha256HexOfBuffer(buffer) {
  if (globalThis.crypto && globalThis.crypto.subtle) {
    try {
      const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer)
      return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('')
    } catch (e) {
      // 非安全上下文或旧浏览器可能抛错，回落纯 JS
    }
  }
  return sha256HexOfBytes(new Uint8Array(buffer))
}

/**
 * 计算浏览器 File 的 SHA-256（小写十六进制）。
 * 优先使用 WebCrypto 整体摘要；无 WebCrypto 时按 4 MiB 分片流式纯 JS 计算，避免大文件常驻内存。
 * @param {File} file 浏览器文件对象
 * @returns {Promise<string>} SHA-256
 */
export async function sha256HexOfFile(file) {
  if (!file) {
    throw new Error('缺少文件，无法计算 SHA-256')
  }
  if (globalThis.crypto && globalThis.crypto.subtle && typeof file.arrayBuffer === 'function') {
    const buffer = await file.arrayBuffer()
    return sha256HexOfBuffer(buffer)
  }
  const hasher = new PureSha256()
  const chunkSize = 4 * 1024 * 1024
  const total = typeof file.size === 'number' ? file.size : 0
  if (total === 0) {
    return hasher.hex()
  }
  for (let start = 0; start < total; start += chunkSize) {
    const end = Math.min(start + chunkSize, total)
    const chunk = typeof file.slice === 'function' ? file.slice(start, end) : file
    const buffer = await readBlobAsArrayBuffer(chunk)
    hasher.update(new Uint8Array(buffer))
  }
  return hasher.hex()
}
