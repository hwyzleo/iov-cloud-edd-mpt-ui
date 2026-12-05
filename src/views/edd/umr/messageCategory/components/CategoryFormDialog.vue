<template>
  <el-dialog
    :title="dialogTitle"
    :visible.sync="innerVisible"
    width="560px"
    append-to-body
    :close-on-click-modal="false"
    @closed="reset"
  >
    <div v-loading="loading" class="umr-form-body">
      <el-form ref="form" :model="form" :rules="rules" label-width="100px" size="small">
        <el-form-item label="分类代码" prop="code">
          <el-input
            v-model="form.code"
            maxlength="32"
            show-word-limit
            :disabled="isEdit"
            placeholder="字母开头，仅字母/数字/下划线"
          />
          <div v-if="isEdit" class="umr-tip">分类代码创建后不可修改。</div>
        </el-form-item>
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" maxlength="64" show-word-limit placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="-9999" :max="9999" :step="10" controls-position="right" />
          <div class="umr-tip">数值小的分类在 APP 端排前面。</div>
        </el-form-item>
        <el-form-item label="备注" prop="description">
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
  </el-dialog>
</template>

<script>
/**
 * 消息分类新增/编辑弹窗（EDD-UMR-DSN-CR-004 §5.3）。
 *
 * 新增提交不含 id/rowVersion；编辑先 GET 详情并携带 id/rowVersion 乐观锁，
 * 分类代码在编辑态只读。
 */
import { getMessageCategory, addMessageCategory, updateMessageCategory } from '@/api/edd/umr/messageCategory'
import {
  buildCategoryPayload,
  emptyCategoryForm,
  toCategoryForm,
  validateCategoryForm
} from '@/utils/edd/umr/messageCategory'

export default {
  name: 'CategoryFormDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    categoryId: {
      type: [Number, String],
      default: null
    }
  },
  data() {
    return {
      loading: false,
      saving: false,
      form: emptyCategoryForm(),
      rules: {
        code: [{ required: true, message: '分类代码不能为空', trigger: 'blur' }],
        name: [{ required: true, message: '分类名称不能为空', trigger: 'blur' }]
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
      return !!(this.categoryId !== null && this.categoryId !== undefined && this.categoryId !== '')
    },
    dialogTitle() {
      return this.isEdit ? '编辑消息分类' : '新增消息分类'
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
      this.form = emptyCategoryForm()
      if (!this.isEdit) {
        return
      }
      this.loading = true
      getMessageCategory(this.categoryId)
        .then(response => {
          this.form = toCategoryForm(response && response.data)
        })
        .catch(() => {
          this.$modal.msgError('分类加载失败，请稍后重试')
          this.close()
        })
        .finally(() => {
          this.loading = false
        })
    },
    submit() {
      this.$refs.form.validate(valid => {
        if (!valid) {
          return
        }
        const message = validateCategoryForm(this.form, this.isEdit)
        if (message) {
          this.$modal.msgWarning(message)
          return
        }
        const payload = buildCategoryPayload(this.form)
        this.saving = true
        const action = this.isEdit ? updateMessageCategory(payload) : addMessageCategory(payload)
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
      this.form = emptyCategoryForm()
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

.umr-drawer-footer {
  text-align: right;
  padding-top: 8px;
}
</style>
