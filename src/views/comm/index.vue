<template>
  <div class="app-container comm-page">
    <el-tabs v-model="activeTab" @tab-click="handleTabClick">
      <!-- ================= 帖子审核 ================= -->
      <el-tab-pane label="帖子审核" name="postReview">
        <el-form :inline="true" size="small" v-show="showSearch" >
          <el-form-item label="状态">
            <el-select v-model="postQuery.status" clearable placeholder="全部" style="width: 140px" @change="handlePostSearch">
              <el-option label="待审核" value="PENDING_REVIEW" />
              <el-option label="已发布" value="PUBLISHED" />
              <el-option label="审核拒绝" value="REJECTED" />
              <el-option label="已下架" value="OFFLINE" />
              <el-option label="已删除" value="DELETED" />
            </el-select>
          </el-form-item>
          <el-form-item label="关键词">
            <el-input v-model="postQuery.keyword" placeholder="正文关键词" clearable style="width: 180px" @keyup.enter.native="handlePostSearch" />
          </el-form-item>
          <el-form-item label="创建时间">
            <el-date-picker v-model="postDateRange" type="daterange" value-format="yyyy-MM-dd" range-separator="至" start-placeholder="开始日期" end-placeholder="结束日期" style="width: 240px" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handlePostSearch">搜索</el-button>
            <el-button v-hasPermi="['mkt:comm:review']" type="success" size="mini" icon="el-icon-check" :disabled="selectedPosts.length === 0" @click="openReview('batch', null, true)">批量通过</el-button>
            <el-button v-hasPermi="['mkt:comm:review']" type="danger" size="mini" icon="el-icon-close" :disabled="selectedPosts.length === 0" @click="openReview('batch', null, false)">批量拒绝</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">先审后发：通过后进入信息流；拒绝必须填写原因并通知作者</el-tag>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" @queryTable="loadPosts" />
    </el-row>

    <el-table v-loading="loading" :data="posts" @selection-change="handlePostSelection">
          <el-table-column type="selection" width="46" align="center" />
          <el-table-column prop="postId" label="帖子标识" width="120" show-overflow-tooltip v-if="columns[0].visible" align="center" />
          <el-table-column label="作者" width="120" show-overflow-tooltip v-if="columns[1].visible" align="center" >
            <template slot-scope="scope">{{ scope.row.authorName || scope.row.userId || '-' }}</template>
          </el-table-column>
          <el-table-column label="正文" min-width="260" v-if="columns[2].visible" >
            <template slot-scope="scope">
              <span class="content-cell">{{ scope.row.content || '（仅图片/转发）' }}</span>
              <el-tag v-if="scope.row.sensitiveHit" type="warning" size="mini" class="gap-left">命中敏感词</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="地点" width="130" v-if="columns[3].visible" >
            <template slot-scope="scope">
              <el-tooltip v-if="!isPostLocationEmpty(scope.row.location)" :content="postLocationDetailText(scope.row.location)" placement="top">
                <span>{{ postLocationLabel(scope.row.location) }}</span>
              </el-tooltip>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="图片" width="80" align="center" v-if="columns[4].visible" >
            <template slot-scope="scope">{{ (scope.row.images || []).length }}</template>
          </el-table-column>
          <el-table-column label="状态" width="110" align="center" v-if="columns[5].visible" >
            <template slot-scope="scope">
              <el-tag :type="postStatusTag(scope.row.status)" size="mini">{{ postStatusLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="170" v-if="columns[6].visible" align="center" >
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button type="text" size="mini" @click="openPostDetail(scope.row.postId)">详情</el-button>
              <el-button v-if="scope.row.status === 'PENDING_REVIEW'" v-hasPermi="['mkt:comm:review']" type="text" size="mini" @click="openReview('single', scope.row, true)">通过</el-button>
              <el-button v-if="scope.row.status === 'PENDING_REVIEW'" v-hasPermi="['mkt:comm:review']" type="text" size="mini" class="danger-text" @click="openReview('single', scope.row, false)">拒绝</el-button>
              <el-button v-if="scope.row.status === 'PUBLISHED'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handlePostOffline(scope.row)">下架</el-button>
              <el-button v-if="scope.row.status === 'OFFLINE'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handlePostRestore(scope.row)">恢复</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="postTotal" :page-size="postQuery.size" :current-page="postQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handlePostPage" @size-change="handlePostSize" />
      </el-tab-pane>

      <!-- ================= 评论审核 ================= -->
      <el-tab-pane label="评论审核" name="commentReview">
        <el-form :inline="true" size="small">
          <el-form-item label="状态">
            <el-select v-model="commentQuery.status" clearable placeholder="全部" style="width: 140px" @change="handleCommentSearch">
              <el-option label="待审" value="PENDING" />
              <el-option label="展示中" value="VISIBLE" />
              <el-option label="已隐藏" value="HIDDEN" />
              <el-option label="已删除" value="DELETED" />
            </el-select>
          </el-form-item>
          <el-form-item label="来源">
            <el-select v-model="commentQuery.bizType" clearable placeholder="全部" style="width: 120px" @change="handleCommentSearch">
              <el-option label="帖子" value="POST" />
              <el-option label="活动" value="ACTIVITY" />
            </el-select>
          </el-form-item>
          <el-form-item label="所属对象">
            <el-input v-model="commentQuery.bizId" placeholder="帖子/活动标识" clearable style="width: 180px" @keyup.enter.native="handleCommentSearch" />
          </el-form-item>
          <el-form-item label="关键词">
            <el-input v-model="commentQuery.keyword" placeholder="评论关键词" clearable style="width: 160px" @keyup.enter.native="handleCommentSearch" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleCommentSearch">搜索</el-button>
            <el-button v-hasPermi="['mkt:comm:review']" type="success" size="mini" icon="el-icon-check" :disabled="selectedComments.length === 0" @click="handleCommentBatchReview(true)">批量通过</el-button>
            <el-button v-hasPermi="['mkt:comm:review']" type="danger" size="mini" icon="el-icon-close" :disabled="selectedComments.length === 0" @click="handleCommentBatchReview(false)">批量拒绝</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">帖子评论后审（命中转人工才待审）；活动评论先审后发，不支持批量时请逐条处理</el-tag>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns2" @queryTable="handleCommentSearch" />
    </el-row>

    <el-table v-loading="loading" :data="comments" @selection-change="handleCommentSelection">
          <el-table-column type="selection" width="46" align="center" />
          <el-table-column prop="commentId" label="评论标识" width="180" show-overflow-tooltip v-if="columns2[0].visible" />
          <el-table-column label="来源" width="90" align="center" v-if="columns2[1].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.bizType === 'ACTIVITY' ? 'warning' : 'info'" size="mini">{{ commentSourceLabel(scope.row.bizType) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="所属对象" width="210" show-overflow-tooltip v-if="columns2[2].visible" >
            <template slot-scope="scope">
              <span class="link-text" title="点击查看所属对象内容" @click="openCommentTarget(scope.row)">{{ commentTargetText(scope.row) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="评论人" width="190" show-overflow-tooltip v-if="columns2[3].visible" >
            <template slot-scope="scope">
              <span v-if="scope.row.userId" class="link-text" title="点击查看评论人账号信息" @click="openUserProfile(scope.row.userId)">{{ commentAuthorText(scope.row) }}</span>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column prop="content" label="内容" min-width="240" show-overflow-tooltip v-if="columns2[4].visible" />
          <el-table-column label="楼中楼" width="110" align="center" v-if="columns2[5].visible" >
            <template slot-scope="scope">{{ scope.row.rootId === '0' ? '一级' : '回复' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="100" align="center" v-if="columns2[6].visible" >
            <template slot-scope="scope">
              <el-tag :type="commentStatusTag(scope.row.status)" size="mini">{{ commentStatusLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="170" align="center" v-if="columns2[7].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="230" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-if="scope.row.status === 'PENDING'" v-hasPermi="['mkt:comm:review']" type="text" size="mini" @click="handleCommentReview(scope.row, true)">通过</el-button>
              <el-button v-if="scope.row.status === 'PENDING'" v-hasPermi="['mkt:comm:review']" type="text" size="mini" class="danger-text" @click="handleCommentReview(scope.row, false)">拒绝</el-button>
              <el-button v-if="scope.row.status === 'VISIBLE'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handleCommentOffline(scope.row)">下架</el-button>
              <el-button v-if="scope.row.status === 'HIDDEN'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handleCommentRestore(scope.row)">恢复</el-button>
              <el-button v-if="scope.row.status !== 'DELETED'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" class="danger-text" @click="handleCommentForceDelete(scope.row)">强制删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="commentTotal" :page-size="commentQuery.size" :current-page="commentQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleCommentPage" @size-change="handleCommentSize" />
      </el-tab-pane>

      <!-- ================= 举报处理 ================= -->
      <el-tab-pane label="举报处理" name="report">
        <el-form :inline="true" size="small">
          <el-form-item label="状态">
            <el-select v-model="reportQuery.status" clearable placeholder="全部" style="width: 140px" @change="handleReportSearch">
              <el-option label="待处理" value="PENDING" />
              <el-option label="已处理" value="HANDLED" />
            </el-select>
          </el-form-item>
          <el-form-item label="目标">
            <el-select v-model="reportQuery.targetType" clearable placeholder="全部" style="width: 140px" @change="handleReportSearch">
              <el-option label="帖子" value="POST" />
              <el-option label="评论" value="COMMENT" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleReportSearch">搜索</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">处理结果「下架内容」将同时下架被举报帖子/评论并回执举报人</el-tag>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns3" @queryTable="handleReportSearch" />
    </el-row>

    <el-table v-loading="loading" :data="reports">
          <el-table-column prop="reportId" label="举报标识" width="180" show-overflow-tooltip v-if="columns3[0].visible" />
          <el-table-column prop="userId" label="举报人" width="120" align="center" v-if="columns3[1].visible" />
          <el-table-column label="目标" width="180" v-if="columns3[2].visible" >
            <template slot-scope="scope">{{ scope.row.targetType === 'POST' ? '帖子' : '评论' }} {{ scope.row.targetId }}</template>
          </el-table-column>
          <el-table-column prop="reason" label="举报原因" min-width="200" show-overflow-tooltip v-if="columns3[3].visible" />
          <el-table-column label="状态" width="100" align="center" v-if="columns3[4].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'PENDING' ? 'warning' : 'success'" size="mini">{{ scope.row.status === 'PENDING' ? '待处理' : '已处理' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="处理结果" width="140" align="center" v-if="columns3[5].visible" >
            <template slot-scope="scope">
              <span v-if="scope.row.handleResult">{{ scope.row.handleResult === 'OFFLINE' ? '已下架内容' : '忽略' }}</span>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="170" align="center" v-if="columns3[6].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-if="scope.row.status === 'PENDING'" v-hasPermi="['mkt:comm:report']" type="text" size="mini" @click="openReportHandle(scope.row)">处理</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="reportTotal" :page-size="reportQuery.size" :current-page="reportQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleReportPage" @size-change="handleReportSize" />
      </el-tab-pane>

      <!-- ================= 内容管理 ================= -->
      <el-tab-pane label="内容管理" name="content">
        <el-divider content-position="left">帖子</el-divider>
        <el-form :inline="true" size="small">
          <el-form-item label="状态">
            <el-select v-model="contentQuery.status" clearable placeholder="全部" style="width: 140px" @change="handleContentSearch">
              <el-option label="已发布" value="PUBLISHED" />
              <el-option label="已下架" value="OFFLINE" />
              <el-option label="审核拒绝" value="REJECTED" />
              <el-option label="已删除" value="DELETED" />
            </el-select>
          </el-form-item>
          <el-form-item label="关键词">
            <el-input v-model="contentQuery.keyword" placeholder="正文关键词" clearable style="width: 180px" @keyup.enter.native="handleContentSearch" />
          </el-form-item>
          <el-form-item label="来源">
            <el-select v-model="contentQuery.source" clearable placeholder="全部" style="width: 120px" @change="handleContentSearch">
              <el-option label="用户" value="USER" />
              <el-option label="运营" value="OPERATOR" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleContentSearch">搜索</el-button>
            <el-button v-hasPermi="['mkt:comm:publish']" type="primary" size="mini" icon="el-icon-edit-outline" @click="openPostEditor()">发布帖子</el-button>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns4" @queryTable="handleContentSearch" />
    </el-row>

    <el-table v-loading="loading" :data="contentPosts">
          <el-table-column prop="postId" label="帖子标识" width="120" show-overflow-tooltip align="center" v-if="columns4[0].visible" />
          <el-table-column label="作者" width="120" show-overflow-tooltip align="center" v-if="columns4[1].visible" >
            <template slot-scope="scope">{{ scope.row.authorName || scope.row.userId || '-' }}</template>
          </el-table-column>
          <el-table-column label="来源" width="90" align="center" v-if="columns4[2].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.source === 'OPERATOR' ? 'warning' : 'info'" size="mini">{{ scope.row.source === 'OPERATOR' ? '运营' : '用户' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="content" label="正文" min-width="240" show-overflow-tooltip v-if="columns4[3].visible" />
          <el-table-column label="地点" width="130" v-if="columns4[4].visible" >
            <template slot-scope="scope">
              <el-tooltip v-if="!isPostLocationEmpty(scope.row.location)" :content="postLocationDetailText(scope.row.location)" placement="top">
                <span>{{ postLocationLabel(scope.row.location) }}</span>
              </el-tooltip>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="110" align="center" v-if="columns4[5].visible" >
            <template slot-scope="scope">
              <el-tag :type="postStatusTag(scope.row.status)" size="mini">{{ postStatusLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="170" align="center" v-if="columns4[6].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="200" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-if="scope.row.status === 'PUBLISHED' && scope.row.source === 'OPERATOR'" v-hasPermi="['mkt:comm:publish']" type="text" size="mini" @click="openPostEditor(scope.row)">编辑</el-button>
              <el-button v-if="scope.row.status === 'PUBLISHED'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handlePostOffline(scope.row)">下架</el-button>
              <el-button v-if="scope.row.status === 'OFFLINE'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handlePostRestore(scope.row)">恢复</el-button>
              <el-button v-if="scope.row.status !== 'DELETED'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" class="danger-text" @click="handlePostForceDelete(scope.row)">强制删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="contentTotal" :page-size="contentQuery.size" :current-page="contentQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleContentPage" @size-change="handleContentSize" />
      </el-tab-pane>

      <!-- ================= 用户管理 ================= -->
      <el-tab-pane label="用户管理" name="user">
        <el-form :inline="true" size="small">
          <el-form-item label="用户标识">
            <el-input v-model="banQuery.userId" placeholder="userId" clearable style="width: 160px" @keyup.enter.native="handleBanSearch" />
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="banQuery.status" clearable placeholder="全部" style="width: 140px" @change="handleBanSearch">
              <el-option label="生效中" value="ACTIVE" />
              <el-option label="已解除" value="RELEASED" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleBanSearch">搜索</el-button>
            <el-button v-hasPermi="['mkt:comm:user']" type="danger" size="mini" icon="el-icon-circle-close" @click="openBan()">处置用户</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">禁言禁止发帖/评论；封禁禁止社区全功能；可设失效时间，到期自动生效解除</el-tag>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns5" @queryTable="handleBanSearch" />
    </el-row>

    <el-table v-loading="loading" :data="bans">
          <el-table-column prop="userId" label="用户" width="140" v-if="columns5[0].visible" />
          <el-table-column label="类型" width="100" align="center" v-if="columns5[1].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.banType === 'BAN' ? 'danger' : 'warning'" size="mini">{{ scope.row.banType === 'BAN' ? '封禁' : '禁言' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="reason" label="原因" min-width="180" show-overflow-tooltip v-if="columns5[2].visible" />
          <el-table-column label="生效时间" width="170" align="center" v-if="columns5[3].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.startTime) }}</template>
          </el-table-column>
          <el-table-column label="失效时间" width="170" align="center" v-if="columns5[4].visible" >
            <template slot-scope="scope">{{ scope.row.endTime ? formatTime(scope.row.endTime) : '长期' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="100" align="center" v-if="columns5[5].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ACTIVE' ? 'danger' : 'info'" size="mini">{{ scope.row.status === 'ACTIVE' ? '生效中' : '已解除' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-if="scope.row.status === 'ACTIVE'" v-hasPermi="['mkt:comm:user']" type="text" size="mini" @click="handleUnban(scope.row)">解除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="banTotal" :page-size="banQuery.size" :current-page="banQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleBanPage" @size-change="handleBanSize" />
      </el-tab-pane>

      <!-- ================= 话题管理 ================= -->
      <el-tab-pane label="话题管理" name="topic">
        <el-form :inline="true" size="small">
          <el-form-item label="名称">
            <el-input v-model="topicQuery.keyword" placeholder="话题名称" clearable style="width: 160px" @keyup.enter.native="handleTopicSearch" />
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="topicQuery.status" clearable placeholder="全部" style="width: 140px" @change="handleTopicSearch">
              <el-option label="正常" value="NORMAL" />
              <el-option label="封禁" value="BANNED" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleTopicSearch">搜索</el-button>
            <el-button type="primary" size="mini" icon="el-icon-plus" plain v-hasPermi="['mkt:comm:topic']" @click="openTopic()">新增话题</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">封禁话题禁止新帖，存量帖子可查看</el-tag>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns6" @queryTable="handleTopicSearch" />
    </el-row>

    <el-table v-loading="loading" :data="topics">
          <el-table-column prop="name" label="话题" min-width="160" v-if="columns6[0].visible" />
          <el-table-column prop="description" label="简介" min-width="200" show-overflow-tooltip v-if="columns6[1].visible" />
          <el-table-column prop="postCount" label="帖子数" width="100" align="center" v-if="columns6[2].visible" />
          <el-table-column label="置顶" width="90" align="center" v-if="columns6[3].visible" >
            <template slot-scope="scope">
              <el-tag v-if="scope.row.top" type="success" size="mini">置顶</el-tag>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100" align="center" v-if="columns6[4].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'NORMAL' ? 'success' : 'danger'" size="mini">{{ scope.row.status === 'NORMAL' ? '正常' : '封禁' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="170" align="center" v-if="columns6[5].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:comm:topic']" type="text" size="mini" @click="openTopic(scope.row)">编辑</el-button>
              <el-button v-hasPermi="['mkt:comm:topic']" type="text" size="mini" @click="handleTopicTop(scope.row)">{{ scope.row.top ? '取消置顶' : '置顶' }}</el-button>
              <el-button v-if="scope.row.status === 'NORMAL'" v-hasPermi="['mkt:comm:topic']" type="text" size="mini" class="danger-text" @click="handleTopicBan(scope.row)">封禁</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="topicTotal" :page-size="topicQuery.size" :current-page="topicQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleTopicPage" @size-change="handleTopicSize" />
      </el-tab-pane>

      <!-- ================= 敏感词管理 ================= -->
      <el-tab-pane label="敏感词管理" name="sensitive">
        <el-form :inline="true" size="small">
          <el-form-item label="关键词">
            <el-input v-model="wordQuery.keyword" placeholder="敏感词" clearable style="width: 160px" @keyup.enter.native="handleWordSearch" />
          </el-form-item>
          <el-form-item label="等级">
            <el-select v-model="wordQuery.level" clearable placeholder="全部" style="width: 140px" @change="handleWordSearch">
              <el-option label="命中即拦截" value="BLOCK" />
              <el-option label="命中转人工" value="MANUAL" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="wordQuery.status" clearable placeholder="全部" style="width: 140px" @change="handleWordSearch">
              <el-option label="生效" value="ENABLED" />
              <el-option label="停用" value="DISABLED" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleWordSearch">搜索</el-button>
            <el-button type="primary" size="mini" icon="el-icon-plus" plain v-hasPermi="['mkt:comm:sensitive']" @click="openWord()">新增敏感词</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">词库变更即时生效（服务端刷新过滤快照）</el-tag>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns7" @queryTable="handleWordSearch" />
    </el-row>

    <el-table v-loading="loading" :data="words">
          <el-table-column prop="word" label="敏感词" min-width="160" v-if="columns7[0].visible" />
          <el-table-column prop="category" label="分类" width="140" align="center" v-if="columns7[1].visible" />
          <el-table-column label="等级" width="130" v-if="columns7[2].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.level === 'BLOCK' ? 'danger' : 'warning'" size="mini">{{ scope.row.level === 'BLOCK' ? '命中即拦截' : '命中转人工' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100" align="center" v-if="columns7[3].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ENABLED' ? 'success' : 'info'" size="mini">{{ scope.row.status === 'ENABLED' ? '生效' : '停用' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="更新时间" width="170" align="center" v-if="columns7[4].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.updatedAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="140" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:comm:sensitive']" type="text" size="mini" @click="openWord(scope.row)">编辑</el-button>
              <el-button v-hasPermi="['mkt:comm:sensitive']" type="text" size="mini" class="danger-text" @click="handleWordDelete(scope.row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="wordTotal" :page-size="wordQuery.size" :current-page="wordQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleWordPage" @size-change="handleWordSize" />
      </el-tab-pane>

      <!-- ================= 群组管理 ================= -->
      <el-tab-pane label="群组管理" name="group">
        <el-form :inline="true" size="small">
          <el-form-item label="类型">
            <el-select v-model="groupQuery.type" clearable placeholder="全部" style="width: 140px" @change="handleGroupSearch">
              <el-option label="车友群" value="CAR_FRIEND" />
              <el-option label="兴趣圈" value="INTEREST" />
            </el-select>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="groupQuery.status" clearable placeholder="全部" style="width: 140px" @change="handleGroupSearch">
              <el-option label="正常" value="NORMAL" />
              <el-option label="已封禁" value="BANNED" />
              <el-option label="已解散" value="DISBANDED" />
            </el-select>
          </el-form-item>
          <el-form-item label="关键词">
            <el-input v-model="groupQuery.keyword" placeholder="名称/简介" clearable style="width: 180px" @keyup.enter.native="handleGroupSearch" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleGroupSearch">搜索</el-button>
            <el-button type="primary" size="mini" icon="el-icon-plus" plain v-hasPermi="['mkt:comm:group']" @click="openGroup()">创建群组</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">车友群绑定车系（EDD-MDM 只读引用）；封群后禁止新成员与新增内容，存量可查看</el-tag>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns8" @queryTable="handleGroupSearch" />
    </el-row>

    <el-table v-loading="loading" :data="groups">
          <el-table-column prop="name" label="群组名称" min-width="180" show-overflow-tooltip v-if="columns8[0].visible" />
          <el-table-column label="类型" width="100" align="center" v-if="columns8[1].visible" >
            <template slot-scope="scope">
              <el-tag size="mini" :type="scope.row.groupType === 'CAR_FRIEND' ? 'warning' : 'success'">{{ groupTypeLabel(scope.row.groupType) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="加入方式" width="110" align="center" v-if="columns8[2].visible" >
            <template slot-scope="scope">{{ groupJoinModeLabel(scope.row.joinMode) }}</template>
          </el-table-column>
          <el-table-column label="绑定车系" width="150" show-overflow-tooltip v-if="columns8[3].visible" >
            <template slot-scope="scope">{{ scope.row.vehicleSeriesName || scope.row.vehicleSeriesId || '-' }}</template>
          </el-table-column>
          <el-table-column label="成员" width="110" align="center" v-if="columns8[4].visible" >
            <template slot-scope="scope">{{ scope.row.memberCount }} / {{ scope.row.memberLimit }}</template>
          </el-table-column>
          <el-table-column label="状态" width="110" align="center" v-if="columns8[5].visible" >
            <template slot-scope="scope">
              <el-tag :type="groupStatusTag(scope.row.status)" size="mini">{{ groupStatusLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="群主" width="150" show-overflow-tooltip v-if="columns8[6].visible" >
            <template slot-scope="scope">{{ ownerText(scope.row) }}</template>
          </el-table-column>
          <el-table-column label="创建时间" width="170" align="center" v-if="columns8[7].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="260" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:comm:group']" type="text" size="mini" @click="openGroup(scope.row)">编辑</el-button>
              <el-button v-hasPermi="['mkt:comm:query']" type="text" size="mini" @click="openGroupPosts(scope.row)">内容</el-button>
              <el-button v-if="scope.row.status === 'NORMAL'" v-hasPermi="['mkt:comm:group']" type="text" size="mini" class="danger-text" @click="handleGroupBan(scope.row)">封群</el-button>
              <el-button v-if="scope.row.status === 'BANNED'" v-hasPermi="['mkt:comm:group']" type="text" size="mini" @click="handleGroupUnban(scope.row)">解封</el-button>
              <el-button v-if="scope.row.status !== 'DISBANDED'" v-hasPermi="['mkt:comm:group']" type="text" size="mini" class="danger-text" @click="handleGroupDisband(scope.row)">强制解散</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="groupTotal" :page-size="groupQuery.size" :current-page="groupQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleGroupPage" @size-change="handleGroupSize" />
      </el-tab-pane>

      <!-- ================= 数据看板 ================= -->
      <el-tab-pane label="数据看板" name="dashboard">
        <el-form :inline="true" size="small">
          <el-form-item label="聚合粒度">
            <el-select v-model="dashboardQuery.granularity" style="width: 120px" @change="loadDashboard">
              <el-option label="按日" value="DAY" />
              <el-option label="按周" value="WEEK" />
              <el-option label="按月" value="MONTH" />
            </el-select>
          </el-form-item>
          <el-form-item label="回溯天数">
            <el-input-number v-model="dashboardQuery.days" :min="1" :max="365" size="small" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-refresh" @click="loadDashboard">刷新</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">统计区间：{{ formatTime(dashboard.periodStart) }} ~ {{ formatTime(dashboard.periodEnd) }}</el-tag>
          </el-form-item>
        </el-form>
        <el-row :gutter="12" class="metric-row">
          <el-col :span="4"><div class="metric"><div class="metric-value">{{ dashboard.postCount }}</div><div class="metric-label">发帖量</div></div></el-col>
          <el-col :span="4"><div class="metric"><div class="metric-value">{{ dashboard.activeUserCount }}</div><div class="metric-label">活跃用户</div></div></el-col>
          <el-col :span="4"><div class="metric"><div class="metric-value">{{ dashboard.likeCount }}</div><div class="metric-label">点赞量</div></div></el-col>
          <el-col :span="4"><div class="metric"><div class="metric-value">{{ dashboard.commentCount }}</div><div class="metric-label">评论量</div></div></el-col>
          <el-col :span="4"><div class="metric"><div class="metric-value">{{ dashboard.favoriteCount }}</div><div class="metric-label">收藏量</div></div></el-col>
          <el-col :span="4"><div class="metric"><div class="metric-value">{{ dashboard.shareCount }}</div><div class="metric-label">转发量</div></div></el-col>
        </el-row>
        <el-row :gutter="12" class="metric-row">
          <el-col :span="6"><div class="metric"><div class="metric-value">{{ dashboard.reportCount }}</div><div class="metric-label">举报量</div></div></el-col>
          <el-col :span="6"><div class="metric"><div class="metric-value">{{ dashboard.approvedCount }}</div><div class="metric-label">审核通过</div></div></el-col>
          <el-col :span="6"><div class="metric"><div class="metric-value">{{ dashboard.rejectedCount }}</div><div class="metric-label">审核拒绝</div></div></el-col>
          <el-col :span="6"><div class="metric"><div class="metric-value">{{ (dashboard.approvalRate * 100).toFixed(2) }}%</div><div class="metric-label">审核通过率</div></div></el-col>
        </el-row>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns9" @queryTable="loadDashboard" />
    </el-row>

    <el-table v-loading="loading" :data="dashboard.trend">
          <el-table-column prop="period" label="周期" width="160" v-if="columns9[0].visible" />
          <el-table-column prop="postCount" label="发帖量" v-if="columns9[1].visible" />
          <el-table-column prop="likeCount" label="点赞量" v-if="columns9[2].visible" />
          <el-table-column prop="commentCount" label="评论量" v-if="columns9[3].visible" />
          <el-table-column prop="reportCount" label="举报量" v-if="columns9[4].visible" />
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <!-- 帖子详情 -->
    <el-dialog title="帖子详情" :visible.sync="postDetail.visible" width="720px">
      <div v-if="postDetail.post">
        <p><strong>帖子标识：</strong>{{ postDetail.post.postId }}</p>
        <p><strong>作者：</strong>{{ postDetail.post.authorName ? postDetail.post.authorName + '（' + postDetail.post.userId + '）' : postDetail.post.userId }}</p>
        <p><strong>状态：</strong>{{ postStatusLabel(postDetail.post.status) }}
          <el-tag v-if="postDetail.post.sensitiveHit" type="warning" size="mini" class="gap-left">命中敏感词</el-tag>
        </p>
        <p><strong>正文：</strong>{{ postDetail.post.content || '（仅图片/转发）' }}</p>
        <p><strong>地点：</strong>{{ postLocationDetailText(postDetail.post.location) }}</p>
        <p v-if="postDetail.post.rejectReason"><strong>拒绝原因：</strong>{{ postDetail.post.rejectReason }}</p>
        <p><strong>话题：</strong><span v-if="!postDetail.post.topics || postDetail.post.topics.length === 0">-</span>
          <el-tag v-for="topic in postDetail.post.topics" :key="topic" size="mini" class="gap-left">#{{ topic }}#</el-tag>
        </p>
        <p><strong>图片：</strong></p>
        <div class="detail-images">
          <img v-for="(image, index) in postDetail.post.images" :key="index" :src="image" class="detail-thumb" alt="">
        </div>
        <p><strong>互动：</strong>浏览 {{ postDetail.post.stat.viewCount }} / 点赞 {{ postDetail.post.stat.likeCount }} / 评论 {{ postDetail.post.stat.commentCount }} / 收藏 {{ postDetail.post.stat.favoriteCount }} / 转发 {{ postDetail.post.stat.shareCount }}</p>
        <el-divider content-position="left">评论（{{ postDetail.comments.total }}）</el-divider>
        <el-table :data="postDetail.comments.items">
          <el-table-column prop="userId" label="用户" width="120" align="center" />
          <el-table-column prop="content" label="内容" min-width="240" show-overflow-tooltip />
          <el-table-column prop="replyCount" label="回复数" width="90" align="center" />
          <el-table-column label="创建时间" width="170" align="center" >
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
        </el-table>
      </div>
    </el-dialog>

    <!-- 活动详情（评论所属对象为活动时查看，内容来自 mkt-cms） -->
    <el-dialog title="活动详情" :visible.sync="activityDetail.visible" width="720px">
      <div v-loading="activityDetail.loading" class="detail-body">
        <template v-if="activityDetail.activity">
          <p><strong>活动标识：</strong>{{ activityDetail.activity.activityId }}</p>
          <p><strong>活动标题：</strong>{{ activityDetail.activity.title || '-' }}</p>
          <p><strong>摘要：</strong>{{ activityDetail.activity.summary || '-' }}</p>
          <p><strong>地区：</strong>{{ activityDetail.activity.regionText || '-' }}</p>
          <p><strong>活动时间：</strong>{{ formatTime(activityDetail.activity.startAt) }} ~ {{ formatTime(activityDetail.activity.endAt) }}</p>
          <p><strong>状态：</strong>
            <el-tag :type="activityPublishStateTag(activityDetail.activity)" size="mini">{{ activityPublishStateLabel(activityDetail.activity) }}</el-tag>
            <el-tag type="info" size="mini" class="gap-left">{{ activityPhaseLabel(activityDetail.activity.phase) }}</el-tag>
            <el-tag v-if="activityDetail.activity.hasUnpublishedChanges" type="warning" size="mini" class="gap-left">存在未发布变更</el-tag>
          </p>
          <p><strong>互动开关：</strong>{{ activityRevision ? (activityRevision.commentable ? '评论开启' : '评论关闭') : '-' }} / {{ activityRevision ? (activityRevision.likeable ? '点赞开启' : '点赞关闭') : '-' }}</p>
          <p><strong>互动：</strong>
            <span v-if="activityDetail.activity.interactionsUnavailable">社区服务暂不可用</span>
            <span v-else>赞 {{ activityDetail.activity.likeCount == null ? 0 : activityDetail.activity.likeCount }} / 评 {{ activityDetail.activity.commentCount == null ? 0 : activityDetail.activity.commentCount }}</span>
          </p>
          <p><strong>正文：</strong></p>
          <!-- eslint-disable-next-line vue/no-v-html -->
          <div v-if="activityBody" class="activity-body" v-html="activityBody" />
          <div v-else class="detail-empty-text">-</div>
          <p><strong>图片：</strong></p>
          <div v-if="activityImages.length > 0" class="detail-images">
            <img v-for="(image, index) in activityImages" :key="index" :src="image" class="detail-thumb" alt="">
          </div>
          <div v-else class="detail-empty-text">-</div>
        </template>
        <el-empty v-else-if="!activityDetail.loading" :description="activityDetail.error || '未查询到活动内容'" />
      </div>
      <span slot="footer">
        <el-button size="small" @click="activityDetail.visible = false">关闭</el-button>
      </span>
    </el-dialog>

    <!-- 评论人账号信息（CIAM） -->
    <el-dialog title="评论人账号信息" :visible.sync="userProfileDialog.visible" width="560px">
      <div v-loading="userProfileDialog.loading" class="detail-body">
        <template v-if="userProfileDialog.detail">
          <p><strong>用户标识：</strong>{{ userProfileDialog.detail.userId }}</p>
          <p><strong>昵称：</strong>{{ userProfileDialog.detail.nickname || '-' }}</p>
          <p><strong>账号状态：</strong>
            <el-tag :type="userStatusTag(userProfileDialog.detail.userStatus)" size="mini">{{ userStatusLabel(userProfileDialog.detail.userStatus) }}</el-tag>
          </p>
          <p><strong>性别：</strong>{{ genderLabel(userProfileDialog.detail.gender) }}</p>
          <p><strong>登录标识：</strong>{{ identityTypeLabel(userProfileDialog.detail.identityType) }}
            <span v-if="userProfileDialog.detail.identityValue"> · {{ userProfileDialog.detail.identityValue }}</span>
          </p>
          <p><strong>注册来源：</strong>{{ registerSourceLabel(userProfileDialog.detail.registerSource) }}</p>
          <p><strong>注册渠道：</strong>{{ userProfileDialog.detail.registerChannel || '-' }}</p>
          <p><strong>注册时间：</strong>{{ formatTime(userProfileDialog.detail.createTime) }}</p>
          <p><strong>最近登录：</strong>{{ formatTime(userProfileDialog.detail.lastLoginTime) }}</p>
          <p><strong>备注：</strong>{{ userProfileDialog.detail.description || '-' }}</p>
          <div class="form-hint">昵称/头像以 CIAM 账号信息为准；评论区展示昵称仅在账号可解析时显示</div>
        </template>
        <el-empty v-else-if="!userProfileDialog.loading" :description="userProfileDialog.error || '未查询到账号信息'" />
      </div>
      <span slot="footer">
        <el-button size="small" @click="userProfileDialog.visible = false">关闭</el-button>
      </span>
    </el-dialog>

    <!-- 审核 -->
    <el-dialog :title="reviewDialog.approved ? '审核通过' : '审核拒绝'" :visible.sync="reviewDialog.visible" width="460px">
      <el-form label-width="90px" size="small">
        <el-form-item label="审核结论">
          <el-tag :type="reviewDialog.approved ? 'success' : 'danger'">{{ reviewDialog.approved ? '通过' : '拒绝' }}</el-tag>
        </el-form-item>
        <el-form-item v-if="!reviewDialog.approved" label="拒绝原因">
          <el-input v-model="reviewDialog.reason" type="textarea" :rows="3" maxlength="255" show-word-limit placeholder="拒绝原因将通知作者" />
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="reviewDialog.visible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="submitting" @click="submitReview">确定</el-button>
      </span>
    </el-dialog>

    <!-- 举报处理 -->
    <el-dialog title="处理举报" :visible.sync="reportDialog.visible" width="460px">
      <el-form label-width="90px" size="small">
        <el-form-item label="处理结果">
          <el-radio-group v-model="reportDialog.handleResult">
            <el-radio label="OFFLINE">下架内容</el-radio>
            <el-radio label="IGNORE">忽略</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="处理备注">
          <el-input v-model="reportDialog.handleRemark" type="textarea" :rows="2" maxlength="255" show-word-limit />
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="reportDialog.visible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="submitting" @click="submitReportHandle">确定</el-button>
      </span>
    </el-dialog>

    <!-- 用户处置 -->
    <el-dialog title="处置用户" :visible.sync="banDialog.visible" width="480px">
      <el-form label-width="90px" size="small">
        <el-form-item label="用户标识">
          <el-input v-model="banDialog.userId" placeholder="userId" :disabled="!!banDialog.originUserId" />
        </el-form-item>
        <el-form-item label="处置类型">
          <el-radio-group v-model="banDialog.banType">
            <el-radio label="MUTE">禁言（禁发帖/评论）</el-radio>
            <el-radio label="BAN">封禁（全功能）</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="原因">
          <el-input v-model="banDialog.reason" type="textarea" :rows="2" maxlength="255" show-word-limit />
        </el-form-item>
        <el-form-item label="失效时间">
          <el-date-picker v-model="banDialog.endTime" type="datetime" value-format="yyyy-MM-ddTHH:mm:ss" placeholder="留空表示长期" style="width: 100%" />
          <div class="form-hint">时间按 UTC 提交；留空为长期处置</div>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="banDialog.visible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="submitting" @click="submitBan">确定</el-button>
      </span>
    </el-dialog>

    <!-- 运营发帖 / 编辑（MKT-COMM-DSN-CR-006 US-037） -->
    <el-dialog :title="postEditor.isEdit ? '编辑运营帖子' : '发布帖子'" :visible.sync="postEditor.visible" width="720px">
      <el-alert
        type="info"
        :closable="false"
        show-icon
        title="运营发帖免审直发；作者必须为真实社区账号（昵称/头像取自 CIAM，不可手写）"
        style="margin-bottom: 12px"
      />
      <el-form label-width="96px" size="small">
        <el-form-item label="作者账号" required>
          <el-select
            v-model="postEditor.authorUserId"
            filterable
            remote
            clearable
            :remote-method="searchAuthorAccounts"
            :loading="authorLoading"
            :disabled="postEditor.isEdit"
            placeholder="输入 userId 或昵称搜索社区账号"
            style="width: 100%"
            @change="handleAuthorChange"
          >
            <el-option
              v-for="item in authorOptions"
              :key="item.userId"
              :label="(item.nickname || item.userId) + '（' + item.userId + '）'"
              :value="item.userId"
            />
          </el-select>
          <div v-if="postEditor.authorUserId" class="form-hint">
            已选作者：{{ postEditor.authorName || '（无昵称）' }} / {{ postEditor.authorUserId }}
            <span v-if="postEditor.authorAvatarUrl"> · {{ postEditor.authorAvatarUrl }}</span>
          </div>
        </el-form-item>
        <el-form-item label="正文">
          <el-input
            v-model="postEditor.content"
            type="textarea"
            :rows="5"
            maxlength="500"
            show-word-limit
            placeholder="支持 #话题# 与 @userId；正文与图片不可同时为空"
          />
        </el-form-item>
        <el-form-item label="图片">
          <comm-image-upload v-model="postEditor.images" :limit="9" />
        </el-form-item>
        <el-form-item label="地点名称">
          <el-input v-model="postEditor.location.name" maxlength="128" placeholder="可选：地点名称（≤128 字）" />
        </el-form-item>
        <el-form-item label="地点地址">
          <el-input v-model="postEditor.location.address" maxlength="255" placeholder="可选：结构化地址（≤255 字）" />
        </el-form-item>
        <el-form-item label="POI 标识">
          <el-input v-model="postEditor.location.poiId" maxlength="64" placeholder="可选：地图 POI 标识（≤64 字）" />
        </el-form-item>
        <el-form-item label="经纬度">
          <el-input v-model="postEditor.location.longitude" placeholder="经度（-180 ~ 180）" style="width: 200px" />
          <el-input v-model="postEditor.location.latitude" placeholder="纬度（-90 ~ 90）" style="width: 200px; margin-left: 8px" />
        </el-form-item>
        <el-form-item label="坐标系">
          <el-select v-model="postEditor.location.coordType" clearable placeholder="填写经纬度时必选" style="width: 240px">
            <el-option v-for="item in coordTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
          <div class="form-hint">可选：地点由客户端 SDK 解析，后台仅录入记录；全空表示未定位（编辑时清空地点）</div>
        </el-form-item>
        <el-form-item label="所属群组">
          <el-select v-model="postEditor.groupId" clearable filterable :disabled="postEditor.isEdit" placeholder="不选为全局帖子（运营无需是群成员）" style="width: 100%">
            <el-option v-for="item in groupOptions" :key="item.groupId" :label="item.name + '（' + item.groupId + '）'" :value="item.groupId" />
          </el-select>
        </el-form-item>
        <el-form-item v-if="!postEditor.isEdit" label="转发原帖">
          <el-input v-model="postEditor.repostOfPostId" maxlength="64" placeholder="可选：填写被转发原帖 postId" />
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="postEditor.visible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="submitting" @click="submitPostEditor">确定</el-button>
      </span>
    </el-dialog>

    <!-- 话题 -->
    <el-dialog :title="topicDialog.topicId ? '编辑话题' : '新增话题'" :visible.sync="topicDialog.visible" width="480px">
      <el-form label-width="90px" size="small">
        <el-form-item label="名称">
          <el-input v-model="topicDialog.name" maxlength="64" show-word-limit placeholder="不含 # 号" />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="topicDialog.description" type="textarea" :rows="2" maxlength="255" show-word-limit />
        </el-form-item>
        <el-form-item label="图标地址">
          <el-input v-model="topicDialog.icon" maxlength="512" placeholder="EDD-OSS accessUrl" />
        </el-form-item>
        <el-form-item label="置顶">
          <el-switch v-model="topicDialog.top" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="topicDialog.status" style="width: 100%">
            <el-option label="正常" value="NORMAL" />
            <el-option label="封禁" value="BANNED" />
          </el-select>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="topicDialog.visible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="submitting" @click="submitTopic">确定</el-button>
      </span>
    </el-dialog>

    <!-- 敏感词 -->
    <el-dialog :title="wordDialog.originWord ? '编辑敏感词' : '新增敏感词'" :visible.sync="wordDialog.visible" width="460px">
      <el-form label-width="90px" size="small">
        <el-form-item label="敏感词">
          <el-input v-model="wordDialog.word" maxlength="64" show-word-limit :disabled="!!wordDialog.originWord" />
        </el-form-item>
        <el-form-item label="分类">
          <el-input v-model="wordDialog.category" maxlength="32" placeholder="DEFAULT" />
        </el-form-item>
        <el-form-item label="等级">
          <el-radio-group v-model="wordDialog.level">
            <el-radio label="BLOCK">命中即拦截</el-radio>
            <el-radio label="MANUAL">命中转人工</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="wordDialog.status">
            <el-radio label="ENABLED">生效</el-radio>
            <el-radio label="DISABLED">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="wordDialog.visible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="submitting" @click="submitWord">确定</el-button>
      </span>
    </el-dialog>
    <!-- 群组创建/编辑 -->
    <el-dialog :title="groupDialog.groupId ? '编辑群组' : '创建群组'" :visible.sync="groupDialog.visible" width="560px">
      <el-form label-width="100px" size="small">
        <el-form-item label="群组名称">
          <el-input v-model="groupDialog.name" maxlength="64" show-word-limit />
        </el-form-item>
        <el-form-item label="群组类型">
          <el-radio-group v-model="groupDialog.groupType" :disabled="!!groupDialog.groupId">
            <el-radio label="CAR_FRIEND">车友群</el-radio>
            <el-radio label="INTEREST">兴趣圈</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="groupDialog.groupType === 'CAR_FRIEND'" label="绑定车系">
          <el-input v-model="groupDialog.vehicleSeriesId" maxlength="64" placeholder="EDD-MDM 车系 code" />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="groupDialog.description" type="textarea" :rows="2" maxlength="255" show-word-limit />
        </el-form-item>
        <el-form-item label="群组封面">
          <comm-image-upload :value="groupAvatarImages" :limit="1" @input="handleGroupAvatarChange" />
        </el-form-item>
        <el-form-item label="加入方式">
          <el-select v-model="groupDialog.joinMode" style="width: 100%">
            <el-option label="自由加入" value="FREE" />
            <el-option label="需审核" value="REVIEW" />
            <el-option label="邀请制（本期仅落状态）" value="INVITE" />
            <el-option label="私密（本期仅落状态）" value="PRIVATE" />
          </el-select>
        </el-form-item>
        <el-form-item label="成员上限">
          <el-input-number v-model="groupDialog.memberLimit" :min="1" :max="5000" />
          <div class="form-hint">缺省 500；不得小于当前成员数</div>
        </el-form-item>
        <el-form-item v-if="!groupDialog.groupId" label="群主用户">
          <el-select
            v-model="groupDialog.ownerId"
            filterable
            remote
            clearable
            :remote-method="searchOwnerAccounts"
            :loading="ownerLoading"
            placeholder="输入 userId 或昵称搜索社区账号"
            style="width: 100%"
          >
            <el-option
              v-for="item in ownerOptions"
              :key="item.userId"
              :label="(item.nickname || item.userId) + '（' + item.userId + '）'"
              :value="item.userId"
            />
          </el-select>
          <div class="form-hint">留空则默认建群运营本人；群主必须是真实社区账号（昵称/头像取自 CIAM，不可手写）</div>
        </el-form-item>
      </el-form>
      <span slot="footer">
        <el-button size="small" @click="groupDialog.visible = false">取消</el-button>
        <el-button size="small" type="primary" :loading="submitting" @click="submitGroup">确定</el-button>
      </span>
    </el-dialog>

    <!-- 群组内容管理 -->
    <el-dialog title="群组内容管理" :visible.sync="groupPostsDialog.visible" width="900px">
      <el-form :inline="true" size="small">
        <el-form-item label="帖子状态">
          <el-select v-model="groupPostsDialog.status" clearable placeholder="全部" style="width: 150px" @change="loadGroupPosts">
            <el-option label="待审核" value="PENDING_REVIEW" />
            <el-option label="已发布" value="PUBLISHED" />
            <el-option label="审核拒绝" value="REJECTED" />
            <el-option label="已下架" value="OFFLINE" />
            <el-option label="已删除" value="DELETED" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-tag type="info">仅展示该群组帖子；处置复用内容管理（下架/恢复）</el-tag>
        </el-form-item>
      </el-form>
      <el-table v-loading="loading" :data="groupPostsDialog.items">
        <el-table-column prop="postId" label="帖子标识" width="180" show-overflow-tooltip />
        <el-table-column prop="userId" label="作者" width="110" show-overflow-tooltip align="center" />
        <el-table-column prop="content" label="正文" min-width="220" show-overflow-tooltip />
        <el-table-column label="地点" width="120" align="center" >
          <template slot-scope="scope">
            <el-tooltip v-if="!isPostLocationEmpty(scope.row.location)" :content="postLocationDetailText(scope.row.location)" placement="top">
              <span>{{ postLocationLabel(scope.row.location) }}</span>
            </el-tooltip>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="110" align="center" >
          <template slot-scope="scope">
            <el-tag :type="postStatusTag(scope.row.status)" size="mini">{{ postStatusLabel(scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="170" align="center" >
          <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right" align="center" >
          <template slot-scope="scope">
            <el-button v-if="scope.row.status === 'PUBLISHED'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handleGroupPostOffline(scope.row)">下架</el-button>
            <el-button v-if="scope.row.status === 'OFFLINE'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handleGroupPostRestore(scope.row)">恢复</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination :page-sizes="[10, 20, 30, 50]" class="pager" background layout="total, sizes, prev, pager, next, jumper" :total="groupPostsDialog.total" :page-size="groupPostsDialog.size" :current-page="groupPostsDialog.page + 1" @current-change="handleGroupPostsPage" />
    </el-dialog>

  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  listCommPostReviews, getCommPost, reviewCommPost, batchReviewCommPosts,
  offlineCommPost, restoreCommPost, forceDeleteCommPost, createCommPost, updateCommPost,
  listCommCommentReviews, reviewCommComment, batchReviewCommComments,
  offlineCommComment, restoreCommComment, forceDeleteCommComment,
  listCommReports, handleCommReport,
  listCommBans, banCommUser, unbanCommUser,
  listCommTopics, createCommTopic, updateCommTopic, topCommTopic, banCommTopic,
  listCommSensitiveWords, createCommSensitiveWord, updateCommSensitiveWord, deleteCommSensitiveWord,
  listCommGroups, createCommGroup, updateCommGroup, banCommGroup, unbanCommGroup,
  disbandCommGroup, listCommGroupPosts,
  getCommDashboard
} from '@/api/comm'
import { listAccount, getAccount } from '@/api/customer/account/info'
import { getActivity } from '@/api/cms/activity'
import CommImageUpload from './components/CommImageUpload'
import {
  commentTargetId,
  commentTargetText as formatCommentTarget,
  commentAuthorText as formatCommentAuthor,
  userStatusLabel as formatUserStatusLabel,
  userStatusTag as formatUserStatusTag,
  registerSourceLabel as formatRegisterSourceLabel,
  genderLabel as formatGenderLabel,
  identityTypeLabel as formatIdentityTypeLabel,
  activityPublishStateLabel as formatActivityPublishStateLabel,
  activityPublishStateTag as formatActivityPublishStateTag,
  activityPhaseLabel as formatActivityPhaseLabel,
  activityDisplayRevision
} from '@/utils/comm/commentReview'
import {
  COORD_TYPE_OPTIONS,
  emptyLocationForm,
  isLocationEmpty,
  normalizeLocationForm,
  postLocationLabel as formatPostLocationLabel,
  postLocationDetailText as formatPostLocationDetailText,
  buildLocationPayload
} from '@/utils/comm/postLocation'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "帖子标识" },
  { key: 1, label: "作者" },
  { key: 2, label: "正文" },
  { key: 3, label: "地点" },
  { key: 4, label: "图片" },
  { key: 5, label: "状态" },
  { key: 6, label: "创建时间" }
];

// 列显隐定义（columns2，与表格列顺序一致）
const COLUMN_DEFS_2 = [
  { key: 0, label: "评论标识" },
  { key: 1, label: "来源" },
  { key: 2, label: "所属对象" },
  { key: 3, label: "评论人" },
  { key: 4, label: "内容" },
  { key: 5, label: "楼中楼" },
  { key: 6, label: "状态" },
  { key: 7, label: "创建时间" }
];

// 列显隐定义（columns3，与表格列顺序一致）
const COLUMN_DEFS_3 = [
  { key: 0, label: "举报标识" },
  { key: 1, label: "举报人" },
  { key: 2, label: "目标" },
  { key: 3, label: "举报原因" },
  { key: 4, label: "状态" },
  { key: 5, label: "处理结果" },
  { key: 6, label: "创建时间" }
];

// 列显隐定义（columns4，与表格列顺序一致）
const COLUMN_DEFS_4 = [
  { key: 0, label: "帖子标识" },
  { key: 1, label: "作者" },
  { key: 2, label: "来源" },
  { key: 3, label: "正文" },
  { key: 4, label: "地点" },
  { key: 5, label: "状态" },
  { key: 6, label: "创建时间" }
];

// 列显隐定义（columns5，与表格列顺序一致）
const COLUMN_DEFS_5 = [
  { key: 0, label: "用户" },
  { key: 1, label: "类型" },
  { key: 2, label: "原因" },
  { key: 3, label: "生效时间" },
  { key: 4, label: "失效时间" },
  { key: 5, label: "状态" }
];

// 列显隐定义（columns6，与表格列顺序一致）
const COLUMN_DEFS_6 = [
  { key: 0, label: "话题" },
  { key: 1, label: "简介" },
  { key: 2, label: "帖子数" },
  { key: 3, label: "置顶" },
  { key: 4, label: "状态" },
  { key: 5, label: "创建时间" }
];

// 列显隐定义（columns7，与表格列顺序一致）
const COLUMN_DEFS_7 = [
  { key: 0, label: "敏感词" },
  { key: 1, label: "分类" },
  { key: 2, label: "等级" },
  { key: 3, label: "状态" },
  { key: 4, label: "更新时间" }
];

// 列显隐定义（columns8，与表格列顺序一致）
const COLUMN_DEFS_8 = [
  { key: 0, label: "群组名称" },
  { key: 1, label: "类型" },
  { key: 2, label: "加入方式" },
  { key: 3, label: "绑定车系" },
  { key: 4, label: "成员" },
  { key: 5, label: "状态" },
  { key: 6, label: "群主" },
  { key: 7, label: "创建时间" }
];

// 列显隐定义（columns9，与表格列顺序一致）
const COLUMN_DEFS_9 = [
  { key: 0, label: "周期" },
  { key: 1, label: "发帖量" },
  { key: 2, label: "点赞量" },
  { key: 3, label: "评论量" },
  { key: 4, label: "举报量" }
];

export default {
  name: 'CommManage',
  components: { CommImageUpload },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns2: loadListColumns("CommManage#columns2", COLUMN_DEFS_2),
      columns3: loadListColumns("CommManage#columns3", COLUMN_DEFS_3),
      columns4: loadListColumns("CommManage#columns4", COLUMN_DEFS_4),
      columns5: loadListColumns("CommManage#columns5", COLUMN_DEFS_5),
      columns6: loadListColumns("CommManage#columns6", COLUMN_DEFS_6),
      columns7: loadListColumns("CommManage#columns7", COLUMN_DEFS_7),
      columns8: loadListColumns("CommManage#columns8", COLUMN_DEFS_8),
      columns9: loadListColumns("CommManage#columns9", COLUMN_DEFS_9),
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("CommManage", COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
      activeTab: 'postReview',
      loading: false,
      submitting: false,
      postDateRange: null,
      postQuery: { status: 'PENDING_REVIEW', keyword: '', page: 0, size: 10 },
      posts: [],
      postTotal: 0,
      selectedPosts: [],
      commentQuery: { status: 'PENDING', bizType: '', bizId: '', keyword: '', page: 0, size: 10 },
      selectedComments: [],
      comments: [],
      commentTotal: 0,
      contentQuery: { status: 'PUBLISHED', source: '', keyword: '', page: 0, size: 10 },
      contentPosts: [],
      contentTotal: 0,
      reportQuery: { status: 'PENDING', targetType: '', page: 0, size: 10 },
      reports: [],
      reportTotal: 0,
      banQuery: { userId: '', status: 'ACTIVE', page: 0, size: 10 },
      bans: [],
      banTotal: 0,
      topicQuery: { keyword: '', status: '', page: 0, size: 10 },
      topics: [],
      topicTotal: 0,
      wordQuery: { keyword: '', level: '', status: '', page: 0, size: 10 },
      words: [],
      wordTotal: 0,
      groupQuery: { type: '', status: '', keyword: '', page: 0, size: 10 },
      groups: [],
      groupTotal: 0,
      dashboardQuery: { granularity: 'DAY', days: 30 },
      dashboard: {
        periodStart: null, periodEnd: null, postCount: 0, activeUserCount: 0,
        likeCount: 0, commentCount: 0, favoriteCount: 0, shareCount: 0,
        reportCount: 0, approvedCount: 0, rejectedCount: 0, approvalRate: 0, trend: []
      },
      postDetail: { visible: false, post: null, comments: { items: [], total: 0 }},
      postEditor: {
        visible: false, isEdit: false, postId: '', authorUserId: '', authorName: '', authorAvatarUrl: '',
        content: '', images: [], groupId: '', repostOfPostId: '', location: emptyLocationForm()
      },
      coordTypeOptions: COORD_TYPE_OPTIONS,
      authorOptions: [],
      authorLoading: false,
      ownerOptions: [],
      ownerLoading: false,
      groupOptions: [],
      reviewDialog: { visible: false, mode: 'single', postId: '', approved: true, reason: '' },
      reportDialog: { visible: false, reportId: '', handleResult: 'OFFLINE', handleRemark: '' },
      banDialog: { visible: false, userId: '', originUserId: '', banType: 'MUTE', reason: '', endTime: null },
      activityDetail: { visible: false, loading: false, activity: null, error: '' },
      userProfileDialog: { visible: false, loading: false, detail: null, error: '' },
      topicDialog: { visible: false, topicId: '', name: '', description: '', icon: '', top: false, status: 'NORMAL' },
      wordDialog: { visible: false, originWord: '', word: '', category: 'DEFAULT', level: 'MANUAL', status: 'ENABLED' },
      groupDialog: {
        visible: false, groupId: '', name: '', groupType: 'CAR_FRIEND', vehicleSeriesId: '',
        description: '', avatar: '', joinMode: 'FREE', memberLimit: 500, ownerId: ''
      },
      groupPostsDialog: { visible: false, groupId: '', status: '', items: [], total: 0, page: 0, size: 10 }
    }
  },
  created() {
    this.loadPosts()
  },
  computed: {
    // 活动正文/开关的展示修订：已发布优先，从未发布时回退草稿（与活动管理页一致）
    activityRevision() {
      return activityDisplayRevision(this.activityDetail.activity)
    },
    activityBody() {
      return (this.activityRevision && this.activityRevision.body) || ''
    },
    activityImages() {
      const images = (this.activityRevision && this.activityRevision.images) || []
      return images.map(item => (item && item.url) || '').filter(url => !!url)
    },
    // 群组封面单图：复用 CommImageUpload（EDD-OSS 直传），组件值为数组，群组字段为单个 accessUrl
    groupAvatarImages() {
      return this.groupDialog.avatar ? [this.groupDialog.avatar] : []
    }
  },
  methods: {
    handleTabClick(tab) {
      if (tab.name === 'postReview') this.loadPosts()
      if (tab.name === 'commentReview') this.loadComments()
      if (tab.name === 'report') this.loadReports()
      if (tab.name === 'content') this.loadContentPosts()
      if (tab.name === 'user') this.loadBans()
      if (tab.name === 'topic') this.loadTopics()
      if (tab.name === 'sensitive') this.loadWords()
      if (tab.name === 'group') this.loadGroups()
      if (tab.name === 'dashboard') this.loadDashboard()
    },
    // ---------------- 帖子 ----------------
    postParams(extra) {
      const params = Object.assign({}, this.postQuery, extra)
      if (this.postDateRange && this.postDateRange.length === 2) {
        params.startTime = this.postDateRange[0] + 'T00:00:00Z'
        params.endTime = this.postDateRange[1] + 'T23:59:59Z'
      } else {
        delete params.startTime
        delete params.endTime
      }
      if (!params.keyword) delete params.keyword
      if (!params.status) delete params.status
      return params
    },
    async loadPosts() {
      this.loading = true
      try {
        const response = await listCommPostReviews(this.postParams())
        const data = response.data || {}
        this.posts = data.items || []
        this.postTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handlePostSearch() {
      this.postQuery.page = 0
      this.loadPosts()
    },
    handlePostPage(page) {
      this.postQuery.page = page - 1
      this.loadPosts()
    },
    handlePostSize(size) {
      this.postQuery.size = size
      this.postQuery.page = 0
      this.loadPosts()
    },
    handlePostSelection(rows) {
      this.selectedPosts = rows
    },
    async openPostDetail(postId) {
      const response = await getCommPost(postId)
      const data = response.data || {}
      this.postDetail = {
        visible: true,
        post: data.post || null,
        comments: data.comments || { items: [], total: 0 }
      }
    },
    openReview(mode, row, approved) {
      this.reviewDialog = {
        visible: true,
        mode: mode,
        postId: mode === 'single' ? row.postId : '',
        approved: approved,
        reason: ''
      }
    },
    async submitReview() {
      this.submitting = true
      try {
        if (this.reviewDialog.mode === 'single') {
          await reviewCommPost(this.reviewDialog.postId, {
            approved: this.reviewDialog.approved,
            reason: this.reviewDialog.reason
          })
        } else {
          const result = await batchReviewCommPosts({
            postIds: this.selectedPosts.map(item => item.postId),
            approved: this.reviewDialog.approved,
            reason: this.reviewDialog.reason
          })
          const data = result.data || {}
          this.$modal.msgSuccess('批量审核完成：成功 ' + (data.success || 0) + '，失败 ' + (data.failed || 0))
        }
        this.reviewDialog.visible = false
        this.$modal.msgSuccess('保存成功')
        this.loadPosts()
      } finally {
        this.submitting = false
      }
    },
    handlePostOffline(row) {
      this.$modal.confirm('确认下架帖子「' + row.postId + '」？下架后不再展示，可恢复。').then(async() => {
        await offlineCommPost(row.postId)
        this.$modal.msgSuccess('操作成功')
        this.loadPosts()
        if (this.activeTab === 'content') this.loadContentPosts()
      })
    },
    handlePostRestore(row) {
      this.$modal.confirm('确认恢复帖子「' + row.postId + '」？').then(async() => {
        await restoreCommPost(row.postId)
        this.$modal.msgSuccess('操作成功')
        this.loadPosts()
        if (this.activeTab === 'content') this.loadContentPosts()
      })
    },
    handlePostForceDelete(row) {
      this.$modal.confirm('确认强制删除帖子「' + row.postId + '」？该操作不可恢复。').then(async() => {
        await forceDeleteCommPost(row.postId)
        this.$modal.msgSuccess('操作成功')
        this.loadContentPosts()
      })
    },
    // ---------------- 评论 ----------------
    async loadComments() {
      this.loading = true
      try {
        const params = Object.assign({}, this.commentQuery)
        if (!params.keyword) delete params.keyword
        if (!params.status) delete params.status
        if (!params.bizType) delete params.bizType
        if (!params.bizId) delete params.bizId
        const response = await listCommCommentReviews(params)
        const data = response.data || {}
        this.comments = data.items || []
        this.commentTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleCommentSearch() {
      this.commentQuery.page = 0
      this.loadComments()
    },
    handleCommentPage(page) {
      this.commentQuery.page = page - 1
      this.loadComments()
    },
    handleCommentSize(size) {
      this.commentQuery.size = size
      this.commentQuery.page = 0
      this.loadComments()
    },
    handleCommentSelection(rows) {
      this.selectedComments = rows
    },
    commentSourceLabel(bizType) {
      return bizType === 'ACTIVITY' ? '活动' : '帖子'
    },
    commentTargetText(row) {
      return formatCommentTarget(row)
    },
    commentAuthorText(row) {
      return formatCommentAuthor(row)
    },
    userStatusLabel(status) {
      return formatUserStatusLabel(status)
    },
    userStatusTag(status) {
      return formatUserStatusTag(status)
    },
    registerSourceLabel(source) {
      return formatRegisterSourceLabel(source)
    },
    genderLabel(gender) {
      return formatGenderLabel(gender)
    },
    identityTypeLabel(identityType) {
      return formatIdentityTypeLabel(identityType)
    },
    activityPublishStateLabel(activity) {
      return formatActivityPublishStateLabel(activity)
    },
    activityPublishStateTag(activity) {
      return formatActivityPublishStateTag(activity)
    },
    activityPhaseLabel(phase) {
      return formatActivityPhaseLabel(phase)
    },
    // 点击所属对象：帖子走 comm 帖子详情，活动走 cms 活动详情
    async openCommentTarget(row) {
      const targetId = commentTargetId(row)
      if (!targetId) {
        this.$modal.msgWarning('该评论缺少所属对象标识')
        return
      }
      if (row.bizType === 'ACTIVITY') {
        await this.openActivityDetail(targetId)
        return
      }
      try {
        await this.openPostDetail(targetId)
      } catch (e) {
        // 请求拦截器已提示（帖子不存在/无权限），此处吞掉未处理拒绝
      }
    },
    async openActivityDetail(activityId) {
      this.activityDetail = { visible: true, loading: true, activity: null, error: '' }
      try {
        const response = await getActivity(activityId)
        this.activityDetail.activity = response.data || null
      } catch (e) {
        this.activityDetail.error = '活动内容不可查看（需内容管理·活动查询权限）或活动不存在'
      } finally {
        this.activityDetail.loading = false
      }
    },
    async openUserProfile(userId) {
      if (!userId) return
      this.userProfileDialog = { visible: true, loading: true, detail: null, error: '' }
      try {
        const response = await getAccount(userId)
        this.userProfileDialog.detail = response.data || null
      } catch (e) {
        this.userProfileDialog.error = '账号信息不可查看或账号不存在'
      } finally {
        this.userProfileDialog.loading = false
      }
    },
    handleCommentBatchReview(approved) {
      const label = approved ? '通过' : '拒绝'
      const count = this.selectedComments.length
      this.$modal.confirm('确认' + label + '选中的 ' + count + ' 条评论？').then(async() => {
        const result = await batchReviewCommComments({
          commentIds: this.selectedComments.map(item => item.commentId),
          approved: approved
        })
        const data = result.data || {}
        this.$modal.msgSuccess('批量审核完成：成功 ' + (data.success || 0) + '，失败 ' + (data.failed || 0))
        this.selectedComments = []
        this.loadComments()
      })
    },
    handleCommentReview(row, approved) {
      const label = approved ? '通过' : '拒绝'
      this.$modal.confirm('确认' + label + '评论「' + row.commentId + '」？').then(async() => {
        await reviewCommComment(row.commentId, { approved: approved })
        this.$modal.msgSuccess('操作成功')
        this.loadComments()
      })
    },
    handleCommentOffline(row) {
      this.$modal.confirm('确认下架评论「' + row.commentId + '」？').then(async() => {
        await offlineCommComment(row.commentId)
        this.$modal.msgSuccess('操作成功')
        this.loadComments()
      })
    },
    handleCommentRestore(row) {
      this.$modal.confirm('确认恢复评论「' + row.commentId + '」？').then(async() => {
        await restoreCommComment(row.commentId)
        this.$modal.msgSuccess('操作成功')
        this.loadComments()
      })
    },
    handleCommentForceDelete(row) {
      this.$modal.confirm('确认强制删除评论「' + row.commentId + '」？该操作不可恢复。').then(async() => {
        await forceDeleteCommComment(row.commentId)
        this.$modal.msgSuccess('操作成功')
        this.loadComments()
      })
    },
    // ---------------- 举报 ----------------
    async loadReports() {
      this.loading = true
      try {
        const params = Object.assign({}, this.reportQuery)
        if (!params.status) delete params.status
        if (!params.targetType) delete params.targetType
        const response = await listCommReports(params)
        const data = response.data || {}
        this.reports = data.items || []
        this.reportTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleReportSearch() {
      this.reportQuery.page = 0
      this.loadReports()
    },
    handleReportPage(page) {
      this.reportQuery.page = page - 1
      this.loadReports()
    },
    handleReportSize(size) {
      this.reportQuery.size = size
      this.reportQuery.page = 0
      this.loadReports()
    },
    openReportHandle(row) {
      this.reportDialog = {
        visible: true,
        reportId: row.reportId,
        handleResult: 'OFFLINE',
        handleRemark: ''
      }
    },
    async submitReportHandle() {
      this.submitting = true
      try {
        await handleCommReport(this.reportDialog.reportId, {
          handleResult: this.reportDialog.handleResult,
          handleRemark: this.reportDialog.handleRemark
        })
        this.reportDialog.visible = false
        this.$modal.msgSuccess('操作成功')
        this.loadReports()
      } finally {
        this.submitting = false
      }
    },
    // ---------------- 内容管理 ----------------
    async loadContentPosts() {
      this.loading = true
      try {
        const params = Object.assign({}, this.contentQuery)
        if (!params.keyword) delete params.keyword
        if (!params.status) delete params.status
        if (!params.source) delete params.source
        const response = await listCommPostReviews(params)
        const data = response.data || {}
        this.contentPosts = data.items || []
        this.contentTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleContentSearch() {
      this.contentQuery.page = 0
      this.loadContentPosts()
    },
    handleContentPage(page) {
      this.contentQuery.page = page - 1
      this.loadContentPosts()
    },
    handleContentSize(size) {
      this.contentQuery.size = size
      this.contentQuery.page = 0
      this.loadContentPosts()
    },
    openPostEditor(row) {
      this.postEditor = row
        ? {
          visible: true, isEdit: true, postId: row.postId,
          authorUserId: row.userId, authorName: row.authorName || '',
          authorAvatarUrl: row.authorAvatarUrl || '',
          content: row.content || '', images: (row.images || []).slice(),
          groupId: row.groupId || '', repostOfPostId: row.repostOfPostId || '',
          location: normalizeLocationForm(row.location)
        }
        : {
          visible: true, isEdit: false, postId: '',
          authorUserId: '', authorName: '', authorAvatarUrl: '',
          content: '', images: [], groupId: '', repostOfPostId: '',
          location: emptyLocationForm()
        }
      this.authorOptions = []
      this.loadEditorGroups()
      if (this.postEditor.authorUserId) {
        this.authorOptions = [{
          userId: this.postEditor.authorUserId,
          nickname: this.postEditor.authorName
        }]
      }
    },
    async searchAuthorAccounts(keyword) {
      if (!keyword) {
        this.authorOptions = []
        return
      }
      this.authorLoading = true
      try {
        const rows = await this.queryAccounts(keyword)
        this.authorOptions = rows
          .map(item => ({ userId: item.userId, nickname: item.nickname }))
          .filter(item => !!item.userId)
      } finally {
        this.authorLoading = false
      }
    },
    // 群主账号远程搜索：与运营发帖作者一致，只能选真实 CIAM 社区账号，避免手写错位 userId
    async searchOwnerAccounts(keyword) {
      if (!keyword) {
        this.ownerOptions = []
        return
      }
      this.ownerLoading = true
      try {
        const rows = await this.queryAccounts(keyword)
        this.ownerOptions = rows
          .map(item => ({ userId: item.userId, nickname: item.nickname }))
          .filter(item => !!item.userId)
      } finally {
        this.ownerLoading = false
      }
    },
    // CIAM 账号查询对 userId/nickname 为 AND 关系，此处按输入形态单字段查询，命中为空再换另一字段
    async queryAccounts(keyword) {
      const preferUserId = /^[0-9A-Za-z_-]+$/.test(keyword)
      const query = async(field) => {
        const params = { pageNum: 1, pageSize: 20 }
        params[field] = keyword
        const response = await listAccount(params)
        const data = response.data || response
        return data.rows || data.items || []
      }
      let rows = await query(preferUserId ? 'userId' : 'nickname')
      if (rows.length === 0) {
        rows = await query(preferUserId ? 'nickname' : 'userId')
      }
      return rows
    },
    handleAuthorChange(userId) {
      const hit = this.authorOptions.find(item => item.userId === userId)
      this.postEditor.authorName = hit ? hit.nickname : ''
    },
    async loadEditorGroups() {
      if (this.groupOptions.length > 0) return
      try {
        const response = await listCommGroups({ status: 'NORMAL', page: 0, size: 50 })
        const data = response.data || {}
        this.groupOptions = data.items || []
      } catch (e) {
        this.groupOptions = []
      }
    },
    async submitPostEditor() {
      const editor = this.postEditor
      if (!editor.authorUserId) {
        this.$modal.msgError('请选择作者账号（必须是真实社区账号）')
        return
      }
      const images = (editor.images || []).map(url => (url || '').trim()).filter(url => !!url)
      if (!(editor.content || '').trim() && images.length === 0 && !(editor.repostOfPostId || '').trim()) {
        this.$modal.msgError('正文、图片与转发至少填写一项')
        return
      }
      let location
      try {
        location = buildLocationPayload(editor.location)
      } catch (e) {
        this.$modal.msgError(e.message || '地点信息不合法')
        return
      }
      this.submitting = true
      try {
        const payload = {
          authorUserId: editor.authorUserId,
          content: editor.content || '',
          images: images,
          location: location
        }
        if (editor.isEdit) {
          await updateCommPost(editor.postId, payload)
        } else {
          payload.groupId = editor.groupId || ''
          payload.repostOfPostId = editor.repostOfPostId || ''
          await createCommPost(payload)
        }
        editor.visible = false
        this.$modal.msgSuccess(editor.isEdit ? '保存成功' : '发布成功（免审直发）')
        this.loadContentPosts()
      } finally {
        this.submitting = false
      }
    },
    // ---------------- 用户处置 ----------------
    async loadBans() {
      this.loading = true
      try {
        const params = Object.assign({}, this.banQuery)
        if (!params.userId) delete params.userId
        if (!params.status) delete params.status
        const response = await listCommBans(params)
        const data = response.data || {}
        this.bans = data.items || []
        this.banTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleBanSearch() {
      this.banQuery.page = 0
      this.loadBans()
    },
    handleBanPage(page) {
      this.banQuery.page = page - 1
      this.loadBans()
    },
    handleBanSize(size) {
      this.banQuery.size = size
      this.banQuery.page = 0
      this.loadBans()
    },
    openBan() {
      this.banDialog = {
        visible: true, userId: '', originUserId: '', banType: 'MUTE', reason: '', endTime: null
      }
    },
    async submitBan() {
      if (!this.banDialog.userId) {
        this.$modal.msgError('请填写用户标识')
        return
      }
      this.submitting = true
      try {
        await banCommUser(this.banDialog.userId, {
          banType: this.banDialog.banType,
          reason: this.banDialog.reason,
          endTime: this.banDialog.endTime ? this.banDialog.endTime + 'Z' : null
        })
        this.banDialog.visible = false
        this.$modal.msgSuccess('操作成功')
        this.loadBans()
      } finally {
        this.submitting = false
      }
    },
    handleUnban(row) {
      this.$modal.confirm('确认解除用户「' + row.userId + '」的' + (row.banType === 'BAN' ? '封禁' : '禁言') + '？').then(async() => {
        await unbanCommUser(row.userId)
        this.$modal.msgSuccess('操作成功')
        this.loadBans()
      })
    },
    // ---------------- 话题 ----------------
    async loadTopics() {
      this.loading = true
      try {
        const params = Object.assign({}, this.topicQuery)
        if (!params.keyword) delete params.keyword
        if (!params.status) delete params.status
        const response = await listCommTopics(params)
        const data = response.data || {}
        this.topics = data.items || []
        this.topicTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleTopicSearch() {
      this.topicQuery.page = 0
      this.loadTopics()
    },
    handleTopicPage(page) {
      this.topicQuery.page = page - 1
      this.loadTopics()
    },
    handleTopicSize(size) {
      this.topicQuery.size = size
      this.topicQuery.page = 0
      this.loadTopics()
    },
    openTopic(row) {
      this.topicDialog = row
        ? {
          visible: true, topicId: row.topicId, name: row.name,
          description: row.description, icon: row.icon, top: row.top, status: row.status
        }
        : { visible: true, topicId: '', name: '', description: '', icon: '', top: false, status: 'NORMAL' }
    },
    async submitTopic() {
      if (!this.topicDialog.name) {
        this.$modal.msgError('请填写话题名称')
        return
      }
      this.submitting = true
      try {
        const payload = {
          name: this.topicDialog.name,
          description: this.topicDialog.description,
          icon: this.topicDialog.icon,
          top: this.topicDialog.top,
          status: this.topicDialog.status
        }
        if (this.topicDialog.topicId) {
          await updateCommTopic(this.topicDialog.topicId, payload)
        } else {
          await createCommTopic(payload)
        }
        this.topicDialog.visible = false
        this.$modal.msgSuccess('保存成功')
        this.loadTopics()
      } finally {
        this.submitting = false
      }
    },
    handleTopicTop(row) {
      this.$modal.confirm('确认' + (row.top ? '取消置顶' : '置顶') + '话题「' + row.name + '」？').then(async() => {
        await topCommTopic(row.topicId, !row.top)
        this.$modal.msgSuccess('操作成功')
        this.loadTopics()
      })
    },
    handleTopicBan(row) {
      this.$modal.confirm('确认封禁话题「' + row.name + '」？封禁后禁止新帖，存量帖子可查看。').then(async() => {
        await banCommTopic(row.topicId)
        this.$modal.msgSuccess('操作成功')
        this.loadTopics()
      })
    },
    // ---------------- 敏感词 ----------------
    async loadWords() {
      this.loading = true
      try {
        const params = Object.assign({}, this.wordQuery)
        if (!params.keyword) delete params.keyword
        if (!params.level) delete params.level
        if (!params.status) delete params.status
        const response = await listCommSensitiveWords(params)
        const data = response.data || {}
        this.words = data.items || []
        this.wordTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleWordSearch() {
      this.wordQuery.page = 0
      this.loadWords()
    },
    handleWordPage(page) {
      this.wordQuery.page = page - 1
      this.loadWords()
    },
    handleWordSize(size) {
      this.wordQuery.size = size
      this.wordQuery.page = 0
      this.loadWords()
    },
    openWord(row) {
      this.wordDialog = row
        ? {
          visible: true, originWord: row.word, word: row.word, category: row.category,
          level: row.level, status: row.status
        }
        : { visible: true, originWord: '', word: '', category: 'DEFAULT', level: 'MANUAL', status: 'ENABLED' }
    },
    async submitWord() {
      if (!this.wordDialog.word) {
        this.$modal.msgError('请填写敏感词')
        return
      }
      this.submitting = true
      try {
        const payload = {
          word: this.wordDialog.word,
          category: this.wordDialog.category,
          level: this.wordDialog.level,
          status: this.wordDialog.status
        }
        if (this.wordDialog.originWord) {
          await updateCommSensitiveWord(this.wordDialog.originWord, payload)
        } else {
          await createCommSensitiveWord(payload)
        }
        this.wordDialog.visible = false
        this.$modal.msgSuccess('保存成功')
        this.loadWords()
      } finally {
        this.submitting = false
      }
    },
    handleWordDelete(row) {
      this.$modal.confirm('确认删除敏感词「' + row.word + '」？').then(async() => {
        await deleteCommSensitiveWord(row.word)
        this.$modal.msgSuccess('操作成功')
        this.loadWords()
      })
    },
    // ---------------- 群组管理 ----------------
    async loadGroups() {
      this.loading = true
      try {
        const params = Object.assign({}, this.groupQuery)
        if (!params.type) delete params.type
        if (!params.status) delete params.status
        if (!params.keyword) delete params.keyword
        const response = await listCommGroups(params)
        const data = response.data || {}
        this.groups = data.items || []
        this.groupTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleGroupSearch() {
      this.groupQuery.page = 0
      this.loadGroups()
    },
    handleGroupPage(page) {
      this.groupQuery.page = page - 1
      this.loadGroups()
    },
    handleGroupSize(size) {
      this.groupQuery.size = size
      this.groupQuery.page = 0
      this.loadGroups()
    },
    openGroup(row) {
      this.ownerOptions = []
      this.groupDialog = row
        ? {
          visible: true, groupId: row.groupId, name: row.name, groupType: row.groupType,
          vehicleSeriesId: row.vehicleSeriesId, description: row.description, avatar: row.avatar,
          joinMode: row.joinMode, memberLimit: row.memberLimit, ownerId: row.ownerId
        }
        : {
          visible: true, groupId: '', name: '', groupType: 'CAR_FRIEND', vehicleSeriesId: '',
          description: '', avatar: '', joinMode: 'FREE', memberLimit: 500, ownerId: ''
        }
    },
    handleGroupAvatarChange(urls) {
      this.groupDialog.avatar = (urls && urls[0]) || ''
    },
    async submitGroup() {
      if (!this.groupDialog.name) {
        this.$modal.msgError('请填写群组名称')
        return
      }
      if (this.groupDialog.groupType === 'CAR_FRIEND' && !this.groupDialog.vehicleSeriesId) {
        this.$modal.msgError('车友群必须绑定车系')
        return
      }
      this.submitting = true
      try {
        const payload = {
          name: this.groupDialog.name,
          groupType: this.groupDialog.groupType,
          vehicleSeriesId: this.groupDialog.groupType === 'CAR_FRIEND'
            ? this.groupDialog.vehicleSeriesId : null,
          description: this.groupDialog.description,
          avatar: this.groupDialog.avatar,
          joinMode: this.groupDialog.joinMode,
          memberLimit: this.groupDialog.memberLimit
        }
        if (this.groupDialog.groupId) {
          await updateCommGroup(this.groupDialog.groupId, payload)
        } else {
          payload.ownerId = this.groupDialog.ownerId || null
          await createCommGroup(payload)
        }
        this.groupDialog.visible = false
        this.$modal.msgSuccess('保存成功')
        this.loadGroups()
      } finally {
        this.submitting = false
      }
    },
    handleGroupBan(row) {
      this.$modal.confirm('确认封禁群组「' + row.name + '」？封禁后禁止新成员加入与群内新增内容。').then(async() => {
        await banCommGroup(row.groupId)
        this.$modal.msgSuccess('操作成功')
        this.loadGroups()
      })
    },
    handleGroupUnban(row) {
      this.$modal.confirm('确认解封群组「' + row.name + '」？').then(async() => {
        await unbanCommGroup(row.groupId)
        this.$modal.msgSuccess('操作成功')
        this.loadGroups()
      })
    },
    handleGroupDisband(row) {
      this.$modal.confirm('确认强制解散群组「' + row.name + '」？将解除全部成员关系且不可恢复。').then(async() => {
        await disbandCommGroup(row.groupId)
        this.$modal.msgSuccess('操作成功')
        this.loadGroups()
      })
    },
    openGroupPosts(row) {
      this.groupPostsDialog = {
        visible: true, groupId: row.groupId, status: '', items: [], total: 0, page: 0, size: 10
      }
      this.loadGroupPosts()
    },
    async loadGroupPosts() {
      if (!this.groupPostsDialog.groupId) return
      this.loading = true
      try {
        const params = { page: this.groupPostsDialog.page, size: this.groupPostsDialog.size }
        if (this.groupPostsDialog.status) params.status = this.groupPostsDialog.status
        const response = await listCommGroupPosts(this.groupPostsDialog.groupId, params)
        const data = response.data || {}
        this.groupPostsDialog.items = data.items || []
        this.groupPostsDialog.total = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleGroupPostsPage(page) {
      this.groupPostsDialog.page = page - 1
      this.loadGroupPosts()
    },
    handleGroupPostOffline(row) {
      this.$modal.confirm('确认下架帖子「' + row.postId + '」？').then(async() => {
        await offlineCommPost(row.postId)
        this.$modal.msgSuccess('操作成功')
        this.loadGroupPosts()
      })
    },
    handleGroupPostRestore(row) {
      this.$modal.confirm('确认恢复帖子「' + row.postId + '」？').then(async() => {
        await restoreCommPost(row.postId)
        this.$modal.msgSuccess('操作成功')
        this.loadGroupPosts()
      })
    },
    // ---------------- 看板 ----------------
    async loadDashboard() {
      this.loading = true
      try {
        const response = await getCommDashboard(this.dashboardQuery)
        const data = response.data || {}
        this.dashboard = Object.assign({
          periodStart: null, periodEnd: null, postCount: 0, activeUserCount: 0,
          likeCount: 0, commentCount: 0, favoriteCount: 0, shareCount: 0,
          reportCount: 0, approvedCount: 0, rejectedCount: 0, approvalRate: 0, trend: []
        }, data)
      } finally {
        this.loading = false
      }
    },
    // ---------------- 展示辅助 ----------------
    formatTime(value) {
      if (!value) return '-'
      const date = new Date(value)
      if (isNaN(date.getTime())) return value
      const pad = number => (number < 10 ? '0' + number : '' + number)
      return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
        ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
    },
    isPostLocationEmpty(location) {
      return isLocationEmpty(location)
    },
    postLocationLabel(location) {
      return formatPostLocationLabel(location)
    },
    postLocationDetailText(location) {
      return formatPostLocationDetailText(location)
    },
    postStatusLabel(status) {
      const labels = {
        DRAFT: '草稿', PENDING_REVIEW: '待审核', PUBLISHED: '已发布',
        REJECTED: '审核拒绝', DELETED: '已删除', OFFLINE: '已下架'
      }
      return labels[status] || status
    },
    postStatusTag(status) {
      const tags = {
        PENDING_REVIEW: 'warning', PUBLISHED: 'success', REJECTED: 'danger',
        DELETED: 'info', OFFLINE: 'info', DRAFT: 'info'
      }
      return tags[status] || 'info'
    },
    commentStatusLabel(status) {
      const labels = { PENDING: '待审', VISIBLE: '展示中', HIDDEN: '已隐藏', DELETED: '已删除' }
      return labels[status] || status
    },
    commentStatusTag(status) {
      const tags = { PENDING: 'warning', VISIBLE: 'success', HIDDEN: 'info', DELETED: 'danger' }
      return tags[status] || 'info'
    },
    groupTypeLabel(type) {
      const labels = { CAR_FRIEND: '车友群', INTEREST: '兴趣圈' }
      return labels[type] || type
    },
    groupJoinModeLabel(mode) {
      const labels = { FREE: '自由加入', REVIEW: '需审核', INVITE: '邀请制', PRIVATE: '私密' }
      return labels[mode] || mode
    },
    groupStatusLabel(status) {
      const labels = { NORMAL: '正常', BANNED: '已封禁', DISBANDED: '已解散' }
      return labels[status] || status
    },
    groupStatusTag(status) {
      const tags = { NORMAL: 'success', BANNED: 'danger', DISBANDED: 'info' }
      return tags[status] || 'info'
    },
    // 群主展示：昵称（userId）；CIAM 不可用或旧数据缺昵称时回退 userId
    ownerText(row) {
      if (!row || !row.ownerId) return '-'
      return row.ownerName ? row.ownerName + '（' + row.ownerId + '）' : row.ownerId
    }
  }
}
</script>

<style scoped>
.comm-page .el-tabs__content {
  padding-top: 8px;
}
.content-cell {
  color: #303133;
  font-size: 13px;
}
.gap-left {
  margin-left: 6px;
}
.danger-text {
  color: #f56c6c;
}
.pager {
  margin-top: 12px;
  text-align: right;
}
.detail-images {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.detail-thumb {
  width: 96px;
  height: 96px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}
.link-text {
  color: #409eff;
  cursor: pointer;
}
.link-text:hover {
  text-decoration: underline;
}
.detail-body {
  min-height: 60px;
}
.detail-body p {
  margin: 0 0 8px;
  line-height: 20px;
  word-break: break-all;
}
.detail-empty-text {
  color: #909399;
  font-size: 13px;
}
.activity-body {
  max-height: 280px;
  overflow-y: auto;
  padding: 8px 12px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background: #fafafa;
  font-size: 13px;
  line-height: 20px;
}
.activity-body >>> img {
  max-width: 100%;
}
.metric-row {
  margin-bottom: 12px;
}
.metric {
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 12px;
  text-align: center;
  background: #fafafa;
}
.metric-value {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
}
.metric-label {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}
.form-hint {
  margin-top: 4px;
  color: #e6a23c;
  font-size: 12px;
}
</style>
