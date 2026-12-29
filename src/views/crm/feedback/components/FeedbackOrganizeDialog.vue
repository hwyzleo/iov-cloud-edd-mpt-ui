<template>
  <el-dialog
    title="整理反馈"
    :visible.sync="innerVisible"
    width="560px"
    append-to-body
    :close-on-click-modal="false"
  >
    <el-form :model="form" label-width="100px" size="small">
      <el-form-item label="反馈编号">
        <span>{{ feedbackNo }}</span>
      </el-form-item>
      <el-form-item label="分类">
        <el-input
          v-model="form.category"
          maxlength="64"
          show-word-limit
          clearable
          placeholder="可选，最多 64 个字符"
        />
      </el-form-item>
      <el-form-item label="内部备注">
        <el-input
          v-model="form.internalRemark"
          type="textarea"
          :rows="4"
          maxlength="1000"
          show-word-limit
          placeholder="可选，仅内部可见"
        />
        <div class="form-tip">内部备注仅内部可见，不会展示给用户。</div>
      </el-form-item>
      <div v-if="formError" class="form-error">{{ formError }}</div>
    </el-form>
    <span slot="footer">
      <el-button size="small" @click="innerVisible = false">取 消</el-button>
      <el-button type="primary" size="small" :loading="submitting" @click="submit">保 存</el-button>
    </span>
  </el-dialog>
</template>

<script>
import { organizeFeedback } from '@/api/crm/feedback'
import {
  buildOrganizePayload,
  isConflictError
} from '@/utils/crm/feedback'

export default {
  name: 'FeedbackOrganizeDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    feedbackNo: {
      type: String,
      default: ''
    },
    detail: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      submitting: false,
      formError: '',
      currentVersion: null,
      form: {
        category: '',
        internalRemark: ''
      }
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
      const source = this.detail || {}
      this.form = {
        category: source.category || '',
        internalRemark: source.internalRemark || ''
      }
      this.currentVersion = source.version !== undefined && source.version !== null ? source.version : null
      this.formError = ''
    },
    submit() {
      if (this.submitting) {
        return
      }
      const payload = buildOrganizePayload({
        category: this.form.category,
        internalRemark: this.form.internalRemark,
        version: this.currentVersion
      })
      if (payload.error) {
        this.formError = payload.error
        this.$modal.msgWarning(payload.error)
        return
      }
      this.submitting = true
      this.formError = ''
      organizeFeedback(this.feedbackNo, payload)
        .then(() => {
          this.$emit('update:visible', false)
          this.$modal.msgSuccess('整理成功')
          this.$emit('saved')
        })
        .catch(err => {
          if (isConflictError(err)) {
            this.$emit('update:visible', false)
            this.$emit('conflict', err)
          }
        })
        .finally(() => {
          this.submitting = false
        })
    }
  }
}
</script>

<style scoped lang="scss">
.form-tip {
  color: #64748b;
  font-size: 12px;
  line-height: 18px;
}

.form-error {
  color: #dc2626;
  font-size: 12px;
  line-height: 18px;
  padding-left: 100px;
}
</style>
