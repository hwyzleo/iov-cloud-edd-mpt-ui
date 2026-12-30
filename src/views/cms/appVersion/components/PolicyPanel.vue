<template>
  <div v-loading="loading" class="policy-panel">
    <el-alert
      v-if="loadError"
      type="error"
      :closable="false"
      show-icon
      class="mb8"
      :title="loadError"
    />
    <div v-if="loadError" class="block-actions">
      <el-button size="mini" type="primary" plain icon="el-icon-refresh" @click="reload">重试</el-button>
    </div>

    <template v-else>
      <el-alert
        v-if="submitError"
        type="error"
        :closable="false"
        show-icon
        class="mb8"
        :title="submitError"
      >
        <el-button
          v-if="submitErrorMeta && submitErrorMeta.shouldReloadDetail"
          size="mini"
          icon="el-icon-refresh"
          @click="reload"
        >刷新策略</el-button>
      </el-alert>

      <el-card shadow="never" class="policy-card">
        <div slot="header" class="policy-card-header">
          <span class="policy-card-title">更新策略</span>
          <el-tag size="mini" type="info">平台：{{ platformText }}</el-tag>
          <el-tag size="mini" type="info">渠道：{{ channelText }}</el-tag>
          <el-tag size="mini" :type="policy.exists ? 'success' : 'info'">
            {{ policy.exists ? '已配置' : '未配置（默认空策略）' }}
          </el-tag>
          <el-tag size="mini" type="info">lockVersion：{{ policy.lockVersion }}</el-tag>
        </div>

        <el-alert
          type="info"
          :closable="false"
          show-icon
          class="mb8"
          title="启用强制策略前提：必须存在至少一个已发布版本；当前最高已发布版本号不低于最低支持版本，且该最高已发布版本已确认渠道可下载。不满足时服务端会拒绝并给出可读原因。"
        />

        <el-form ref="policyForm" :model="form" label-width="130px" size="small">
          <el-form-item label="最低支持版本" prop="minSupportedVersion" :error="errors.minSupportedVersion">
            <el-input
              v-model="form.minSupportedVersion"
              :disabled="!canEdit"
              maxlength="32"
              placeholder="例如：1.2.3（可留空）"
              style="width: 260px"
              @input="clearError"
            />
            <div class="field-hint">
              可选；非空时需为三段数字（MAJOR.MINOR.PATCH），低于此版本的客户端将强制更新。
            </div>
          </el-form-item>
          <el-form-item label="启用强制策略">
            <el-switch
              v-model="form.enabled"
              :disabled="!canEdit"
              @change="clearError"
            />
            <span class="switch-hint">
              {{ form.enabled ? '启用后低于最低支持版本的客户端将被强制更新' : '未启用：客户端不因最低支持版本强制更新' }}
            </span>
          </el-form-item>
        </el-form>

        <el-alert
          v-if="form.enabled"
          type="warning"
          :closable="false"
          show-icon
          class="mb8"
          title="启用/调整强制策略前，请确认已存在已发布版本且当前最高已发布版本已确认渠道可下载；最低支持版本高于最高已发布版本时将无法启用。"
        />
        <el-alert
          type="info"
          :closable="false"
          show-icon
          class="mb8"
          title="策略停用后客户端不再因最低支持版本强制更新；已安装 App 不会自动降级。启用强制策略不会代替应用商店上架或用户安装。保存后可在操作记录查看策略更新记录。"
        />

        <div class="policy-actions">
          <el-button
            v-hasPermi="['mkt:cms:appVersion:edit']"
            type="primary"
            size="mini"
            icon="el-icon-check"
            :loading="saving"
            :disabled="!canEdit || saving"
            @click="handleSave"
          >保存策略</el-button>
          <el-button size="mini" icon="el-icon-refresh" :disabled="loading || saving" @click="reload">刷新策略</el-button>
        </div>
      </el-card>
    </template>
  </div>
</template>

<script>
import { getAppVersionPolicy, saveAppVersionPolicy } from '@/api/cms/appVersion'
import { checkPermi } from '@/utils/permission'
import {
  APP_VERSION_PERMISSIONS,
  buildPolicyPayload,
  channelLabel,
  normalizeAppVersionMetadata,
  normalizePolicy,
  platformLabel,
  resolveAppVersionError,
  validatePolicyForm
} from '@/utils/cms/appVersion'

function emptyForm() {
  return {
    minSupportedVersion: '',
    enabled: false
  }
}

