<template>
  <el-dialog
    :title="isEdit ? '编辑版本' : '新增版本'"
    :visible="visible"
    width="760px"
    append-to-body
    :close-on-click-modal="false"
    @update:visible="updateVisible"
    @close="updateVisible(false)"
  >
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

    <el-form ref="form" :model="form" label-width="120px" size="small">
      <el-row :gutter="12">
        <el-col :span="12">
          <el-form-item label="平台" prop="platform" :error="errors.platform">
            <el-select
              v-model="form.platform"
              :disabled="isEdit"
              placeholder="请选择平台"
              style="width: 100%"
              @change="handlePlatformChange"
            >
              <el-option
                v-for="item in platformOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="渠道" prop="channel" :error="errors.channel">
            <el-select
              v-model="form.channel"
              :disabled="isEdit"
              placeholder="请选择渠道"
              style="width: 100%"
              @change="clearError('channel')"
            >
              <el-option
                v-for="item in channelOptions"
                :key="item.platform + ':' + item.code"
                :label="item.label"
                :value="item.code"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="版本号" prop="versionName" :error="errors.versionName">
            <el-input
              v-model="form.versionName"
              :disabled="isEdit"
              maxlength="32"
              placeholder="例如：1.2.3"
              @input="clearError('versionName')"
            />
            <div v-if="!isEdit" class="field-hint">
              三段数字 MAJOR.MINOR.PATCH，每段 0～999999 且不能有前导零，不自动补全或纠正。
            </div>
            <div v-else class="field-hint">平台/渠道/版本号创建后不可修改。</div>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="构建号" prop="buildNumber" :error="errors.buildNumber">
            <el-input
              v-model="form.buildNumber"
              :maxlength="buildNumberMaxLength"
              placeholder="例如：120"
              @input="clearError('buildNumber')"
            />
            <div class="field-hint">必填，最多 {{ buildNumberMaxLength }} 字符；仅展示/记录，不参与版本比较。</div>
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="更新类型" prop="updateType" :error="errors.updateType">
        <el-radio-group v-model="form.updateType" @change="clearError('updateType')">
          <el-radio v-for="item in updateTypeOptions" :key="item.value" :label="item.value">
            {{ item.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-alert
        v-if="isForce"
        type="warning"
        :closable="false"
        show-icon
        class="mb8"
        title="选择强制更新后，发布前必须先确认渠道可下载；否则发布将被服务端拒绝。"
      />

      <el-form-item label="更新说明" prop="releaseNotesText" :error="errors.releaseNotesText">
        <el-input
          v-model="form.releaseNotesText"
          type="textarea"
          :rows="5"
          :maxlength="releaseNotesMaxLength"
          placeholder="请输入中文（zh-CN）更新说明，1～2000 字符"
          @input="clearError('releaseNotesText')"
        />
        <div class="field-hint release-notes-hint">
          <span>中文（zh-CN）必填，当前 {{ releaseNotesCount }} / {{ releaseNotesMaxLength }} 字符。</span>
          <span v-if="otherReleaseNoteLocales.length > 0">
            保存时将保留详情中其他语言说明：{{ otherReleaseNoteLocales.join('、') }}。
          </span>
        </div>
      </el-form-item>

      <el-form-item label="商店地址" prop="storeUrl" :error="errors.storeUrl">
        <el-input
          v-model="form.storeUrl"
          maxlength="1024"
          placeholder="https://apps.apple.com/app/id123456789"
          @input="clearError('storeUrl')"
        />
        <div class="field-hint">
          必填，HTTPS 绝对 URL，不含用户名/密码；允许域名：{{ storeUrlHostsHint }}。
        </div>
      </el-form-item>

      <el-alert
        v-if="isEdit && hasOriginalExt"
        type="info"
        :closable="false"
        show-icon
        class="mb8"
        title="详情中存在扩展字段 ext，保存时将按详情返回值原样透传，不在此表单编辑。"
      />
    </el-form>

    <div slot="footer" class="dialog-footer">
      <el-button size="small" @click="updateVisible(false)">取 消</el-button>
      <el-button type="primary" size="small" :loading="submitting" @click="handleSubmit">保 存</el-button>
    </div>
  </el-dialog>
</template>

<script>
import { addAppVersion, editAppVersion } from '@/api/cms/appVersion'
import {
  buildVersionCreatePayload,
  buildVersionEditPayload,
  channelsOfPlatform,
  codePointLength,
  normalizeAppVersionMetadata,
  resolveAppVersionError,
  validateVersionForm
} from '@/utils/cms/appVersion'

function emptyForm() {
  return {
    platform: '',
    channel: '',
    versionName: '',
    buildNumber: '',
    updateType: 'OPTIONAL',
    releaseNotesText: '',
    storeUrl: ''
  }
}

export default {
  name: 'VersionFormDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    mode: {
      type: String,
      default: 'create'
    },
    metadata: {
      type: Object,
      default: () => ({})
    },
    version: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      form: emptyForm(),
      errors: {},
      submitting: false,
      submitError: '',
      errorMeta: null
    }
  },
  computed: {
    effectiveMetadata() {
      return this.metadata && Array.isArray(this.metadata.platforms)
        ? this.metadata
        : normalizeAppVersionMetadata(this.metadata || null)
    },
    isEdit() {
      return this.mode === 'edit'
    },
    platformOptions() {
      return this.effectiveMetadata.platformOptions || []
    },
    channelOptions() {
      return channelsOfPlatform(this.effectiveMetadata, this.form.platform)
    },
    updateTypeOptions() {
      return this.effectiveMetadata.updateTypeOptions || []
    },
    buildNumberMaxLength() {
      return (this.effectiveMetadata.limits && this.effectiveMetadata.limits.buildNumberMaxLength) || 64
    },
    releaseNotesMaxLength() {
      return (this.effectiveMetadata.limits && this.effectiveMetadata.limits.releaseNotesMaxLength) || 2000
    },
    releaseNotesCount() {
      return codePointLength(this.form.releaseNotesText || '')
    },
    storeUrlHostsHint() {
      const hosts = this.effectiveMetadata.storeUrlAllowedHosts || []
      return hosts.length ? hosts.join('、') : '由服务端配置决定'
    },
    isForce() {
      return this.form.updateType === 'FORCE'
    },
    hasOriginalExt() {
      return !!(this.version && Object.prototype.hasOwnProperty.call(this.version, 'ext') && this.version.ext !== undefined)
    },
    otherReleaseNoteLocales() {
      const notes = this.version && this.version.releaseNotes
      if (!notes || typeof notes !== 'object' || Array.isArray(notes)) {
        return []
      }
      return Object.keys(notes).filter(key => key !== 'zh-CN')
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.initForm()
      }
    }
  },
  methods: {
    initForm() {
      this.errors = {}
      this.submitError = ''
      this.errorMeta = null
      this.submitting = false
      if (this.isEdit && this.version) {
        const notes = this.version.releaseNotes || {}
        this.form = {
          platform: this.version.platform || '',
          channel: this.version.channel || '',
          versionName: this.version.versionName || '',
          buildNumber: this.version.buildNumber || '',
          updateType: this.version.updateType || 'OPTIONAL',
          releaseNotesText: notes['zh-CN'] || '',
          storeUrl: this.version.storeUrl || ''
        }
        return
      }
      const metadata = this.effectiveMetadata
      const platform = metadata.platforms && metadata.platforms.length ? metadata.platforms[0] : 'IOS'
      const channels = channelsOfPlatform(metadata, platform)
      const channel = channels.length ? channels[0].code : 'APP_STORE'
      const updateType = metadata.updateTypes && metadata.updateTypes.length ? metadata.updateTypes[0] : 'OPTIONAL'
      this.form = {
        platform: platform,
        channel: channel,
        versionName: '',
        buildNumber: '',
        updateType: updateType,
        releaseNotesText: '',
        storeUrl: ''
      }
    },
    updateVisible(value) {
      this.$emit('update:visible', value)
    },
    handlePlatformChange() {
      clearErrorField(this, 'platform')
      const options = this.channelOptions
      if (!options.some(item => item.code === this.form.channel)) {
        this.form.channel = options.length ? options[0].code : ''
      }
      this.clearError('channel')
    },
    clearError(field) {
      clearErrorField(this, field)
    },
    handleSubmit() {
      const validation = validateVersionForm(this.form, {
        mode: this.mode,
        metadata: this.effectiveMetadata,
        original: this.version
      })
      if (!validation.valid) {
        this.errors = validation.errors
        this.submitError = ''
        this.errorMeta = null
        this.$modal.msgWarning(validation.messages[0] || '请修正表单校验错误')
        return
      }
      this.errors = {}
      this.submitError = ''
      this.errorMeta = null
      this.submitting = true
      const request = this.isEdit
        ? editAppVersion(this.version.versionId, buildVersionEditPayload(this.form, this.version))
        : addAppVersion(buildVersionCreatePayload(this.form))
      request.then(response => {
        const data = (response && response.data) || null
        this.$modal.msgSuccess(this.isEdit ? '版本修改成功' : '版本新增成功')
        this.updateVisible(false)
        this.$emit('success', data)
      }).catch(error => {
        const resolved = resolveAppVersionError(error, this.isEdit ? '版本修改失败，请稍后重试' : '版本新增失败，请稍后重试')
        this.submitError = resolved.displayText
        this.errorMeta = resolved
        if (resolved.shouldCloseDialog) {
          this.$modal.msgError(resolved.displayText)
          this.updateVisible(false)
          this.$emit('refresh')
        } else if (resolved.shouldRefreshList) {
          this.$emit('refresh')
        }
      }).finally(() => {
        this.submitting = false
      })
    },
    handleReloadLatest() {
      this.updateVisible(false)
      this.$emit('refresh')
    }
  }
}

function clearErrorField(vm, field) {
  if (vm.errors && vm.errors[field]) {
    vm.$set(vm.errors, field, '')
  }
}
</script>

<style lang="scss" scoped>
.mb8 {
  margin-bottom: 12px;
}

.field-hint {
  margin-top: 4px;
  color: #64748b;
  font-size: 12px;
  line-height: 18px;
}

.release-notes-hint {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
</style>
