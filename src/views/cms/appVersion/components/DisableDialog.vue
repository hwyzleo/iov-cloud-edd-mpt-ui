<template>
  <el-dialog
    title="停用版本"
    :visible="visible"
    width="560px"
    append-to-body
    :close-on-click-modal="false"
    @update:visible="updateVisible"
    @close="updateVisible(false)"
  >
    <el-alert
      type="warning"
      :closable="false"
      show-icon
      class="mb8"
      title="停用后客户端不再获取该版本更新；已安装 App 不会自动降级。"
      description="停用不会删除版本记录；策略也不会自动调整。如需恢复，可重新发布该版本。"
    />
    <el-alert
      v-if="submitError"
      type="error"
      :closable="false"
      show-icon
      class="mb8"
      :title="submitError"
    >
      <el-button
        v-if="errorMeta && errorMeta.shouldReloadDetail"
        size="mini"
        icon="el-icon-refresh"
        @click="handleReloadLatest"
      >刷新最新数据</el-button>
    </el-alert>
    <el-descriptions v-if="version" :column="2" border size="small">
      <el-descriptions-item label="版本号">{{ version.versionName || '-' }}</el-descriptions-item>
      <el-descriptions-item label="构建号">{{ version.buildNumber || '-' }}</el-descriptions-item>
      <el-descriptions-item label="更新类型">{{ updateTypeLabel(version.updateType) }}</el-descriptions-item>
      <el-descriptions-item label="当前状态">{{ statusLabel(version.status) }}</el-descriptions-item>
    </el-descriptions>

    <div slot="footer" class="dialog-footer">
      <el-button size="small" @click="updateVisible(false)">取 消</el-button>
      <el-button type="danger" size="small" :loading="submitting" :disabled="!version" @click="handleSubmit">
        确认停用
      </el-button>
    </div>
  </el-dialog>
</template>

<script>
import { disableAppVersion } from '@/api/cms/appVersion'
import {
  resolveAppVersionError,
  statusLabel,
  updateTypeLabel
} from '@/utils/cms/appVersion'

export default {
  name: 'DisableDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    version: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      submitting: false,
      submitError: '',
      errorMeta: null
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.submitError = ''
        this.errorMeta = null
        this.submitting = false
      }
    }
  },
  methods: {
    updateTypeLabel,
    statusLabel,
    updateVisible(value) {
      this.$emit('update:visible', value)
    },
    handleSubmit() {
      if (!this.version || !this.version.versionId) {
        this.$modal.msgWarning('缺少版本标识，请刷新列表后重试')
        return
      }
      this.submitting = true
      this.submitError = ''
      this.errorMeta = null
      disableAppVersion(this.version.versionId, { lockVersion: this.version.lockVersion })
        .then(response => {
          const data = (response && response.data) || null
          this.$modal.msgSuccess('版本停用成功')
          this.updateVisible(false)
          this.$emit('success', data)
        })
        .catch(error => {
          const resolved = resolveAppVersionError(error, '版本停用失败，请稍后重试')
          this.submitError = resolved.displayText
          this.errorMeta = resolved
          if (resolved.shouldCloseDialog) {
            this.$modal.msgError(resolved.displayText)
            this.updateVisible(false)
            this.$emit('refresh')
          } else if (resolved.shouldRefreshList) {
            this.$emit('refresh')
          }
        })
        .finally(() => {
          this.submitting = false
        })
    },
    handleReloadLatest() {
      this.updateVisible(false)
      this.$emit('refresh')
    }
  }
}
</script>

<style lang="scss" scoped>
.mb8 {
  margin-bottom: 12px;
}
</style>
