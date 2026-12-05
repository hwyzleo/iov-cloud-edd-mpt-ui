<template>
  <el-drawer
    :title="drawerTitle"
    :visible.sync="innerVisible"
    size="680px"
    append-to-body
    :close-on-click-modal="false"
    @closed="reset"
  >
    <div v-loading="loading" class="umr-form-body">
      <el-form ref="form" :model="form" :rules="rules" label-width="120px" size="small">
        <el-alert
          v-if="isEdit"
          type="warning"
          :closable="false"
          show-icon
          style="margin-bottom: 12px"
          title="后端仅保存渲染后的标题与正文，编辑草稿时需要重新填写模板变量。"
        />
        <el-form-item label="消息分类" prop="categoryCode">
          <el-select v-model="form.categoryCode" placeholder="请选择消息分类" style="width: 100%">
            <el-option
              v-for="item in categoryOptions"
              :key="item.code"
              :label="item.name + '（' + item.code + '）'"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="消息模板" prop="templateCode">
          <el-select
            v-model="form.templateCode"
            placeholder="请选择 type=MC 模板"
            style="width: 100%"
            @change="handleTemplateChange"
          >
            <el-option
              v-for="item in templateOptions"
              :key="item.code"
              :label="item.code + '（' + item.name + '）'"
              :value="item.code"
            />
          </el-select>
          <div class="umr-tip">正文由模板 + 变量渲染，模板类型必须为 MC。</div>
        </el-form-item>
        <el-form-item v-if="form.declaredParams.length" label="模板变量">
          <div
            v-for="key in form.declaredParams"
            :key="key"
            class="umr-param-row"
          >
            <span class="umr-param-key">{{ key }}</span>
            <el-input
              v-model="form.params[key]"
              maxlength="200"
              :placeholder="'请输入 ' + key"
              style="width: 380px"
            />
          </div>
          <div class="umr-tip">变量键由模板 msg_config.params 声明，全部为必填；值仅支持字符串/数字/布尔。</div>
        </el-form-item>
        <el-form-item label="跳转链接" prop="deepLink">
          <el-input v-model="form.deepLink" maxlength="512" placeholder="例如 iovapp://message/detail 或 https://..." />
          <div class="umr-tip">仅允许 https:// 或 iovapp:// 前缀，可留空。</div>
        </el-form-item>
        <el-form-item v-if="form.declaredParams.length" label="跳转参数">
          <div
            v-for="key in form.declaredParams"
            :key="'biz-' + key"
            class="umr-param-row"
          >
            <span class="umr-param-key">{{ key }}</span>
            <el-input
              v-model="form.bizParams[key]"
              maxlength="200"
              :placeholder="'可选，' + key"
              style="width: 380px"
            />
          </div>
          <div class="umr-tip">可选；键必须来自模板声明，值仅支持字符串/数字/布尔，不得包含令牌、手机号或完整位置。</div>
        </el-form-item>
        <el-form-item label="目标类型" prop="targetType">
          <el-radio-group v-model="form.targetType">
            <el-radio label="ALL">全员公告</el-radio>
            <el-radio label="LIST">指定账号</el-radio>
          </el-radio-group>
          <div class="umr-tip">全员公告不预物化，APP 首次拉取时按账号物化。</div>
        </el-form-item>
        <el-form-item v-if="form.targetType === 'LIST'" label="账号列表" prop="accountIdsText">
          <el-input
            v-model="form.accountIdsText"
            type="textarea"
            :rows="4"
            placeholder="每行一个账号，或用逗号/分号分隔，单次最多 500 个"
          />
        </el-form-item>
        <el-form-item label="有效期(天)" prop="ttlDays">
          <el-input-number v-model="form.ttlDays" :min="1" :max="365" controls-position="right" />
          <div class="umr-tip">默认 180 天，上限 365 天；到期后 APP 不可见并由清理任务物理删除。</div>
        </el-form-item>
        <el-form-item label="同时推送">
          <el-switch v-model="form.pushEnabled" />
          <div class="umr-tip">开启后消息落库成功再按账号复用既有推送链路；推送失败不回滚消息。</div>
        </el-form-item>
        <el-form-item v-if="form.pushEnabled" label="推送模板" prop="pushTemplateCode">
          <el-select v-model="form.pushTemplateCode" placeholder="请选择 type=MP 模板" style="width: 100%">
            <el-option
              v-for="item in pushTemplateOptions"
              :key="item.code"
              :label="item.code + '（' + item.name + '）'"
              :value="item.code"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="业务键" prop="bizKey">
          <el-input v-model="form.bizKey" maxlength="64" placeholder="可选，用于发送幂等" />
        </el-form-item>
      </el-form>
      <div class="umr-drawer-footer">
        <el-button size="small" @click="close">取消</el-button>
        <el-button type="primary" size="small" :loading="saving" @click="submit">保存草稿</el-button>
      </div>
    </div>
  </el-drawer>
</template>

