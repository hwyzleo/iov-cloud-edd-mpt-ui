<template>
  <div class="app-container service-page">
    <div v-hasPermi="['mkt:cms:service:query']">
      <el-tabs v-model="activeTab" @tab-click="handleTabClick">
        <!-- ================= 页面编排 ================= -->
        <el-tab-pane label="页面编排" name="page">
          <div class="service-toolbar">
            <div class="toolbar-info">
              <el-tag type="info">页面：{{ page.pageCode }}</el-tag>
              <el-tag type="info">草稿 lockVersion：{{ page.lockVersion }}</el-tag>
              <el-tag v-if="currentReleaseId" type="success">当前版本：{{ currentReleaseId }}</el-tag>
              <el-tag v-if="page.scheduledReleaseId" type="warning">待生效：{{ page.scheduledReleaseId }}</el-tag>
              <el-tag v-if="metadataLoaded" type="info">契约版本：{{ metadata.contractVersion }}</el-tag>
              <el-tag v-else type="warning">metadata 未获取（使用契约默认值）</el-tag>
            </div>
            <div class="toolbar-actions">
              <el-button
                v-hasPermi="['mkt:cms:service:edit']"
                type="primary"
                size="mini"
                icon="el-icon-check"
                :loading="saving"
                :disabled="!canEdit"
                @click="handleSavePage"
              >保存草稿</el-button>
              <el-button
                type="default"
                size="mini"
                icon="el-icon-view"
                :disabled="!page.pageId || previewLoading"
                @click="openPreview"
              >手机预览</el-button>
              <el-button
                v-hasPermi="['mkt:cms:service:publish']"
                type="success"
                size="mini"
                icon="el-icon-upload2"
                :disabled="!canPublish || saving"
                @click="openPublish"
              >发布</el-button>
              <el-button
                v-hasPermi="['mkt:cms:service:publish']"
                type="default"
                size="mini"
                icon="el-icon-time"
                :disabled="!canPublish"
                @click="handleCancelSchedule"
              >取消定时</el-button>
              <el-button
                v-hasPermi="['mkt:cms:service:offline']"
                type="danger"
                size="mini"
                plain
                icon="el-icon-remove-outline"
                :disabled="!canOffline"
                @click="handleOffline"
              >立即下线</el-button>
              <el-button size="mini" icon="el-icon-refresh" @click="refreshAll">刷新</el-button>
            </div>
          </div>

          <el-alert
            v-if="!metadataLoaded"
            type="warning"
            :closable="false"
            show-icon
            title="服务页元数据未获取，已按契约默认值安全回退（组件类型/列数/轮播间隔/条件维度）；恢复连接后以后端 metadata 为准。"
            style="margin-bottom: 12px"
          />
          <el-alert
            v-if="!page.pageId"
            type="info"
            :closable="false"
            title="当前尚无草稿（pageId 为空）：添加组件并保存草稿即创建草稿（首次 lockVersion 为 0），保存后可预览。"
            style="margin-bottom: 12px"
          />

          <el-alert
            v-if="validationResult && validationResult.errors.length > 0"
            type="error"
            :closable="false"
            show-icon
            title="前端校验未通过（请修正后再保存/发布）"
            style="margin-bottom: 8px"
          >
            <ul class="validation-error-list">
              <li v-for="(error, index) in validationResult.errors.slice(0, 10)" :key="index">
                {{ error.message }}
              </li>
              <li v-if="validationResult.errors.length > 10">… 共 {{ validationResult.errors.length }} 项，请修正后重试</li>
            </ul>
          </el-alert>
          <el-alert
            v-if="validationResult && validationResult.warnings.length > 0"
            type="warning"
            :closable="false"
            show-icon
            :title="validationResult.warnings.join('；')"
            style="margin-bottom: 8px"
          />

          <el-card shadow="never" class="targeting-card">
            <div slot="header" class="card-header">
              <span>页面级定向/灰度条件（发布版本 targeting）</span>
              <el-tag size="mini" type="info" style="margin-left: 8px">默认/兜底版本必须为无条件版本</el-tag>
            </div>
            <service-condition-editor
              v-model="page.targeting"
              :metadata="metadata"
              :disabled="!canEdit"
            />
            <div class="targeting-tip">
              受控维度来自 metadata；服务端按可信上下文求值，命中失败/无上下文回退默认版本；手机响应只下发 visible，不下发 conditions。
            </div>
          </el-card>

          <div v-loading="loading" class="component-list">
            <el-alert
              v-if="page.components.length === 0"
              type="info"
              :closable="false"
              title="暂无组件，请从下方「添加组件」开始编排；发布前必须包含强兜底入口 roadside_assistance。"
              style="margin-bottom: 10px"
            />
            <div
              v-for="(component, ci) in page.components"
              :key="component.componentId || component._localKey || (component.type + '-' + ci)"
              class="component-card"
              :draggable="canEdit"
              @dragstart="handleComponentDragStart(ci)"
              @dragover.prevent
              @drop="handleComponentDrop(ci)"
            >
              <div class="component-header">
                <span v-if="canEdit" class="drag-handle">⋮⋮</span>
                <strong>{{ componentTypeLabel(component.type) }}</strong>
                <el-tag size="mini" type="info">{{ component.type }}</el-tag>
                <el-tag size="mini">#{{ ci + 1 }} · sortNo {{ component.sortNo }}</el-tag>
                <el-tag
                  v-if="!isKnownType(component.type) || component._unknownType"
                  size="mini"
                  type="warning"
                >未知组件类型（预览忽略/降级）</el-tag>
                <span class="component-actions">
                  <el-button
                    v-hasPermi="['mkt:cms:service:edit']"
                    type="text"
                    size="mini"
                    icon="el-icon-top"
                    :disabled="ci === 0 || !canEdit"
                    @click="handleMoveComponent(ci, -1)"
                  />
                  <el-button
                    v-hasPermi="['mkt:cms:service:edit']"
                    type="text"
                    size="mini"
                    icon="el-icon-bottom"
                    :disabled="ci === page.components.length - 1 || !canEdit"
                    @click="handleMoveComponent(ci, 1)"
                  />
                  <el-button
                    v-if="isKnownType(component.type)"
                    v-hasPermi="['mkt:cms:service:edit']"
                    type="text"
                    size="mini"
                    :disabled="!canEdit"
                    @click="openComponentCondition(ci)"
                  >条件</el-button>
                  <el-button
                    v-hasPermi="['mkt:cms:service:edit']"
                    type="text"
                    size="mini"
                    style="color: #f56c6c"
                    :disabled="!canEdit"
                    @click="handleRemoveComponent(ci)"
                  >移除</el-button>
                </span>
              </div>

              <template v-if="isKnownType(component.type)">
                <div class="component-config">
                  <el-form :inline="true" size="mini" class="config-form">
                    <el-form-item v-if="component.type === 'SERVICE_ENERGY'" label="标题文案 key">
                      <el-select
                        v-model="component.titleKey"
                        clearable
                        :disabled="!canEdit"
                        placeholder="不显示标题行（可清空）"
                        style="width: 220px"
                      >
                        <el-option
                          v-for="key in metadata.energyTitleKeys"
                          :key="key"
                          :label="key"
                          :value="key"
                        />
                      </el-select>
                      <span class="config-hint">选项来自 metadata energyTitleKeys（仅 service_energy_title），可清空=不显示标题行</span>
                      <span v-if="energyTitleError(component)" class="config-error">{{ energyTitleError(component) }}</span>
                    </el-form-item>
                    <el-form-item v-else-if="component.type !== 'SERVICE_AFTER_SALES'" label="标题文案 key">
                      <el-select
                        v-if="(metadata.titleKeyWhitelist || []).length > 0"
                        v-model="component.titleKey"
                        filterable
                        allow-create
                        default-first-option
                        clearable
                        :disabled="!canEdit"
                        placeholder="请选择或输入标题文案 key"
                        style="width: 220px"
                      >
                        <el-option
                          v-for="key in metadata.titleKeyWhitelist"
                          :key="key"
                          :label="key"
                          :value="key"
                        />
                      </el-select>
                      <el-input
                        v-else
                        v-model="component.titleKey"
                        :disabled="!canEdit"
                        :maxlength="metadata.maxTitleKeyLength || 64"
                        placeholder="标题文案 key titleKey（可选，如 pick_up_and_drop_off）"
                        style="width: 220px"
                      />
                    </el-form-item>
                    <template v-if="component.type === 'SERVICE_GRID'">
                      <el-form-item label="列数">
                        <el-select
                          v-model="component.columns"
                          size="mini"
                          :disabled="!canEdit"
                          style="width: 100px"
                        >
                          <el-option
                            v-for="n in metadata.columns"
                            :key="n"
                            :label="n + ' 列'"
                            :value="n"
                          />
                        </el-select>
                      </el-form-item>
                      <el-form-item label="样式">
                        <el-select
                          v-model="component.style"
                          size="mini"
                          :disabled="!canEdit"
                          style="width: 150px"
                        >
                          <el-option
                            v-for="style in metadata.gridStyleOptions"
                            :key="style.value"
                            :label="style.label + '（' + style.value + '）'"
                            :value="style.value"
                          />
                        </el-select>
                      </el-form-item>
                    </template>
                    <template v-else-if="component.type === 'SERVICE_BANNER'">
                      <el-form-item label="轮播间隔（秒）">
                        <el-input-number
                          v-model="component.intervalSeconds"
                          :min="metadata.intervalSeconds.min"
                          :max="metadata.intervalSeconds.max"
                          :step="1"
                          :precision="0"
                          :disabled="!canEdit"
                          size="mini"
                          controls-position="right"
                          style="width: 130px"
                        />
                        <span class="config-hint">
                          组件级 3~10 秒，默认 {{ metadata.intervalSeconds.default }}
                        </span>
                      </el-form-item>
                    </template>
                    <template v-else-if="component.type === 'SERVICE_NOTICE'">
                      <el-form-item label="正文文案 key bodyKey" required>
                        <el-select
                          v-if="(metadata.bodyKeyWhitelist || []).length > 0"
                          v-model="component.bodyKey"
                          filterable
                          allow-create
                          default-first-option
                          clearable
                          :disabled="!canEdit"
                          placeholder="请选择或输入公告正文文案 key"
                          style="width: 360px"
                        >
                          <el-option
                            v-for="key in metadata.bodyKeyWhitelist"
                            :key="key"
                            :label="key"
                            :value="key"
                          />
                        </el-select>
                        <el-input
                          v-else
                          v-model="component.bodyKey"
                          type="textarea"
                          :rows="2"
                          :disabled="!canEdit"
                          :maxlength="metadata.maxBodyKeyLength || 512"
                          show-word-limit
                          placeholder="公告正文文案 key（≤512，如 pick_up_and_drop_off）"
                          style="width: 360px"
                        />
                      </el-form-item>
                    </template>
                    <template v-else-if="component.type === 'SERVICE_ENERGY'">
                      <el-form-item label="是否展示">
                        <el-switch v-model="component.visible" :disabled="!canEdit" />
                        <span class="config-hint">默认展示（visible=true）</span>
                      </el-form-item>
                      <el-form-item label="搜索半径（米）">
                        <el-input
                          v-model="component.radiusMeters"
                          :disabled="!canEdit"
                          placeholder="100–50000，默认 5000"
                          style="width: 140px"
                        />
                        <span class="config-hint">
                          整数 {{ metadata.energyRadiusMeters.min }}–{{ metadata.energyRadiusMeters.max }} 米，默认仅缺省补齐 {{ metadata.energyRadiusMeters.default }}
                        </span>
                        <span v-if="energyRadiusError(component)" class="config-error">{{ energyRadiusError(component) }}</span>
                      </el-form-item>
                      <el-form-item label="仅展示可用站点">
                        <el-switch v-model="component.onlyAvailable" :disabled="!canEdit" />
                        <span class="config-hint">默认关闭（false）</span>
                      </el-form-item>
                      <el-form-item label="来源范围">
                        <el-select
                          v-model="component.sourceScope"
                          :disabled="!canEdit"
                          style="width: 180px"
                        >
                          <el-option
                            v-for="scope in metadata.energySourceScopes"
                            :key="scope"
                            :label="energySourceScopeOptionLabel(scope)"
                            :value="scope"
                          />
                        </el-select>
                        <span class="config-hint">ALL / REAL / SIMULATED，默认 ALL</span>
                        <span v-if="energySourceScopeError(component)" class="config-error">{{ energySourceScopeError(component) }}</span>
                      </el-form-item>
                    </template>
                    <template v-else-if="component.type === 'SERVICE_AFTER_SALES'">
                      <el-form-item label="标题文案 key">
                        <el-select
                          :value="component.titleKey"
                          clearable
                          :disabled="!canEdit"
                          placeholder="不显示标题行（可清空）"
                          style="width: 240px"
                          @change="setAfterSalesTitleKey(ci, $event)"
                          @clear="setAfterSalesTitleKey(ci, '')"
                        >
                          <el-option
                            v-for="key in (metadata.afterSalesTitleKeys || [])"
                            :key="key"
                            :label="afterSalesTitleLabel(key)"
                            :value="key"
                          />
                        </el-select>
                        <span class="config-hint">选项来自 metadata afterSalesTitleKeys；可清空=不显示标题行</span>
                        <span v-if="afterSalesTitleError(component)" class="config-error">{{ afterSalesTitleError(component) }}</span>
                      </el-form-item>
                      <el-form-item label="是否展示">
                        <el-switch v-model="component.visible" :disabled="!canEdit" />
                        <span class="config-hint">默认展示（visible=true）</span>
                        <span v-if="afterSalesVisibleError(component)" class="config-error">{{ afterSalesVisibleError(component) }}</span>
                      </el-form-item>
                      <el-form-item label="搜索半径（米）">
                        <el-input
                          v-model="component.radiusMeters"
                          :disabled="!canEdit"
                          placeholder="100–50000，默认 5000"
                          style="width: 140px"
                        />
                        <span class="config-hint">
                          整数 {{ metadata.afterSalesRadiusMeters.min }}–{{ metadata.afterSalesRadiusMeters.max }} 米，默认仅缺省补齐 {{ metadata.afterSalesRadiusMeters.default }}
                        </span>
                        <span v-if="afterSalesRadiusError(component)" class="config-error">{{ afterSalesRadiusError(component) }}</span>
                      </el-form-item>
                      <el-form-item label="图片 imageUrl" required>
                        <div class="after-sales-image-row">
                          <service-image-url-field
                            :value="component.imageUrl"
                            :allowed-hosts="metadata.imageAllowedHosts || metadata.allowedAssetHosts || []"
                            :disabled="!canEdit"
                            @input="setAfterSalesImageUrl(ci, $event)"
                          />
                          <el-input
                            v-model="component.imageUrl"
                            :disabled="!canEdit"
                            placeholder="https://...（HTTPS 绝对地址，可上传或手工输入）"
                            style="width: 360px"
                          />
                        </div>
                        <div class="config-hint">
                          图片配置仅保存 URL 字符串；素材白名单（metadata.allowedAssetHosts）：
                          <template v-if="(metadata.imageAllowedHosts || metadata.allowedAssetHosts || []).length > 0">
                            {{ (metadata.imageAllowedHosts || metadata.allowedAssetHosts || []).join(' / ') }}
                          </template>
                          <template v-else>未配置（白名单为空，保存可能被后端 105024 拒绝，最终以后端校验为准）</template>
                        </div>
                        <span v-if="afterSalesImageError(component)" class="config-error">{{ afterSalesImageError(component) }}</span>
                      </el-form-item>
                    </template>
                  </el-form>
                  <div v-if="component.type === 'SERVICE_ENERGY'" class="energy-targets">
                    <div class="energy-targets-title">
                      跳转配置（可选，默认无跳转 {type:'NONE'}；复用服务页目标编辑控件，校验与后端 105024 同源）
                    </div>
                    <el-form size="mini" label-position="top" class="energy-targets-form">
                      <div class="energy-target-item">
                        <service-target-editor
                          v-model="component.mapTarget"
                          :metadata="metadata"
                          :target-types="metadata.energyTargetTypes"
                          label="点击地图 mapTarget"
                          none-hint="无跳转（点击地图不触发跳转）。"
                          :disabled="!canEdit"
                        />
                        <span v-if="energyTargetError(component, 'mapTarget')" class="config-error">
                          {{ energyTargetError(component, 'mapTarget') }}
                        </span>
                      </div>
                      <div class="energy-target-item">
                        <service-target-editor
                          v-model="component.stationTarget"
                          :metadata="metadata"
                          :target-types="metadata.energyTargetTypes"
                          label="点击最近站点卡片 stationTarget"
                          none-hint="无跳转（点击最近站点卡片不触发跳转）；stationId 由端侧运行时附加/覆盖。"
                          :disabled="!canEdit"
                        />
                        <span v-if="energyTargetError(component, 'stationTarget')" class="config-error">
                          {{ energyTargetError(component, 'stationTarget') }}
                        </span>
                      </div>
                      <div class="energy-target-item">
                        <service-target-editor
                          v-model="component.moreTarget"
                          :metadata="metadata"
                          :target-types="metadata.energyTargetTypes"
                          label="点击「更多站点」moreTarget"
                          none-hint="无跳转（点击「更多站点」不触发跳转）。"
                          :disabled="!canEdit"
                        />
                        <span v-if="energyTargetError(component, 'moreTarget')" class="config-error">
                          {{ energyTargetError(component, 'moreTarget') }}
                        </span>
                      </div>
                    </el-form>
                  </div>
                  <div v-if="component.type === 'SERVICE_AFTER_SALES'" class="after-sales-targets">
                    <div class="after-sales-targets-title">
                      跳转配置（可选，默认无跳转 {type:'NONE'}；复用服务页目标编辑控件，校验与后端 105024 同源）
                    </div>
                    <el-form size="mini" label-position="top" class="after-sales-targets-form">
                      <div class="after-sales-target-item">
                        <service-target-editor
                          v-model="component.imageTarget"
                          :metadata="metadata"
                          :target-types="metadata.afterSalesTargetTypes"
                          label="点击图片区域 imageTarget"
                          none-hint="无跳转（点击图片区域不触发跳转）。"
                          :disabled="!canEdit"
                        />
                        <span v-if="afterSalesTargetError(component, 'imageTarget')" class="config-error">
                          {{ afterSalesTargetError(component, 'imageTarget') }}
                        </span>
                      </div>
                      <div class="after-sales-target-item">
                        <service-target-editor
                          v-model="component.storeTarget"
                          :metadata="metadata"
                          :target-types="metadata.afterSalesTargetTypes"
                          label="点击门店信息区域 storeTarget"
                          none-hint="无跳转（点击门店信息区域不触发跳转）。"
                          :disabled="!canEdit"
                        />
                        <span v-if="afterSalesTargetError(component, 'storeTarget')" class="config-error">
                          {{ afterSalesTargetError(component, 'storeTarget') }}
                        </span>
                      </div>
                      <div class="after-sales-target-item">
                        <service-target-editor
                          v-model="component.bookingTarget"
                          :metadata="metadata"
                          :target-types="metadata.afterSalesTargetTypes"
                          label="点击预约按钮 bookingTarget"
                          none-hint="无跳转（点击预约按钮不触发跳转）。"
                          :disabled="!canEdit"
                        />
                        <span v-if="afterSalesTargetError(component, 'bookingTarget')" class="config-error">
                          {{ afterSalesTargetError(component, 'bookingTarget') }}
                        </span>
                      </div>
                      <div class="after-sales-target-item">
                        <service-target-editor
                          v-model="component.moreTarget"
                          :metadata="metadata"
                          :target-types="metadata.afterSalesTargetTypes"
                          label="点击「更多附近售后门店」moreTarget"
                          none-hint="无跳转（点击「更多附近售后门店」不触发跳转）。"
                          :disabled="!canEdit"
                        />
                        <span v-if="afterSalesTargetError(component, 'moreTarget')" class="config-error">
                          {{ afterSalesTargetError(component, 'moreTarget') }}
                        </span>
                      </div>
                    </el-form>
                  </div>
                  <div v-if="component.type === 'SERVICE_GRID'" class="props-editor">
                    <template v-if="metadata.gridPropsConfigured && metadata.gridPropsWhitelist.length > 0">
                      <span class="config-label">受控 props：</span>
                      <span
                        v-for="prop in metadata.gridPropsWhitelist"
                        :key="prop.key"
                        class="prop-item"
                      >
                        <span class="prop-label">{{ prop.label || prop.key }}</span>
                        <el-select
                          v-if="prop.options && prop.options.length > 0"
                          :value="component.props[prop.key]"
                          :disabled="!canEdit"
                          size="mini"
                          style="width: 130px"
                          @change="setGridProp(ci, prop.key, $event)"
                        >
                          <el-option
                            v-for="option in prop.options"
                            :key="option.value"
                            :label="option.label"
                            :value="option.value"
                          />
                        </el-select>
                        <el-switch
                          v-else-if="prop.type === 'boolean' || prop.type === 'bool'"
                          :value="component.props[prop.key] === true"
                          :disabled="!canEdit"
                          @change="setGridProp(ci, prop.key, $event)"
                        />
                        <el-input
                          v-else
                          :value="component.props[prop.key] == null ? '' : String(component.props[prop.key])"
                          :disabled="!canEdit"
                          size="mini"
                          style="width: 160px"
                          @input="setGridProp(ci, prop.key, $event)"
                        />
                      </span>
                    </template>
                    <span v-else class="config-hint">
                      metadata 未下发可配置 props 白名单，仅使用契约默认值（不提交自定义 props）。
                    </span>
                  </div>
                  <div class="component-condition-line">
                    组件条件：{{ conditionSummary(component.conditions) }}
                  </div>
                </div>

                <template v-if="component.type !== 'SERVICE_NOTICE' && component.type !== 'SERVICE_ENERGY' && component.type !== 'SERVICE_AFTER_SALES'">
                  <div v-if="!component.items || component.items.length === 0" class="empty-items">
                    {{ component.type === 'SERVICE_BANNER' ? '暂无轮播条目，点击「添加条目」配置 imageUrl/titleKey/target' : '暂无入口条目，点击「添加条目」配置' }}
                  </div>
                  <div
                    v-for="(item, ii) in component.items || []"
                    :key="item.itemId || item._localKey || ((component.componentId || ci) + '-' + ii)"
                    class="item-row"
                    :draggable="canEdit"
                    @dragstart.stop="handleItemDragStart(ci, ii)"
                    @dragover.prevent
                    @drop.stop="handleItemDrop(ci, ii)"
                  >
                    <span v-if="canEdit" class="drag-handle">⋮⋮</span>
                    <span class="item-sort">#{{ item.sortNo }}</span>
                    <span v-if="component.type === 'SERVICE_BANNER' && item.imageUrl" class="item-thumb-wrap">
                      <img :src="item.imageUrl" class="item-thumb" alt="banner">
                    </span>
                    <span class="item-title">{{ item.titleKey || item.entryKey || '-' }}</span>
                    <el-tag size="mini" type="info">{{ item.entryKey || '（未填 entryKey）' }}</el-tag>
                    <el-tag v-if="item.entryKey === strongFallbackKey" size="mini" type="danger">强兜底</el-tag>
                    <el-tag v-if="item.loginRequired" size="mini" type="warning">需登录</el-tag>
                    <span class="item-summary">{{ itemSummaryText(item) }}</span>
                    <span class="item-actions">
                      <el-button
                        v-hasPermi="['mkt:cms:service:edit']"
                        type="text"
                        size="mini"
                        icon="el-icon-top"
                        :disabled="ii === 0 || !canEdit"
                        @click="handleMoveItem(ci, ii, -1)"
                      />
                      <el-button
                        v-hasPermi="['mkt:cms:service:edit']"
                        type="text"
                        size="mini"
                        icon="el-icon-bottom"
                        :disabled="ii === (component.items || []).length - 1 || !canEdit"
                        @click="handleMoveItem(ci, ii, 1)"
                      />
                      <el-button
                        v-hasPermi="['mkt:cms:service:edit']"
                        type="text"
                        size="mini"
                        :disabled="!canEdit"
                        @click="openEditItem(ci, ii)"
                      >编辑</el-button>
                      <el-button
                        v-hasPermi="['mkt:cms:service:edit']"
                        type="text"
                        size="mini"
                        style="color: #f56c6c"
                        :disabled="!canEdit"
                        @click="handleRemoveItem(ci, ii)"
                      >移除</el-button>
                    </span>
                  </div>
                  <div class="item-add-line">
                    <el-button
                      v-hasPermi="['mkt:cms:service:add', 'mkt:cms:service:edit']"
                      type="text"
                      size="mini"
                      icon="el-icon-plus"
                      :disabled="!canAdd || maxItemsReached(component)"
                      @click="openAddItem(ci)"
                    >添加条目</el-button>
                    <span v-if="maxItemsReached(component)" class="config-hint">
                      已达条目上限 {{ metadata.maxItemsPerComponent }} 条
                    </span>
                  </div>
                </template>
                <div v-else-if="component.type === 'SERVICE_NOTICE'" class="notice-hint">
                  公告组件为纯静态（titleKey + bodyKey），无 items，不允许实时数据源。
                </div>
                <div v-else-if="component.type === 'SERVICE_ENERGY'" class="notice-hint">
                  能源服务组件为动态零条目组件（items 恒为空）：不提供条目编辑；仅配置标题/是否展示/搜索半径/是否仅可用/来源范围及三个可选跳转位（mapTarget/stationTarget/moreTarget）。
                  预览仅展示占位与配置摘要，不请求定位与站点数据、不执行跳转。
                </div>
                <div v-else class="notice-hint">
                  售后服务组件为动态零条目组件（items 恒为空）：不提供条目编辑；仅配置图片 URL、是否展示、搜索半径及四个可选跳转位（imageTarget/storeTarget/bookingTarget/moreTarget）。
                  预览仅展示占位与配置摘要，不请求定位与门店数据、不执行跳转。
                </div>
              </template>
              <div v-else class="unknown-hint">
                未知组件类型 {{ component.type || '（空）' }}：已降级保留，手机预览/客户端将忽略且不崩溃；请确认客户端版本兼容或移除。
              </div>
            </div>
          </div>

          <div class="add-component">
            <span class="add-label">添加组件：</span>
            <el-button
              v-for="type in metadata.componentTypes"
              :key="type"
              v-hasPermi="['mkt:cms:service:add', 'mkt:cms:service:edit']"
              size="mini"
              plain
              icon="el-icon-plus"
              :disabled="!canAdd"
              @click="addComponent(type)"
            >{{ componentTypeLabel(type) }}</el-button>
            <span class="add-hint">
              每页最多 {{ metadata.maxComponents }} 个组件；每个组件最多 {{ metadata.maxItemsPerComponent }} 条；排序保存时连续写入 10/20/30…
            </span>
          </div>
        </el-tab-pane>

        <!-- ================= 发布历史 ================= -->
        <el-tab-pane label="发布历史" name="release">
          <el-form :inline="true" size="small" class="release-filter">
            <el-form-item label="状态">
              <el-select
                v-model="releaseQuery.status"
                clearable
                placeholder="全部"
                style="width: 140px"
                @change="handleReleaseSearch"
              >
                <el-option label="待生效" value="SCHEDULED" />
                <el-option label="已生效" value="PUBLISHED" />
                <el-option label="已到期" value="EXPIRED" />
                <el-option label="已下线" value="OFFLINE" />
                <el-option label="已取消" value="CANCELED" />
              </el-select>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" size="mini" icon="el-icon-search" @click="handleReleaseSearch">搜索</el-button>
              <el-button size="mini" icon="el-icon-refresh" @click="handleReleaseReset">重置</el-button>
            </el-form-item>
          </el-form>
          <el-row :gutter="10" class="mb8 list-toolbar">
            <right-toolbar :columns="columns" @queryTable="loadReleases" />
          </el-row>
          <el-table v-loading="releaseLoading" :data="releaseRows">
            <el-table-column v-if="columns[0].visible" prop="pageVersion" label="版本" width="80" align="center" />
            <el-table-column v-if="columns[1].visible" prop="releaseId" label="发布版本标识" min-width="200" />
            <el-table-column v-if="columns[2].visible" label="状态" width="150" align="center">
              <template slot-scope="scope">
                <el-tag :type="releaseStatusTag(scope.row.status)" size="mini">
                  {{ releaseStatusLabel(scope.row.status) }}
                </el-tag>
                <el-tag v-if="isCurrentRelease(scope.row)" size="mini" type="success" style="margin-left: 4px">当前</el-tag>
              </template>
            </el-table-column>
            <el-table-column v-if="columns[3].visible" prop="effectiveAt" label="生效时间" width="180" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.effectiveAt) }}</template>
            </el-table-column>
            <el-table-column v-if="columns[4].visible" prop="expireAt" label="到期时间" width="180" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.expireAt) }}</template>
            </el-table-column>
            <el-table-column v-if="columns[5].visible" prop="publishedAt" label="发布时间" width="180" align="center">
              <template slot-scope="scope">{{ formatTime(scope.row.publishedAt) }}</template>
            </el-table-column>
            <el-table-column v-if="columns[6].visible" prop="publishedBy" label="发布人" width="120" align="center" />
            <el-table-column label="操作" width="190" fixed="right" align="center">
              <template slot-scope="scope">
                <el-button type="text" size="mini" @click="openReleaseDetail(scope.row)">查看快照</el-button>
                <el-button
                  v-hasPermi="['mkt:cms:service:edit']"
                  type="text"
                  size="mini"
                  :disabled="!canEdit"
                  @click="handleCopyRelease(scope.row)"
                >复制为草稿</el-button>
              </template>
            </el-table-column>
          </el-table>
          <pagination
            v-show="releaseTotal > 0"
            :total="releaseTotal"
            :page.sync="releaseQuery.pageNum"
            :limit.sync="releaseQuery.pageSize"
            @pagination="loadReleases"
          />
        </el-tab-pane>
      </el-tabs>

      <!-- ================= 手机预览 ================= -->
      <el-dialog
        title="手机预览（草稿 · 预览未发布）"
        :visible.sync="dialogs.preview"
        width="820px"
        append-to-body
      >
        <div class="preview-layout">
          <div class="preview-context-panel">
            <div class="preview-panel-title">按指定上下文预览命中版本</div>
            <el-form label-width="108px" size="mini">
              <el-form-item
                v-for="dim in metadata.conditionDimensions"
                :key="dim.key"
                :label="dim.label"
              >
                <el-select
                  v-if="dim.options && dim.options.length > 0"
                  v-model="previewContext[dim.key]"
                  clearable
                  filterable
                  allow-create
                  default-first-option
                  :placeholder="previewPlaceholder(dim)"
                  style="width: 100%"
                >
                  <el-option
                    v-for="option in dim.options"
                    :key="option.value"
                    :label="option.label"
                    :value="option.value"
                  />
                </el-select>
                <el-input
                  v-else
                  v-model="previewContext[dim.key]"
                  clearable
                  :placeholder="previewPlaceholder(dim)"
                />
              </el-form-item>
              <el-form-item label="条件开关">
                <el-checkbox v-model="previewIgnoreConditions" @change="handlePreviewRefresh">
                  忽略条件查看全部草稿组件（编辑核对用）
                </el-checkbox>
              </el-form-item>
              <el-form-item>
                <el-button
                  type="primary"
                  size="mini"
                  icon="el-icon-refresh"
                  :loading="previewLoading"
                  @click="fetchPreview"
                >刷新命中预览</el-button>
                <el-button size="mini" @click="resetPreviewContextAndRefresh">重置上下文</el-button>
              </el-form-item>
            </el-form>
            <div class="preview-context-hint">
              预览仅调用 GET /page-drafts/{pageId}/preview?preview=true，只读草稿、不触碰线上、不触发发布。
              命中失败/无上下文一律回退默认（无条件）版本；手机响应只下发 visible，不下发 conditions。
              上下文按 canonical 维度映射为 preview 查询参数（APP_VERSION→appVersion、CHANNEL→channel、
              LOGIN→login、OWNER_BOUND→ownerBound、VEHICLE_MODEL→vehicleModel、REGION_CODE→regionCode、
              AB_BUCKET→abBucket），AB 分桶取值 0..{{ abBucketUpperBound }}。
            </div>
          </div>
          <div class="preview-phone-panel">
            <service-phone-preview :preview-data="previewData" :metadata="metadata" />
          </div>
        </div>
      </el-dialog>

      <!-- ================= 发布 ================= -->
      <el-dialog title="发布服务页" :visible.sync="dialogs.publish" width="560px" append-to-body>
        <el-alert
          type="info"
          :closable="false"
          show-icon
          title="发布将生成不可变发布版本并切换当前指针；草稿/历史版本不改写；每页最多一个待生效版本。"
          style="margin-bottom: 10px"
        />
        <el-form :model="publishForm" label-width="150px" size="small">
          <el-form-item label="草稿 lockVersion">
            <el-input :value="publishForm.lockVersion" disabled />
          </el-form-item>
          <el-form-item label="当前版本 expectedReleaseId">
            <el-input :value="publishForm.expectedReleaseId || '（无当前版本，首次发布为 null）'" disabled />
          </el-form-item>
          <el-form-item label="requestId 幂等键">
            <el-input v-model="publishForm.requestId" maxlength="64">
              <el-button slot="append" @click="regenerateRequestId">重新生成</el-button>
            </el-input>
          </el-form-item>
          <el-form-item label="发布类型">
            <el-radio-group v-model="publishForm.publishType">
              <el-radio label="IMMEDIATE">立即发布</el-radio>
              <el-radio label="SCHEDULED">定时发布</el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item v-if="publishForm.publishType === 'SCHEDULED'" label="生效时间" required>
            <el-date-picker
              v-model="publishForm.effectiveAt"
              type="datetime"
              placeholder="必须晚于当前时间"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="到期时间">
            <el-date-picker
              v-model="publishForm.expireAt"
              type="datetime"
              placeholder="可选；必须晚于生效时间/当前时间，到期后不回退旧版本"
              style="width: 100%"
            />
          </el-form-item>
          <div class="publish-hint">
            同 requestId 同命令重试幂等；异命令同 requestId 返回 105028；expectedReleaseId 过期返回 105027；
            lockVersion 冲突返回 105026；调度冲突返回 105029。
          </div>
        </el-form>
        <span slot="footer">
          <el-button size="small" @click="dialogs.publish = false">取 消</el-button>
          <el-button size="small" type="primary" :loading="saving" @click="submitPublish">确认发布</el-button>
        </span>
      </el-dialog>

      <!-- ================= 组件条件 ================= -->
      <el-dialog
        :title="componentConditionTitle"
        :visible.sync="componentCondition.visible"
        width="680px"
        append-to-body
      >
        <service-condition-editor
          v-model="componentCondition.conditions"
          :metadata="metadata"
        />
        <span slot="footer">
          <el-button size="small" @click="componentCondition.visible = false">取 消</el-button>
          <el-button size="small" type="primary" @click="saveComponentCondition">确 定</el-button>
        </span>
      </el-dialog>

      <!-- ================= 条目编辑 ================= -->
      <service-entry-editor-dialog
        :visible.sync="entryEditor.visible"
        :item="entryEditor.item"
        :component-type="entryEditor.componentType"
        :metadata="metadata"
        :existing-entry-keys="entryEditorExistingKeys"
        :item-index="entryEditor.itemIndex"
        :is-new="entryEditor.isNew"
        @save="handleEntrySave"
      />

      <!-- ================= 发布版本快照 ================= -->
      <el-dialog title="发布版本快照（不可变）" :visible.sync="dialogs.releaseDetail" width="780px" append-to-body>
        <div v-if="releaseDetail">
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="发布版本">{{ releaseDetail.releaseId || '-' }}</el-descriptions-item>
            <el-descriptions-item label="版本号">{{ releaseDetail.pageVersion != null ? releaseDetail.pageVersion : '-' }}</el-descriptions-item>
            <el-descriptions-item label="状态">{{ releaseStatusLabel(releaseDetail.status) }}</el-descriptions-item>
            <el-descriptions-item label="发布时间">{{ formatTime(releaseDetail.publishedAt) }}</el-descriptions-item>
            <el-descriptions-item label="生效时间">{{ formatTime(releaseDetail.effectiveAt) }}</el-descriptions-item>
            <el-descriptions-item label="到期时间">{{ formatTime(releaseDetail.expireAt) }}</el-descriptions-item>
            <el-descriptions-item label="发布人">{{ releaseDetail.publishedBy || '-' }}</el-descriptions-item>
            <el-descriptions-item label="锁版本">{{ releaseDetail.lockVersion != null ? releaseDetail.lockVersion : '-' }}</el-descriptions-item>
          </el-descriptions>
          <div class="snapshot-section-title">页面级定向条件</div>
          <div class="snapshot-condition">{{ conditionSummary(releaseDetail.targeting) }}</div>
          <div
            v-for="(component, ci) in releaseDetail.components || []"
            :key="component.componentId || (component.type + '-' + ci)"
            class="snapshot-component"
          >
            <div class="snapshot-component-head">
              <strong>{{ componentTypeLabel(component.type) }}（{{ component.type }}）</strong>
              <el-tag size="mini">sortNo {{ component.sortNo }}</el-tag>
              <span class="snapshot-config">{{ componentSummaryText(component) }}</span>
            </div>
            <div class="snapshot-condition-line">组件条件：{{ conditionSummary(component.conditions) }}</div>
            <div v-if="component.type === 'SERVICE_NOTICE'" class="snapshot-item">
              <span>titleKey={{ component.titleKey || '-' }}</span>
              <span>bodyKey={{ component.bodyKey || '-' }}</span>
              <span>纯静态公告，无条目</span>
            </div>
            <div v-if="component.type === 'SERVICE_ENERGY'" class="snapshot-item">
              <span>titleKey={{ component.titleKey || '-' }}</span>
              <span>visible={{ component.visible !== false }}</span>
              <span>radiusMeters={{ component.radiusMeters }}</span>
              <span>onlyAvailable={{ component.onlyAvailable === true }}</span>
              <span>sourceScope={{ component.sourceScope || 'ALL' }}</span>
              <span>mapTarget={{ describeTargetText(component.mapTarget) }}</span>
              <span>stationTarget={{ describeTargetText(component.stationTarget) }}</span>
              <span>moreTarget={{ describeTargetText(component.moreTarget) }}</span>
              <span>动态零条目组件，无 items</span>
            </div>
            <div v-if="component.type === 'SERVICE_AFTER_SALES'" class="snapshot-item">
              <span>titleKey={{ component.titleKey === '' ? '（不显示标题）' : (component.titleKey || '-') }}</span>
              <span>imageUrl={{ component.imageUrl || '-' }}</span>
              <span>visible={{ component.visible !== false }}</span>
              <span>radiusMeters={{ component.radiusMeters }}</span>
              <span>imageTarget={{ describeTargetText(component.imageTarget) }}</span>
              <span>storeTarget={{ describeTargetText(component.storeTarget) }}</span>
              <span>bookingTarget={{ describeTargetText(component.bookingTarget) }}</span>
              <span>moreTarget={{ describeTargetText(component.moreTarget) }}</span>
              <span>动态零条目组件，无 items</span>
            </div>
            <div
              v-for="(item, ii) in component.items || []"
              :key="item.itemId || (item.entryKey + '-' + ii)"
              class="snapshot-item"
            >
              <span>#{{ item.sortNo }}</span>
              <span>{{ item.entryKey || '-' }}</span>
              <span>{{ item.titleKey || '-' }}</span>
              <span>{{ itemSummaryText(item) }}</span>
              <span class="snapshot-item-condition">条目条件：{{ conditionSummary(item.conditions) }}</span>
            </div>
          </div>
        </div>
        <span slot="footer">
          <el-button size="small" type="primary" @click="dialogs.releaseDetail = false">关 闭</el-button>
        </span>
      </el-dialog>
    </div>
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import { checkPermi } from '@/utils/permission'
import ServiceConditionEditor from './components/ServiceConditionEditor'
import ServiceEntryEditorDialog from './components/ServiceEntryEditorDialog'
import ServiceTargetEditor from './components/ServiceTargetEditor'
import ServiceImageUrlField from './components/ServiceImageUrlField'
import ServicePhonePreview from './components/ServicePhonePreview'
import {
  getServiceMetadata,
  getServicePage,
  saveServicePage,
  publishServicePage,
  offlineServicePage,
  cancelServiceSchedule,
  listServiceReleases,
  getServiceRelease,
  copyServiceReleaseToDraft,
  previewServiceDraft
} from '@/api/cms/service'
import {
  normalizeServiceMetadata,
  componentTypeLabel as resolveComponentTypeLabel,
  serviceReleaseStatusLabel
} from '@/utils/cms/serviceMetadata'
import {
  normalizeDraftPage,
  normalizePreviewResponse,
  createEmptyComponent,
  createEmptyItem,
  withContinuousSortNo,
  moveComponent,
  moveComponentTo,
  moveItem,
  moveItemTo,
  buildServiceDraftPayload,
  validateServiceDraft,
  componentSummary as resolveComponentSummary,
  itemSummary as resolveItemSummary,
  describeTarget,
  buildPreviewRequestParams,
  isKnownServiceComponentType,
  SORT_STEP
} from '@/utils/cms/servicePage'
import {
  conditionsSummary,
  applyTargetingPreview,
  buildPreviewContext
} from '@/utils/cms/serviceConditions'
import {
  resolveServiceError,
  resolveServiceErrorPlan
} from '@/utils/cms/serviceError'
import {
  validateEnergyTitleKey,
  validateEnergyRadiusMeters,
  validateEnergySourceScope,
  validateEnergyTarget,
  energySourceScopeLabel
} from '@/utils/cms/serviceEnergy'
import {
  validateAfterSalesImageUrl,
  validateAfterSalesVisible,
  validateAfterSalesRadiusMeters,
  validateAfterSalesTarget,
  validateAfterSalesTitleKey,
  afterSalesTitleOptionLabel
} from '@/utils/cms/serviceAfterSales'
import {
  createPublishForm,
  validatePublishForm,
  buildPublishPayload,
  generateRequestId,
  releaseStatusLabel,
  isCurrentReleaseRow,
  inferCurrentReleaseId
} from '@/utils/cms/serviceActions'
import { formatDisplayTime } from '@/utils/cms/serviceTime'

