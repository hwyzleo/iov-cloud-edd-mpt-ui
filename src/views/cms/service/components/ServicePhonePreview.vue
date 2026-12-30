<template>
  <div class="service-phone-preview-wrap">
    <div class="phone">
      <div class="phone-header">
        <span class="phone-title">服务</span>
        <span class="preview-tag">预览未发布</span>
      </div>
      <div class="phone-body">
        <el-alert
          v-if="previewData && previewData.fallbackToDefault"
          type="warning"
          :closable="false"
          show-icon
          title="当前上下文未命中定向条件，线上将回退默认/兜底版本（不展示该定向草稿）"
          class="phone-alert"
        />
        <div v-if="visibleComponents.length === 0" class="phone-empty">
          暂无可见组件（当前上下文未命中条件或草稿为空）
        </div>
        <div
          v-for="component in visibleComponents"
          :key="component.componentId || component._localKey || (component.type + '-' + component.sortNo)"
          class="phone-component"
        >
          <div v-if="component.unsupported" class="preview-unsupported">
            未知组件类型 {{ component.type || '（空）' }} 已忽略（降级提示，不影响其余区块）
          </div>
          <template v-else>
            <div v-if="componentTitle(component)" class="phone-component-title">{{ componentTitle(component) }}</div>
            <template v-if="component.type === 'SERVICE_GRID'">
              <div class="preview-grid" :style="gridStyle(component)">
                <div
                  v-for="item in component.items || []"
                  :key="item.itemId || item._localKey || (component.componentId + '-' + item.entryKey)"
                  class="grid-cell"
                >
                  <div class="grid-icon-wrap">
                    <img
                      v-if="item.icon && item.icon.kind === 'IMAGE_URL' && item.icon.value"
                      :src="item.icon.value"
                      class="grid-icon-image"
                      alt="icon"
                    >
                    <div v-else class="grid-icon-placeholder">
                      <i class="el-icon-menu" />
                    </div>
                    <span v-if="item.badge" class="grid-badge">{{ item.badge }}</span>
                  </div>
                  <div class="grid-title">{{ item.titleKey || item.entryKey || '-' }}</div>
                  <div v-if="item.subtitleKey" class="grid-subtitle">{{ item.subtitleKey }}</div>
                  <div v-if="item.loginRequired" class="grid-login">需登录</div>
                </div>
              </div>
            </template>
            <template v-else-if="component.type === 'SERVICE_BANNER'">
              <el-carousel
                v-if="(component.items || []).length > 0"
                height="150px"
                :interval="bannerInterval(component)"
                indicator-position="outside"
              >
                <el-carousel-item
                  v-for="item in component.items || []"
                  :key="item.itemId || item._localKey || (component.componentId + '-' + item.entryKey)"
                >
                  <div class="banner-item">
                    <img v-if="item.imageUrl" :src="item.imageUrl" class="banner-image" alt="banner">
                    <div v-if="item.titleKey" class="banner-title">{{ item.titleKey }}</div>
                  </div>
                </el-carousel-item>
              </el-carousel>
              <div v-else class="phone-empty-small">暂无轮播图</div>
            </template>
            <template v-else-if="component.type === 'SERVICE_NOTICE'">
              <div class="preview-notice">
                <div class="notice-body-key">{{ component.bodyKey || '（未填写 bodyKey）' }}</div>
                <div class="notice-hint">纯静态公告 · 无实时数据 · 无条目</div>
              </div>
            </template>
            <template v-else-if="component.type === 'SERVICE_ENERGY'">
              <div class="preview-energy">
                <div class="energy-placeholder">
                  <div class="energy-placeholder-icon">
                    <i class="el-icon-lightning" />
                  </div>
                  <div class="energy-placeholder-body">
                    <div class="energy-placeholder-title">{{ energySummary(component).placeholderText || '能源服务组件' }}</div>
                    <div class="energy-placeholder-hint">{{ energySummary(component).placeholderHint }}</div>
                  </div>
                </div>
                <div class="energy-summary">
                  <div class="energy-summary-row">
                    <span class="energy-summary-label">{{ energySummary(component).radiusLabel }}</span>
                    <span class="energy-summary-value">{{ energySummary(component).radiusText }}</span>
                  </div>
                  <div class="energy-summary-row">
                    <span class="energy-summary-label">{{ energySummary(component).availabilityLabel }}</span>
                    <span class="energy-summary-value">{{ energySummary(component).onlyAvailableText }}</span>
                  </div>
                  <div class="energy-summary-row">
                    <span class="energy-summary-label">{{ energySummary(component).sourceScopeLabel }}</span>
                    <span class="energy-summary-value">{{ energySummary(component).sourceScopeText }}</span>
                  </div>
                </div>
              </div>
            </template>
            <template v-else-if="component.type === 'SERVICE_AFTER_SALES'">
              <div class="preview-after-sales">
                <div class="after-sales-placeholder">
                  <div class="after-sales-placeholder-icon">
                    <i class="el-icon-s-shop" />
                  </div>
                  <div class="after-sales-placeholder-body">
                    <div class="after-sales-placeholder-title">{{ afterSalesSummary(component).placeholderText || '售后服务组件' }}</div>
                    <div class="after-sales-placeholder-hint">{{ afterSalesSummary(component).placeholderHint || '预览占位：不请求定位与门店数据，不执行跳转' }}</div>
                  </div>
                </div>
                <div class="after-sales-image-area">
                  <img
                    v-if="afterSalesSummary(component).imageValid"
                    :src="afterSalesSummary(component).imageUrl"
                    class="after-sales-image"
                    alt="after-sales"
                  >
                  <div v-else class="after-sales-image-placeholder">
                    {{ afterSalesSummary(component).imagePlaceholderText }}
                  </div>
                </div>
                <div class="after-sales-summary">
                  <div class="after-sales-summary-row">
                    <span class="after-sales-summary-label">{{ afterSalesSummary(component).radiusLabel }}</span>
                    <span class="after-sales-summary-value">{{ afterSalesSummary(component).radiusText }}</span>
                  </div>
                  <div
                    v-for="target in afterSalesSummary(component).targetSummaries"
                    :key="target.key"
                    class="after-sales-summary-row"
                  >
                    <span class="after-sales-summary-label">{{ target.label }}</span>
                    <span class="after-sales-summary-value">{{ target.text }}</span>
                  </div>
                </div>
              </div>
            </template>
          </template>
        </div>
      </div>
      <div class="phone-footer">手机预览与 /api/mobile/service/v1 契约同构（仅预览草稿，不影响线上）</div>
    </div>
    <div v-if="previewData" class="preview-summary">
      <span>可见组件 {{ visibleComponents.length }} 个</span>
      <span v-if="previewData.hiddenComponentCount">隐藏组件 {{ previewData.hiddenComponentCount }} 个</span>
      <span v-if="previewData.hiddenItemCount">隐藏条目 {{ previewData.hiddenItemCount }} 个</span>
      <span v-if="previewData.targetingHit === false" class="summary-warning">上下文未命中</span>
    </div>
  </div>
