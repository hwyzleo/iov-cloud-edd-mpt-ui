<template>
  <el-dialog
    title="模板测试推送"
    :visible.sync="innerVisible"
    width="460px"
    append-to-body
    :close-on-click-modal="false"
    @closed="reset"
  >
    <el-form ref="form" :model="form" :rules="rules" label-width="90px" size="small">
      <el-form-item label="测试账号" prop="accountId">
        <el-input
          v-model="form.accountId"
          placeholder="请输入接收测试推送的账号ID"
          clearable
          @keyup.enter.native="submit"
        />
      </el-form-item>
    </el-form>
    <div class="umr-tip">测试推送不写正式投递记录、不自动重试，仅返回成功设备数；不展示 token，不把测试账号写入浏览器持久化。</div>
    <div slot="footer" class="dialog-footer">
      <el-button size="small" @click="close">取消</el-button>
      <el-button type="primary" size="small" :loading="sending" @click="submit">发送测试</el-button>
    </div>
  </el-dialog>
</template>

<script>
/**
 * 推送模板测试推送对话框（EDD-UMR-DSN-CR-003 §5.2）。
 *
 * 仅输入 accountId；成功后展示后端返回的成功设备数。
 * 限流、无目标与通道错误由后端失败信息统一展示。
 */
import { testPushTemplate } from '@/api/edd/umr/template'

export default {
  name: 'TestPushDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    template: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      sending: false,
      form: {
        accountId: ''
      },
      rules: {
        accountId: [{ required: true, message: '测试账号不能为空', trigger: 'blur' }]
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
  methods: {
    submit() {
      this.$refs.form.validate(valid => {
        if (!valid) {
          return
        }
        const accountId = (this.form.accountId || '').trim()
        this.sending = true
        testPushTemplate(this.template.id, { accountId })
          .then(response => {
            const count = response && response.data !== undefined && response.data !== null
              ? response.data
              : 0
            this.$modal.msgSuccess('测试推送完成，成功设备数：' + count)
            this.innerVisible = false
          })
          .catch(() => {
            // 失败信息由请求拦截器统一展示，保留对话框以便调整账号重试
          })
          .finally(() => {
            this.sending = false
          })
      })
    },
    close() {
      this.innerVisible = false
    },
    reset() {
      this.form.accountId = ''
      this.sending = false
      if (this.$refs.form) {
        this.$refs.form.clearValidate()
      }
    }
  }
}
</script>

<style scoped>
.umr-tip {
  color: #909399;
  font-size: 12px;
  line-height: 18px;
}
</style>
