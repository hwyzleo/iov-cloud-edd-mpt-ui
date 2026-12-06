<template>
  <div class="app-container comm-page">
    <el-tabs v-model="activeTab" @tab-click="handleTabClick">
      <!-- ================= 帖子审核 ================= -->
      <el-tab-pane label="帖子审核" name="postReview">
        <el-form :inline="true" size="small">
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
        <el-table v-loading="loading" :data="posts" border size="small" @selection-change="handlePostSelection">
          <el-table-column type="selection" width="46" />
          <el-table-column prop="postId" label="帖子标识" width="180" show-overflow-tooltip />
          <el-table-column prop="userId" label="作者" width="120" show-overflow-tooltip />
          <el-table-column label="正文" min-width="260">
            <template slot-scope="scope">
              <span class="content-cell">{{ scope.row.content || '（仅图片/转发）' }}</span>
              <el-tag v-if="scope.row.sensitiveHit" type="warning" size="mini" class="gap-left">命中敏感词</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="图片" width="80">
            <template slot-scope="scope">{{ (scope.row.images || []).length }}</template>
          </el-table-column>
          <el-table-column label="状态" width="110">
            <template slot-scope="scope">
              <el-tag :type="postStatusTag(scope.row.status)" size="mini">{{ postStatusLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="互动" width="150">
            <template slot-scope="scope">
              <span class="stat-cell">赞 {{ scope.row.stat.likeCount }} / 评 {{ scope.row.stat.commentCount }}</span>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="170">
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template slot-scope="scope">
              <el-button type="text" size="mini" @click="openPostDetail(scope.row.postId)">详情</el-button>
              <el-button v-if="scope.row.status === 'PENDING_REVIEW'" v-hasPermi="['mkt:comm:review']" type="text" size="mini" @click="openReview('single', scope.row, true)">通过</el-button>
              <el-button v-if="scope.row.status === 'PENDING_REVIEW'" v-hasPermi="['mkt:comm:review']" type="text" size="mini" class="danger-text" @click="openReview('single', scope.row, false)">拒绝</el-button>
              <el-button v-if="scope.row.status === 'PUBLISHED'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handlePostOffline(scope.row)">下架</el-button>
              <el-button v-if="scope.row.status === 'OFFLINE'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handlePostRestore(scope.row)">恢复</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next" :total="postTotal" :page-size="postQuery.size" :current-page="postQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handlePostPage" @size-change="handlePostSize" />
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
          <el-form-item label="关键词">
            <el-input v-model="commentQuery.keyword" placeholder="评论关键词" clearable style="width: 180px" @keyup.enter.native="handleCommentSearch" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleCommentSearch">搜索</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">评论默认后审：命中转人工敏感词的评论进入待审队列</el-tag>
          </el-form-item>
        </el-form>
        <el-table v-loading="loading" :data="comments" border size="small">
          <el-table-column prop="commentId" label="评论标识" width="180" show-overflow-tooltip />
          <el-table-column prop="postId" label="帖子标识" width="180" show-overflow-tooltip />
          <el-table-column prop="userId" label="评论人" width="120" />
          <el-table-column prop="content" label="内容" min-width="240" show-overflow-tooltip />
          <el-table-column label="楼中楼" width="110">
            <template slot-scope="scope">{{ scope.row.rootId === '0' ? '一级' : '回复' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template slot-scope="scope">
              <el-tag :type="commentStatusTag(scope.row.status)" size="mini">{{ commentStatusLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="170">
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="230" fixed="right">
            <template slot-scope="scope">
              <el-button v-if="scope.row.status === 'PENDING'" v-hasPermi="['mkt:comm:review']" type="text" size="mini" @click="handleCommentReview(scope.row, true)">通过</el-button>
              <el-button v-if="scope.row.status === 'PENDING'" v-hasPermi="['mkt:comm:review']" type="text" size="mini" class="danger-text" @click="handleCommentReview(scope.row, false)">拒绝</el-button>
              <el-button v-if="scope.row.status === 'VISIBLE'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handleCommentOffline(scope.row)">下架</el-button>
              <el-button v-if="scope.row.status === 'HIDDEN'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handleCommentRestore(scope.row)">恢复</el-button>
              <el-button v-if="scope.row.status !== 'DELETED'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" class="danger-text" @click="handleCommentForceDelete(scope.row)">强制删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next" :total="commentTotal" :page-size="commentQuery.size" :current-page="commentQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleCommentPage" @size-change="handleCommentSize" />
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
        <el-table v-loading="loading" :data="reports" border size="small">
          <el-table-column prop="reportId" label="举报标识" width="180" show-overflow-tooltip />
          <el-table-column prop="userId" label="举报人" width="120" />
          <el-table-column label="目标" width="180">
            <template slot-scope="scope">{{ scope.row.targetType === 'POST' ? '帖子' : '评论' }} {{ scope.row.targetId }}</template>
          </el-table-column>
          <el-table-column prop="reason" label="举报原因" min-width="200" show-overflow-tooltip />
          <el-table-column label="状态" width="100">
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'PENDING' ? 'warning' : 'success'" size="mini">{{ scope.row.status === 'PENDING' ? '待处理' : '已处理' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="处理结果" width="140">
            <template slot-scope="scope">
              <span v-if="scope.row.handleResult">{{ scope.row.handleResult === 'OFFLINE' ? '已下架内容' : '忽略' }}</span>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="170">
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template slot-scope="scope">
              <el-button v-if="scope.row.status === 'PENDING'" v-hasPermi="['mkt:comm:report']" type="text" size="mini" @click="openReportHandle(scope.row)">处理</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next" :total="reportTotal" :page-size="reportQuery.size" :current-page="reportQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleReportPage" @size-change="handleReportSize" />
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
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleContentSearch">搜索</el-button>
          </el-form-item>
        </el-form>
        <el-table v-loading="loading" :data="contentPosts" border size="small">
          <el-table-column prop="postId" label="帖子标识" width="180" show-overflow-tooltip />
          <el-table-column prop="userId" label="作者" width="120" />
          <el-table-column prop="content" label="正文" min-width="240" show-overflow-tooltip />
          <el-table-column label="状态" width="110">
            <template slot-scope="scope">
              <el-tag :type="postStatusTag(scope.row.status)" size="mini">{{ postStatusLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="170">
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="200" fixed="right">
            <template slot-scope="scope">
              <el-button v-if="scope.row.status === 'PUBLISHED'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handlePostOffline(scope.row)">下架</el-button>
              <el-button v-if="scope.row.status === 'OFFLINE'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" @click="handlePostRestore(scope.row)">恢复</el-button>
              <el-button v-if="scope.row.status !== 'DELETED'" v-hasPermi="['mkt:comm:manage']" type="text" size="mini" class="danger-text" @click="handlePostForceDelete(scope.row)">强制删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next" :total="contentTotal" :page-size="contentQuery.size" :current-page="contentQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleContentPage" @size-change="handleContentSize" />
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
        <el-table v-loading="loading" :data="bans" border size="small">
          <el-table-column prop="userId" label="用户" width="140" />
          <el-table-column label="类型" width="100">
            <template slot-scope="scope">
              <el-tag :type="scope.row.banType === 'BAN' ? 'danger' : 'warning'" size="mini">{{ scope.row.banType === 'BAN' ? '封禁' : '禁言' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="reason" label="原因" min-width="180" show-overflow-tooltip />
          <el-table-column label="生效时间" width="170">
            <template slot-scope="scope">{{ formatTime(scope.row.startTime) }}</template>
          </el-table-column>
          <el-table-column label="失效时间" width="170">
            <template slot-scope="scope">{{ scope.row.endTime ? formatTime(scope.row.endTime) : '长期' }}</template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ACTIVE' ? 'danger' : 'info'" size="mini">{{ scope.row.status === 'ACTIVE' ? '生效中' : '已解除' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right">
            <template slot-scope="scope">
              <el-button v-if="scope.row.status === 'ACTIVE'" v-hasPermi="['mkt:comm:user']" type="text" size="mini" @click="handleUnban(scope.row)">解除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next" :total="banTotal" :page-size="banQuery.size" :current-page="banQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleBanPage" @size-change="handleBanSize" />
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
            <el-button v-hasPermi="['mkt:comm:topic']" type="primary" size="mini" icon="el-icon-plus" @click="openTopic()">新增话题</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">封禁话题禁止新帖，存量帖子可查看</el-tag>
          </el-form-item>
        </el-form>
        <el-table v-loading="loading" :data="topics" border size="small">
          <el-table-column prop="name" label="话题" min-width="160" />
          <el-table-column prop="description" label="简介" min-width="200" show-overflow-tooltip />
          <el-table-column prop="postCount" label="帖子数" width="100" />
          <el-table-column label="置顶" width="90">
            <template slot-scope="scope">
              <el-tag v-if="scope.row.top" type="success" size="mini">置顶</el-tag>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'NORMAL' ? 'success' : 'danger'" size="mini">{{ scope.row.status === 'NORMAL' ? '正常' : '封禁' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="170">
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:comm:topic']" type="text" size="mini" @click="openTopic(scope.row)">编辑</el-button>
              <el-button v-hasPermi="['mkt:comm:topic']" type="text" size="mini" @click="handleTopicTop(scope.row)">{{ scope.row.top ? '取消置顶' : '置顶' }}</el-button>
              <el-button v-if="scope.row.status === 'NORMAL'" v-hasPermi="['mkt:comm:topic']" type="text" size="mini" class="danger-text" @click="handleTopicBan(scope.row)">封禁</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next" :total="topicTotal" :page-size="topicQuery.size" :current-page="topicQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleTopicPage" @size-change="handleTopicSize" />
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
            <el-button v-hasPermi="['mkt:comm:sensitive']" type="primary" size="mini" icon="el-icon-plus" @click="openWord()">新增敏感词</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">词库变更即时生效（服务端刷新过滤快照）</el-tag>
          </el-form-item>
        </el-form>
        <el-table v-loading="loading" :data="words" border size="small">
          <el-table-column prop="word" label="敏感词" min-width="160" />
          <el-table-column prop="category" label="分类" width="140" />
          <el-table-column label="等级" width="130">
            <template slot-scope="scope">
              <el-tag :type="scope.row.level === 'BLOCK' ? 'danger' : 'warning'" size="mini">{{ scope.row.level === 'BLOCK' ? '命中即拦截' : '命中转人工' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="状态" width="100">
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ENABLED' ? 'success' : 'info'" size="mini">{{ scope.row.status === 'ENABLED' ? '生效' : '停用' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="更新时间" width="170">
            <template slot-scope="scope">{{ formatTime(scope.row.updatedAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="140" fixed="right">
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:comm:sensitive']" type="text" size="mini" @click="openWord(scope.row)">编辑</el-button>
              <el-button v-hasPermi="['mkt:comm:sensitive']" type="text" size="mini" class="danger-text" @click="handleWordDelete(scope.row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination class="pager" background layout="total, sizes, prev, pager, next" :total="wordTotal" :page-size="wordQuery.size" :current-page="wordQuery.page + 1" :page-sizes="[10, 20, 50]" @current-change="handleWordPage" @size-change="handleWordSize" />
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
        <el-table v-loading="loading" :data="dashboard.trend" border size="small">
          <el-table-column prop="period" label="周期" width="160" />
          <el-table-column prop="postCount" label="发帖量" />
          <el-table-column prop="likeCount" label="点赞量" />
          <el-table-column prop="commentCount" label="评论量" />
          <el-table-column prop="reportCount" label="举报量" />
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <!-- 帖子详情 -->
    <el-dialog title="帖子详情" :visible.sync="postDetail.visible" width="720px">
      <div v-if="postDetail.post">
        <p><strong>帖子标识：</strong>{{ postDetail.post.postId }}</p>
        <p><strong>作者：</strong>{{ postDetail.post.userId }}</p>
        <p><strong>状态：</strong>{{ postStatusLabel(postDetail.post.status) }}
          <el-tag v-if="postDetail.post.sensitiveHit" type="warning" size="mini" class="gap-left">命中敏感词</el-tag>
        </p>
        <p><strong>正文：</strong>{{ postDetail.post.content || '（仅图片/转发）' }}</p>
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
        <el-table :data="postDetail.comments.items" border size="small">
          <el-table-column prop="userId" label="用户" width="120" />
          <el-table-column prop="content" label="内容" min-width="240" show-overflow-tooltip />
          <el-table-column prop="replyCount" label="回复数" width="90" />
          <el-table-column label="创建时间" width="170">
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
        </el-table>
      </div>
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
  </div>
</template>

<script>
import {
  listCommPostReviews, getCommPost, reviewCommPost, batchReviewCommPosts,
  offlineCommPost, restoreCommPost, forceDeleteCommPost,
  listCommCommentReviews, reviewCommComment, offlineCommComment, restoreCommComment,
  forceDeleteCommComment,
  listCommReports, handleCommReport,
  listCommBans, banCommUser, unbanCommUser,
  listCommTopics, createCommTopic, updateCommTopic, topCommTopic, banCommTopic,
  listCommSensitiveWords, createCommSensitiveWord, updateCommSensitiveWord, deleteCommSensitiveWord,
  getCommDashboard
} from '@/api/comm'

export default {
  name: 'CommManage',
  data() {
    return {
      activeTab: 'postReview',
      loading: false,
      submitting: false,
      postDateRange: null,
      postQuery: { status: 'PENDING_REVIEW', keyword: '', page: 0, size: 10 },
      posts: [],
      postTotal: 0,
      selectedPosts: [],
      commentQuery: { status: 'PENDING', keyword: '', page: 0, size: 10 },
      comments: [],
      commentTotal: 0,
      contentQuery: { status: 'PUBLISHED', keyword: '', page: 0, size: 10 },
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
      dashboardQuery: { granularity: 'DAY', days: 30 },
      dashboard: {
        periodStart: null, periodEnd: null, postCount: 0, activeUserCount: 0,
        likeCount: 0, commentCount: 0, favoriteCount: 0, shareCount: 0,
        reportCount: 0, approvedCount: 0, rejectedCount: 0, approvalRate: 0, trend: []
      },
      postDetail: { visible: false, post: null, comments: { items: [], total: 0 }},
      reviewDialog: { visible: false, mode: 'single', postId: '', approved: true, reason: '' },
      reportDialog: { visible: false, reportId: '', handleResult: 'OFFLINE', handleRemark: '' },
      banDialog: { visible: false, userId: '', originUserId: '', banType: 'MUTE', reason: '', endTime: null },
      topicDialog: { visible: false, topicId: '', name: '', description: '', icon: '', top: false, status: 'NORMAL' },
      wordDialog: { visible: false, originWord: '', word: '', category: 'DEFAULT', level: 'MANUAL', status: 'ENABLED' }
    }
  },
  created() {
    this.loadPosts()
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
.stat-cell {
  color: #909399;
  font-size: 12px;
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