</template>

<script>
import { resolveEnergyConfigSummary } from '@/utils/cms/serviceEnergy'
import { resolveAfterSalesConfigSummary } from '@/utils/cms/serviceAfterSales'

export default {
  name: 'ServicePhonePreview',
  props: {
    previewData: {
      type: Object,
      default: null
    },
    metadata: {
      type: Object,
      default: () => ({})
    }
  },
  computed: {
    visibleComponents() {
      const components = (this.previewData && this.previewData.components) || []
      return components.filter(component => component && (component.visible !== false || component.unsupported))
    }
  },
  methods: {
    previewLocale() {
      return (this.$i18n && this.$i18n.locale) || 'zh-CN'
    },
    componentTitle(component) {
      if (!component) return ''
      if (component.type === 'SERVICE_ENERGY') {
        // 标题解析：zh 能源服务 / en Energy Service；titleKey 为空不显示标题行，缺失解析回退默认文案不展示原始 key
        return resolveEnergyConfigSummary(component, this.previewLocale(), this.metadata).titleText
      }
      if (component.type === 'SERVICE_AFTER_SALES') {
        // 标题：非空合法 key 展示解析文案；显式 "" 不显示标题行；缺字段旧草稿默认显示默认标题文案
        return resolveAfterSalesConfigSummary(component, this.previewLocale(), this.metadata).titleText
      }
      return component.titleKey || ''
    },
    energySummary(component) {
      // 纯本地配置摘要（component.titleKey / radiusMeters / onlyAvailable / sourceScope），不请求任何定位或站点接口
      return resolveEnergyConfigSummary(component || {}, this.previewLocale(), this.metadata)
    },
    afterSalesSummary(component) {
      // 纯本地占位与配置摘要（标题 / 图片 URL / radiusMeters / 四个目标），不请求定位或门店接口、不执行跳转
      return resolveAfterSalesConfigSummary(component || {}, this.previewLocale(), this.metadata)
    },
    gridStyle(component) {
      const columns = Number(component.columns)
      const safeColumns = [2, 3, 4].includes(columns) ? columns : 4
      return { gridTemplateColumns: 'repeat(' + safeColumns + ', 1fr)' }
    },
    bannerInterval(component) {
      const seconds = Number(component.intervalSeconds)
      const min = this.metadata && this.metadata.intervalSeconds ? this.metadata.intervalSeconds.min : 3
      const max = this.metadata && this.metadata.intervalSeconds ? this.metadata.intervalSeconds.max : 10
      const safe = isNaN(seconds) ? 5 : Math.min(Math.max(seconds, min), max)
      return safe * 1000
    }
  }
}
</script>

