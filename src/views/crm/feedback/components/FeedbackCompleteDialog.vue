<template>
  <el-dialog
    title="完成处理"
    :visible.sync="innerVisible"
    width="560px"
    append-to-body
    :close-on-click-modal="false"
  >
    <el-form :model="form" label-width="110px" size="small">
      <el-form-item label="反馈编号">
        <span>{{ feedbackNo }}</span>
      </el-form-item>
      <el-form-item label="对外处理结果" required>
        <el-input
          v-model="form.handleResult"
          type="textarea"
          :rows="5"
          maxlength="1000"
          show-word-limit
          placeholder="建议已记录，暂未纳入开发计划"
        />
        <div class="form-tip">{{ resultHint }}</div>
      </el-form-item>
      <div v-if="formError" class="form-error">{{ formError }}</div>
    </el-form>
    <span slot="footer">
      <el-button size="small" @click="innerVisible = false">取 消</el-button>
      <el-button type="primary" size="small" :loading="submitting" @click="submit">确认完成</el-button>
    </span>
  </el-dialog>
</template>

<script>
import { completeFeedback } from '@/api/crm/feedback'
import {
  validateCompleteResult,
  buildCompletePayload,
  isConflictError,
  COMPLETE_RESULT_HINT
} from '@/utils/crm/feedback'

export default {
  name: 'FeedbackCompleteDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    feedbackNo: {
      type: String,
      default: ''
    },
    version: {
      type: [Number, String],
      default: null
    }
  },
  data() {
    return {
      submitting: false,
      formError: '',
      resultHint: COMPLETE_RESULT_HINT,
      form: {
        handleResult: ''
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
        this.form = { handleResult: '' }
        this.formError = ''
      }
    }
  },
  methods: {
    submit() {
      if (this.submitting) {
        return
      }
      const error = validateCompleteResult(this.form.handleResult)
      if (error) {
        this.formError = error
        this.$modal.msgWarning(error)
        return
      }
      const payload = buildCompletePayload({
        handleResult: this.form.handleResult,
        version: this.version
      })
      if (payload.error) {
        this.formError = payload.error
        this.$modal.msgWarning(payload.error)
        return
      }
      this.submitting = true
      this.formError = ''
      completeFeedback(this.feedbackNo, payload)
        .then(() => {
          this.$emit('update:visible', false)
          this.$modal.msgSuccess('完成处理成功')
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
  padding-left: 110px;
}
</style>