const COLUMN_DEFS = [
  { key: 0, label: '版本' },
  { key: 1, label: '发布版本标识' },
  { key: 2, label: '状态' },
  { key: 3, label: '生效时间' },
  { key: 4, label: '到期时间' },
  { key: 5, label: '发布时间' },
  { key: 6, label: '发布人' }
]

function createEmptyDraft() {
  return {
    pageId: null,
    pageCode: 'SERVICE',
    pageVersion: 0,
    status: 'DRAFT',
    lockVersion: 0,
    targeting: [],
    components: [],
    currentReleaseId: null,
    scheduledReleaseId: null,
    effectiveAt: null,
    expireAt: null,
    publishedAt: null
  }
}

export default {
  name: 'ServicePageManagement',
  components: {
    ServiceConditionEditor,
    ServiceEntryEditorDialog,
    ServiceTargetEditor,
    ServiceImageUrlField,
    ServicePhonePreview
  },
  data() {
    return {
      columns: loadListColumns('ServicePageManagement#releases', COLUMN_DEFS),
      activeTab: 'page',
      metadata: normalizeServiceMetadata(null),
      metadataLoaded: false,
      loading: false,
      saving: false,
      page: createEmptyDraft(),
      currentReleaseId: null,
      validationResult: { valid: true, errors: [], warnings: [] },
      lastError: null,
      previewLoading: false,
      previewData: null,
      previewContext: {},
      previewIgnoreConditions: false,
      dragComponentIndex: null,
      dragItem: null,
      dialogs: {
        preview: false,
        publish: false,
        releaseDetail: false
      },
      publishForm: createPublishForm(null, 0),
      componentCondition: {
        visible: false,
        componentIndex: -1,
        conditions: []
      },
      entryEditor: {
        visible: false,
        componentIndex: -1,
        itemIndex: -1,
        item: null,
        isNew: true,
        componentType: 'SERVICE_GRID'
      },
      releaseLoading: false,
      releaseRows: [],
      releaseTotal: 0,
      releaseQuery: { pageNum: 1, pageSize: 10, status: '' },
      releaseDetail: null
    }
  },
  computed: {
    canEdit() {
      return checkPermi(['mkt:cms:service:edit', 'mkt:cms:service:add'])
    },
    canAdd() {
      return checkPermi(['mkt:cms:service:add', 'mkt:cms:service:edit'])
    },
    canPublish() {
      return checkPermi(['mkt:cms:service:publish'])
    },
    canOffline() {
      return checkPermi(['mkt:cms:service:offline'])
    },
    strongFallbackKey() {
      return (this.metadata && this.metadata.strongFallbackEntryKey) || 'roadside_assistance'
    },
    abBucketUpperBound() {
      const count = Number(this.metadata && this.metadata.targetingBucketCount) || 100
      return count - 1
    },
    componentConditionTitle() {
      const component = this.page.components[this.componentCondition.componentIndex]
      if (!component) return '编辑组件条件'
      return '编辑组件条件 - ' + this.componentTypeLabel(component.type) + '（第 ' +
        (this.componentCondition.componentIndex + 1) + ' 个）'
    },
    entryEditorExistingKeys() {
      const component = this.page.components[this.entryEditor.componentIndex]
      if (!component) return []
      return (component.items || [])
        .filter((item, index) => this.entryEditor.isNew || index !== this.entryEditor.itemIndex)
        .map(item => item.entryKey)
        .filter(Boolean)
    }
  },
  created() {
    this.init()
  },
  methods: {
    async init() {
      await this.loadMetadata()
      await this.loadPage()
    },
    async loadMetadata() {
      try {
        const res = await getServiceMetadata()
        this.metadata = normalizeServiceMetadata(res && res.data ? res.data : {})
        this.metadataLoaded = true
      } catch (error) {
        this.metadata = normalizeServiceMetadata(null)
        this.metadataLoaded = false
        this.lastError = resolveServiceError(error, '服务页元数据获取失败，已使用契约默认值')
      }
      this.resetPreviewContext()
    },
    previewPlaceholder(dim) {
      if (dim && dim.placeholder) return dim.placeholder
      if (dim && dim.key === 'AB_BUCKET') return '0~' + this.abBucketUpperBound
      if (dim && (dim.key === 'LOGIN' || dim.key === 'OWNER_BOUND')) return 'true / false'
      return '不指定则视为未提供'
    },
    resetPreviewContext() {
      const context = {}
      const dims = (this.metadata && this.metadata.conditionDimensions) || []
      dims.forEach(dim => {
        context[dim.key] = ''
      })
      this.previewContext = context
    },
    emptyDraft() {
      return createEmptyDraft()
    },
    applyLoadedDraft(draft) {
      this.page = draft
      if (draft.currentReleaseId) {
        this.currentReleaseId = draft.currentReleaseId
      }
    },
    async fetchDraftPage() {
      const res = await getServicePage()
      return normalizeDraftPage(res && res.data ? res.data : null, this.metadata)
    },
    async loadPage(options) {
      this.loading = true
      try {
        const draft = await this.fetchDraftPage()
        this.applyLoadedDraft(draft)
        this.validationResult = { valid: true, errors: [], warnings: [] }
      } catch (error) {
        if (!options || !options.silent) {
          await this.handleActionError(error, 'load')
        }
      } finally {
        this.loading = false
      }
    },
    async reloadLatestDraft() {
      const draft = await this.fetchDraftPage()
      this.applyLoadedDraft(draft)
      this.validationResult = { valid: true, errors: [], warnings: [] }
      return draft
    },
    async refreshAll() {
      await this.loadMetadata()
      await this.loadPage()
      if (this.activeTab === 'release') {
        await this.loadReleases()
      }
    },
    handleTabClick(tab) {
      if (tab && tab.name === 'release') {
        this.loadReleases()
      }
    },
    // ---------------- 错误处理（105024~105030） ----------------
    notifyError(resolved) {
      if (!resolved) return
      const title = resolved.code ? '服务页错误 ' + resolved.code : '服务页操作失败'
      if (this.$notify && typeof this.$notify.error === 'function') {
        this.$notify.error({
          title: title,
          message: resolved.displayText || resolved.message,
          duration: 8000,
          showClose: true
        })
      } else {
        this.$modal.msgError(resolved.displayText || resolved.message)
      }
    },
    showValidationErrors(result) {
      this.validationResult = result || { valid: false, errors: [], warnings: [] }
      const errors = (result && result.errors) || []
      if (!errors.length) return
      const lines = errors.slice(0, 8).map(item => item.message)
      if (errors.length > 8) {
        lines.push('… 共 ' + errors.length + ' 项，请修正后重试')
      }
      if (this.$notify && typeof this.$notify.error === 'function') {
        this.$notify.error({
          title: '服务页前端校验未通过',
          message: lines.join('\n'),
          duration: 8000,
          showClose: true
        })
      } else {
        this.$modal.msgError(lines.join('；'))
      }
    },
    validateBeforeAction() {
      const result = validateServiceDraft(this.page, this.metadata)
      this.validationResult = result
      if (!result.valid) {
        this.showValidationErrors(result)
        return false
      }
      return true
    },
    syncPublishForm(regenerate) {
      const next = { ...this.publishForm }
      next.lockVersion = this.page.lockVersion
      next.expectedReleaseId = this.currentReleaseId || null
      if (regenerate) {
        next.requestId = generateRequestId('svc_pub')
      }
      this.publishForm = next
    },
    async handleActionError(error, stage) {
      const resolved = resolveServiceError(error)
      const plan = resolveServiceErrorPlan(error)
      this.lastError = resolved
      this.notifyError(resolved)
      if (plan.shouldReloadDraft || plan.shouldRefreshBeforePublish) {
        try {
          await this.reloadLatestDraft()
          if (stage === 'publish') {
            this.syncPublishForm(true)
          }
        } catch (reloadError) {
          this.notifyError(resolveServiceError(reloadError, '重新加载最新草稿失败'))
        }
      }
      if (stage === 'publish') {
        if (plan.shouldRegenerateRequestId || plan.shouldReloadDraft) {
          this.syncPublishForm(true)
        }
        if (plan.shouldReloadPage) {
          await this.loadReleases({ silent: true })
        }
      }
      return plan
    },
    // ---------------- 组件/条目编辑 ----------------
    isKnownType(type) {
      return isKnownServiceComponentType(type)
    },
    componentTypeLabel(type) {
      return resolveComponentTypeLabel(type, this.metadata)
    },
    componentSummaryText(component) {
      return resolveComponentSummary(component, this.metadata)
    },
    itemSummaryText(item) {
      return resolveItemSummary(item, this.metadata)
    },
    describeTargetText(target) {
      return describeTarget(target)
    },
    conditionSummary(conditions) {
      return conditionsSummary(conditions, this.metadata)
    },
    energyTitleError(component) {
      const result = validateEnergyTitleKey(component && component.titleKey, this.metadata)
      return result.valid ? '' : result.message
    },
    energyRadiusError(component) {
      const result = validateEnergyRadiusMeters(component && component.radiusMeters, this.metadata)
      return result.valid ? '' : result.message
    },
    energySourceScopeError(component) {
      const result = validateEnergySourceScope(component && component.sourceScope, this.metadata)
      return result.valid ? '' : result.message
    },
    energySourceScopeOptionLabel(scope) {
      return energySourceScopeLabel(scope, 'zh-CN')
    },
    energyTargetError(component, field) {
      const result = validateEnergyTarget(field, component && component[field], this.metadata)
      return result.valid ? '' : result.message
    },
    setAfterSalesImageUrl(componentIndex, url) {
      if (!this.canEdit) return
      const components = this.page.components.slice()
      const component = { ...components[componentIndex], imageUrl: url || '' }
      components[componentIndex] = component
      this.page.components = components
    },
    afterSalesTitleError(component) {
      const result = validateAfterSalesTitleKey(component && component.titleKey, this.metadata)
      return result.valid ? '' : result.message
    },
    previewLocale() {
      return (this.$i18n && this.$i18n.locale) || 'zh-CN'
    },
    afterSalesTitleLabel(key) {
      return afterSalesTitleOptionLabel(key, this.previewLocale())
    },
    setAfterSalesTitleKey(componentIndex, value) {
      if (!this.canEdit) return
      const components = this.page.components.slice()
      const next = value === null || value === undefined ? '' : value
      components[componentIndex] = { ...components[componentIndex], titleKey: next }
      this.page.components = components
    },
    afterSalesVisibleError(component) {
      const value = component ? component.visible : undefined
      if (value === undefined) return ''
      const result = validateAfterSalesVisible(value)
      return result.valid ? '' : result.message
    },
    afterSalesImageError(component) {
      const result = validateAfterSalesImageUrl(
        component ? component.imageUrl : undefined,
        this.metadata
      )
      return result.valid ? '' : result.message
    },
    afterSalesRadiusError(component) {
      const result = validateAfterSalesRadiusMeters(
        component ? component.radiusMeters : undefined,
        this.metadata
      )
      return result.valid ? '' : result.message
    },
    afterSalesTargetError(component, field) {
      const result = validateAfterSalesTarget(field, component && component[field], this.metadata)
      return result.valid ? '' : result.message
    },
    formatTime(value) {
      return formatDisplayTime(value)
    },
    releaseStatusLabel(status) {
      return serviceReleaseStatusLabel(status) || releaseStatusLabel(status)
    },
    releaseStatusTag(status) {
      if (status === 'PUBLISHED') return 'success'
      if (status === 'SCHEDULED') return 'warning'
      if (status === 'OFFLINE' || status === 'CANCELED') return 'info'
      if (status === 'EXPIRED') return 'danger'
      return 'info'
    },
    isCurrentRelease(row) {
      if (this.currentReleaseId && row && row.releaseId === this.currentReleaseId) {
        return true
      }
      return isCurrentReleaseRow(row)
    },
    addComponent(type) {
      if (!this.canAdd) {
        this.$modal.msgError('无编辑/新增权限')
        return
      }
      if (this.page.components.length >= this.metadata.maxComponents) {
        this.$modal.msgError('每页最多 ' + this.metadata.maxComponents + ' 个组件')
        return
      }
      const component = createEmptyComponent(type, this.metadata)
      component.sortNo = (this.page.components.length + 1) * SORT_STEP
      this.page.components = withContinuousSortNo(this.page.components.concat([component]))
    },
    handleRemoveComponent(index) {
      if (!this.canEdit) return
      const component = this.page.components[index]
      const label = component ? this.componentTypeLabel(component.type) : '组件'
      this.$modal.confirm('确认移除「' + label + '」及其全部条目？').then(() => {
        const next = this.page.components.slice()
        next.splice(index, 1)
        this.page.components = withContinuousSortNo(next)
      }).catch(() => {})
    },
    handleMoveComponent(index, offset) {
      if (!this.canEdit) return
      this.page.components = moveComponent(this.page.components, index, offset)
    },
    handleComponentDragStart(index) {
      if (!this.canEdit) return
      this.dragComponentIndex = index
    },
    handleComponentDrop(targetIndex) {
      if (!this.canEdit) return
      if (this.dragComponentIndex === null || this.dragComponentIndex === targetIndex) {
        this.dragComponentIndex = null
        return
      }
      this.page.components = moveComponentTo(this.page.components, this.dragComponentIndex, targetIndex)
      this.dragComponentIndex = null
    },
    setGridProp(componentIndex, key, value) {
      if (!this.canEdit) return
      const components = this.page.components.slice()
      const component = { ...components[componentIndex] }
      component.props = { ...(component.props || {}), [key]: value }
      components[componentIndex] = component
      this.page.components = components
    },
    maxItemsReached(component) {
      return (component.items || []).length >= this.metadata.maxItemsPerComponent
    },
    openAddItem(componentIndex) {
      if (!this.canAdd) {
        this.$modal.msgError('无新增/编辑权限')
        return
      }
      const component = this.page.components[componentIndex]
      if (!component) return
      if (component.type === 'SERVICE_ENERGY') {
        this.$modal.msgError('能源服务组件为动态零条目组件，不支持条目编辑')
        return
      }
      if (component.type === 'SERVICE_AFTER_SALES') {
        this.$modal.msgError('售后服务组件为动态零条目组件，不支持条目编辑')
        return
      }
      if (this.maxItemsReached(component)) {
        this.$modal.msgError('每个组件最多 ' + this.metadata.maxItemsPerComponent + ' 条')
        return
      }
      this.entryEditor = {
        visible: true,
        componentIndex: componentIndex,
        itemIndex: -1,
        item: createEmptyItem(component.type, (component.items || []).length),
        isNew: true,
        componentType: component.type
      }
    },
    openEditItem(componentIndex, itemIndex) {
      const component = this.page.components[componentIndex]
      if (!component) return
      const item = (component.items || [])[itemIndex]
      if (!item) return
      this.entryEditor = {
        visible: true,
        componentIndex: componentIndex,
        itemIndex: itemIndex,
        item: { ...item, conditions: this.cloneConditions(item.conditions) },
        isNew: false,
        componentType: component.type
      }
    },
    cloneConditions(conditions) {
      return (conditions || []).map(rule => ({
        dimension: rule.dimension,
        operator: rule.operator,
        values: (rule.values || []).slice()
      }))
    },
    handleEntrySave(item) {
      const componentIndex = this.entryEditor.componentIndex
      const component = this.page.components[componentIndex]
      if (!component) return
      const components = this.page.components.slice()
      const nextComponent = { ...component }
      const items = (component.items || []).slice()
      if (this.entryEditor.isNew) {
        items.push(item)
      } else {
        items[this.entryEditor.itemIndex] = item
      }
      nextComponent.items = withContinuousSortNo(items)
      components[componentIndex] = nextComponent
      this.page.components = components
    },
    handleMoveItem(componentIndex, itemIndex, offset) {
      if (!this.canEdit) return
      const component = this.page.components[componentIndex]
      if (!component) return
      const moved = moveItem(component, itemIndex, offset)
      const components = this.page.components.slice()
      components[componentIndex] = moved
      this.page.components = components
    },
    handleItemDragStart(componentIndex, itemIndex) {
      if (!this.canEdit) return
      this.dragItem = { componentIndex: componentIndex, itemIndex: itemIndex }
    },
    handleItemDrop(componentIndex, targetIndex) {
      if (!this.canEdit) return
      if (!this.dragItem || this.dragItem.componentIndex !== componentIndex || this.dragItem.itemIndex === targetIndex) {
        this.dragItem = null
        return
      }
      const component = this.page.components[componentIndex]
      if (!component) return
      const moved = moveItemTo(component, this.dragItem.itemIndex, targetIndex)
      const components = this.page.components.slice()
      components[componentIndex] = moved
      this.page.components = components
      this.dragItem = null
    },
    handleRemoveItem(componentIndex, itemIndex) {
      if (!this.canEdit) return
      const component = this.page.components[componentIndex]
      if (!component) return
      const item = (component.items || [])[itemIndex]
      const label = item && (item.entryKey || item.titleKey) ? (item.entryKey || item.titleKey) : '#' + (itemIndex + 1)
      this.$modal.confirm('确认移除条目 ' + label + '？').then(() => {
        const components = this.page.components.slice()
        const items = (component.items || []).slice()
        items.splice(itemIndex, 1)
        components[componentIndex] = { ...component, items: withContinuousSortNo(items) }
        this.page.components = components
      }).catch(() => {})
    },
    openComponentCondition(componentIndex) {
      const component = this.page.components[componentIndex]
      if (!component) return
      this.componentCondition = {
        visible: true,
        componentIndex: componentIndex,
        conditions: this.cloneConditions(component.conditions)
      }
    },
    saveComponentCondition() {
      const index = this.componentCondition.componentIndex
      const component = this.page.components[index]
      if (!component) {
        this.componentCondition.visible = false
        return
      }
      const components = this.page.components.slice()
      components[index] = { ...component, conditions: this.cloneConditions(this.componentCondition.conditions) }
      this.page.components = components
      this.componentCondition.visible = false
    },
    // ---------------- 草稿保存 ----------------
    async handleSavePage() {
      if (!this.canEdit) {
        this.$modal.msgError('无编辑权限')
        return
      }
      if (!this.validateBeforeAction()) {
        return
      }
      this.saving = true
      try {
        const payload = buildServiceDraftPayload(this.page, this.metadata)
        await saveServicePage(payload)
        this.$modal.msgSuccess('草稿已保存')
        await this.loadPage({ silent: true })
      } catch (error) {
        await this.handleActionError(error, 'save')
      } finally {
        this.saving = false
      }
    },
    // ---------------- 预览 ----------------
    openPreview() {
      if (!this.page.pageId) {
        this.$modal.msgWarning('请先保存草稿生成 pageId 后再预览')
        return
      }
      this.dialogs.preview = true
      this.fetchPreview()
    },
    async fetchPreview() {
      if (!this.page.pageId) {
        this.$modal.msgWarning('请先保存草稿生成 pageId 后再预览')
        return
      }
      this.previewLoading = true
      try {
        const context = buildPreviewContext(this.previewContext)
        const params = buildPreviewRequestParams(context, this.metadata)
        const res = await previewServiceDraft(this.page.pageId, params)
        this.previewData = this.composePreviewData(context, res && res.data)
      } catch (error) {
        await this.handleActionError(error, 'preview')
      } finally {
        this.previewLoading = false
      }
    },
    composePreviewData(context, serverData) {
      const local = applyTargetingPreview(this.page, context, this.metadata, {
        ignoreConditions: this.previewIgnoreConditions
      })
      const hasContext = Object.keys(context || {}).length > 0
      if (!this.previewIgnoreConditions && local.targetingHit && !hasContext &&
        serverData && Array.isArray(serverData.components)) {
        const normalized = normalizePreviewResponse(serverData, this.metadata)
        const components = normalized.components.map(component => ({
          ...component,
          visible: component.visible !== false,
          unsupported: !isKnownServiceComponentType(component.type)
        }))
        return {
          ...local,
          components: components,
          serverBacked: true
        }
      }
      return local
    },
    handlePreviewRefresh() {
      if (this.dialogs.preview && this.page.pageId) {
        this.fetchPreview()
      }
    },
    resetPreviewContextAndRefresh() {
      this.resetPreviewContext()
      if (this.dialogs.preview && this.page.pageId) {
        this.fetchPreview()
      }
    },
    // ---------------- 发布/定时/下线 ----------------
    async openPublish() {
      if (!this.canPublish) {
        this.$modal.msgError('无发布权限')
        return
      }
      if (!this.currentReleaseId) {
        await this.loadReleases({ silent: true })
      }
      this.publishForm = createPublishForm(this.currentReleaseId, this.page.lockVersion)
      this.dialogs.publish = true
    },
    regenerateRequestId() {
      this.publishForm = { ...this.publishForm, requestId: generateRequestId('svc_pub') }
    },
    async submitPublish() {
      if (!this.canPublish) {
        this.$modal.msgError('无发布权限')
        return
      }
      if (!this.validateBeforeAction()) {
        this.activeTab = 'page'
        return
      }
      const errors = validatePublishForm(this.publishForm)
      if (errors.length) {
        this.$modal.msgError(errors[0])
        return
      }
      this.saving = true
      try {
        const payload = buildPublishPayload(this.publishForm)
        await publishServicePage(payload)
        this.$modal.msgSuccess(payload.publishType === 'SCHEDULED' ? '已提交定时发布' : '服务页已发布')
        this.dialogs.publish = false
        await this.loadPage({ silent: true })
        await this.loadReleases({ silent: true })
      } catch (error) {
        await this.handleActionError(error, 'publish')
      } finally {
        this.saving = false
      }
    },
    handleCancelSchedule() {
      if (!this.canPublish) {
        this.$modal.msgError('无发布权限')
        return
      }
      this.$modal.confirm('确认取消该待生效版本？当前线上页面不受影响。').then(async() => {
        try {
          await cancelServiceSchedule()
          this.$modal.msgSuccess('已取消待生效版本')
          await this.loadPage({ silent: true })
          await this.loadReleases({ silent: true })
        } catch (error) {
          await this.handleActionError(error, 'cancel')
        }
      }).catch(() => {})
    },
    handleOffline() {
      if (!this.canOffline) {
        this.$modal.msgError('无下线权限')
        return
      }
      this.$modal.confirm('确认立即下线服务页？将同时取消待生效版本，线上立即不可见，历史版本仍可查询。').then(async() => {
        try {
          await offlineServicePage()
          this.$modal.msgSuccess('服务页已下线')
          await this.loadPage({ silent: true })
          await this.loadReleases({ silent: true })
        } catch (error) {
          await this.handleActionError(error, 'offline')
        }
      }).catch(() => {})
    },
    // ---------------- 发布历史/回滚 ----------------
    async loadReleases(options) {
      this.releaseLoading = true
      try {
        const params = {
          pageNum: this.releaseQuery.pageNum,
          pageSize: this.releaseQuery.pageSize
        }
        if (this.releaseQuery.status) {
          params.status = this.releaseQuery.status
        }
        const res = await listServiceReleases(params)
        const data = (res && res.data) || {}
        this.releaseRows = data.items || data.records || (Array.isArray(data) ? data : [])
        this.releaseTotal = data.total || 0
        const inferred = inferCurrentReleaseId(this.releaseRows)
        if (inferred) {
          this.currentReleaseId = inferred
        }
      } catch (error) {
        if (!options || !options.silent) {
          await this.handleActionError(error, 'release')
        }
      } finally {
        this.releaseLoading = false
      }
    },
    handleReleaseSearch() {
      this.releaseQuery.pageNum = 1
      this.loadReleases()
    },
    handleReleaseReset() {
      this.releaseQuery = { pageNum: 1, pageSize: 10, status: '' }
      this.loadReleases()
    },
    async openReleaseDetail(row) {
      try {
        const res = await getServiceRelease(row.releaseId)
        const raw = (res && res.data) || {}
        const normalized = normalizeDraftPage(raw, this.metadata)
        this.releaseDetail = {
          ...raw,
          ...normalized,
          releaseId: raw.releaseId || row.releaseId || null,
          pageVersion: raw.pageVersion !== undefined ? raw.pageVersion : row.pageVersion,
          status: raw.status || row.status || 'PUBLISHED',
          publishedBy: raw.publishedBy || row.publishedBy || '',
          publishedAt: raw.publishedAt || row.publishedAt || null,
          effectiveAt: raw.effectiveAt || row.effectiveAt || null,
          expireAt: raw.expireAt || row.expireAt || null,
          lockVersion: raw.lockVersion !== undefined ? raw.lockVersion : row.lockVersion
        }
        this.dialogs.releaseDetail = true
      } catch (error) {
        await this.handleActionError(error, 'release')
      }
    },
    handleCopyRelease(row) {
      if (!this.canEdit) {
        this.$modal.msgError('无编辑权限')
        return
      }
      this.$modal.confirm('确认将历史版本 ' + (row.releaseId || '') + ' 复制为当前草稿？历史版本不会被修改，需重新发布才会生效。')
        .then(async() => {
          try {
            await copyServiceReleaseToDraft(row.releaseId)
            this.$modal.msgSuccess('已复制为当前草稿')
            await this.loadPage({ silent: true })
            await this.loadReleases({ silent: true })
          } catch (error) {
            await this.handleActionError(error, 'copy')
          }
        }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.service-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}
.toolbar-info,
.toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.validation-error-list {
  margin: 4px 0 0;
  padding-left: 18px;
  font-size: 12px;
  line-height: 1.6;
}
.targeting-card {
  margin-bottom: 12px;
}
.card-header {
  display: flex;
  align-items: center;
  font-weight: 600;
}
.targeting-tip {
  margin-top: 6px;
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
}
.component-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.component-card {
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 10px 12px;
  background: #fff;
}
.component-header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.component-actions {
  margin-left: auto;
}
.drag-handle {
  cursor: move;
  color: #909399;
  letter-spacing: -2px;
}
.component-config {
  margin: 8px 0 6px;
}
.config-form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}
.energy-targets {
  margin: 8px 0 10px;
  padding: 8px 10px;
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
  background: #fafafa;
}
.energy-targets-title {
  font-size: 12px;
  color: #606266;
  margin-bottom: 6px;
  line-height: 1.6;
}
.energy-targets-form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.energy-target-item {
  min-width: 300px;
  flex: 1 1 300px;
}
.energy-target-item .config-error {
  display: block;
  margin-left: 0;
}
.after-sales-targets {
  margin: 8px 0 10px;
  padding: 8px 10px;
  border: 1px dashed #dcdfe6;
  border-radius: 6px;
  background: #fafafa;
}
.after-sales-targets-title {
  font-size: 12px;
  color: #606266;
  margin-bottom: 6px;
  line-height: 1.6;
}
.after-sales-targets-form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.after-sales-target-item {
  min-width: 300px;
  flex: 1 1 300px;
}
.after-sales-target-item .config-error {
  display: block;
  margin-left: 0;
}
.after-sales-image-row {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 8px;
}
.props-editor {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}
.config-label,
.config-hint {
  font-size: 12px;
  color: #909399;
}
.config-error {
  margin-left: 6px;
  font-size: 12px;
  color: #f56c6c;
  line-height: 1.6;
}
.prop-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #606266;
}
.component-condition-line {
  font-size: 12px;
  color: #606266;
  margin-top: 4px;
}
.empty-items {
  color: #909399;
  font-size: 13px;
  padding: 10px 0;
}
.item-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 6px 4px;
  border-bottom: 1px dashed #ebeef5;
}
.item-sort {
  font-size: 12px;
  color: #909399;
}
.item-thumb-wrap {
  display: inline-flex;
}
.item-thumb {
  width: 52px;
  height: 32px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}
