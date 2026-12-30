<template>
  <div class="service-image-url-field">
    <el-upload
      :show-file-list="false"
      :http-request="handleUpload"
      :before-upload="beforeUpload"
      :on-error="handleError"
      :disabled="disabled || uploading"
      accept="image/jpeg,image/png,image/webp"
    >
      <el-button
        size="small"
        icon="el-icon-upload2"
        :loading="uploading"
        :disabled="disabled || uploading"
      >{{ value ? '重新上传图片' : '上传图片' }}</el-button>
      <div slot="tip" class="el-upload__tip">
        JPEG / PNG / WebP，≤10MB；经 EDD-OSS 直传 COS，上传成功仅回填图片 URL 字符串
      </div>
    </el-upload>
  </div>
</template>

<script>
import { generateExploreAsset, completeExploreAsset } from '@/api/cms/explore'
import { parseHttpsUrl, isHostAllowed } from '@/utils/cms/serviceTarget'

const MAX_FILE_SIZE = 10 * 1024 * 1024

// 与 EDD-OSS 后端 ImageMimeType 白名单一致
const ALLOWED_EXTENSIONS = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp']
}

export default {
  name: 'ServiceImageUrlField',
  props: {
    value: {
      type: String,
      default: ''
    },
    allowedHosts: {
      type: Array,
      default: () => []
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      uploading: false
    }
  },
  methods: {
    beforeUpload(file) {
      if (this.disabled || this.uploading) return false
      if (!this.resolveContentType(file)) {
        this.$modal.msgError('仅允许 JPEG / PNG / WebP 图片')
        return false
      }
      if (file.size > MAX_FILE_SIZE) {
        this.$modal.msgError('图片大小不能超过 10MB')
        return false
      }
      this.uploading = true
      return true
    },
    /**
     * 复用 EDD-OSS 默认素材上传链路：申请 → 浏览器直传 COS → 完成确认。
     * 上传成功仅取 accessUrl 回填 URL 字符串，不保存宽高/MIME/size。
     */
    async handleUpload(options) {
      const file = options.file
      const contentType = this.resolveContentType(file)
      if (!contentType) {
        this.uploading = false
        options.onError(new Error('仅允许 JPEG / PNG / WebP 图片'))
        return
      }
      let stage = '申请上传'
      try {
        const prepareResponse = await generateExploreAsset({
          originalFilename: file.name,
          contentType: contentType,
          size: file.size
        })
        const prepare = prepareResponse.data || {}
        if (!prepare.objectId || !prepare.uploadUrl) {
          throw new Error('素材服务未返回上传任务')
        }
        stage = '图片直传 COS'
        const uploadResponse = await fetch(prepare.uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': prepare.contentType || contentType },
          body: file
        })
        if (!uploadResponse.ok) {
          throw new Error('COS 返回 HTTP ' + uploadResponse.status)
        }
        stage = '完成确认'
        const completeResponse = await completeExploreAsset(prepare.objectId)
        const object = completeResponse.data || {}
        if (!object.accessUrl) {
          throw new Error('素材服务未返回 accessUrl')
        }
        this.warnIfHostNotAllowed(object.accessUrl)
        this.uploading = false
        this.$emit('input', object.accessUrl)
        options.onSuccess(completeResponse)
      } catch (error) {
        this.uploading = false
        const detail = error && error.message ? error.message : '未知错误'
        if (stage === '图片直传 COS') {
          this.$modal.msgError(`图片直传 COS 失败（${detail}）。请检查 Bucket CORS 是否允许当前站点 PUT、是否允许 Content-Type 请求头，或预签名地址是否过期。`)
        } else {
          this.$modal.msgError(stage + '失败：' + detail)
        }
        options.onError(error)
      }
    },
    resolveContentType(file) {
      const name = file.name || ''
      const ext = (name.indexOf('.') >= 0 ? name.split('.').pop() : '').toLowerCase()
      let contentType = (file.type || '').toLowerCase()
      if (!ALLOWED_EXTENSIONS[contentType]) {
        contentType = Object.keys(ALLOWED_EXTENSIONS)
          .find(mime => ALLOWED_EXTENSIONS[mime].indexOf(ext) >= 0)
      }
      if (!contentType) return null
      if (ALLOWED_EXTENSIONS[contentType].indexOf(ext) < 0) return null
      return contentType
    },
    warnIfHostNotAllowed(url) {
      const parsed = parseHttpsUrl(url)
      if (!parsed.valid) {
        this.$modal.msgWarning('图片 URL 不合法（必须为 HTTPS 绝对地址），保存时会被校验拒绝。')
        return
      }
      const allowed = (this.allowedHosts || [])
        .map(item => String(item || '').trim())
        .filter(Boolean)
      if (allowed.length === 0) {
        this.$modal.msgWarning('CMS 素材白名单为空（metadata.allowedAssetHosts 未配置），保存时可能被后端 105024 拒绝。')
        return
      }
      if (!isHostAllowed(parsed, allowed)) {
        this.$modal.msgWarning('素材域名 ' + parsed.host + ' 不在 CMS 白名单，保存时可能被后端 105024 拒绝。')
      }
    },
    handleError() {
      this.uploading = false
      this.$modal.msgError('图片上传失败，已保留原图片 URL，请重试')
    }
  }
}
</script>

<style scoped>
.service-image-url-field {
  display: inline-block;
}
.service-image-url-field .el-upload__tip {
  margin-top: 0;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}
</style>