<style scoped>
.service-phone-preview-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
}
.phone {
  width: 340px;
  margin: 0 auto;
  border: 12px solid #303133;
  border-radius: 26px;
  overflow: hidden;
  background: #121212;
  color: #fff;
  position: relative;
}
.phone-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px 8px;
}
.phone-title {
  font-size: 18px;
  font-weight: 700;
}
.preview-tag {
  background: #e6a23c;
  color: #fff;
  font-size: 10px;
  padding: 2px 8px;
  border-radius: 8px;
  font-weight: 600;
}
.phone-body {
  max-height: 540px;
  overflow-y: auto;
  padding: 0 12px 12px;
}
.phone-alert {
  margin-bottom: 10px;
}
.phone-component {
  margin-bottom: 14px;
}
.phone-component-title {
  font-size: 14px;
  font-weight: 600;
  margin: 4px 0 8px;
  color: #f2f2f2;
}
.preview-grid {
  display: grid;
  gap: 8px;
}
.grid-cell {
  background: #1f1f1f;
  border-radius: 10px;
  padding: 8px 4px;
  text-align: center;
  position: relative;
}
.grid-icon-wrap {
  position: relative;
  width: 40px;
  height: 40px;
  margin: 0 auto 6px;
}
.grid-icon-image {
  width: 40px;
  height: 40px;
  object-fit: cover;
  border-radius: 10px;
}
.grid-icon-placeholder {
  width: 40px;
  height: 40px;
  line-height: 40px;
  border-radius: 10px;
  background: #2b2b2b;
  color: #e6a23c;
  font-size: 20px;
}
.grid-badge {
  position: absolute;
  top: -4px;
  right: -10px;
  background: #f56c6c;
  color: #fff;
  font-size: 9px;
  padding: 1px 5px;
  border-radius: 8px;
  white-space: nowrap;
}
.grid-title {
  font-size: 12px;
  color: #f0f0f0;
  line-height: 1.3;
  word-break: break-all;
}
.grid-subtitle {
  font-size: 10px;
  color: #909399;
  margin-top: 2px;
  word-break: break-all;
}
.grid-login {
  font-size: 9px;
  color: #e6a23c;
  margin-top: 2px;
}
.banner-item {
  position: relative;
  width: 100%;
  height: 150px;
  border-radius: 8px;
  overflow: hidden;
  background: #1f1f1f;
}
.banner-image {
  width: 100%;
  height: 150px;
  object-fit: cover;
  display: block;
}
.banner-title {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 6px 8px;
  font-size: 12px;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
}
.preview-notice {
  background: #1f1f1f;
  border-radius: 10px;
  padding: 10px;
}
.notice-body-key {
  font-size: 12px;
  line-height: 1.6;
  color: #e6e6e6;
  word-break: break-all;
}
.notice-hint {
  font-size: 10px;
  color: #7d7f85;
  margin-top: 6px;
}
.preview-energy {
  background: #1f1f1f;
  border-radius: 10px;
  padding: 10px;
}
.energy-placeholder {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px dashed #3a3a3a;
}
.energy-placeholder-icon {
  width: 38px;
  height: 38px;
  line-height: 38px;
  text-align: center;
  border-radius: 10px;
  background: #2b2b2b;
  color: #00a3bf;
  font-size: 20px;
}
.energy-placeholder-title {
  font-size: 13px;
  font-weight: 600;
  color: #f0f0f0;
}
.energy-placeholder-hint {
  font-size: 10px;
  color: #909399;
  margin-top: 2px;
}
.energy-summary {
  padding-top: 8px;
}
.energy-summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  line-height: 1.8;
}
.energy-summary-label {
  color: #909399;
}
.energy-summary-value {
  color: #e6e6e6;
}
.preview-after-sales {
  background: #1f1f1f;
  border-radius: 10px;
  padding: 10px;
}
.after-sales-placeholder {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px dashed #3a3a3a;
}
.after-sales-placeholder-icon {
  width: 38px;
  height: 38px;
  line-height: 38px;
  text-align: center;
  border-radius: 10px;
  background: #2b2b2b;
  color: #67c23a;
  font-size: 20px;
}
.after-sales-placeholder-title {
  font-size: 13px;
  font-weight: 600;
  color: #f0f0f0;
}
.after-sales-placeholder-hint {
  font-size: 10px;
  color: #909399;
  margin-top: 2px;
}
.after-sales-image-area {
  margin-top: 8px;
}
.after-sales-image {
  width: 100%;
  max-height: 120px;
  object-fit: cover;
  border-radius: 8px;
  display: block;
}
.after-sales-image-placeholder {
  height: 72px;
  line-height: 72px;
  text-align: center;
  border: 1px dashed #4c4c4c;
  border-radius: 8px;
  color: #909399;
  font-size: 11px;
  padding: 0 8px;
}
.after-sales-summary {
  padding-top: 8px;
}
.after-sales-summary-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  line-height: 1.8;
}
.after-sales-summary-label {
  color: #909399;
  white-space: nowrap;
}
.after-sales-summary-value {
  color: #e6e6e6;
  text-align: right;
  word-break: break-all;
}
.preview-unsupported {
  border: 1px dashed #909399;
  border-radius: 8px;
  padding: 12px;
  text-align: center;
  font-size: 12px;
  color: #c0c4cc;
}
.phone-empty {
  color: #909399;
  font-size: 12px;
  text-align: center;
  padding: 24px 8px;
}
.phone-empty-small {
  color: #909399;
  font-size: 12px;
  padding: 16px;
  text-align: center;
  border: 1px dashed #4c4c4c;
  border-radius: 8px;
}
.phone-footer {
  font-size: 10px;
  color: #7d7f85;
  padding: 8px 12px;
  border-top: 1px solid #2b2b2b;
}
.preview-summary {
  margin-top: 10px;
  font-size: 12px;
  color: #606266;
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}
.summary-warning {
  color: #e6a23c;
}
</style>