.item-title {
  min-width: 140px;
  font-weight: 600;
  font-size: 13px;
}
.item-summary {
  color: #909399;
  font-size: 12px;
  flex: 1;
  min-width: 140px;
  word-break: break-all;
}
.item-actions {
  margin-left: auto;
  white-space: nowrap;
}
.item-add-line {
  margin-top: 4px;
}
.notice-hint,
.unknown-hint {
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
  padding: 6px 0;
}
.unknown-hint {
  color: #e6a23c;
}
.add-component {
  margin-top: 14px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.add-label {
  font-size: 12px;
  color: #606266;
}
.add-hint {
  font-size: 12px;
  color: #909399;
}
.preview-layout {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}
.preview-context-panel {
  width: 320px;
  flex: 0 0 auto;
}
.preview-phone-panel {
  flex: 1;
  min-width: 360px;
}
.preview-panel-title {
  font-weight: 600;
  margin-bottom: 8px;
}
.preview-context-hint {
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
}
.publish-hint {
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
  padding-left: 150px;
}
.snapshot-section-title {
  font-weight: 600;
  margin: 12px 0 6px;
}
.snapshot-condition {
  font-size: 12px;
  color: #606266;
  margin-bottom: 8px;
}
.snapshot-component {
  margin-top: 10px;
  border-top: 1px solid #ebeef5;
  padding-top: 8px;
}
.snapshot-component-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.snapshot-config {
  font-size: 12px;
  color: #606266;
}
.snapshot-condition-line {
  font-size: 12px;
  color: #909399;
  margin: 4px 0;
}
.snapshot-item {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 12px;
  padding: 4px 0;
  color: #606266;
}
.snapshot-item-condition {
  color: #909399;
}
</style>
