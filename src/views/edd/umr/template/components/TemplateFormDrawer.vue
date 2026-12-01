<template>
  <el-drawer
    :title="drawerTitle"
    :visible.sync="innerVisible"
    size="640px"
    append-to-body
    :close-on-click-modal="false"
    @closed="reset"
  >
    <div v-loading="loading" class="umr-form-body">
      <el-form ref="form" :model="form" :rules="rules" label-width="110px" size="small">
        <el-form-item label="模板名称" prop="name">
          <el-input v-model="form.name" maxlength="255" show-word-limit placeholder="请输入模板名称" />
        </el-form-item>
        <el-form-item label="模板代码" prop="code">
          <el-input v-model="form.code" maxlength="50" show-word-limit placeholder="请输入模板代码" />
        </el-form-item>
        <el-form-item label="模板类型">
          <el-input :value="form.type" disabled />
        </el-form-item>
        <el-form-item label="消息标题">
          <el-input v-model="form.msgTitle" maxlength="255" show-word-limit placeholder="请输入消息标题" />
        </el-form-item>
        <el-form-item label="消息内容">
          <el-input
            v-model="form.msgContent"
            type="textarea"
            :rows="3"
            maxlength="4000"
            show-word-limit
            placeholder="请输入消息内容"
          />
        </el-form-item>
        <el-form-item label="通知/消息">
          <el-switch v-model="form.isNotification" active-text="通知" />
          <el-switch v-model="form.isMessage" active-text="消息" />
          <div class="umr-tip">通知与消息至少开启一个；开启通知时消息标题必填，开启消息时消息标题、消息内容必填。</div>
        </el-form-item>
        <el-form-item label="extras">
          <div
            v-for="(row, index) in form.extras"
            :key="index"
            class="umr-extra-row"
          >
            <el-input v-model="row.key" placeholder="键名" style="width: 210px" />
            <el-input v-model="row.value" placeholder="标量值：字符串/数字/布尔/null" style="width: 240px" />
            <el-button type="text" icon="el-icon-delete" @click="removeExtra(index)">删除</el-button>
          </div>
          <el-button type="text" icon="el-icon-plus" @click="addExtra">添加 extras</el-button>
          <div class="umr-tip">最多 32 键；键名以字母开头，仅字母、数字、下划线、点、连字符；值仅允许标量。浏览器校验不替代后端校验。</div>
        </el-form-item>
        <el-form-item label="备注">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="2"
            maxlength="255"
            show-word-limit
            placeholder="请输入备注"
          />
        </el-form-item>
      </el-form>
      <div class="umr-drawer-footer">
        <el-button size="small" @click="close">取消</el-button>
        <el-button type="primary" size="small" :loading="saving" @click="submit">保存</el-button>
      </div>
    </div>
  </el-drawer>
</template>

<script>
/**
 * 推送模板新增/编辑抽屉（EDD-UMR-DSN-CR-003 §5.2）。
 *
 * 新增提交 id 为空；编辑先 GET 详情并携带 id/rowVersion 乐观锁。
 * msgConfig 由结构化表单生成，浏览器校验不替代 UMR 后端校验。
 */
import { getTemplate, addTemplate, updateTemplate } from '@/api/edd/umr/template'
import {
  defaultTemplateForm,
  parseMsgConfig,
  buildTemplatePayload,
  validateTemplateForm,
  TEMPLATE_TYPE_MP
} from '@/utils/edd/umr/msgConfig'

export default {
  name: 'TemplateFormDrawer',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    templateId: {
      type: [Number, String],
      default: null
    }
  },
  data() {
    return {
      loading: false,
      saving: false,
      form: defaultTemplateForm(),
      rules: {
        name: [{ required: true, message: '模板名称不能为空', trigger: 'blur' }],
        code: [{ required: true, message: '模板代码不能为空', trigger: 'blur' }]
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
    drawerTitle() {
      return this.templateId ? '编辑推送模板' : '新增推送模板'
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.load()
      }
    }
  },
  methods: {
    load() {
      this.form = defaultTemplateForm()
      this.form.type = TEMPLATE_TYPE_MP
      if (this.$refs.form) {
        this.$refs.form.clearValidate()
      }
      if (!this.templateId) {
        return
      }
      this.loading = true
      getTemplate(this.templateId)
        .then(response => {
          const data = (response && response.data) || {}
          const msgConfig = parseMsgConfig(data.msgConfig)
          this.form = {
            id: data.id,
            rowVersion: data.rowVersion,
            name: data.name || '',
            code: data.code || '',
            type: data.type || TEMPLATE_TYPE_MP,
            msgTitle: data.msgTitle || '',
            msgContent: data.msgContent || '',
            description: data.description || '',
            isNotification: msgConfig.isNotification,
            isMessage: msgConfig.isMessage,
            extras: msgConfig.extras
          }
        })
        .catch(() => {
          this.$message.error('模板详情加载失败')
        })
        .finally(() => {
          this.loading = false
        })
    },
    addExtra() {
      this.form.extras.push({ key: '', value: '' })
    },
    removeExtra(index) {
      this.form.extras.splice(index, 1)
    },
    submit() {
      this.$refs.form.validate(valid => {
        if (!valid) {
          return
        }
        const errors = validateTemplateForm(this.form)
        if (errors.length > 0) {
          this.$message.error(errors[0])
          return
        }
        const payload = buildTemplatePayload(this.form)
        this.saving = true
        const request = payload.id ? updateTemplate(payload) : addTemplate(payload)
        request
          .then(() => {
            this.$modal.msgSuccess(payload.id ? '模板修改成功' : '模板新增成功')
            this.$emit('saved')
            this.innerVisible = false
          })
          .catch(() => {})
          .finally(() => {
            this.saving = false
          })
      })
    },
    close() {
      this.innerVisible = false
    },
    reset() {
      this.form = defaultTemplateForm()
      this.loading = false
      this.saving = false
    }
  }
}
</script>

<style scoped>
.umr-form-body {
  padding: 0 20px 20px;
}

.umr-extra-row {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.umr-extra-row .el-button {
  margin-left: 8px;
}

.umr-tip {
  color: #909399;
  font-size: 12px;
  line-height: 18px;
  margin-top: 4px;
}

.umr-drawer-footer {
  margin-top: 16px;
  text-align: right;
}
</style>
