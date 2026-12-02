import request from '@/utils/request'

// 分页查询视频对象（EDD-OSS-DSN-CR-004 §8.2）
export function listVideoObject(query) {
  return request({
    url: '/edd-oss/api/mpt/video/v1/objects/list',
    method: 'get',
    params: query
  })
}

// 查询视频对象完整详情（EDD-OSS-DSN-CR-004 §8.2）
export function getVideoObject(objectId) {
  return request({
    url: '/edd-oss/api/mpt/video/v1/objects/' + objectId,
    method: 'get'
  })
}

// 获取视频播放预览信息（EDD-OSS-DSN-CR-004 §8.2）
export function previewVideoObject(objectId) {
  return request({
    url: '/edd-oss/api/mpt/video/v1/objects/' + objectId + '/preview',
    method: 'get'
  })
}

// 删除视频对象（EDD-OSS-DSN-CR-004 §8.2）
export function delVideoObject(objectId) {
  return request({
    url: '/edd-oss/api/mpt/video/v1/objects/' + objectId,
    method: 'delete'
  })
}

// 申请视频上传（服务端固定归属 edd-oss，EDD-OSS-DSN-CR-004 §8.2）
export function generateVideoUpload(data) {
  return request({
    url: '/edd-oss/api/mpt/video/v1/objects/uploads',
    method: 'post',
    data: data
  })
}

// 完成视频上传核验（EDD-OSS-DSN-CR-004 §8.2）
export function completeVideoUpload(objectId) {
  return request({
    url: '/edd-oss/api/mpt/video/v1/objects/uploads/' + objectId + '/complete',
    method: 'post'
  })
}
