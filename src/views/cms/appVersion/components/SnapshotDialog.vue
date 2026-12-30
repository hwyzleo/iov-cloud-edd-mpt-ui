<template>
  <el-dialog
    title="操作快照（只读）"
    :visible="visible"
    width="900px"
    append-to-body
    @update:visible="updateVisible"
    @close="updateVisible(false)"
  >
    <template v-if="log">
      <el-descriptions :column="2" border size="small" class="mb8">
        <el-descriptions-item label="日志标识">{{ log.logId || '-' }}</el-descriptions-item>
        <el-descriptions-item label="操作时间">{{ formatTime(log.operatedAt) }}</el-descriptions-item>
        <el-descriptions-item label="对象类型">{{ objectTypeLabel(log.objectType) }}</el-descriptions-item>
        <el-descriptions-item label="对象标识">{{ log.objectId || '-' }}</el-descriptions-item>
        <el-descriptions-item label="动作">{{ actionLabel(log.action) }}</el-descriptions-item>
        <el-descriptions-item label="操作人">{{ log.operator || '-' }}</el-descriptions-item>
        <el-descriptions-item label="前后状态" :span="2">
          {{ formatLogStatusTransition(log.beforeStatus, log.afterStatus) }}
        </el-descriptions-item>
      </el-descriptions>

      <el-row :gutter="12">
        <el-col :span="12">
          <div class="snapshot-card">
            <div class="snapshot-card-header">
              <span>操作前快照 before_snapshot</span>
              <el-button
                size="mini"
                type="text"
                icon="el-icon-document-copy"
                :disabled="!hasBefore"
                @click="copyText(beforeText)"
              >复制</el-button>
            </div>
            <pre class="snapshot-pre">{{ beforeText }}</pre>
          </div>
        </el-col>
        <el-col :span="12">
          <div class="snapshot-card">
            <div class="snapshot-card-header">
              <span>操作后快照 after_snapshot</span>
              <el-button
                size="mini"
                type="text"
                icon="el-icon-document-copy"
                :disabled="!hasAfter"
                @click="copyText(afterText)"
              >复制</el-button>
            </div>
            <pre class="snapshot-pre">{{ afterText }}</pre>
          </div>
        </el-col>
      </el-row>
      <div class="snapshot-tip">快照为服务端返回的 JSON 只读展示，页面不提供修改或删除入口。</div>
    </template>
    <el-empty v-else description="暂无操作记录" :image-size="80" />

    <div slot="footer" class="dialog-footer">
      <el-button size="small" @click="updateVisible(false)">关 闭</el-button>
    </div>
  </el-dialog>
</template>

<script>
import {
  actionLabel,
  formatAppVersionTime,
  formatLogStatusTransition,
  formatSnapshotJson,
  objectTypeLabel
} from '@/utils/cms/appVersion'

export default {
  name: 'SnapshotDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    log: {
      type: Object,
      default: null
    }
  },
  computed: {
    hasBefore() {
      return !!(this.log && this.log.beforeSnapshot !== null && this.log.beforeSnapshot !== undefined && this.log.beforeSnapshot !== '')
    },
    hasAfter() {
      return !!(this.log && this.log.afterSnapshot !== null && this.log.afterSnapshot !== undefined && this.log.afterSnapshot !== '')
    },
    beforeText() {
      return formatSnapshotJson(this.log ? this.log.beforeSnapshot : null)
    },
    afterText() {
      return formatSnapshotJson(this.log ? this.log.afterSnapshot : null)
    }
  },
  methods: {
    objectTypeLabel,
    actionLabel,
    formatLogStatusTransition,
    formatTime(value) {
      return formatAppVersionTime(value)
    },
    updateVisible(value) {
      this.$emit('update:visible', value)
    },
    copyText(text) {
      if (!text || text === '无快照') {
        return
      }
      const notify = () => this.$modal.msgSuccess('已复制到剪贴板')
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(notify).catch(() => this.fallbackCopy(text, notify))
        return
      }
      this.fallbackCopy(text, notify)
    },
    fallbackCopy(text, notify) {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        notify()
      } finally {
        document.body.removeChild(textarea)
      }
    }
  }
}
</script>

<style lang="scss" scoped>
.mb8 {
  margin-bottom: 12px;
}

.snapshot-card {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #ffffff;
  overflow: hidden;
}

.snapshot-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #f1f5f9;
  color: #475569;
  font-size: 12px;
  font-weight: 600;
}

.snapshot-pre {
  margin: 0;
  padding: 12px;
  min-height: 220px;
  max-height: 460px;
  overflow: auto;
  color: #334155;
  font-family: 'Space Grotesk', 'SFMono-Regular', Consolas, monospace;
  font-size: 12px;
  line-height: 18px;
  white-space: pre-wrap;
  word-break: break-word;
}

.snapshot-tip {
  margin-top: 10px;
  color: #64748b;
  font-size: 12px;
  line-height: 18px;
}
</style>
