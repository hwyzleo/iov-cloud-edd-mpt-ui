<template>
  <detail-drawer
    :visible.sync="innerVisible"
    title="版本详情"
    size="640px"
    append-to-body
  >
    <div v-loading="loading" class="version-detail">
      <div class="detail-toolbar">
        <span class="detail-tip">详情查询失败时不会展示伪造数据；发布/策略生效不代表应用商店上架或用户安装成功。</span>
        <el-button size="mini" icon="el-icon-refresh" @click="reload">刷新详情</el-button>
      </div>

      <el-alert
        v-if="error"
        :title="error"
        type="error"
        :closable="false"
        show-icon
      />
      <div v-if="error" class="error-actions">
        <el-button size="mini" type="primary" plain icon="el-icon-refresh" @click="reload">重试</el-button>
      </div>

      <template v-else-if="hasDetail">
        <h4 class="detail-section-title">基本信息</h4>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="版本标识" :span="2">{{ detail.versionId || '-' }}</el-descriptions-item>
          <el-descriptions-item label="版本号">{{ detail.versionName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="构建号">{{ detail.buildNumber || '-' }}</el-descriptions-item>
          <el-descriptions-item label="平台">{{ platformLabel(detail.platform, metadata) }}</el-descriptions-item>
          <el-descriptions-item label="渠道">{{ channelLabel(detail.channel, detail.platform, metadata) }}</el-descriptions-item>
          <el-descriptions-item label="更新类型">
            <el-tag :type="updateTypeTagType(detail.updateType)" size="mini">{{ updateTypeLabel(detail.updateType) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="statusTagType(detail.status)" size="mini">{{ statusLabel(detail.status) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="渠道确认" :span="2">
            <el-tag :type="detail.channelConfirmed ? 'success' : 'info'" size="mini">
              {{ detail.channelConfirmed ? '已确认' : '未确认' }}
            </el-tag>
            <span v-if="detail.channelConfirmed" class="inline-meta">
              {{ detail.channelConfirmedBy || '-' }} / {{ formatTime(detail.channelConfirmedAt) }}
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="发布信息" :span="2">
            <span v-if="detail.publishedAt || detail.publishedBy">
              {{ detail.publishedBy || '-' }} / {{ formatTime(detail.publishedAt) }}
            </span>
            <span v-else>-</span>
          </el-descriptions-item>
          <el-descriptions-item label="停用信息" :span="2">
            <span v-if="detail.disabledAt || detail.disabledBy">
              {{ detail.disabledBy || '-' }} / {{ formatTime(detail.disabledAt) }}
            </span>
            <span v-else>-</span>
          </el-descriptions-item>
          <el-descriptions-item label="乐观锁版本">{{ detail.lockVersion }}</el-descriptions-item>
          <el-descriptions-item label="创建信息">
            {{ detail.createBy || '-' }} / {{ formatTime(detail.createTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="修改信息" :span="2">
            {{ detail.modifyBy || '-' }} / {{ formatTime(detail.modifyTime) }}
          </el-descriptions-item>
        </el-descriptions>

        <h4 class="detail-section-title">更新说明</h4>
        <div class="notes-block">{{ zhReleaseNotes }}</div>
        <div v-if="otherNotes.length > 0" class="other-notes">
          <div v-for="item in otherNotes" :key="item.locale" class="other-note-line">
            <span class="other-note-locale">{{ item.locale }}</span>
            <span>{{ item.text }}</span>
          </div>
        </div>

        <h4 class="detail-section-title">商店地址</h4>
        <div class="store-url">{{ detail.storeUrl || '-' }}</div>

        <h4 class="detail-section-title">扩展字段 ext</h4>
        <pre class="json-block">{{ extText }}</pre>
      </template>
    </div>

    <template slot="footer">
      <el-button size="mini" @click="innerVisible = false">关闭</el-button>
    </template>
  </detail-drawer>
</template>

<script>
import { getAppVersion } from '@/api/cms/appVersion'
import {
  channelLabel,
  formatAppVersionTime,
  formatSnapshotJson,
  platformLabel,
  resolveAppVersionError,
  statusLabel,
  statusTagType,
  updateTypeLabel,
  updateTypeTagType
} from '@/utils/cms/appVersion'

export default {
  name: 'VersionDetailDrawer',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    versionId: {
      type: String,
      default: ''
    },
    metadata: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      loading: false,
      error: '',
      detail: {}
    }
  },
  computed: {
    innerVisible: {
      get() {
        return this.visible
      },
      set(value) {
        this.$emit('update:visible', value)
      }
    },
    hasDetail() {
      return !!(this.detail && this.detail.versionId)
    },
    zhReleaseNotes() {
      const notes = this.detail.releaseNotes
      if (notes && typeof notes === 'object' && !Array.isArray(notes) && notes['zh-CN']) {
        return notes['zh-CN']
      }
      return '（无中文更新说明）'
    },
    otherNotes() {
      const notes = this.detail.releaseNotes
      if (!notes || typeof notes !== 'object' || Array.isArray(notes)) {
        return []
      }
      return Object.keys(notes)
        .filter(key => key !== 'zh-CN')
        .map(key => ({ locale: key, text: notes[key] }))
    },
    extText() {
      if (this.detail.ext === null || this.detail.ext === undefined) {
        return '无扩展字段'
      }
      return formatSnapshotJson(this.detail.ext)
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.load()
      }
    },
    versionId(value) {
      if (this.visible && value) {
        this.load()
      }
    }
  },
  methods: {
    platformLabel,
    channelLabel,
    statusLabel,
    statusTagType,
    updateTypeLabel,
    updateTypeTagType,
    formatTime(value) {
      return formatAppVersionTime(value)
    },
    reload() {
      this.load()
    },
    load() {
      if (!this.versionId) {
        this.detail = {}
        this.error = '缺少版本标识，请刷新列表后重试'
        return
      }
      this.loading = true
      this.error = ''
      this.detail = {}
      getAppVersion(this.versionId)
        .then(response => {
          const data = (response && response.data) || null
          if (!data || !data.versionId) {
            this.error = '版本不存在或已被移除'
            return
          }
          this.detail = data
        })
        .catch(error => {
          const resolved = resolveAppVersionError(error, '版本详情加载失败，请稍后重试')
          this.detail = {}
          this.error = resolved.displayText
          if (resolved.shouldRefreshList) {
            this.$emit('refresh')
          }
        })
        .finally(() => {
          this.loading = false
        })
    }
  }
}
</script>

<style lang="scss" scoped>
.version-detail {
  padding-bottom: 16px;
  min-height: 200px;
}

.detail-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.detail-tip {
  color: #64748b;
  font-size: 12px;
  line-height: 18px;
}

.error-actions {
  margin-top: 12px;
}

.detail-section-title {
  margin: 20px 0 8px;
  font-size: 14px;
  font-weight: 600;
  color: #0f172a;
}

.inline-meta {
  margin-left: 8px;
  color: #64748b;
  font-size: 12px;
}

.notes-block {
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #f8fafc;
  color: #334155;
  font-size: 13px;
  line-height: 20px;
  white-space: pre-wrap;
  word-break: break-word;
}

.other-notes {
  margin-top: 8px;
  padding: 8px 12px;
  border: 1px dashed #e2e8f0;
  border-radius: 6px;
}

.other-note-line {
  display: flex;
  gap: 8px;
  padding: 4px 0;
  color: #475569;
  font-size: 12px;
  line-height: 18px;
  white-space: pre-wrap;
  word-break: break-word;
}

.other-note-locale {
  flex: 0 0 auto;
  font-weight: 600;
  color: #0f172a;
}

.store-url {
  color: #0284c7;
  font-size: 13px;
  line-height: 20px;
  word-break: break-all;
}

.json-block {
  margin: 0;
  padding: 12px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #f8fafc;
  color: #334155;
  font-family: 'Space Grotesk', 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
  line-height: 18px;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 260px;
  overflow: auto;
}
</style>
