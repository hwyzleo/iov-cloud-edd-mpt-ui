<template>
  <el-dialog
    :title="dialogTitle"
    :visible.sync="dialogVisible"
    width="720px"
    append-to-body
    :close-on-click-modal="false"
  >
    <el-form :model="form" label-width="130px" size="small">
      <el-form-item label="条目类型">
        <el-tag size="mini" type="info">{{ componentTypeLabel(componentType) }}</el-tag>
        <span class="form-hint">所属组件：{{ componentType }}；条目在组件内按排序连续写入 10/20/30…</span>
      </el-form-item>
      <el-form-item label="入口标识 entryKey" required>
        <el-input
          v-model="form.entryKey"
          :maxlength="metadata.maxEntryKeyLength || 64"
          placeholder="页内稳定且唯一，如 pick_up_and_drop_off / roadside_assistance"
        />
        <div class="form-hint">仅小写字母、数字、下划线，字母开头；页内唯一。强兜底入口 roadside_assistance 必填。</div>
        <div v-if="errorFor('entryKey')" class="field-error">{{ errorFor('entryKey') }}</div>
      </el-form-item>
      <el-form-item v-if="componentType === 'SERVICE_BANNER'" label="轮播图片 URL" required>
        <el-input v-model="form.imageUrl" placeholder="HTTPS 素材地址（需在 metadata 图片域名白名单内）" />
        <div v-if="form.imageUrl" class="entry-image-preview">
          <img :src="form.imageUrl" alt="banner">
        </div>
        <div v-if="errorFor('imageUrl')" class="field-error">{{ errorFor('imageUrl') }}</div>
      </el-form-item>
      <el-form-item label="标题文案 key titleKey" :required="componentType === 'SERVICE_GRID'">
        <el-select
          v-if="titleKeyWhitelist.length > 0"
          v-model="form.titleKey"
          filterable
          allow-create
          default-first-option
          clearable
          placeholder="请选择或输入客户端本地化 key，如 pick_up_and_drop_off"
          style="width: 100%"
        >
          <el-option
            v-for="key in titleKeyWhitelist"
            :key="key"
            :label="key"
            :value="key"
          />
        </el-select>
        <el-input
          v-else
          v-model="form.titleKey"
          :maxlength="metadata.maxTitleKeyLength || 64"
          show-word-limit
          placeholder="客户端本地化 key，如 pick_up_and_drop_off"
        />
        <div v-if="titleKeyWhitelist.length > 0" class="form-hint">候选项来自 metadata 标题文案 key 白名单，可直接输入新增 key。</div>
        <div v-if="errorFor('titleKey')" class="field-error">{{ errorFor('titleKey') }}</div>
      </el-form-item>
      <el-form-item label="副标题文案 key">
        <el-select
          v-if="subtitleKeyWhitelist.length > 0"
          v-model="form.subtitleKey"
          filterable
          allow-create
          default-first-option
          clearable
          placeholder="可选，请选择或输入客户端本地化 key"
          style="width: 100%"
        >
          <el-option
            v-for="key in subtitleKeyWhitelist"
            :key="key"
            :label="key"
            :value="key"
          />
        </el-select>
        <el-input
          v-else
          v-model="form.subtitleKey"
          :maxlength="metadata.maxSubtitleKeyLength || 64"
          show-word-limit
          placeholder="可选，客户端本地化 key"
        />
        <div v-if="subtitleKeyWhitelist.length > 0" class="form-hint">候选项来自 metadata 副标题文案 key 白名单，可直接输入新增 key。</div>
        <div v-if="errorFor('subtitleKey')" class="field-error">{{ errorFor('subtitleKey') }}</div>
      </el-form-item>
      <el-form-item label="图标">
        <el-select v-model="form.icon.kind" style="width: 150px" @change="handleIconKindChange">
          <el-option
            v-for="kind in iconKinds"
            :key="kind.value"
            :label="kind.label"
            :value="kind.value"
          />
        </el-select>
        <template v-if="form.icon.kind === 'RESOURCE_KEY'">
          <el-select
            v-if="iconResourceKeys.length > 0"
            v-model="form.icon.value"
            filterable
            placeholder="metadata 下发的图标资源 key"
            style="width: 300px; margin-left: 8px"
          >
            <el-option
              v-for="key in iconResourceKeys"
              :key="key"
              :label="key"
              :value="key"
            />
          </el-select>
          <el-input
            v-else
            v-model="form.icon.value"
            maxlength="128"
            placeholder="metadata 未下发资源 key 白名单，请填写稳定资源 key"
            style="width: 300px; margin-left: 8px"
          />
        </template>
        <el-input
          v-else
          v-model="form.icon.value"
          placeholder="HTTPS 图片地址（需在白名单域名内）"
          style="width: 300px; margin-left: 8px"
        />
        <div v-if="form.icon.kind === 'IMAGE_URL' && form.icon.value" class="entry-icon-preview">
          <img :src="form.icon.value" alt="icon">
        </div>
        <div v-if="errorFor('icon')" class="field-error">{{ errorFor('icon') }}</div>
      </el-form-item>
      <el-form-item label="跳转目标">
        <service-target-editor v-model="form.target" :metadata="metadata" />
      </el-form-item>
      <el-form-item label="角标 badge">
        <el-input
          v-model="form.badge"
          :maxlength="metadata.maxBadgeLength || 32"
          show-word-limit
          placeholder="可选，如 新 / 热门"
        />
        <div v-if="errorFor('badge')" class="field-error">{{ errorFor('badge') }}</div>
      </el-form-item>
      <el-form-item label="需要登录">
        <el-switch v-model="form.loginRequired" active-text="loginRequired" />
      </el-form-item>
      <el-form-item label="定向/灰度条件">
        <service-condition-editor v-model="form.conditions" :metadata="metadata" />
        <div v-if="errorFor('conditions')" class="field-error">{{ errorFor('conditions') }}</div>
      </el-form-item>
      <el-alert
        v-if="form.entryKey === strongFallbackKey && form.conditions.length > 0"
        type="warning"
        :closable="false"
        show-icon
        title="强兜底入口 roadside_assistance 必须保持默认兜底，不能配置条目条件。"
        style="margin-bottom: 8px"
      />
    </el-form>
    <span slot="footer">
      <el-button size="small" @click="dialogVisible = false">取 消</el-button>
      <el-button size="small" type="primary" @click="handleSave">确 定</el-button>
    </span>
  </el-dialog>
