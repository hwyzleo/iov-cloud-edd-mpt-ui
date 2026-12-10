<template>
  <div class="comm-image-upload">
    <div class="image-grid">
      <div v-for="(url, index) in urls" :key="url + '-' + index" class="image-cell">
        <img :src="url" alt="">
        <div class="image-actions">
          <el-button type="text" icon="el-icon-zoom-in" @click="openPreview(url)" />
          <el-button type="text" icon="el-icon-delete" class="danger-text" @click="remove(index)" />
        </div>
      </div>
      <el-upload
        v-if="urls.length < limit"
        class="image-uploader"
        :show-file-list="false"
        :multiple="true"
        :http-request="handleUpload"
        :before-upload="beforeUpload"
        accept="image/jpeg,image/png,image/webp"
      >
        <div class="image-uploader-inner">
          <i v-if="uploading === 0" class="el-icon-plus" />
          <i v-else class="el-icon-loading" />
          <span class="image-uploader-text">{{ uploading > 0 ? '上传中(' + uploading + ')' : '上传图片' }}</span>
        </div>
      </el-upload>
    </div>
    <div class="form-hint">
      已上传 {{ urls.length }} / {{ limit }} 张；支持 JPEG / PNG / WebP（≤10MB），经 EDD-OSS 直传 COS 后自动填充图片地址，无需手工粘贴
    </div>
    <el-dialog :visible.sync="previewVisible" title="图片预览" width="720px" append-to-body>
      <img :src="previewUrl" style="display: block; max-width: 100%; margin: 0 auto" alt="">
    </el-dialog>
  </div>
</template>

<script>
import { generateCommImage, completeCommImage } from '@/api/comm'

const MAX_FILE_SIZE = 10 * 1024 * 1024

// 与后端 CommAssetAppService 白名单一致
const ALLOWED_EXTENSIONS = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp']
}

export default {
  name: 'CommImageUpload',
  props: {
    // 图片 accessUrl 列表（顺序即展示顺序）
    value: {
      type: Array,
      default: () => []
    },
    limit: {
      type: Number,
      default: 9
    }
  },
  data() {
    return {
      urls: [],
      uploading: 0,
      previewVisible: false,
      previewUrl: '',
      // 串行上传队列：多选时逐个上传，避免并发覆盖列表
      queue: Promise.resolve()
    }
  },
  watch: {
    value: {
      handler(val) {
        this.urls = Array.isArray(val) ? val.slice() : []
      },
      deep: true,
      immediate: true
    }
  },
  methods: {
    beforeUpload(file) {
      if (!this.resolveContentType(file)) {
        this.$modal.msgError('仅允许 JPEG / PNG / WebP 图片')
        return false
      }
      if (file.size > MAX_FILE_SIZE) {
        this.$modal.msgError('图片大小不能超过 10MB')
        return false
      }
      if (this.urls.length + this.uploading >= this.limit) {
        this.$modal.msgError('最多上传 ' + this.limit + ' 张图片')
        return false
      }
      return true
    },
    /**
     * EDD-OSS 直传：申请预签名 PUT → 浏览器直传 COS → 完成确认取 accessUrl。
     * 不经过 MPT 网关注入的文件服务，避免找不到服务。
     */
    handleUpload(options) {
      this.uploading++
      this.queue = this.queue
        .then(() => this.uploadFile(options))
        .catch(() => {})
        .then(() => {
          this.uploading--
        })
    },
    async uploadFile(options) {
      const file = options.file
      const contentType = this.resolveContentType(file)
      if (!contentType) {
        this.$modal.msgError('仅允许 JPEG / PNG / WebP 图片')
        options.onError(new Error('不支持的图片格式'))
        return
      }
      let stage = '申请上传'
      try {
        const prepareResponse = await generateCommImage({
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
          method: prepare.httpMethod || 'PUT',
          headers: { 'Content-Type': prepare.contentType || contentType },
          body: file
        })
        if (!uploadResponse.ok) {
          throw new Error('COS 返回 HTTP ' + uploadResponse.status)
        }
        stage = '完成确认'
        const completeResponse = await completeCommImage(prepare.objectId)
        const object = completeResponse.data || {}
        if (!object.accessUrl) {
          throw new Error('素材服务未返回 accessUrl')
        }
        const next = this.urls.concat([object.accessUrl])
        this.urls = next
        this.$emit('input', next.slice())
        options.onSuccess(completeResponse)
      } catch (error) {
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
    remove(index) {
      const next = this.urls.slice()
      next.splice(index, 1)
      this.urls = next
      this.$emit('input', next.slice())
    },
    openPreview(url) {
      this.previewUrl = url
      this.previewVisible = true
    }
  }
}
</script>

<style scoped>
.image-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.image-cell {
  position: relative;
  width: 104px;
  height: 104px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  overflow: hidden;
  background: #fafafa;
}
.image-cell img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.image-actions {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  justify-content: space-around;
  background: rgba(0, 0, 0, 0.45);
  opacity: 0;
  transition: opacity 0.2s;
}
.image-cell:hover .image-actions {
  opacity: 1;
}
.image-actions .el-button {
  color: #fff;
  padding: 4px;
}
.image-actions .danger-text {
  color: #ffd04b;
}
.image-uploader-inner {
  width: 104px;
  height: 104px;
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #8c939d;
  background: #fbfdff;
  cursor: pointer;
}
.image-uploader-inner i {
  font-size: 22px;
}
.image-uploader-text {
  margin-top: 4px;
  font-size: 12px;
}
.image-uploader-inner:hover {
  border-color: #409eff;
  color: #409eff;
}
.form-hint {
  margin-top: 6px;
  color: #e6a23c;
  font-size: 12px;
}
</style>