export default {
  name: 'PolicyPanel',
  props: {
    platform: {
      type: String,
      default: ''
    },
    channel: {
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
      saving: false,
      loadError: '',
      submitError: '',
      submitErrorMeta: null,
      errors: {},
      policy: {
        platform: '',
        channel: '',
        policyId: null,
        minSupportedVersion: null,
        enabled: false,
        lockVersion: 0,
        exists: false
      },
      form: emptyForm()
    }
  },
  computed: {
    effectiveMetadata() {
      return this.metadata && Array.isArray(this.metadata.platforms)
        ? this.metadata
        : normalizeAppVersionMetadata(this.metadata || null)
    },
    canEdit() {
      return checkPermi([APP_VERSION_PERMISSIONS.edit])
    },
    validContext() {
      if (!this.platform || !this.channel) {
        return false
      }
      const channels = (this.effectiveMetadata.channels || []).filter(item => item.platform === this.platform)
      return !channels.length || channels.some(item => item.code === this.channel)
    },
    platformText() {
      return platformLabel(this.platform, this.effectiveMetadata)
    },
    channelText() {
      return channelLabel(this.channel, this.platform, this.effectiveMetadata)
    }
  },
  watch: {
    platform() {
      this.reload()
    },
    channel() {
      this.reload()
    }
  },
  created() {
    this.reload()
  },
  methods: {
    clearError() {
      if (this.errors && this.errors.minSupportedVersion) {
        this.$set(this.errors, 'minSupportedVersion', '')
      }
    },
    reload() {
      if (!this.validContext) {
        this.policy = normalizePolicy(null, this.platform, this.channel)
        this.form = emptyForm()
        this.loadError = '请选择合法的平台和渠道后查看更新策略'
        this.$emit('policy-change', null)
        return
      }
      this.loading = true
      this.loadError = ''
      this.submitError = ''
      this.submitErrorMeta = null
      this.errors = {}
      getAppVersionPolicy(this.platform, this.channel)
        .then(response => {
          const policy = normalizePolicy((response && response.data) || null, this.platform, this.channel)
          this.policy = policy
          this.form = {
            minSupportedVersion: policy.minSupportedVersion || '',
            enabled: policy.enabled === true
          }
          this.$emit('policy-change', policy)
        })
        .catch(error => {
          const resolved = resolveAppVersionError(error, '策略加载失败，请稍后重试')
          this.loadError = resolved.displayText
          this.policy = normalizePolicy(null, this.platform, this.channel)
          this.form = emptyForm()
          this.$emit('policy-change', null)
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleSave() {
      const validation = validatePolicyForm({
        minSupportedVersion: this.form.minSupportedVersion,
        enabled: this.form.enabled
      }, this.effectiveMetadata)
      if (!validation.valid) {
        this.errors = validation.errors
        this.submitError = ''
        this.submitErrorMeta = null
        this.$modal.msgWarning(validation.messages[0] || '请修正策略表单校验错误')
        return
      }
      this.errors = {}
      this.submitError = ''
      this.submitErrorMeta = null
      this.saving = true
      const payload = buildPolicyPayload({
        minSupportedVersion: validation.value.minSupportedVersion,
        enabled: validation.value.enabled,
        lockVersion: this.policy.lockVersion
      })
      saveAppVersionPolicy(this.platform, this.channel, payload)
        .then(response => {
          const raw = (response && response.data) || {
            platform: this.platform,
            channel: this.channel,
            policyId: this.policy.policyId,
            minSupportedVersion: payload.minSupportedVersion,
            enabled: payload.enabled,
            lockVersion: payload.lockVersion + 1,
            exists: true
          }
          const policy = normalizePolicy(raw, this.platform, this.channel)
          if (!raw.exists) {
            policy.exists = true
          }
          this.policy = policy
          this.form = {
            minSupportedVersion: policy.minSupportedVersion || '',
            enabled: policy.enabled === true
          }
          this.$modal.msgSuccess('策略保存成功')
          this.$emit('policy-change', policy)
          this.$emit('saved', policy)
        })
        .catch(error => {
          const resolved = resolveAppVersionError(error, '策略保存失败，请稍后重试')
          this.submitError = resolved.displayText
          this.submitErrorMeta = resolved
        })
        .finally(() => {
          this.saving = false
        })
    }
  }
}
</script>

<style lang="scss" scoped>
.mb8 {
  margin-bottom: 12px;
}

.block-actions {
  margin-top: 12px;
}

.policy-card-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.policy-card-title {
  font-size: 15px;
  font-weight: 600;
  color: #0f172a;
  margin-right: 4px;
}

.field-hint {
  margin-top: 4px;
  color: #64748b;
  font-size: 12px;
  line-height: 18px;
}

.switch-hint {
  margin-left: 10px;
  color: #64748b;
  font-size: 12px;
  line-height: 18px;
}

.policy-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 4px;
}
</style>
