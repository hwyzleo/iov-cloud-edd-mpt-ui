import request from '@/utils/request'

// 分页查询私有资源包（EDD-OSS-DSN-CR-005 §8.2）
export function listPrivatePackage(query) {
  return request({
    url: '/edd-oss/api/mpt/private-package/v1/objects/list',
    method: 'get',
    params: query
  })
}

// 查询私有资源包详情（EDD-OSS-DSN-CR-005 §8.2）
export function getPrivatePackage(objectId) {
  return request({
    url: '/edd-oss/api/mpt/private-package/v1/objects/' + objectId,
    method: 'get'
  })
}

// 申请受控短期下载地址（EDD-OSS-DSN-CR-005 §8.2）
export function generatePrivatePackageDownloadUrl(objectId) {
  return request({
    url: '/edd-oss/api/mpt/private-package/v1/objects/' + objectId + '/download-url',
    method: 'post'
  })
}

// 删除私有资源包（EDD-OSS-DSN-CR-005 §8.2）
export function delPrivatePackage(objectId) {
  return request({
    url: '/edd-oss/api/mpt/private-package/v1/objects/' + objectId,
    method: 'delete'
  })
}
