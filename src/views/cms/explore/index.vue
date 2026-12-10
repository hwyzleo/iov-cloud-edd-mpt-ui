<template>
  <div class="app-container explore-page">
    <el-tabs v-model="activeTab" @tab-click="handleTabClick">
      <!-- ================= 页面编排 ================= -->
      <el-tab-pane label="页面编排" name="page">
        <el-form :inline="true" size="small">
          <el-form-item label="频道">
            <el-select v-model="channelCode" style="width: 160px" @change="handleChannelChange">
              <el-option
                v-for="channel in channels"
                :key="channel.channelCode"
                :label="channel.name + ' (' + channel.channelCode + ')'"
                :value="channel.channelCode"
              />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">草稿 lockVersion：{{ page.lockVersion }}</el-tag>
            <el-tag v-if="currentReleaseId" type="success" style="margin-left: 8px">
              当前版本：{{ currentReleaseId }}
            </el-tag>
          </el-form-item>
          <el-form-item>
            <el-button
              v-hasPermi="['mkt:cms:explore:edit']"
              type="primary"
              size="mini"
              icon="el-icon-check"
              @click="handleSavePage"
            >保存草稿</el-button>
            <el-button size="mini" icon="el-icon-view" :disabled="!page.pageId" @click="handlePreview">手机预览</el-button>
            <el-button
              v-hasPermi="['mkt:cms:explore:publish']"
              type="success"
              size="mini"
              icon="el-icon-upload2"
              @click="openPublish"
            >发布</el-button>
            <el-button
              v-hasPermi="['mkt:cms:explore:publish']"
              size="mini"
              icon="el-icon-time"
              @click="handleCancelSchedule"
            >取消定时</el-button>
            <el-button
              v-hasPermi="['mkt:cms:explore:offline']"
              type="danger"
              size="mini"
              plain
              icon="el-icon-remove-outline"
              @click="handleOfflinePage"
            >立即下线</el-button>
          </el-form-item>
        </el-form>

        <el-alert
          v-if="!page.pageId"
          title="当前频道尚无草稿，添加组件后保存即创建草稿（首次 lockVersion 为 0）。"
          type="info"
          :closable="false"
          style="margin-bottom: 12px"
        />

        <div class="component-list">
          <div
            v-for="(component, ci) in page.components"
            :key="component.componentId || component.type"
            class="component-card"
            draggable="true"
            @dragstart="dragComponent = ci"
            @dragover.prevent
            @drop="dropComponent(ci)"
          >
            <div class="component-header">
              <span class="drag-handle">⋮⋮</span>
              <strong>{{ componentTypeLabel(component.type) }}</strong>
              <el-tag v-if="isZeroItemType(component.type)" size="mini" type="warning">{{ liveTagLabel(component.type) }}</el-tag>
              <el-input-number v-model="component.sortNo" :min="0" :step="10" size="mini" controls-position="right" style="width: 100px" />
              <span class="component-actions">
                <el-button
                  v-if="!isZeroItemType(component.type)"
                  type="text"
                  icon="el-icon-plus"
                  @click="openSelector(component, ci)"
                >添加条目</el-button>
                <el-button type="text" icon="el-icon-top" @click="moveComponent(ci, -1)" />
                <el-button type="text" icon="el-icon-bottom" @click="moveComponent(ci, 1)" />
                <el-button type="text" icon="el-icon-delete" style="color: #f56c6c" @click="removeComponent(ci)" />
              </span>
            </div>
            <div class="component-config">
              <el-input v-model="component.config.title" size="mini" maxlength="64" placeholder="组件标题（可选）" style="width: 200px" />
              <template v-if="component.type === 'CARD_GRID'">
                <el-select v-model="component.config.style" size="mini" style="width: 150px">
                  <el-option label="轮播" value="CAROUSEL" />
                  <el-option label="自适应网格" value="ADAPTIVE_GRID" />
                  <el-option label="横滑竖卡" value="HORIZONTAL_SCROLL" />
                  <el-option label="左图右文" value="IMAGE_TEXT_LIST" />
                </el-select>
                <el-select v-if="component.config.style === 'ADAPTIVE_GRID'" v-model="component.config.columns" size="mini" style="width: 90px">
                  <el-option v-for="n in [2, 3, 4]" :key="n" :label="n + ' 列'" :value="n" />
                </el-select>
                <el-input-number v-if="component.config.style === 'CAROUSEL'" v-model="component.config.intervalSeconds" :min="3" :max="10" size="mini" controls-position="right" style="width: 120px" />
              </template>
              <template v-else-if="component.type === 'COMMUNITY_FEED'">
                <el-select v-model="component.config.sort" size="mini" style="width: 150px">
                  <el-option
                    v-for="option in communityFeedSorts"
                    :key="option.value"
                    :label="'排序：' + option.label"
                    :value="option.value"
                  />
                </el-select>
              </template>
              <template v-else-if="component.type === 'COMMUNITY_GROUP'">
                <el-select v-model="component.config.groupType" size="mini" style="width: 160px">
                  <el-option
                    v-for="option in communityGroupTypes"
                    :key="option.value"
                    :label="option.label"
                    :value="option.value"
                  />
                </el-select>
                <el-select v-model="component.config.style" size="mini" style="width: 150px">
                  <el-option
                    v-for="option in communityGroupStyles"
                    :key="option.value"
                    :label="option.label"
                    :value="option.value"
                  />
                </el-select>
                <el-select
                  v-if="component.config.style === 'ADAPTIVE_GRID'"
                  v-model="component.config.columns"
                  size="mini"
                  style="width: 90px"
                >
                  <el-option v-for="n in communityGroupColumns" :key="n" :label="n + ' 列'" :value="n" />
                </el-select>
              </template>
              <template v-else-if="component.type === 'ACTIVITY_FEED'">
                <el-select v-model="component.config.style" size="mini" style="width: 150px">
                  <el-option
                    v-for="option in activityFeedStyles"
                    :key="option.value"
                    :label="option.label"
                    :value="option.value"
                  />
                </el-select>
                <el-select
                  v-if="component.config.style === 'ADAPTIVE_GRID'"
                  v-model="component.config.columns"
                  size="mini"
                  style="width: 90px"
                >
                  <el-option v-for="n in activityFeedColumns" :key="n" :label="n + ' 列'" :value="n" />
                </el-select>
                <el-input-number
                  v-model="component.config.maxItems"
                  :min="1"
                  :max="activityFeedMaxItemsMax"
                  size="mini"
                  controls-position="right"
                  style="width: 140px"
                />
                <span class="config-hint">首屏条数</span>
              </template>
            </div>

            <div v-if="isZeroItemType(component.type)" class="community-hint">
              <span v-if="isActivityFeed(component.type)">
                活动内容实时读取（零条目，无需添加）；活动上下线与开始/结束无需重新发布页面；
                互动计数不可用时显示「-」并标记。
              </span>
              <span v-else>
                社区内容实时读取（零条目，无需添加）；内容变化无需重新发布页面；社区不可用时该区块降级为空并标记不可用。
              </span>
              <span class="community-summary">{{ componentConfigSummary(component) }}</span>
            </div>
            <div v-else-if="!component.items || component.items.length === 0" class="empty-items">
              暂无条目，点击「添加条目」从已发布内容中选择
            </div>
            <template v-if="!isZeroItemType(component.type)">
              <div
                v-for="(item, ii) in component.items"
                :key="item.itemId || (item.refRevisionId + '-' + ii + '-' + ci)"
                class="item-row"
                draggable="true"
                @dragstart.stop="dragItem = { ci: ci, ii: ii }"
                @dragover.prevent
                @drop.stop="dropItem(ci, ii)"
              >
                <span class="drag-handle">⋮⋮</span>
                <span class="item-sort">#{{ item.sortNo }}</span>
                <span class="item-title">{{ itemTitle(item) }}</span>
                <el-tag size="mini" type="info">{{ item.itemType }}</el-tag>
                <span class="item-ref">{{ item.refRevisionId }}</span>
                <span class="item-time">{{ formatTime(item.startAt) }} ~ {{ formatTime(item.endAt) }}</span>
                <span class="item-actions">
                  <el-button type="text" icon="el-icon-top" @click="moveItem(ci, ii, -1)" />
                  <el-button type="text" icon="el-icon-bottom" @click="moveItem(ci, ii, 1)" />
                  <el-button type="text" icon="el-icon-delete" style="color: #f56c6c" @click="removeItem(ci, ii)" />
                </span>
              </div>
            </template>
          </div>
        </div>

        <div class="add-component">
          <el-button
            v-for="type in metadata.componentTypes || []"
            :key="type"
            size="mini"
            @click="addComponent(type)"
          >+ {{ componentTypeLabel(type) }}</el-button>
        </div>
      </el-tab-pane>

      <!-- ================= 频道 ================= -->
      <el-tab-pane label="频道" name="channel">
        <el-form :inline="true" size="small">
          <el-form-item>
            <el-button
              v-hasPermi="['mkt:cms:explore:add']"
              type="success"
              size="mini"
              icon="el-icon-plus"
              @click="openChannel()"
            >新增频道</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info" size="small">发布频道不发布页面；停用须保存草稿后发布</el-tag>
          </el-form-item>
        </el-form>
        <el-table v-loading="loading.channel" :data="channelRows" size="small" border>
          <el-table-column prop="channelCode" label="频道编码" width="150" />
          <el-table-column label="草稿配置" min-width="210">
            <template slot-scope="scope">
              <span v-if="scope.row.draft">
                {{ scope.row.draft.name }} / 排序 {{ scope.row.draft.sortNo }} /
                {{ channelStatusLabel(scope.row.draft.status) }}
              </span>
              <span v-else class="muted-text">无草稿（修改将基于当前发布配置创建）</span>
            </template>
          </el-table-column>
          <el-table-column label="已发布配置" min-width="210">
            <template slot-scope="scope">
              <span v-if="scope.row.published">
                {{ scope.row.published.name }} / 排序 {{ scope.row.published.sortNo }} /
                {{ channelStatusLabel(scope.row.published.status) }}
              </span>
              <span v-else class="muted-text">未发布（手机端不可见）</span>
            </template>
          </el-table-column>
          <el-table-column label="未发布变更" width="110">
            <template slot-scope="scope">
              <el-tag :type="scope.row.hasUnpublishedChanges ? 'warning' : 'info'">
                {{ scope.row.hasUnpublishedChanges ? '待发布' : '无' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="lockVersion" label="lockVersion" width="110" />
          <el-table-column label="操作" width="220">
            <template slot-scope="scope">
              <el-button
                v-hasPermi="['mkt:cms:explore:edit']"
                type="text"
                size="mini"
                @click="openChannel(scope.row)"
              >修改</el-button>
              <el-button
                v-hasPermi="['mkt:cms:explore:publish']"
                type="text"
                size="mini"
                :disabled="!scope.row.draft"
                @click="handlePublishChannel(scope.row)"
              >发布</el-button>
              <el-button
                v-hasPermi="['mkt:cms:explore:edit']"
                type="text"
                size="mini"
                :disabled="!scope.row.deletable"
                @click="handleDeleteChannel(scope.row)"
              >删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- ================= 卡片 ================= -->
      <el-tab-pane label="卡片" name="card">
        <el-form :inline="true" size="small">
          <el-form-item label="状态">
            <el-select v-model="query.card.status" clearable placeholder="全部" style="width: 120px" @change="loadCards">
              <el-option label="已发布" value="PUBLISHED" />
              <el-option label="已下线" value="OFFLINE" />
            </el-select>
          </el-form-item>
          <el-form-item label="名称">
            <el-input v-model="query.card.keyword" clearable placeholder="模糊匹配" @keyup.enter.native="loadCards" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="loadCards">搜索</el-button>
            <el-button v-hasPermi="['mkt:cms:explore:add']" type="success" size="mini" icon="el-icon-plus" @click="openCard()">新增卡片</el-button>
          </el-form-item>
        </el-form>
        <el-table v-loading="loading.card" :data="cardRows" size="small" border>
          <el-table-column label="封面" width="110">
            <template slot-scope="scope">
              <img v-if="scope.row.cover" :src="scope.row.cover.url" class="thumb">
            </template>
          </el-table-column>
          <el-table-column prop="name" label="名称" />
          <el-table-column prop="summary" label="摘要" show-overflow-tooltip />
          <el-table-column label="图集" width="80">
            <template slot-scope="scope">{{ scope.row.imageCount || 0 }} 张</template>
          </el-table-column>
          <el-table-column label="跳转目标" width="220">
            <template slot-scope="scope">{{ cardTargetLabel(scope.row.target) }}</template>
          </el-table-column>
          <el-table-column label="修订状态" width="110">
            <template slot-scope="scope">{{ revisionStatusLabel(scope.row.revisionStatus) }}</template>
          </el-table-column>
          <el-table-column label="根状态" width="100">
            <template slot-scope="scope">{{ publishStateLabel(scope.row) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="260">
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:cms:explore:edit']" type="text" size="mini" @click="openCard(scope.row)">修改</el-button>
              <el-button
                v-if="rowActions(scope.row).publish"
                v-hasPermi="['mkt:cms:explore:publish']"
                type="text"
                size="mini"
                @click="handlePublishCard(scope.row)"
              >发布</el-button>
              <el-button
                v-if="rowActions(scope.row).online"
                v-hasPermi="['mkt:cms:explore:publish']"
                type="text"
                size="mini"
                @click="handleOnlineCard(scope.row)"
              >上线</el-button>
              <el-button
                v-if="rowActions(scope.row).offline"
                v-hasPermi="['mkt:cms:explore:offline']"
                type="text"
                size="mini"
                style="color: #f56c6c"
                @click="handleOfflineCard(scope.row)"
              >下线</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- ================= 文章 ================= -->
      <el-tab-pane label="文章" name="article">
        <el-form :inline="true" size="small">
          <el-form-item label="来源">
            <el-select v-model="query.article.sourceType" clearable placeholder="全部" style="width: 150px" @change="loadArticles">
              <el-option label="官方文章" value="OFFICIAL" />
              <el-option label="用户内容引用" value="UGC_REFERENCE" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="query.article.status" clearable placeholder="全部" style="width: 120px" @change="loadArticles">
              <el-option label="已发布" value="PUBLISHED" />
              <el-option label="已下线" value="OFFLINE" />
            </el-select>
          </el-form-item>
          <el-form-item label="标题">
            <el-input v-model="query.article.title" clearable placeholder="模糊匹配" @keyup.enter.native="loadArticles" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="loadArticles">搜索</el-button>
            <el-button v-hasPermi="['mkt:cms:explore:add']" type="success" size="mini" icon="el-icon-plus" @click="openArticle()">新增文章</el-button>
          </el-form-item>
        </el-form>
        <el-table v-loading="loading.article" :data="articleRows" size="small" border>
          <el-table-column label="封面" width="110">
            <template slot-scope="scope">
              <img v-if="scope.row.cover" :src="scope.row.cover.url" class="thumb">
            </template>
          </el-table-column>
          <el-table-column prop="title" label="标题" />
          <el-table-column label="来源" width="140">
            <template slot-scope="scope">{{ sourceTypeLabel(scope.row.sourceType) }}</template>
          </el-table-column>
          <el-table-column prop="summary" label="摘要" show-overflow-tooltip />
          <el-table-column prop="revisionNo" label="修订号" width="90" />
          <el-table-column label="修订状态" width="110">
            <template slot-scope="scope">{{ revisionStatusLabel(scope.row.revisionStatus) }}</template>
          </el-table-column>
          <el-table-column label="根状态" width="100">
            <template slot-scope="scope">{{ publishStateLabel(scope.row) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="300">
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:cms:explore:edit']" type="text" size="mini" @click="openArticle(scope.row)">修改</el-button>
              <el-button
                v-if="rowActions(scope.row).publish"
                v-hasPermi="['mkt:cms:explore:publish']"
                type="text"
                size="mini"
                @click="handlePublishArticle(scope.row)"
              >发布</el-button>
              <el-button
                v-if="rowActions(scope.row).online"
                v-hasPermi="['mkt:cms:explore:publish']"
                type="text"
                size="mini"
                @click="handleOnlineArticle(scope.row)"
              >上线</el-button>
              <el-button
                v-if="rowActions(scope.row).offline"
                v-hasPermi="['mkt:cms:explore:offline']"
                type="text"
                size="mini"
                style="color: #f56c6c"
                @click="handleOfflineArticle(scope.row)"
              >下线</el-button>
              <el-button
                v-if="rowActions(scope.row).remove"
                v-hasPermi="['mkt:cms:explore:edit']"
                type="text"
                size="mini"
                style="color: #f56c6c"
                @click="handleDeleteArticle(scope.row)"
              >删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <pagination
          v-show="pageState.article.total > 0"
          :total="pageState.article.total"
          :page.sync="query.article.pageNum"
          :limit.sync="query.article.pageSize"
          @pagination="loadArticles"
        />
      </el-tab-pane>

      <!-- ================= 发布记录 ================= -->
      <el-tab-pane label="发布记录" name="release">
        <el-form :inline="true" size="small">
          <el-form-item label="频道">
            <el-select v-model="channelCode" style="width: 160px" @change="loadReleases">
              <el-option
                v-for="channel in channels"
                :key="channel.channelCode"
                :label="channel.name + ' (' + channel.channelCode + ')'"
                :value="channel.channelCode"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="query.release.status" clearable placeholder="全部" style="width: 130px" @change="loadReleases">
              <el-option label="已生效" value="PUBLISHED" />
              <el-option label="待生效" value="SCHEDULED" />
              <el-option label="已到期" value="EXPIRED" />
              <el-option label="已下线" value="OFFLINE" />
              <el-option label="已取消" value="CANCELED" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="loadReleases">搜索</el-button>
          </el-form-item>
        </el-form>
        <el-table v-loading="loading.release" :data="releaseRows" size="small" border>
          <el-table-column prop="pageVersion" label="版本" width="80" />
          <el-table-column prop="releaseId" label="发布版本标识" min-width="200" />
          <el-table-column label="状态" width="110">
            <template slot-scope="scope">{{ releaseStatusLabel(scope.row.status) }}</template>
          </el-table-column>
          <el-table-column prop="effectiveAt" label="生效时间" width="180" />
          <el-table-column prop="expireAt" label="到期时间" width="180" />
          <el-table-column prop="publishedAt" label="发布时间" width="180" />
          <el-table-column prop="publishedBy" label="发布人" width="120" />
          <el-table-column label="操作" width="180">
            <template slot-scope="scope">
              <el-button type="text" size="mini" @click="openReleaseDetail(scope.row)">查看快照</el-button>
              <el-button v-hasPermi="['mkt:cms:explore:edit']" type="text" size="mini" @click="handleCopyRelease(scope.row)">复制为草稿</el-button>
            </template>
          </el-table-column>
        </el-table>
        <pagination
          v-show="pageState.release.total > 0"
          :total="pageState.release.total"
          :page.sync="query.release.pageNum"
          :limit.sync="query.release.pageSize"
          @pagination="loadReleases"
        />
      </el-tab-pane>
    </el-tabs>

    <!-- ================= 频道编辑 ================= -->
    <el-dialog
      :title="channelForm.isNew ? '新增频道' : '维护频道草稿'"
      :visible.sync="dialogs.channel"
      width="440px"
      append-to-body
    >
      <el-form :model="channelForm" label-width="110px" size="small">
        <el-form-item label="频道编码">
          <el-input
            v-model="channelForm.channelCode"
            :disabled="!channelForm.isNew"
            maxlength="32"
            placeholder="大写字母开头，仅大写字母/数字/下划线"
          />
        </el-form-item>
        <el-form-item label="名称"><el-input v-model="channelForm.name" maxlength="64" /></el-form-item>
        <el-form-item label="排序"><el-input-number v-model="channelForm.sortNo" :min="0" :step="10" /></el-form-item>
        <el-form-item label="状态">
          <el-select v-model="channelForm.status">
            <el-option label="启用" value="ENABLED" />
            <el-option label="停用" value="DISABLED" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="!channelForm.isNew" label="lockVersion">
          <el-input-number v-model="channelForm.lockVersion" disabled />
        </el-form-item>
        <el-form-item v-if="!channelForm.isNew" label="保存语义">
          <span class="muted-text">仅保存草稿，手机端继续读取当前发布配置；需单独执行发布。</span>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="dialogs.channel = false">取消</el-button>
        <el-button size="small" type="primary" @click="submitChannel">
          {{ channelForm.isNew ? '创建频道' : '保存草稿' }}
        </el-button>
      </span>
    </el-dialog>

    <!-- ================= 卡片编辑 ================= -->
    <el-dialog :title="cardForm.cardId ? '修改卡片' : '新增卡片'" :visible.sync="dialogs.card" width="720px" append-to-body>
      <el-form :model="cardForm" label-width="110px" size="small">
        <el-form-item label="名称"><el-input v-model="cardForm.name" maxlength="128" /></el-form-item>
        <el-form-item label="摘要"><el-input v-model="cardForm.summary" type="textarea" :rows="2" maxlength="1024" /></el-form-item>
        <el-form-item label="卡片图集">
          <image-list-field
            v-model="cardForm.images"
            :max="9"
            :allowed-hosts="metadata.assetHosts || []"
            show-detail
          />
        </el-form-item>
        <target-editor
          v-model="cardForm.target"
          :articles="articleOptions"
          :cards="cardOptions"
          :activities="activityOptions"
          :metadata="metadata"
          self-detail
          optional
        />
        <el-form-item label="文章选择">
          <el-select
            v-model="cardArticlePick"
            filterable
            :disabled="!cardArticleEnabled"
            :placeholder="cardArticleEnabled ? '仅已发布文章' : '直达模式不维护文章列表'"
            style="width: 100%"
            @change="addCardArticle"
          >
            <el-option
              v-for="article in articleOptions"
              :key="article.articleId + '::' + article.revisionId"
              :label="(article.title || article.articleId) + ' · 修订#' + article.revisionNo"
              :value="article.articleId + '::' + article.revisionId"
            />
          </el-select>
        </el-form-item>
        <el-alert
          v-if="!cardArticleEnabled"
          type="info"
          :closable="false"
          show-icon
          title="当前为直达模式，不展示本卡片详情页，因此不允许关联文章列表"
          style="margin-bottom: 8px"
        />
        <el-form-item label="文章顺序">
          <div v-if="cardForm.items.length === 0" class="empty-items">尚未选择文章</div>
          <div v-for="(item, index) in cardForm.items" :key="item.articleRevisionId" class="selected-row">
            <span class="item-sort">#{{ (index + 1) * 10 }}</span>
            <span class="item-title">{{ item.title || item.articleRevisionId }}</span>
            <span class="item-ref">{{ item.articleRevisionId }}</span>
            <el-button type="text" icon="el-icon-top" :disabled="!cardArticleEnabled" @click="moveCardArticle(index, -1)" />
            <el-button type="text" icon="el-icon-bottom" :disabled="!cardArticleEnabled" @click="moveCardArticle(index, 1)" />
            <el-button type="text" icon="el-icon-delete" :disabled="!cardArticleEnabled" style="color: #f56c6c" @click="removeCardArticle(index)" />
          </div>
        </el-form-item>
        <el-alert
          type="warning"
          :closable="false"
          show-icon
          title="轮播样式（CAROUSEL）组件引用的卡片必须配置跳转目标；本卡片详情模式请将跳转类型保持为「卡片详情（本卡片）」。"
        />
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="dialogs.card = false">取消</el-button>
        <el-button size="small" type="primary" :loading="saving" @click="submitCard">保存草稿</el-button>
      </span>
    </el-dialog>

    <!-- ================= 文章编辑 ================= -->
    <el-dialog :title="articleForm.articleId ? '修改文章' : '新增文章'" :visible.sync="dialogs.article" width="760px" append-to-body>
      <el-form :model="articleForm" label-width="110px" size="small">
        <el-form-item label="来源类型">
          <el-radio-group v-model="articleForm.sourceType" :disabled="!!articleForm.articleId">
            <el-radio label="OFFICIAL">官方文章</el-radio>
            <el-radio label="UGC_REFERENCE">用户内容引用</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="标题"><el-input v-model="articleForm.title" maxlength="255" /></el-form-item>
        <el-form-item label="摘要"><el-input v-model="articleForm.summary" type="textarea" :rows="2" maxlength="1024" /></el-form-item>
        <el-form-item label="文章图片">
          <image-list-field v-model="articleForm.images" :max="9" :allowed-hosts="metadata.assetHosts || []" />
        </el-form-item>
        <el-form-item label="作者显示名"><el-input v-model="articleForm.authorName" maxlength="128" /></el-form-item>
        <el-form-item label="作者头像 URL"><el-input v-model="articleForm.authorAvatarUrl" /></el-form-item>
        <el-form-item label="展示时间">
          <el-date-picker v-model="articleForm.displayAt" type="datetime" placeholder="默认当前时间" style="width: 100%" />
        </el-form-item>
        <template v-if="articleForm.sourceType === 'OFFICIAL'">
          <el-form-item label="安全 HTML 正文">
            <el-input v-model="articleForm.body" type="textarea" :rows="10" placeholder="允许段落、标题、强调、列表、安全链接与受控图片；脚本/iframe/SVG 等会被清洗" />
          </el-form-item>
        </template>
        <template v-else>
          <el-form-item label="来源内容标识"><el-input v-model="articleForm.sourceContentId" maxlength="128" /></el-form-item>
          <el-form-item label="原生路由">
            <el-select v-model="articleForm.nativeRouteCode" filterable style="width: 100%">
              <el-option v-for="code in metadata.nativeRouteCodes || []" :key="code" :label="code" :value="code" />
            </el-select>
          </el-form-item>
        </template>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="dialogs.article = false">取消</el-button>
        <el-button size="small" type="primary" :loading="saving" @click="submitArticle">保存草稿</el-button>
      </span>
    </el-dialog>

    <!-- ================= 页面条目选择 ================= -->
    <el-dialog title="选择已发布内容" :visible.sync="dialogs.selector" width="760px" append-to-body>
      <el-table v-loading="loading.selector" :data="selectorRows" size="small" border @row-click="selectItem">
        <el-table-column label="封面" width="100">
          <template slot-scope="scope">
            <img v-if="itemCover(scope.row)" :src="itemCover(scope.row)" class="thumb">
          </template>
        </el-table-column>
        <el-table-column label="标题 / 名称" min-width="180">
          <template slot-scope="scope">
            {{ scope.row.title || scope.row.name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="revisionId" label="修订标识" min-width="180" />
        <el-table-column prop="revisionNo" label="修订号" width="80" />
        <el-table-column label="操作" width="90">
          <template slot-scope="scope">
            <el-button type="text" size="mini" @click.stop="selectItem(scope.row)">选择</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>

    <!-- ================= 发布页面 ================= -->
    <el-dialog title="发布页面" :visible.sync="dialogs.publish" width="520px" append-to-body>
      <el-form :model="publishForm" label-width="120px" size="small">
        <el-form-item label="当前版本">
          <el-input :value="publishForm.expectedReleaseId || '（无当前版本）'" disabled />
        </el-form-item>
        <el-form-item label="requestId">
          <el-input v-model="publishForm.requestId" />
        </el-form-item>
        <el-form-item label="发布类型">
          <el-radio-group v-model="publishForm.publishType">
            <el-radio label="IMMEDIATE">立即发布</el-radio>
            <el-radio label="SCHEDULED">定时发布</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="publishForm.publishType === 'SCHEDULED'" label="生效时间">
          <el-date-picker v-model="publishForm.effectiveAt" type="datetime" style="width: 100%" />
        </el-form-item>
        <el-form-item label="到期时间">
          <el-date-picker v-model="publishForm.expireAt" type="datetime" placeholder="可选；到期后不回退旧版本" style="width: 100%" />
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="dialogs.publish = false">取消</el-button>
        <el-button size="small" type="primary" :loading="saving" @click="submitPublish">确认发布</el-button>
      </span>
    </el-dialog>

    <!-- ================= 手机预览 ================= -->
    <el-dialog title="手机预览（未发布）" :visible.sync="dialogs.preview" width="420px" append-to-body>
      <div v-if="previewData" class="phone">
        <div class="phone-channel">{{ previewData.channel && previewData.channel.name }}</div>
        <div class="phone-body">
          <div v-for="component in previewData.components || []" :key="component.componentId" class="phone-component">
            <div v-if="component.title" class="phone-component-title">{{ component.title }}</div>
            <template v-if="component.type === 'CARD_GRID' && component.style === 'CAROUSEL'">
              <el-carousel height="150px" :interval="(component.intervalSeconds || 5) * 1000" indicator-position="outside">
                <el-carousel-item v-for="item in component.items" :key="item.itemId">
                  <img :src="item.cover && item.cover.url" class="carousel-image">
                </el-carousel-item>
              </el-carousel>
            </template>
            <template v-else-if="component.type === 'CARD_GRID'">
              <div class="card-grid" :class="'card-style-' + (component.style || 'ADAPTIVE_GRID')" :style="cardGridStyle(component)">
                <div v-for="item in component.items" :key="item.itemId" class="card-cell">
                  <img :src="item.cover && item.cover.url">
                  <div class="card-name">{{ item.name }}</div>
                  <div v-if="component.style === 'IMAGE_TEXT_LIST'" class="card-summary">{{ item.summary }}</div>
                </div>
              </div>
            </template>
            <template v-else-if="component.type === 'ARTICLE_FEED'">
              <div v-for="item in component.items" :key="item.itemId" class="article-card">
                <div class="article-info">
                  <div class="article-title">{{ item.title }}</div>
                  <div class="article-summary">{{ item.summary }}</div>
                  <div class="article-meta">{{ item.authorName }} · {{ formatTime(item.displayAt) }}</div>
                  <div
                    v-if="articleImages(item).length"
                    class="article-images"
                    :class="'layout-' + (item.imageLayout || 'SINGLE')"
                  >
                    <div v-for="(image, imageIndex) in articleImages(item)" :key="imageIndex" class="article-image-cell">
                      <img :src="image.url">
                      <span v-if="imageIndex === 8 && item.imageCount > 9" class="image-more">+{{ item.imageCount - 8 }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </template>
            <template v-else-if="component.type === 'ACTIVITY_FEED'">
              <div v-if="!component.items || !component.items.length" class="community-unavailable">
                暂无活动
              </div>
              <div
                v-else
                class="activity-list"
                :class="'activity-style-' + (component.style || 'ADAPTIVE_GRID')"
                :style="cardGridStyle(component)"
              >
                <div v-for="item in component.items" :key="item.activityId" class="activity-cell">
                  <img v-if="item.cover && item.cover.url" :src="item.cover.url">
                  <div class="activity-info">
                    <div class="activity-title">{{ item.title }}</div>
                    <div v-if="item.summary" class="activity-summary">{{ item.summary }}</div>
                    <div class="activity-meta">
                      {{ item.regionText || '-' }} · {{ activityPhaseLabel(item.phase) }}
                    </div>
                    <div class="activity-meta">
                      赞 {{ interactionCountText(item.likeCount, item.interactionsUnavailable) }}
                      · 评 {{ interactionCountText(item.commentCount, item.interactionsUnavailable) }}
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="component.total !== undefined" class="community-more">
                共 {{ component.total }} 个活动（页码分页第 {{ (component.page || 0) + 1 }} 页）
              </div>
            </template>
            <template v-else-if="component.type === 'COMMUNITY_FEED'">
              <div v-if="component.unavailable" class="community-unavailable">
                社区内容暂不可用（已降级为空，不影响其余区块）
              </div>
              <div v-else-if="!component.items || !component.items.length" class="community-unavailable">
                暂无社区内容
              </div>
              <div v-for="item in component.items" :key="item.postId" class="community-post">
                <div class="community-post-head">
                  <img v-if="item.authorAvatarUrl" :src="item.authorAvatarUrl" class="community-avatar">
                  <span class="community-author">{{ item.authorName || '社区用户' }}</span>
                  <span v-if="item.groupId" class="community-group">群内</span>
                </div>
                <div class="community-content">{{ item.content }}</div>
                <div v-if="articleImages(item).length" class="community-images">
                  <img v-for="(image, imageIndex) in articleImages(item)" :key="imageIndex" :src="image.url">
                </div>
                <div class="community-meta">
                  {{ formatTime(item.createdAt) }} · 赞 {{ item.likeCount }} · 评 {{ item.commentCount }}
                </div>
              </div>
              <div v-if="component.hasMore" class="community-more">上拉加载更多（游标翻页）</div>
            </template>
            <template v-else-if="component.type === 'COMMUNITY_GROUP'">
              <div v-if="component.unavailable" class="community-unavailable">
                社区内容暂不可用（已降级为空，不影响其余区块）
              </div>
              <div v-else-if="!component.items || !component.items.length" class="community-unavailable">
                暂无公开群组
              </div>
              <div
                v-else
                class="group-grid"
                :class="'group-style-' + (component.style || 'ADAPTIVE_GRID')"
                :style="groupGridStyle(component)"
              >
                <div v-for="item in component.items" :key="item.groupId" class="group-cell">
                  <img v-if="item.avatar" :src="item.avatar">
                  <div class="group-name">{{ item.name }}</div>
                  <div class="group-meta">{{ groupTypeLabel(item.groupType) }} · {{ item.memberCount }} 人</div>
                </div>
              </div>
              <div v-if="component.total" class="community-more">
                共 {{ component.total }} 个群组（页码分页第 {{ (component.page || 0) + 1 }} 页）
              </div>
            </template>
          </div>
        </div>
        <div class="preview-tag">预览未发布</div>
      </div>
      <div v-else class="empty-items">暂无预览数据</div>
    </el-dialog>

    <!-- ================= 发布版本快照 ================= -->
    <el-dialog title="发布版本快照" :visible.sync="dialogs.release" width="760px" append-to-body>
      <div v-if="releaseDetail">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="发布版本">{{ releaseDetail.releaseId }}</el-descriptions-item>
          <el-descriptions-item label="版本号">{{ releaseDetail.pageVersion }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ releaseStatusLabel(releaseDetail.status) }}</el-descriptions-item>
          <el-descriptions-item label="发布时间">{{ releaseDetail.publishedAt }}</el-descriptions-item>
          <el-descriptions-item label="生效时间">{{ releaseDetail.effectiveAt }}</el-descriptions-item>
          <el-descriptions-item label="到期时间">{{ releaseDetail.expireAt }}</el-descriptions-item>
        </el-descriptions>
        <div v-for="component in releaseDetail.components || []" :key="component.componentId" class="snapshot-component">
          <strong>{{ componentTypeLabel(component.type) }}（排序 {{ component.sortNo }}）</strong>
          <div v-if="isZeroItemType(component.type)" class="empty-items">
            {{ componentTypeLabel(component.type) }}为零条目动态组件：发布只固定组件与受控配置，内容实时读取
          </div>
          <div v-for="item in component.items" :key="item.itemId" class="snapshot-item">
            <span>#{{ item.sortNo }}</span>
            <span>{{ itemTitle(item) }}</span>
            <span class="item-ref">{{ item.refRevisionId }}</span>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import ImageListField from './components/ImageListField'
import TargetEditor from './components/TargetEditor'
import { listActivities } from '@/api/cms/activity'
import {
  getExploreMetadata,
  listExploreChannels,
  createExploreChannel,
  updateExploreChannel,
  deleteExploreChannel,
  publishExploreChannel,
  listExploreArticles,
  getExploreArticle,
  createExploreArticle,
  updateExploreArticle,
  publishExploreArticle,
  offlineExploreArticle,
  deleteExploreArticle,
  listExploreCards,
  getExploreCard,
  createExploreCard,
  updateExploreCard,
  publishExploreCard,
  offlineExploreCard,
  getExplorePage,
  saveExplorePage,
  getExploreCurrentPage,
  publishExplorePage,
  cancelExploreSchedule,
  offlineExplorePage,
  listExploreReleases,
  getExploreRelease,
  copyExploreReleaseToDraft,
  previewExploreDraft
} from '@/api/cms/explore'
import {
  CARD_DETAIL,
  cardModeLabel,
  normalizeCardImages,
  normalizeCardTarget,
  isArticleListAllowed,
  buildCardSavePayload
} from '@/utils/cms/exploreCard'
import {
  revisionStatusLabel as resolveRevisionStatusLabel,
  publishStateLabel as resolvePublishStateLabel,
  contentRowActions,
  releaseStatusLabel as resolveReleaseStatusLabel,
  sourceTypeLabel as resolveSourceTypeLabel
} from '@/utils/cms/exploreContent'
import {
  COMMUNITY_FEED_SORTS,
  COMMUNITY_GROUP_TYPES,
  COMMUNITY_GROUP_STYLES,
  COMMUNITY_GROUP_COLUMNS,
  ACTIVITY_FEED,
  ACTIVITY_FEED_STYLES,
  ACTIVITY_FEED_COLUMNS,
  ACTIVITY_FEED_MAX_ITEMS_MAX,
  isCommunityType as isCommunityComponentType,
  isActivityFeedType as isActivityFeedComponentType,
  isZeroItemType as isZeroItemComponentType,
  componentTypeLabel as resolveComponentTypeLabel,
  communityGroupTypeLabel,
  buildDefaultComponentConfig,
  normalizeCommunityConfig,
  communityConfigSummary
} from '@/utils/cms/exploreCommunity'

export default {
  name: 'ExploreManagement',
  components: { ImageListField, TargetEditor },
  data() {
    return {
      activeTab: 'page',
      metadata: {},
      communityFeedSorts: COMMUNITY_FEED_SORTS,
      communityGroupTypes: COMMUNITY_GROUP_TYPES,
      communityGroupStyles: COMMUNITY_GROUP_STYLES,
      communityGroupColumns: COMMUNITY_GROUP_COLUMNS,
      activityFeedStyles: ACTIVITY_FEED_STYLES,
      activityFeedColumns: ACTIVITY_FEED_COLUMNS,
      activityFeedMaxItemsMax: ACTIVITY_FEED_MAX_ITEMS_MAX,
      channels: [],
      channelCode: '',
      currentReleaseId: null,
      page: { pageId: null, lockVersion: 0, components: [] },
      previewData: null,
      loading: {
        channel: false,
        card: false,
        article: false,
        release: false,
        selector: false
      },
      saving: false,
      channelRows: [],
      cardRows: [],
      articleRows: [],
      releaseRows: [],
      selectorRows: [],
      selectorType: '',
      selectorComponentIndex: -1,
      articleOptions: [],
      cardOptions: [],
      activityOptions: [],
      pageState: {
        article: { total: 0 },
        release: { total: 0 }
      },
      query: {
        card: { status: '', keyword: '' },
        article: { sourceType: '', status: '', title: '', pageNum: 1, pageSize: 10 },
        release: { status: '', pageNum: 1, pageSize: 10 }
      },
      dialogs: {
        channel: false,
        card: false,
        article: false,
        selector: false,
        publish: false,
        preview: false,
        release: false
      },
      channelForm: {},
      cardForm: this.emptyCard(),
      articleForm: this.emptyArticle(),
      cardArticlePick: '',
      publishForm: {
        requestId: '',
        expectedReleaseId: null,
        publishType: 'IMMEDIATE',
        effectiveAt: null,
        expireAt: null
      },
      releaseDetail: null,
      dragComponent: null,
      dragItem: null,
      loadedTabs: {}
    }
  },
  computed: {
    /**
     * 直达模式不维护文章列表（MKT-CMS-DSN-CR-006 §19.1）
     */
    cardArticleEnabled() {
      return isArticleListAllowed(this.cardForm && this.cardForm.target && this.cardForm.target.type)
    }
  },
  watch: {
    'cardForm.target.type'(type) {
      if (!isArticleListAllowed(type) && this.cardForm.items.length > 0) {
        this.cardForm.items = []
        this.cardArticlePick = ''
        this.$modal.msgWarning('直达模式不展示本卡片详情页，已清空已选文章')
      }
    }
  },
  created() {
    this.init()
  },
  methods: {
    async init() {
      const [metadataRes, channelsRes] = await Promise.all([getExploreMetadata(), listExploreChannels()])
      this.metadata = metadataRes.data || {}
      this.channels = channelsRes.data || []
      this.channelRows = this.channels
      if (this.channels.length > 0) {
        this.channelCode = this.channels[0].channelCode
        await this.loadPage()
      }
      this.loadedTabs.page = true
    },
    handleTabClick(tab) {
      const name = tab.name
      if (name === 'channel') this.loadChannels()
      if (name === 'card') this.loadCards()
      if (name === 'article') this.loadArticles()
      if (name === 'release') this.loadReleases()
    },
    handleChannelChange() {
      this.loadPage()
      if (this.activeTab === 'release') this.loadReleases()
    },
    async loadChannels() {
      this.loading.channel = true
      try {
        const res = await listExploreChannels()
        this.channels = res.data || []
        this.channelRows = this.channels
      } finally {
        this.loading.channel = false
      }
    },
    // ---------------- 页面编排 ----------------
    async loadPage() {
      if (!this.channelCode) return
      const [pageRes, currentRes] = await Promise.all([
        getExplorePage(this.channelCode),
        getExploreCurrentPage(this.channelCode)
      ])
      const data = pageRes.data || {}
      this.page = {
        pageId: data.pageId,
        lockVersion: data.lockVersion || 0,
        components: (data.components || []).map(component => ({
          ...component,
          config: isZeroItemComponentType(component.type)
            ? normalizeCommunityConfig(component.type, component.config)
            : (component.config || {})
        }))
      }
      this.currentReleaseId = (currentRes.data && currentRes.data.releaseId) || null
    },
    addComponent(type) {
      if (this.page.components.length >= 20) {
        this.$modal.msgError('每页最多 20 个组件')
        return
      }
      if (isCommunityComponentType(type)) {
        this.$modal.msgSuccess(
          '已添加社区组件：内容按社区实时读取，无需添加条目，只维护受控配置')
      }
      if (isActivityFeedComponentType(type)) {
        this.$modal.msgSuccess(
          '已添加活动列表组件：活动按 CMS 实时读取，无需添加条目，只维护受控配置')
      }
      this.page.components.push({
        type: type,
        sortNo: (this.page.components.length + 1) * 10,
        items: [],
        config: buildDefaultComponentConfig(type),
        _localKey: 'tmp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)
      })
    },
    removeComponent(index) {
      this.$modal.confirm('确认移除该组件及其全部条目？').then(() => {
        this.page.components.splice(index, 1)
      }).catch(() => {})
    },
    moveComponent(index, offset) {
      const target = index + offset
      if (target < 0 || target >= this.page.components.length) return
      const list = this.page.components
      const [current] = list.splice(index, 1)
      list.splice(target, 0, current)
    },
    dropComponent(targetIndex) {
      if (this.dragComponent === null || this.dragComponent === targetIndex) return
      const list = this.page.components
      const [current] = list.splice(this.dragComponent, 1)
      list.splice(targetIndex, 0, current)
      this.dragComponent = null
    },
    moveItem(ci, ii, offset) {
      const items = this.page.components[ci].items
      const target = ii + offset
      if (target < 0 || target >= items.length) return
      const [current] = items.splice(ii, 1)
      items.splice(target, 0, current)
      this.reindexItems(ci)
    },
    dropItem(ci, targetIndex) {
      if (!this.dragItem || this.dragItem.ci !== ci || this.dragItem.ii === targetIndex) return
      const items = this.page.components[ci].items
      const [current] = items.splice(this.dragItem.ii, 1)
      items.splice(targetIndex, 0, current)
      this.reindexItems(ci)
      this.dragItem = null
    },
    removeItem(ci, ii) {
      this.page.components[ci].items.splice(ii, 1)
      this.reindexItems(ci)
    },
    reindexItems(ci) {
      this.page.components[ci].items.forEach((item, index) => {
        item.sortNo = (index + 1) * 10
      })
    },
    async handleSavePage() {
      this.saving = true
      try {
        await saveExplorePage(this.channelCode, {
          lockVersion: this.page.lockVersion,
          components: this.page.components.map(component => ({
            type: component.type,
            sortNo: component.sortNo,
            config: this.componentConfigPayload(component),
            items: isZeroItemComponentType(component.type)
              ? []
              : (component.items || []).map(item => ({
                itemType: item.itemType,
                refId: item.refId,
                refRevisionId: item.refRevisionId,
                sortNo: item.sortNo,
                startAt: this.toIso(item.startAt),
                endAt: this.toIso(item.endAt)
              }))
          }))
        })
        this.$modal.msgSuccess('草稿已保存')
        await this.loadPage()
      } finally {
        this.saving = false
      }
    },
    async handlePreview() {
      const res = await previewExploreDraft(this.page.pageId)
      this.previewData = res.data
      this.dialogs.preview = true
    },
    async openPublish() {
      const res = await getExploreCurrentPage(this.channelCode)
      this.publishForm = {
        requestId: this.generateRequestId(),
        expectedReleaseId: (res.data && res.data.releaseId) || null,
        publishType: 'IMMEDIATE',
        effectiveAt: null,
        expireAt: null
      }
      this.dialogs.publish = true
    },
    async submitPublish() {
      if (this.publishForm.publishType === 'SCHEDULED' && !this.publishForm.effectiveAt) {
        this.$modal.msgError('定时发布必须选择生效时间')
        return
      }
      this.saving = true
      try {
        await publishExplorePage(this.channelCode, {
          requestId: this.publishForm.requestId,
          expectedReleaseId: this.publishForm.expectedReleaseId,
          publishType: this.publishForm.publishType,
          effectiveAt: this.toIso(this.publishForm.effectiveAt),
          expireAt: this.toIso(this.publishForm.expireAt)
        })
        this.$modal.msgSuccess('页面已发布')
        this.dialogs.publish = false
        await this.loadPage()
      } finally {
        this.saving = false
      }
    },
    handleCancelSchedule() {
      this.$modal.confirm('确认取消该频道待生效版本？当前页面不受影响。').then(async() => {
        await cancelExploreSchedule(this.channelCode)
        this.$modal.msgSuccess('已取消待生效版本')
        await this.loadPage()
      }).catch(() => {})
    },
    handleOfflinePage() {
      this.$modal.confirm('确认立即下线该频道页面？将同时取消待生效版本，历史仍可查。').then(async() => {
        await offlineExplorePage(this.channelCode)
        this.$modal.msgSuccess('页面已下线')
        await this.loadPage()
      }).catch(() => {})
    },
    openSelector(component, index) {
      if (isZeroItemComponentType(component.type)) {
        this.$modal.msgError(this.componentTypeLabel(component.type) + '按实时内容读取，不支持添加内容条目')
        return
      }
      this.selectorType = component.type
      this.selectorComponentIndex = index
      this.dialogs.selector = true
      this.loadSelectorRows()
    },
    async loadSelectorRows() {
      this.loading.selector = true
      try {
        if (this.selectorType === 'CARD_GRID') {
          const res = await listExploreCards({ status: 'PUBLISHED', pageNum: 1, pageSize: 100 })
          this.selectorRows = (res.data.items || []).filter(row => row.revisionStatus === 'PUBLISHED')
        } else {
          const res = await listExploreArticles({ status: 'PUBLISHED', pageNum: 1, pageSize: 100 })
          this.selectorRows = (res.data.items || []).filter(row => row.revisionStatus === 'PUBLISHED')
        }
      } finally {
        this.loading.selector = false
      }
    },
    selectItem(row) {
      const component = this.page.components[this.selectorComponentIndex]
      if (!component) {
        this.$modal.msgError('请先添加对应组件')
        return
      }
      const revisionId = row.revisionId
      if (component.items.some(item => item.refRevisionId === revisionId)) {
        this.$modal.msgError('该内容修订已在组件中')
        return
      }
      const itemType = this.selectorType === 'CARD_GRID' ? 'CARD' : 'ARTICLE'
      component.items.push({
        itemType: itemType,
        refId: row.cardId || row.articleId,
        refRevisionId: revisionId,
        sortNo: (component.items.length + 1) * 10,
        display: {
          title: row.title,
          name: row.name,
          summary: row.summary,
          cover: row.cover,
          authorName: row.authorName,
          displayAt: row.displayAt
        }
      })
      this.dialogs.selector = false
    },
    // ---------------- 频道 ----------------
    openChannel(row) {
      if (!row) {
        this.channelForm = {
          isNew: true,
          channelCode: '',
          name: '',
          sortNo: 0,
          status: 'ENABLED',
          lockVersion: 0
        }
      } else {
        const current = row.draft || row.published || {}
        this.channelForm = {
          isNew: false,
          channelCode: row.channelCode,
          name: current.name || row.name || '',
          sortNo: current.sortNo == null ? 0 : current.sortNo,
          status: current.status || row.status || 'ENABLED',
          lockVersion: row.lockVersion
        }
      }
      this.dialogs.channel = true
    },
    async submitChannel() {
      if (this.channelForm.isNew) {
        await createExploreChannel({
          channelCode: this.channelForm.channelCode,
          name: this.channelForm.name,
          sortNo: this.channelForm.sortNo,
          status: this.channelForm.status
        })
        this.$modal.msgSuccess('频道已创建，发布后手机端才可见')
      } else {
        await updateExploreChannel(this.channelForm.channelCode, {
          name: this.channelForm.name,
          sortNo: this.channelForm.sortNo,
          status: this.channelForm.status,
          lockVersion: this.channelForm.lockVersion
        })
        this.$modal.msgSuccess('频道草稿已保存，发布后生效')
      }
      this.dialogs.channel = false
      await this.loadChannels()
    },
    channelStatusLabel(status) {
      if (status === 'ENABLED') return '启用'
      if (status === 'DISABLED') return '停用'
      return status || '-'
    },
    revisionStatusLabel(status) {
      return resolveRevisionStatusLabel(status)
    },
    publishStateLabel(row) {
      return resolvePublishStateLabel(row)
    },
    rowActions(row) {
      return contentRowActions(row)
    },
    releaseStatusLabel(status) {
      return resolveReleaseStatusLabel(status)
    },
    sourceTypeLabel(sourceType) {
      return resolveSourceTypeLabel(sourceType)
    },
    newRequestId() {
      const random = Math.random().toString(36).slice(2, 10)
      return ('chreq-' + Date.now().toString(36) + '-' + random).slice(0, 64)
    },
    handlePublishChannel(row) {
      if (!row.draft) {
        this.$modal.msgWarning('当前频道没有草稿，请先修改生成草稿')
        return
      }
      const requestId = this.newRequestId()
      const expected = row.published ? row.published.revisionId : null
      const draftText = `${row.draft.name} / 排序 ${row.draft.sortNo} / ${this.channelStatusLabel(row.draft.status)}`
      const publishedText = row.published
        ? `${row.published.name} / 排序 ${row.published.sortNo} / ${this.channelStatusLabel(row.published.status)}`
        : '无'
      const message = [
        `确认发布频道 ${row.channelCode}？`,
        `草稿：${draftText}；当前发布：${publishedText}`,
        `requestId=${requestId}`,
        `expectedCurrentRevisionId=${expected || 'null'}`,
        '',
        '频道发布会生成新的不可变修订，但不会发布或下线任何页面。'
      ].join('\n')
      this.$modal.confirm(message)
        .then(async() => {
          await publishExploreChannel(row.channelCode, {
            requestId: requestId,
            expectedCurrentRevisionId: expected,
            lockVersion: row.lockVersion
          })
          this.$modal.msgSuccess('频道配置已发布；页面需另行发布')
          await this.loadChannels()
        })
    },
    handleDeleteChannel(row) {
      if (!row.deletable) {
        this.$modal.msgWarning('频道已被页面引用，只能停用，不能物理删除')
        return
      }
      this.$modal.confirm('确认删除频道 ' + row.channelCode + '？删除后编码不可复用，操作留痕仍保留。')
        .then(async() => {
          await deleteExploreChannel(row.channelCode, row.lockVersion)
          this.$modal.msgSuccess('频道已删除')
          await this.loadChannels()
        })
    },
    // ---------------- 卡片 ----------------
    async loadCards() {
      this.loading.card = true
      try {
        const res = await listExploreCards({
          status: this.query.card.status,
          keyword: this.query.card.keyword,
          pageNum: 1,
          pageSize: 100
        })
        this.cardRows = res.data.items || []
      } finally {
        this.loading.card = false
      }
    },
    emptyCard() {
      return {
        cardId: null,
        name: '',
        summary: '',
        images: [],
        target: { type: CARD_DETAIL },
        items: [],
        lockVersion: null
      }
    },
    async openCard(row) {
      await this.loadTargetOptions()
      if (!row) {
        this.cardForm = this.emptyCard()
      } else {
        const res = await getExploreCard(row.cardId)
        const detail = res.data || {}
        this.cardForm = {
          cardId: detail.cardId,
          name: detail.name,
          summary: detail.summary,
          images: normalizeCardImages(detail),
          target: normalizeCardTarget(detail.target),
          items: (detail.items || []).map(item => ({
            articleRevisionId: item.articleRevisionId,
            title: item.title || item.display && item.display.title
          })),
          lockVersion: detail.lockVersion
        }
      }
      this.cardArticlePick = ''
      this.dialogs.card = true
    },
    addCardArticle(value) {
      if (!value) return
      const [articleId, revisionId] = value.split('::')
      if (this.cardForm.items.some(item => item.articleRevisionId === revisionId)) {
        this.$modal.msgError('该文章修订已在列表中')
        return
      }
      const article = this.articleOptions.find(option => option.articleId === articleId)
      this.cardForm.items.push({ articleRevisionId: revisionId, title: article && article.title })
      this.cardArticlePick = ''
    },
    moveCardArticle(index, offset) {
      const target = index + offset
      if (target < 0 || target >= this.cardForm.items.length) return
      const [current] = this.cardForm.items.splice(index, 1)
      this.cardForm.items.splice(target, 0, current)
    },
    removeCardArticle(index) {
      this.cardForm.items.splice(index, 1)
    },
    async submitCard() {
      if (!this.cardForm.name) {
        this.$modal.msgError('请填写卡片名称')
        return
      }
      if (this.cardForm.images.length > 9) {
        this.$modal.msgError('卡片图集最多 9 张')
        return
      }
      this.saving = true
      try {
        const payload = buildCardSavePayload(this.cardForm, this.cardForm.items, this.cardForm.target)
        if (this.cardForm.cardId) {
          await updateExploreCard(this.cardForm.cardId, payload)
        } else {
          await createExploreCard(payload)
        }
        this.$modal.msgSuccess('卡片草稿已保存')
        this.dialogs.card = false
        await this.loadCards()
        await this.loadPage()
      } finally {
        this.saving = false
      }
    },
    handlePublishCard(row) {
      this.$modal.confirm('确认发布该卡片修订？').then(async() => {
        await publishExploreCard(row.cardId, row.revisionId)
        this.$modal.msgSuccess('卡片已发布')
        await this.loadCards()
      }).catch(() => {})
    },
    handleOfflineCard(row) {
      this.$modal.confirm('确认立即下线该卡片？手机端将实时不再展示。').then(async() => {
        await offlineExploreCard(row.cardId)
        this.$modal.msgSuccess('卡片已下线')
        await this.loadCards()
      }).catch(() => {})
    },
    handleOnlineCard(row) {
      this.$modal.confirm('确认将该卡片恢复上线？将直接上线当前发布修订，不新建修订。').then(async() => {
        await publishExploreCard(row.cardId, row.currentRevisionId)
        this.$modal.msgSuccess('卡片已上线')
        await this.loadCards()
      }).catch(() => {})
    },
    // ---------------- 文章 ----------------
    async loadArticles() {
      this.loading.article = true
      try {
        const res = await listExploreArticles({
          sourceType: this.query.article.sourceType,
          status: this.query.article.status,
          title: this.query.article.title,
          pageNum: this.query.article.pageNum,
          pageSize: this.query.article.pageSize
        })
        this.articleRows = res.data.items || []
        this.pageState.article.total = res.data.total || 0
      } finally {
        this.loading.article = false
      }
    },
    emptyArticle() {
      return {
        articleId: null,
        sourceType: 'OFFICIAL',
        title: '',
        summary: '',
        images: [],
        authorName: '',
        authorAvatarUrl: '',
        displayAt: null,
        body: '',
        sourceContentId: '',
        nativeRouteCode: '',
        lockVersion: null
      }
    },
    async openArticle(row) {
      if (!row) {
        this.articleForm = this.emptyArticle()
      } else {
        const res = await getExploreArticle(row.articleId)
        const detail = res.data || {}
        this.articleForm = {
          articleId: detail.articleId,
          sourceType: detail.sourceType,
          title: detail.title,
          summary: detail.summary,
          images: detail.images && detail.images.length ? detail.images : (detail.cover ? [detail.cover] : []),
          authorName: detail.authorName,
          authorAvatarUrl: detail.authorAvatarUrl,
          displayAt: detail.displayAt ? new Date(detail.displayAt) : null,
          body: detail.body || '',
          sourceContentId: detail.sourceContentId || '',
          nativeRouteCode: detail.nativeRouteCode || '',
          lockVersion: detail.lockVersion
        }
      }
      this.dialogs.article = true
    },
    async submitArticle() {
      this.saving = true
      try {
        const payload = {
          sourceType: this.articleForm.sourceType,
          title: this.articleForm.title,
          summary: this.articleForm.summary,
          images: this.articleForm.images,
          authorName: this.articleForm.authorName,
          authorAvatarUrl: this.articleForm.authorAvatarUrl,
          displayAt: this.toIso(this.articleForm.displayAt),
          body: this.articleForm.sourceType === 'OFFICIAL' ? this.articleForm.body : null,
          sourceContentId: this.articleForm.sourceType === 'UGC_REFERENCE' ? this.articleForm.sourceContentId : null,
          nativeRouteCode: this.articleForm.sourceType === 'UGC_REFERENCE' ? this.articleForm.nativeRouteCode : null,
          lockVersion: this.articleForm.lockVersion
        }
        if (this.articleForm.articleId) {
          await updateExploreArticle(this.articleForm.articleId, payload)
        } else {
          await createExploreArticle(payload)
        }
        this.$modal.msgSuccess('文章草稿已保存')
        this.dialogs.article = false
        await this.loadArticles()
        await this.loadPage()
      } finally {
        this.saving = false
      }
    },
    handlePublishArticle(row) {
      this.$modal.confirm('确认发布该文章修订？').then(async() => {
        await publishExploreArticle(row.articleId, row.revisionId)
        this.$modal.msgSuccess('文章已发布')
        await this.loadArticles()
      }).catch(() => {})
    },
    handleOfflineArticle(row) {
      this.$modal.confirm('确认立即下线该文章？手机端将实时不再展示。').then(async() => {
        await offlineExploreArticle(row.articleId)
        this.$modal.msgSuccess('文章已下线')
        await this.loadArticles()
      }).catch(() => {})
    },
    handleOnlineArticle(row) {
      this.$modal.confirm('确认将该文章恢复上线？将直接上线当前发布修订，不新建修订。').then(async() => {
        await publishExploreArticle(row.articleId, row.currentRevisionId)
        this.$modal.msgSuccess('文章已上线')
        await this.loadArticles()
      }).catch(() => {})
    },
    handleDeleteArticle(row) {
      this.$modal.confirm('确认删除该文章？仅未被页面或卡片引用时可删除，删除后修订与图片一并清理且不可恢复。')
        .then(async() => {
          await deleteExploreArticle(row.articleId, row.lockVersion)
          this.$modal.msgSuccess('文章已删除')
          await this.loadArticles()
        }).catch(() => {})
    },
    // ---------------- 发布记录 ----------------
    async loadReleases() {
      if (!this.channelCode) return
      this.loading.release = true
      try {
        const res = await listExploreReleases(this.channelCode, {
          status: this.query.release.status,
          pageNum: this.query.release.pageNum,
          pageSize: this.query.release.pageSize
        })
        this.releaseRows = res.data.items || []
        this.pageState.release.total = res.data.total || 0
      } finally {
        this.loading.release = false
      }
    },
    async openReleaseDetail(row) {
      const res = await getExploreRelease(row.releaseId)
      this.releaseDetail = res.data
      this.dialogs.release = true
    },
    handleCopyRelease(row) {
      this.$modal.confirm('确认将该历史版本复制为当前频道草稿？历史版本不会被修改。').then(async() => {
        await copyExploreReleaseToDraft(row.releaseId)
        this.$modal.msgSuccess('已复制为新草稿')
        await this.loadPage()
      }).catch(() => {})
    },
    // ---------------- 工具 ----------------
    async loadTargetOptions() {
      const [articlesRes, cardsRes, activitiesRes] = await Promise.all([
        listExploreArticles({ status: 'PUBLISHED', pageNum: 1, pageSize: 100 }),
        listExploreCards({ status: 'PUBLISHED', pageNum: 1, pageSize: 100 }),
        listActivities({ status: 'PUBLISHED', pageNum: 1, pageSize: 100 })
      ])
      this.articleOptions = (articlesRes.data.items || []).filter(row => row.revisionStatus === 'PUBLISHED')
      this.cardOptions = (cardsRes.data.items || []).filter(row => row.revisionStatus === 'PUBLISHED')
      this.activityOptions = (activitiesRes.data.items || []).filter(row => row.status === 'PUBLISHED')
    },
    toTargetPayload(target) {
      if (!target || !target.type) return null
      const payload = { type: target.type }
      if (target.type === 'ARTICLE') {
        payload.articleId = target.articleId
        payload.revisionId = target.revisionId
      } else if (target.type === 'CARD') {
        payload.cardId = target.cardId
        payload.revisionId = target.revisionId
      } else if (target.type === 'ACTIVITY') {
        payload.activityId = target.activityId
      } else if (target.type === 'H5') {
        payload.url = target.url
      } else if (target.type === 'NATIVE') {
        payload.routeCode = target.routeCode
        payload.params = target.params
      }
      return payload
    },
    cardGridStyle(component) {
      if ((component.style || 'ADAPTIVE_GRID') !== 'ADAPTIVE_GRID') {
        return {}
      }
      const columns = component.columns || 4
      return { gridTemplateColumns: 'repeat(' + columns + ', 1fr)' }
    },
    articleImages(item) {
      if (item && item.images && item.images.length) {
        return item.images.slice(0, 9)
      }
      return item && item.cover ? [item.cover] : []
    },
    componentTypeLabel(type) {
      return resolveComponentTypeLabel(type)
    },
    isCommunityType(type) {
      return isCommunityComponentType(type)
    },
    isActivityFeed(type) {
      return isActivityFeedComponentType(type)
    },
    isZeroItemType(type) {
      return isZeroItemComponentType(type)
    },
    liveTagLabel(type) {
      return type === ACTIVITY_FEED ? '活动实时' : '社区实时'
    },
    activityPhaseLabel(phase) {
      if (phase === 'UPCOMING') return '未开始'
      if (phase === 'ONGOING') return '进行中'
      if (phase === 'ENDED') return '已结束'
      return phase || '-'
    },
    /**
     * 互动计数展示：不可用时显示「-」，不展示伪 0
     */
    interactionCountText(count, unavailable) {
      if (unavailable || count === null || count === undefined) return '-'
      return count
    },
    componentConfigSummary(component) {
      return communityConfigSummary(component)
    },
    groupTypeLabel(groupType) {
      return communityGroupTypeLabel(groupType)
    },
    /**
     * 社区群组预览网格样式（仅自适应网格生效，其余样式由 class 控制）
     */
    groupGridStyle(component) {
      if ((component.style || 'ADAPTIVE_GRID') !== 'ADAPTIVE_GRID') {
        return {}
      }
      const columns = component.columns || 4
      return { gridTemplateColumns: 'repeat(' + columns + ', 1fr)' }
    },
    /**
     * 提交前规范化组件配置：社区组件只保留受控配置且恒为零条目
     */
    componentConfigPayload(component) {
      if (isZeroItemComponentType(component.type)) {
        return normalizeCommunityConfig(component.type, component.config)
      }
      return component.config || {}
    },
    targetLabel(target) {
      if (!target || !target.type) return '-'
      const label = cardModeLabel(target.type)
      if (target.type === 'ARTICLE') return label + '：' + (target.articleId || target.refId || '')
      if (target.type === 'CARD') return label + '：' + (target.cardId || target.refId || '')
      if (target.type === 'ACTIVITY') return label + '：' + (target.activityId || target.refId || '')
      if (target.type === 'H5') return label + '：' + (target.url || '')
      if (target.type === 'NATIVE') return label + '：' + (target.routeCode || '')
      return label
    },
    /**
     * 卡片跳转目标标签：空目标为本卡片详情模式
     */
    cardTargetLabel(target) {
      if (!target || !target.type || target.type === CARD_DETAIL) {
        return cardModeLabel(CARD_DETAIL)
      }
      return this.targetLabel(target)
    },
    itemTitle(item) {
      if (!item) return '-'
      if (item.title) return item.title
      if (item.name) return item.name
      if (item.display) return item.display.title || item.display.name || item.refId
      return item.refId
    },
    itemCover(row) {
      if (!row) return ''
      const cover = row.image || row.cover
      return cover ? cover.url : ''
    },
    formatTime(value) {
      if (!value) return '-'
      const date = new Date(value)
      if (isNaN(date.getTime())) return value
      return date.toLocaleString()
    },
    toIso(value) {
      if (!value) return null
      const date = new Date(value)
      return isNaN(date.getTime()) ? null : date.toISOString()
    },
    generateRequestId() {
      return 'ui_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10)
    }
  }
}
</script>

<style scoped>
.muted-text {
  font-size: 12px;
  color: #909399;
}
.explore-page .component-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.component-card {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 10px 12px;
  background: #fff;
}
.component-header {
  display: flex;
  align-items: center;
  gap: 10px;
}
.component-actions {
  margin-left: auto;
}
.drag-handle {
  cursor: move;
  color: #909399;
  letter-spacing: -2px;
}
.empty-items {
  color: #909399;
  font-size: 13px;
  padding: 10px 0;
}
.item-row,
.selected-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 4px;
  border-bottom: 1px dashed #ebeef5;
}
.item-title {
  min-width: 160px;
  font-weight: 600;
}
.item-ref {
  color: #909399;
  font-size: 12px;
  word-break: break-all;
}
.item-time {
  color: #909399;
  font-size: 12px;
  margin-left: auto;
}
.item-actions {
  margin-left: 8px;
}
.add-component {
  margin-top: 12px;
}
.thumb {
  width: 72px;
  height: 48px;
  object-fit: cover;
  border-radius: 4px;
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
.phone-channel {
  padding: 12px 14px;
  font-size: 18px;
  font-weight: 700;
}
.phone-body {
  max-height: 560px;
  overflow-y: auto;
  padding: 0 12px 20px;
}
.phone-component {
  margin-bottom: 14px;
}
.carousel-image {
  width: 100%;
  height: 150px;
  object-fit: cover;
  border-radius: 8px;
}
.card-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.card-cell img {
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  border-radius: 8px;
}
.card-name {
  font-size: 12px;
  text-align: center;
  margin-top: 4px;
}
.article-card {
  display: flex;
  gap: 8px;
  background: #1f1f1f;
  border-radius: 8px;
  padding: 8px;
  margin-bottom: 8px;
}
.article-card img {
  width: 92px;
  height: 68px;
  object-fit: cover;
  border-radius: 6px;
}
.article-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 4px;
}
.article-summary {
  font-size: 11px;
  color: #b1b3b8;
  max-height: 32px;
  overflow: hidden;
}
.article-meta {
  font-size: 10px;
  color: #7d7f85;
  margin-top: 4px;
}
.preview-tag {
  position: absolute;
  top: 10px;
  right: 10px;
  background: #e6a23c;
  color: #fff;
  font-size: 10px;
  padding: 2px 6px;
  border-radius: 8px;
}
.snapshot-component {
  margin-top: 10px;
  border-top: 1px solid #ebeef5;
  padding-top: 8px;
}
.snapshot-item {
  display: flex;
  gap: 10px;
  font-size: 12px;
  padding: 4px 0;
}

.component-config {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 6px 0 8px;
}
.phone-component-title {
  font-size: 14px;
  font-weight: 600;
  margin: 4px 0 8px;
}
.card-grid.card-style-HORIZONTAL_SCROLL {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  grid-template-columns: none;
  padding-bottom: 4px;
}
.card-style-HORIZONTAL_SCROLL .card-cell {
  flex: 0 0 92px;
}
.card-style-HORIZONTAL_SCROLL .card-cell img {
  aspect-ratio: 3 / 4;
}
.card-grid.card-style-IMAGE_TEXT_LIST {
  display: flex;
  flex-direction: column;
  grid-template-columns: none;
}
.card-style-IMAGE_TEXT_LIST .card-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  text-align: left;
  background: #1f1f1f;
  border-radius: 8px;
  padding: 6px;
}
.card-style-IMAGE_TEXT_LIST .card-cell img {
  width: 80px;
  height: 60px;
  aspect-ratio: auto;
  flex: 0 0 auto;
}
.card-summary {
  font-size: 11px;
  color: #b1b3b8;
  overflow: hidden;
  max-height: 32px;
}
.article-images {
  display: grid;
  gap: 4px;
  margin-top: 6px;
}
.article-images.layout-SINGLE {
  grid-template-columns: 1fr;
}
.article-images.layout-TWO_COLUMNS {
  grid-template-columns: repeat(2, 1fr);
}
.article-images.layout-ONE_LARGE_TWO_SMALL {
  grid-template-columns: 2fr 1fr;
  grid-template-rows: repeat(2, 1fr);
}
.article-images.layout-ONE_LARGE_TWO_SMALL .article-image-cell:first-child {
  grid-row: span 2;
}
.article-images.layout-TWO_BY_TWO {
  grid-template-columns: repeat(2, 1fr);
}
.article-images.layout-THREE_COLUMNS,
.article-images.layout-NINE_GRID_WITH_COUNT {
  grid-template-columns: repeat(3, 1fr);
}
.article-image-cell {
  position: relative;
  overflow: hidden;
  border-radius: 4px;
}
.article-image-cell img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  aspect-ratio: 1 / 1;
  display: block;
}
.layout-SINGLE .article-image-cell img {
  aspect-ratio: 16 / 9;
}
.image-more {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.55);
  font-size: 14px;
  font-weight: 600;
}
/* ====== 社区动态组件（MKT-CMS-DSN-CR-007） ====== */
.community-hint {
  color: #909399;
  font-size: 12px;
  line-height: 1.6;
  padding: 8px 0;
}
.community-summary {
  display: inline-block;
  margin-left: 8px;
  color: #e6a23c;
}
.community-unavailable {
  color: #909399;
  font-size: 12px;
  padding: 12px;
  border: 1px dashed #4c4c4c;
  border-radius: 8px;
  text-align: center;
}
.community-post {
  background: #1f1f1f;
  border-radius: 8px;
  padding: 8px;
  margin-bottom: 8px;
}
.community-post-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}
.community-avatar {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  object-fit: cover;
}
.community-author {
  font-size: 12px;
  color: #d8d8d8;
}
.community-group {
  font-size: 10px;
  color: #e6a23c;
  border: 1px solid #e6a23c;
  border-radius: 4px;
  padding: 0 4px;
}
.community-content {
  font-size: 12px;
  line-height: 1.5;
  color: #f0f0f0;
  white-space: pre-wrap;
  max-height: 72px;
  overflow: hidden;
}
.community-images {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  margin-top: 6px;
}
.community-images img {
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  border-radius: 6px;
}
.community-meta {
  font-size: 10px;
  color: #9a9a9a;
  margin-top: 6px;
}
.community-more {
  font-size: 11px;
  color: #909399;
  text-align: center;
  padding: 6px 0;
}
.group-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.group-cell img {
  width: 100%;
  aspect-ratio: 1 / 1;
  object-fit: cover;
  border-radius: 8px;
}
.group-name {
  font-size: 12px;
  text-align: center;
  margin-top: 4px;
}
.group-meta {
  font-size: 10px;
  color: #909399;
  text-align: center;
}
.group-grid.group-style-HORIZONTAL_SCROLL {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  grid-template-columns: none;
  padding-bottom: 4px;
}
.group-style-HORIZONTAL_SCROLL .group-cell {
  flex: 0 0 92px;
}
.group-grid.group-style-IMAGE_TEXT_LIST {
  display: flex;
  flex-direction: column;
  grid-template-columns: none;
}
.group-style-IMAGE_TEXT_LIST .group-cell {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #1f1f1f;
  border-radius: 8px;
  padding: 6px;
}
.group-style-IMAGE_TEXT_LIST .group-cell img {
  width: 48px;
  height: 48px;
}
.group-style-IMAGE_TEXT_LIST .group-name {
  text-align: left;
  margin-top: 0;
}
.group-style-IMAGE_TEXT_LIST .group-meta {
  text-align: left;
}
.config-hint {
  font-size: 11px;
  color: #909399;
}
.activity-list {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.activity-cell {
  background: #1f1f1f;
  border-radius: 8px;
  overflow: hidden;
}
.activity-cell img {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
}
.activity-info {
  padding: 6px;
}
.activity-title {
  font-size: 12px;
  font-weight: 600;
  color: #f2f2f2;
}
.activity-summary {
  font-size: 11px;
  color: #c0c4cc;
  margin-top: 2px;
}
.activity-meta {
  font-size: 10px;
  color: #9a9a9a;
  margin-top: 4px;
}
.activity-list.activity-style-HORIZONTAL_SCROLL {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  grid-template-columns: none;
  padding-bottom: 4px;
}
.activity-style-HORIZONTAL_SCROLL .activity-cell {
  flex: 0 0 140px;
}
.activity-list.activity-style-IMAGE_TEXT_LIST {
  display: flex;
  flex-direction: column;
  grid-template-columns: none;
}
.activity-style-IMAGE_TEXT_LIST .activity-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}
.activity-style-IMAGE_TEXT_LIST .activity-cell img {
  width: 84px;
  height: 84px;
  aspect-ratio: auto;
}
</style>
