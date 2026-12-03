import request from '@/utils/request'

// MKT-MALL 商城管理（MPT）
// 权限点：mkt:mall:query / add / edit
const BASE = '/mkt-mall/api/mpt/mall/v1'

export function getMallMetadata() {
  return request({
    url: BASE + '/mall-metadata',
    method: 'get'
  })
}

// ---------------- 频道 ----------------
export function listMallChannels() {
  return request({
    url: BASE + '/channels',
    method: 'get'
  })
}

export function createMallChannel(data) {
  return request({
    url: BASE + '/channels',
    method: 'post',
    data: data
  })
}

export function updateMallChannel(channelCode, data) {
  return request({
    url: BASE + '/channels/' + channelCode,
    method: 'put',
    data: data
  })
}

// ---------------- 轮播图 ----------------
export function listMallBanners() {
  return request({
    url: BASE + '/banners',
    method: 'get'
  })
}

export function createMallBanner(data) {
  return request({
    url: BASE + '/banners',
    method: 'post',
    data: data
  })
}

export function updateMallBanner(bannerId, data) {
  return request({
    url: BASE + '/banners/' + bannerId,
    method: 'put',
    data: data
  })
}

// ---------------- 专题 ----------------
export function listMallTopics() {
  return request({
    url: BASE + '/topics',
    method: 'get'
  })
}

export function getMallTopic(topicId) {
  return request({
    url: BASE + '/topics/' + topicId,
    method: 'get'
  })
}

export function createMallTopic(data) {
  return request({
    url: BASE + '/topics',
    method: 'post',
    data: data
  })
}

export function updateMallTopic(topicId, data) {
  return request({
    url: BASE + '/topics/' + topicId,
    method: 'put',
    data: data
  })
}

// ---------------- 商品 ----------------
export function listMallProducts(query) {
  return request({
    url: BASE + '/products',
    method: 'get',
    params: query
  })
}

export function getMallProduct(productId) {
  return request({
    url: BASE + '/products/' + productId,
    method: 'get'
  })
}

export function createMallProduct(data) {
  return request({
    url: BASE + '/products',
    method: 'post',
    data: data
  })
}

export function updateMallProduct(productId, data) {
  return request({
    url: BASE + '/products/' + productId,
    method: 'put',
    data: data
  })
}

// ---------------- 类目 ----------------
export function listMallCategories() {
  return request({
    url: BASE + '/categories',
    method: 'get'
  })
}

export function createMallCategory(data) {
  return request({
    url: BASE + '/categories',
    method: 'post',
    data: data
  })
}

export function updateMallCategory(categoryId, data) {
  return request({
    url: BASE + '/categories/' + categoryId,
    method: 'put',
    data: data
  })
}

export function updateMallCategoryStatus(categoryId, status) {
  return request({
    url: BASE + '/categories/' + categoryId + '/status',
    method: 'put',
    data: { status: status }
  })
}

export function getMallProductCategory(productId) {
  return request({
    url: BASE + '/products/' + productId + '/category',
    method: 'get'
  })
}

export function assignMallProductCategory(productId, categoryId) {
  return request({
    url: BASE + '/products/' + productId + '/category',
    method: 'put',
    data: { categoryId: categoryId }
  })
}

// ---------------- 推荐位 ----------------
export function listMallRecommendSlots(query) {
  return request({
    url: BASE + '/recommend-slots',
    method: 'get',
    params: query
  })
}

export function createMallRecommendSlot(data) {
  return request({
    url: BASE + '/recommend-slots',
    method: 'post',
    data: data
  })
}

export function updateMallRecommendSlot(slotId, data) {
  return request({
    url: BASE + '/recommend-slots/' + slotId,
    method: 'put',
    data: data
  })
}

export function updateMallRecommendSlotStatus(slotId, status) {
  return request({
    url: BASE + '/recommend-slots/' + slotId + '/status',
    method: 'put',
    data: { status: status }
  })
}

// ---------------- 订单 ----------------
export function listMallOrders(query) {
  return request({
    url: BASE + '/orders',
    method: 'get',
    params: query
  })
}

export function getMallOrder(orderId) {
  return request({
    url: BASE + '/orders/' + orderId,
    method: 'get'
  })
}

export function updateMallOrderStatus(orderId, status) {
  return request({
    url: BASE + '/orders/' + orderId + '/status',
    method: 'put',
    data: { status: status }
  })
}

// ---------------- 素材 ----------------
export function generateMallAsset(data) {
  return request({
    url: BASE + '/assets/uploads',
    method: 'post',
    data: data
  })
}

export function completeMallAsset(objectId) {
  return request({
    url: BASE + '/assets/uploads/' + objectId + '/complete',
    method: 'post'
  })
}