</template>

<script>
import ServiceTargetEditor from './ServiceTargetEditor'
import ServiceConditionEditor from './ServiceConditionEditor'
import {
  createEmptyItem,
  normalizeItem,
  validateItemFields,
  componentTypeLabel as resolveComponentTypeLabel
} from '@/utils/cms/servicePage'
import {
  ICON_KIND_CODES,
  ICON_KIND_LABELS,
  STRONG_FALLBACK_ENTRY_KEY
} from '@/utils/cms/serviceMetadata'

export default {
  name: 'ServiceEntryEditorDialog',
  components: { ServiceTargetEditor, ServiceConditionEditor },
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    item: {
      type: Object,
      default: null
    },
    componentType: {
      type: String,
      default: 'SERVICE_GRID'
    },
    metadata: {
      type: Object,
      default: () => ({})
    },
    existingEntryKeys: {
      type: Array,
      default: () => []
    },
    itemIndex: {
      type: Number,
      default: 0
    },
    isNew: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      form: createEmptyItem('SERVICE_GRID', 0),
      submitted: false
    }
  },
  computed: {
    dialogVisible: {
      get() {
        return this.visible
      },
      set(value) {
        this.$emit('update:visible', value)
      }
    },
    dialogTitle() {
      return this.isNew ? '添加条目' : '编辑条目'
    },
    strongFallbackKey() {
      return this.metadata.strongFallbackEntryKey || STRONG_FALLBACK_ENTRY_KEY
    },
    iconKinds() {
      const kinds = this.metadata.iconKinds && this.metadata.iconKinds.length
        ? this.metadata.iconKinds
        : ICON_KIND_CODES
      return kinds.map(kind => {
        const matched = (this.metadata.iconKindOptions || []).find(option => option.value === kind)
        return { value: kind, label: (matched && matched.label) || ICON_KIND_LABELS[kind] || kind }
      })
    },
    iconResourceKeys() {
      return this.metadata.iconResourceKeys || []
    },
    titleKeyWhitelist() {
      return this.metadata.titleKeyWhitelist || []
    },
    subtitleKeyWhitelist() {
      return this.metadata.subtitleKeyWhitelist || []
    },
    currentErrors() {
      if (!this.submitted) return []
      const keys = (this.existingEntryKeys || []).filter(key => key !== this.form.entryKey)
      return validateItemFields(this.form, this.componentType, this.metadata, {
        existingEntryKeys: keys
      })
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.syncForm()
      } else {
        this.submitted = false
      }
    },
    item: {
      handler() {
        if (this.visible) this.syncForm()
      },
      deep: true
    }
  },
  methods: {
    componentTypeLabel(type) {
      return resolveComponentTypeLabel(type, this.metadata)
    },
    syncForm() {
      if (this.item) {
        const normalized = normalizeItem(this.item, this.componentType, this.metadata, this.itemIndex)
        // 对话框内保留所有字段；BANNER 强制带 imageUrl，GRID 空图标允许后续校验提示
        this.form = { ...normalized, _localKey: normalized._localKey }
      } else {
        this.form = createEmptyItem(this.componentType, this.itemIndex)
      }
      this.submitted = false
    },
    handleIconKindChange() {
      this.form.icon = { kind: this.form.icon.kind, value: '' }
    },
    errorFor(field) {
      const hit = this.currentErrors.find(item => item.field === field)
      return hit ? hit.message : ''
    },
    handleSave() {
      this.submitted = true
      const keys = (this.existingEntryKeys || []).filter(key => key !== this.form.entryKey)
      const errors = validateItemFields(this.form, this.componentType, this.metadata, {
        existingEntryKeys: keys
      })
      if (errors.length) {
        this.$modal.msgError(errors[0].message)
        return
      }
      this.$emit('save', {
        ...this.form,
        entryKey: (this.form.entryKey || '').trim(),
        titleKey: (this.form.titleKey || '').trim(),
        subtitleKey: (this.form.subtitleKey || '').trim(),
        badge: (this.form.badge || '').trim(),
        icon: {
          kind: this.form.icon.kind,
          value: (this.form.icon.value || '').trim()
        },
        conditions: (this.form.conditions || []).map(rule => ({
          dimension: rule.dimension,
          operator: rule.operator,
          values: (rule.values || []).slice()
        }))
      })
      this.dialogVisible = false
    }
  }
}
</script>

<style scoped>
.form-hint {
  font-size: 11px;
  color: #909399;
  line-height: 1.5;
  margin-left: 8px;
}
.field-error {
  color: #f56c6c;
  font-size: 12px;
  line-height: 1.5;
}
.entry-image-preview {
  margin-top: 6px;
}
.entry-image-preview img {
  width: 120px;
  height: 67px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}
.entry-icon-preview {
  display: inline-block;
  margin-left: 8px;
  vertical-align: middle;
}
.entry-icon-preview img {
  width: 28px;
  height: 28px;
  object-fit: cover;
  border-radius: 4px;
  vertical-align: middle;
}
</style>
