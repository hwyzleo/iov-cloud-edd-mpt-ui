<template>
  <el-dialog
    title="确认渠道"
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
      title="确认该版本已在应用商店可下载"
      description="确认后记录确认人与确认时间；仅代表渠道可下载，不代表用户已安装成功。"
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
      <el-button type="primary" size="small" :loading="submitting" :disabled="!version" @click="handleSubmit">
        确认渠道
      </el-button>
    </div>
  </el-dialog>
</template>

<script>
import { confirmAppVersionChannel } from '@/api/cms/appVersion'
import {
  resolveAppVersionError,
  statusLabel,
  updateTypeLabel
} from '@/utils/cms/appVersion'

export default {
  name: 'ConfirmChannelDialog',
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
      confirmAppVersionChannel(this.version.versionId, { lockVersion: this.version.lockVersion })
        .then(response => {
          const data = (response && response.data) || null
          this.$modal.msgSuccess('渠道确认成功')
          this.updateVisible(false)
          this.$emit('success', data)
        })
        .catch(error => {
          const resolved = resolveAppVersionError(error, '渠道确认失败，请稍后重试')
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
