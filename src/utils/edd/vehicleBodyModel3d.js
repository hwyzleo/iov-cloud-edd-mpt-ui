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

/**
 * 计算 ArrayBuffer 的 SHA-256（小写十六进制）。
 * @param {ArrayBuffer} buffer 文件内容
 * @returns {Promise<string>} SHA-256
 */
export async function sha256HexOfBuffer(buffer) {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error('当前浏览器不支持 WebCrypto，无法计算文件 SHA-256')
  }
  const digest = await globalThis.crypto.subtle.digest('SHA-256', buffer)
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('')
}

/**
 * 计算浏览器 File 的 SHA-256（小写十六进制）。
 * @param {File} file 浏览器文件对象
 * @returns {Promise<string>} SHA-256
 */
export async function sha256HexOfFile(file) {
  if (!file) {
    throw new Error('缺少文件，无法计算 SHA-256')
  }
  if (typeof file.arrayBuffer === 'function') {
    return sha256HexOfBuffer(await file.arrayBuffer())
  }
  const buffer = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = event => resolve(event.target.result)
    reader.onerror = () => reject(new Error('读取文件失败: ' + file.name))
    reader.readAsArrayBuffer(file)
  })
  return sha256HexOfBuffer(buffer)
}