<script>
/**
 * 消息新增/编辑抽屉（EDD-UMR-DSN-CR-004 §5.3）。
 *
 * 选择 MC 模板后读取模板详情，按 msg_config.params 渲染动态变量输入；
 * 新增/修改均只落草稿（DRAFT），发布/撤回在列表页操作。
 */
import { getMessage, addMessage, updateMessage } from '@/api/edd/umr/message'
import { getTemplate, pageTemplate } from '@/api/edd/umr/template'
import { pageMessageCategory } from '@/api/edd/umr/messageCategory'
import {
  buildMessagePayload,
  buildParamModel,
  emptyMessageForm,
  extractTemplateParams,
  toMessageForm,
  validateMessageForm
} from '@/utils/edd/umr/message'

export default {
  name: 'MessageFormDrawer',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    messageId: {
      type: [Number, String],
      default: null
    }
  },
  data() {
    return {
      loading: false,
      saving: false,
      form: emptyMessageForm(),
      categoryOptions: [],
      templateOptions: [],
      pushTemplateOptions: [],
      rules: {
        categoryCode: [{ required: true, message: '请选择消息分类', trigger: 'change' }],
        templateCode: [{ required: true, message: '请选择消息模板', trigger: 'change' }]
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
    },
    isEdit() {
      return !!(this.messageId !== null && this.messageId !== undefined && this.messageId !== '')
    },
    drawerTitle() {
      return this.isEdit ? '编辑消息草稿' : '新增消息草稿'
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.open()
      }
    }
  },
  methods: {
    open() {
      this.form = emptyMessageForm()
      this.loading = true
      Promise.all([this.loadCategories(), this.loadTemplates()])
        .then(() => {
          if (this.isEdit) {
            return this.loadDetail()
          }
          return null
        })
        .catch(() => {})
        .finally(() => {
          this.loading = false
        })
    },
    loadCategories() {
      return pageMessageCategory({ pageNum: 1, pageSize: 100, rowValid: 1 })
        .then(response => {
          const data = (response && response.data) || {}
          this.categoryOptions = data.items || []
        })
        .catch(() => {
          this.categoryOptions = []
        })
    },
    loadTemplates() {
      const mc = pageTemplate({ pageNum: 1, pageSize: 100, type: 'MC', rowValid: 1 })
        .then(response => {
          const data = (response && response.data) || {}
          this.templateOptions = data.items || []
        })
        .catch(() => {
          this.templateOptions = []
        })
      const mp = pageTemplate({ pageNum: 1, pageSize: 100, type: 'MP', rowValid: 1 })
        .then(response => {
          const data = (response && response.data) || {}
          this.pushTemplateOptions = data.items || []
        })
        .catch(() => {
          this.pushTemplateOptions = []
        })
      return Promise.all([mc, mp])
    },
    loadDetail() {
      return getMessage(this.messageId).then(response => {
        const detail = (response && response.data) || {}
        const option = this.templateOptions.find(item => item.code === detail.templateCode)
        if (!option) {
          this.form = toMessageForm(detail, [])
          return null
        }
        return getTemplate(option.id).then(templateResponse => {
          const template = (templateResponse && templateResponse.data) || {}
          const declared = extractTemplateParams(template.msgConfig)
          this.form = toMessageForm(detail, declared)
        })
      })
    },
    handleTemplateChange(code) {
      const option = this.templateOptions.find(item => item.code === code)
      if (!option) {
        this.form.declaredParams = []
        this.form.params = {}
        this.form.bizParams = {}
        return
      }
      getTemplate(option.id)
        .then(response => {
          const template = (response && response.data) || {}
          const declared = extractTemplateParams(template.msgConfig)
          this.form.declaredParams = declared
          this.form.params = buildParamModel(declared, this.form.params)
          this.form.bizParams = buildParamModel(declared, this.form.bizParams)
        })
        .catch(() => {
          this.form.declaredParams = []
          this.form.params = {}
        })
    },
    submit() {
      this.$refs.form.validate(valid => {
        if (!valid) {
          return
        }
        const message = validateMessageForm(this.form)
        if (message) {
          this.$modal.msgWarning(message)
          return
        }
        const payload = buildMessagePayload(this.form)
        this.saving = true
        const action = this.isEdit ? updateMessage(payload) : addMessage(payload)
        action
          .then(() => {
            this.$modal.msgSuccess(this.isEdit ? '修改成功' : '新增成功')
            this.$emit('saved')
            this.close()
          })
          .catch(() => {})
          .finally(() => {
            this.saving = false
          })
      })
    },
    close() {
      this.$emit('update:visible', false)
    },
    reset() {
      this.form = emptyMessageForm()
      this.loading = false
      this.saving = false
      if (this.$refs.form) {
        this.$refs.form.resetFields()
      }
    }
  }
}
</script>

<style scoped>
.umr-tip {
  color: #909399;
  font-size: 12px;
  line-height: 20px;
}

.umr-param-row {
  display: flex;
  align-items: center;
  margin-bottom: 6px;
}

.umr-param-key {
  width: 140px;
  color: #606266;
  font-family: Menlo, Consolas, monospace;
}

.umr-drawer-footer {
  text-align: right;
  padding-top: 8px;
}
</style>
