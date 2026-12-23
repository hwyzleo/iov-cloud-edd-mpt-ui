/**
 * 社区管理 · 帖子地点展示与录入工具（MKT-COMM-DSN-CR-011）。
 *
 * 与后端契约保持一致：
 * - CommPostView.location（可为 null）：poiId / name / address / longitude / latitude / coordType；
 * - CommOperatorPostRequest.location（可为 null）：null 或全空表示未定位（编辑时清空）；
 * - coordType 取值：GCJ-02 / BD-09 / WGS-84；
 * - 经纬度成对填写，经度 [-180, 180]、纬度 [-90, 90]；
 * - poiId ≤ 64、name ≤ 128、address ≤ 255。
 */

export const COORD_TYPE_OPTIONS = [
  { label: 'GCJ-02（高德/腾讯）', value: 'GCJ-02' },
  { label: 'BD-09（百度）', value: 'BD-09' },
  { label: 'WGS-84（GPS）', value: 'WGS-84' }
]

export const COORD_TYPE_VALUES = COORD_TYPE_OPTIONS.map(item => item.value)

const LIMITS = {
  poiId: 64,
  name: 128,
  address: 255
}

function hasValue(value) {
  return value !== null && value !== undefined && String(value).trim() !== ''
}

function textValue(value) {
  return hasValue(value) ? String(value).trim() : ''
}

/**
 * 空白地点表单（新增发帖默认值）
 *
 * @returns {object} 地点表单
 */
export function emptyLocationForm() {
  return { poiId: '', name: '', address: '', longitude: '', latitude: '', coordType: '' }
}

/**
 * 地点是否为空（全部字段未填写；0 视为有效值）
 *
 * @param {object|null} location 地点对象
 * @returns {boolean} 是否未定位
 */
export function isLocationEmpty(location) {
  const data = location || {}
  return !hasValue(data.poiId) &&
    !hasValue(data.name) &&
    !hasValue(data.address) &&
    !hasValue(data.longitude) &&
    !hasValue(data.latitude) &&
    !hasValue(data.coordType)
}

/**
 * 列表/详情行地点转编辑表单（数字统一转字符串便于输入框展示）
 *
 * @param {object|null} location 行地点
 * @returns {object} 地点表单
 */
export function normalizeLocationForm(location) {
  const data = location || {}
  return {
    poiId: textValue(data.poiId),
    name: textValue(data.name),
    address: textValue(data.address),
    longitude: hasValue(data.longitude) ? String(data.longitude) : '',
    latitude: hasValue(data.latitude) ? String(data.latitude) : '',
    coordType: textValue(data.coordType)
  }
}

/**
 * 列表「地点」列展示文案：优先地点名称，其次地址、POI、坐标；未定位显示 '-'
 *
 * @param {object|null} location 地点对象
 * @returns {string} 展示文案
 */
export function postLocationLabel(location) {
  if (isLocationEmpty(location)) {
    return '-'
  }
  const data = location || {}
  if (textValue(data.name)) {
    return textValue(data.name)
  }
  if (textValue(data.address)) {
    return textValue(data.address)
  }
  if (textValue(data.poiId)) {
    return textValue(data.poiId)
  }
  if (hasValue(data.longitude) && hasValue(data.latitude)) {
    return textValue(data.longitude) + ', ' + textValue(data.latitude)
  }
  return textValue(data.coordType) || '-'
}

/**
 * 完整地点详情文案（详情弹窗与列表悬浮提示）
 *
 * @param {object|null} location 地点对象
 * @returns {string} 详情文案，未定位显示 '-'
 */
export function postLocationDetailText(location) {
  if (isLocationEmpty(location)) {
    return '-'
  }
  const data = location || {}
  const parts = []
  const name = textValue(data.name)
  const address = textValue(data.address)
  const poiId = textValue(data.poiId)
  const coordType = textValue(data.coordType)
  if (name) parts.push(name)
  if (address) parts.push(address)
  if (poiId) parts.push('POI ' + poiId)
  if (hasValue(data.longitude) && hasValue(data.latitude)) {
    const coord = textValue(data.longitude) + ', ' + textValue(data.latitude)
    parts.push(coordType ? coord + '（' + coordType + '）' : coord)
  } else if (coordType) {
    parts.push(coordType)
  }
  return parts.length > 0 ? parts.join(' · ') : '-'
}

/**
 * 校验地点表单并组装提交 payload；空地点返回 null（新增未定位 / 编辑清空）
 *
 * 校验规则与后端 CommPostLocation.validate 保持一致，仅做前端即时提示，
 * 后端 104011 / 104003 仍为最终权威校验。
 *
 * @param {object|null} location 地点表单
 * @returns {object|null} payload.location
 * @throws {Error} 校验失败（message 为中文提示）
 */
export function buildLocationPayload(location) {
  if (isLocationEmpty(location)) {
    return null
  }
  const data = location || {}
  const poiId = textValue(data.poiId)
  const name = textValue(data.name)
  const address = textValue(data.address)
  const coordType = textValue(data.coordType)
  if (poiId.length > LIMITS.poiId) {
    throw new Error('POI 标识长度不得超过 ' + LIMITS.poiId)
  }
  if (name.length > LIMITS.name) {
    throw new Error('地点名称长度不得超过 ' + LIMITS.name)
  }
  if (address.length > LIMITS.address) {
    throw new Error('地点地址长度不得超过 ' + LIMITS.address)
  }
  const hasLongitude = hasValue(data.longitude)
  const hasLatitude = hasValue(data.latitude)
  if (hasLongitude !== hasLatitude) {
    throw new Error('经纬度必须同时填写')
  }
  let longitude = null
  let latitude = null
  if (hasLongitude) {
    longitude = Number(textValue(data.longitude))
    latitude = Number(textValue(data.latitude))
    if (!Number.isFinite(longitude)) {
      throw new Error('经度必须是数字')
    }
    if (!Number.isFinite(latitude)) {
      throw new Error('纬度必须是数字')
    }
    if (longitude < -180 || longitude > 180) {
      throw new Error('经度必须在 -180 到 180 之间')
    }
    if (latitude < -90 || latitude > 90) {
      throw new Error('纬度必须在 -90 到 90 之间')
    }
    if (!coordType) {
      throw new Error('填写经纬度时必须选择坐标系')
    }
  }
  if (coordType && !COORD_TYPE_VALUES.includes(coordType)) {
    throw new Error('坐标系不支持: ' + coordType)
  }
  return { poiId, name, address, longitude, latitude, coordType }
}
