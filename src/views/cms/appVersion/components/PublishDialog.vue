<template>
  <el-dialog
    title="发布版本"
    :visible="visible"
    width="580px"
    append-to-body
    :close-on-click-modal="false"
    @update:visible="updateVisible"
    @close="updateVisible(false)"
  >
    <el-alert
      type="info"
      :closable="false"
      show-icon
      class="mb8"
      title="发布后客户端检查更新时可获取到该版本；后台发布不代表应用商店已上架或用户已安装成功。"
    />
    <el-alert
      v-if="forceUnconfirmed"
      type="warning"
      :closable="false"
      show-icon
      class="mb8"
      title="强制更新版本发布前需先确认渠道可下载，请先完成渠道确认。"
    />
    <el-alert
      v-if="policyWarning"
      type="warning"
      :closable="false"
      show-icon
      class="mb8"
      :title="policyWarning"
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
      <el-descriptions-item label="更新类型">
        <el-tag :type="updateTypeTagType(version.updateType)" size="mini">{{ updateTypeLabel(version.updateType) }}</el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="渠道确认">
        <el-tag :type="version.channelConfirmed ? 'success' : 'info'" size="mini">
          {{ version.channelConfirmed ? '已确认' : '未确认' }}
        </el-tag>
      </el-descriptions-item>
      <el-descriptions-item label="当前状态">{{ statusLabel(version.status) }}</el-descriptions-item>
      <el-descriptions-item label="乐观锁版本">{{ version.lockVersion }}</el-descriptions-item>
    </el-descriptions>

    <div slot="footer" class="dialog-footer">
      <el-button size="small" @click="updateVisible(false)">取 消</el-button>
      <el-button
        type="primary"
        size="small"
        :loading="submitting"
        :disabled="!version || forceUnconfirmed"
        @click="handleSubmit"
      >确认发布</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { publishAppVersion } from '@/api/cms/appVersion'
import {
  resolveAppVersionError,
  statusLabel,
  updateTypeLabel,
  updateTypeTagType
} from '@/utils/cms/appVersion'

export default {
  name: 'PublishDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    version: {
      type: Object,
      default: null
    },
    policyActive: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      submitting: false,
      submitError: '',
      errorMeta: null
    }
  },
  computed: {
    forceUnconfirmed() {
      return !!(this.version && this.version.updateType === 'FORCE' && this.version.channelConfirmed !== true)
    },
    policyWarning() {
      if (!this.policyActive || !this.version || this.version.channelConfirmed === true) {
        return ''
      }
      return '当前平台+渠道已启用强制策略，发布前需先确认渠道可下载；否则服务端将拒绝发布。'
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
    updateTypeTagType,
    statusLabel,
    updateVisible(value) {
      this.$emit('update:visible', value)
    },
    handleSubmit() {
      if (!this.version || !this.version.versionId) {
        this.$modal.msgWarning('缺少版本标识，请刷新列表后重试')
        return
      }
      if (this.forceUnconfirmed) {
        this.submitError = '强制更新版本发布前需先确认渠道可下载'
        return
      }
      this.submitting = true
      this.submitError = ''
      this.errorMeta = null
      publishAppVersion(this.version.versionId, { lockVersion: this.version.lockVersion })
        .then(response => {
          const data = (response && response.data) || null
          this.$modal.msgSuccess('版本发布成功')
          this.updateVisible(false)
          this.$emit('success', data)
        })
        .catch(error => {
          const resolved = resolveAppVersionError(error, '版本发布失败，请稍后重试')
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
