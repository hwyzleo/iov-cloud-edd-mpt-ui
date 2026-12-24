<template>
  <div class="app-container">
    <!-- 查询条件 -->
    <el-form v-show="showSearch" ref="queryForm" :model="queryParams" size="small" :inline="true">
      <el-form-item label="调用方服务" prop="serviceName">
        <el-input
          v-model="queryParams.serviceName"
          placeholder="精确匹配，如 otd-vso"
          clearable
          style="width: 190px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="默认待上传+已上传" clearable style="width: 180px">
          <el-option
            v-for="item in statusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="视频类型" prop="contentType">
        <el-select v-model="queryParams.contentType" placeholder="声明/实际 MIME" clearable style="width: 180px">
          <el-option
            v-for="item in contentTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="原始文件名" prop="originalFilename">
        <el-input
          v-model="queryParams.originalFilename"
          placeholder="前缀匹配"
          clearable
          style="width: 180px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="对象键" prop="objectKey">
        <el-input
          v-model="queryParams.objectKey"
          placeholder="精确匹配"
          clearable
          style="width: 220px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="上传时间">
        <el-date-picker
          v-model="dateRange"
          style="width: 240px"
          value-format="timestamp"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
          v-hasPermi="['oss:video:upload']"
          type="primary"
          plain
          icon="el-icon-upload2"
          size="mini"
          @click="handleUploadOpen"
        >上传视频</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-refresh"
          size="mini"
          :loading="loading"
          @click="getList"
        >刷新</el-button>
      </el-col>
      <right-toolbar :show-search.sync="showSearch" @queryTable="getList" :columns="columns" />
    </el-row>

    <el-alert
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 12px"
      title="默认展示「待上传 + 已上传」记录，显式筛选「已删除」可查询历史；视频列表与图片列表相互独立。仅已上传对象可播放预览，公开播放地址可直接用于流式播放（公有读）。"
    />

    <el-table v-loading="loading" :data="videoList">
      <el-table-column label="调用方服务" prop="serviceName" min-width="120" v-if="columns[0].visible" >
        <template slot-scope="scope">{{ serviceNameLabel(scope.row.serviceName) }}</template>
      </el-table-column>
      <el-table-column label="状态" width="120" v-if="columns[1].visible" align="center" >
        <template slot-scope="scope">
          <el-tag :type="videoStatusTagType(scope.row.status)" size="mini">{{ videoStatusLabel(scope.row.status) }}</el-tag>
          <el-tag v-if="isPendingExpired(scope.row)" type="danger" size="mini" style="margin-left: 4px">已过期</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="视频类型" width="150" v-if="columns[2].visible" align="center" >
        <template slot-scope="scope">
          {{ videoContentTypeLabel(scope.row.actualContentType || scope.row.declaredContentType) }}
        </template>
      </el-table-column>
      <el-table-column label="原始文件名" min-width="180" v-if="columns[3].visible" >
        <template slot-scope="scope">
          <div class="cell-with-copy">
            <span class="cell-ellipsis" :title="scope.row.originalFilename || '-'">{{ scope.row.originalFilename || '-' }}</span>
            <el-button
              v-if="scope.row.originalFilename"
              class="cell-copy"
              type="text"
              size="mini"
              icon="el-icon-document-copy"
              title="复制"
              @click.stop="copyText(scope.row.originalFilename)"
            />
          </div>
        </template>
      </el-table-column>
      <el-table-column label="视频大小" width="130" v-if="columns[4].visible" >
        <template slot-scope="scope">{{ formatFileSize(scope.row.actualSize || scope.row.declaredSize) }}</template>
      </el-table-column>
      <el-table-column label="封面" width="90" align="center" v-if="columns[5].visible" >
        <template slot-scope="scope">
          <el-image
            v-if="scope.row.coverAccessUrl"
            :src="scope.row.coverAccessUrl"
            :preview-src-list="[scope.row.coverAccessUrl]"
            fit="cover"
            style="width: 48px; height: 32px; border-radius: 3px;"
          >
            <div slot="error" class="cover-slot"><i class="el-icon-picture-outline" /></div>
          </el-image>
          <span v-else-if="scope.row.coverObjectKey" class="cover-placeholder">待核验</span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="上传时间" width="160" v-if="columns[6].visible" align="center" >
        <template slot-scope="scope">{{ parseTime(scope.row.uploadTime) || '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="210" class-name="small-padding fixed-width" fixed="right" align="center" >
        <template slot-scope="scope">
          <el-button
            v-hasPermi="['oss:video:query']"
            size="mini"
            type="text"
            icon="el-icon-view"
            @click="handleDetail(scope.row)"
          >详情</el-button>
          <el-button
            v-hasPermi="['oss:video:preview']"
            size="mini"
            type="text"
            icon="el-icon-video-play"
            :disabled="scope.row.status !== 'UPLOADED'"
            @click="handlePreview(scope.row)"
          >预览</el-button>
          <el-button
            v-hasPermi="['oss:video:remove']"
            size="mini"
            type="text"
            icon="el-icon-delete"
            :disabled="scope.row.status === 'DELETED'"
            @click="handleDelete(scope.row)"
          >删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />

    <!-- 上传视频（含可选封面） -->
    <el-dialog title="上传视频" :visible.sync="uploadOpen" width="680px" append-to-body :close-on-click-modal="false">
      <el-form label-width="90px">
        <el-form-item label="视频文件" required>
          <el-upload
            ref="videoFile"
            action="#"
            :auto-upload="false"
            :limit="1"
            :file-list="videoFileList"
            accept=".mp4,.webm"
            :on-change="handleVideoFileChange"
            :on-remove="handleVideoFileRemove"
            :on-exceed="handleFileExceed"
          >
            <el-button size="small" icon="el-icon-folder-opened">选择视频</el-button>
            <div slot="tip" class="upload-tip">仅支持单文件 MP4 / WebM，最大 500 MiB；浏览器将直传 COS，不携带后台凭证或 Cookie。</div>
          </el-upload>
        </el-form-item>
        <el-form-item label="封面（可选）">
          <el-upload
            ref="coverFile"
            action="#"
            :auto-upload="false"
            :limit="1"
            :file-list="coverFileList"
            accept=".jpg,.jpeg,.png,.webp"
            :on-change="handleCoverFileChange"
            :on-remove="handleCoverFileRemove"
            :on-exceed="handleFileExceed"
          >
            <el-button size="small" icon="el-icon-folder-opened">选择封面</el-button>
            <div slot="tip" class="upload-tip">封面仅支持 JPEG / PNG / WebP，最大 10 MiB；允许不选，本期不自动截帧。</div>
          </el-upload>
        </el-form-item>
      </el-form>
      <el-alert
        v-if="uploadTask && !uploadResult"
        type="warning"
        :closable="false"
        show-icon
        style="margin-bottom: 12px"
        :title="'上次上传未完成（objectId: ' + uploadTask.objectId + '），可直接重试；请勿修改已选文件，否则将重新申请上传凭证。'"
      />
      <el-descriptions v-if="uploadResult" :column="1" border size="small">
        <el-descriptions-item label="对象标识">{{ uploadResult.objectId }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="videoStatusTagType(uploadResult.status)" size="mini">{{ videoStatusLabel(uploadResult.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="播放地址">
          <template v-if="uploadResult.accessUrl">
            <el-link :href="uploadResult.accessUrl" type="primary" target="_blank" rel="noopener noreferrer">{{ uploadResult.accessUrl }}</el-link>
            <el-button size="mini" type="text" icon="el-icon-document-copy" @click="copyText(uploadResult.accessUrl)">复制</el-button>
          </template>
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="封面地址">
          <template v-if="uploadResult.coverAccessUrl">
            <el-link :href="uploadResult.coverAccessUrl" type="primary" target="_blank" rel="noopener noreferrer">{{ uploadResult.coverAccessUrl }}</el-link>
            <el-button size="mini" type="text" icon="el-icon-document-copy" @click="copyText(uploadResult.coverAccessUrl)">复制</el-button>
          </template>
          <span v-else>-</span>
        </el-descriptions-item>
      </el-descriptions>
      <div slot="footer" class="dialog-footer">
        <el-button @click="uploadOpen = false">关 闭</el-button>
        <el-button
          type="primary"
          :loading="uploading"
          :disabled="!!uploadResult"
          @click="submitUpload"
        >{{ uploadTask && !uploadResult ? '重 试' : '上 传' }}</el-button>
      </div>
    </el-dialog>

    <!-- 视频对象详情 -->
    <el-dialog title="视频对象详情" :visible.sync="openDetail" width="900px" append-to-body>
      <div v-loading="loadingDetail" style="max-height: 62vh; overflow-y: auto;">
        <el-descriptions title="上传任务" :column="2" border size="small">
          <el-descriptions-item label="对象标识">{{ detail.objectId }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="videoStatusTagType(detail.status)" size="mini">{{ videoStatusLabel(detail.status) }}</el-tag>
            <el-tag v-if="isPendingExpired(detail)" type="danger" size="mini" style="margin-left: 4px">已过期</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="调用方服务">{{ serviceNameLabel(detail.serviceName) }}</el-descriptions-item>
          <el-descriptions-item label="原始文件名">{{ detail.originalFilename || '-' }}</el-descriptions-item>
        </el-descriptions>

        <div style="margin: 16px 0 8px; font-weight: bold;">存储信息</div>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="存储提供方">{{ storageProviderLabel(detail.provider) }}</el-descriptions-item>
          <el-descriptions-item label="地域">{{ detail.region || '-' }}</el-descriptions-item>
          <el-descriptions-item label="存储桶">{{ detail.bucketName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="访问权限">{{ accessPermissionLabel(detail.permission) }}</el-descriptions-item>
          <el-descriptions-item label="对象键" :span="2">{{ detail.objectKey || '-' }}</el-descriptions-item>
          <el-descriptions-item label="播放地址" :span="2">
            <template v-if="detail.accessUrl">
              <el-link :href="detail.accessUrl" type="primary" target="_blank" rel="noopener noreferrer">{{ detail.accessUrl }}</el-link>
              <el-button size="mini" type="text" icon="el-icon-document-copy" @click="copyText(detail.accessUrl)">复制</el-button>
            </template>
            <span v-else>-</span>
          </el-descriptions-item>
          <el-descriptions-item label="封面对象键" :span="2">{{ detail.coverObjectKey || '-' }}</el-descriptions-item>
          <el-descriptions-item label="封面地址" :span="2">
            <template v-if="detail.coverAccessUrl">
              <el-link :href="detail.coverAccessUrl" type="primary" target="_blank" rel="noopener noreferrer">{{ detail.coverAccessUrl }}</el-link>
              <el-button size="mini" type="text" icon="el-icon-document-copy" @click="copyText(detail.coverAccessUrl)">复制</el-button>
            </template>
            <span v-else>-</span>
          </el-descriptions-item>
        </el-descriptions>

        <div style="margin: 16px 0 8px; font-weight: bold;">声明与核验信息</div>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="声明类型">{{ videoContentTypeLabel(detail.declaredContentType) }}</el-descriptions-item>
          <el-descriptions-item label="声明大小">{{ formatFileSize(detail.declaredSize) }}</el-descriptions-item>
          <el-descriptions-item label="实际类型">{{ videoContentTypeLabel(detail.actualContentType) }}</el-descriptions-item>
          <el-descriptions-item label="实际大小">{{ formatFileSize(detail.actualSize) }}</el-descriptions-item>
          <el-descriptions-item label="ETag" :span="2">{{ detail.etag || '-' }}</el-descriptions-item>
          <el-descriptions-item label="封面类型">{{ detail.coverContentType || '-' }}</el-descriptions-item>
          <el-descriptions-item label="封面大小">{{ formatFileSize(detail.coverSize) }}</el-descriptions-item>
          <el-descriptions-item label="封面 ETag" :span="2">{{ detail.coverEtag || '-' }}</el-descriptions-item>
        </el-descriptions>

        <div style="margin: 16px 0 8px; font-weight: bold;">时间与审计</div>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="凭证过期时间">{{ parseTime(detail.expireTime) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="上传完成时间">{{ parseTime(detail.uploadTime) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="删除时间">{{ parseTime(detail.deleteTime) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="删除人">{{ detail.deleteBy || '-' }}</el-descriptions-item>
          <el-descriptions-item label="创建方">{{ detail.createBy || '-' }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ parseTime(detail.createTime) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="修改方">{{ detail.modifyBy || '-' }}</el-descriptions-item>
          <el-descriptions-item label="修改时间">{{ parseTime(detail.modifyTime) || '-' }}</el-descriptions-item>
        </el-descriptions>

        <div v-if="detail.coverAccessUrl" style="margin-top: 16px;">
          <div style="margin-bottom: 8px; font-weight: bold;">封面</div>
          <el-image
            :src="detail.coverAccessUrl"
            :preview-src-list="[detail.coverAccessUrl]"
            fit="contain"
            style="max-height: 180px;"
          />
        </div>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="openDetail = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 视频播放预览 -->
    <el-dialog title="视频播放预览" :visible.sync="openPreview" width="820px" append-to-body>
      <div v-loading="loadingPreview" style="text-align: center; min-height: 160px;">
        <video
          v-if="preview.playUrl"
          :src="preview.playUrl"
          :poster="preview.coverUrl || undefined"
          controls
          controlslist="nodownload"
          preload="metadata"
          style="width: 100%; max-height: 62vh; background: #000;"
        ></video>
        <el-empty v-else description="当前状态不可播放（仅已上传对象提供播放地址）" :image-size="80" />
      </div>
      <div v-if="preview.playUrl" style="margin-top: 8px; word-break: break-all;">
        <span class="upload-tip">播放地址：</span>{{ preview.playUrl }}
        <el-button size="mini" type="text" icon="el-icon-document-copy" @click="copyText(preview.playUrl)">复制</el-button>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="openPreview = false">关 闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  listVideoObject,
  getVideoObject,
  previewVideoObject,
  delVideoObject,
  generateVideoUpload,
  completeVideoUpload
} from '@/api/edd/oss/video'
import {
  VIDEO_STATUS_OPTIONS,
  VIDEO_CONTENT_TYPE_OPTIONS,
  videoStatusLabel,
  videoStatusTagType,
  videoContentTypeLabel,
  storageProviderLabel,
  accessPermissionLabel,
  formatFileSize
} from '@/views/edd/oss/oss-options'
import {
  UPLOAD_STAGE,
  validateVideoFile,
  validateCoverFile
} from '@/utils/edd/videoUpload'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "调用方服务" },
  { key: 1, label: "状态" },
  { key: 2, label: "视频类型" },
  { key: 3, label: "原始文件名" },
  { key: 4, label: "视频大小" },
  { key: 5, label: "封面" },
  { key: 6, label: "上传时间" }
];

export default {
  name: 'OssVideo',
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("OssVideo", COLUMN_DEFS),
      statusOptions: VIDEO_STATUS_OPTIONS,
      contentTypeOptions: VIDEO_CONTENT_TYPE_OPTIONS,
      loading: false,
      loadingDetail: false,
      loadingPreview: false,
      showSearch: true,
      total: 0,
      videoList: [],
      detail: {},
      preview: {},
      dateRange: [],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        serviceName: undefined,
        status: undefined,
        contentType: undefined,
        objectKey: undefined,
        originalFilename: undefined
      },
      // 上传
      uploadOpen: false,
      uploading: false,
      videoFile: null,
      videoFileList: [],
      coverFile: null,
      coverFileList: [],
      // 进行中的上传任务：失败后复用同一 objectId/预签名地址重试
      uploadTask: null,
      uploadResult: null,
      // 对话框
      openDetail: false,
      openPreview: false
    }
  },
  created() {
    this.getList()
  },
  methods: {
    videoStatusLabel,
    videoStatusTagType,
    videoContentTypeLabel,
    storageProviderLabel,
    accessPermissionLabel,
    formatFileSize,
    /** 查询视频对象列表 */
    getList() {
      this.loading = true
      listVideoObject(this.buildQueryParams()).then(response => {
        const data = response.data || {}
        this.videoList = Array.isArray(data.items) ? data.items : []
        this.total = data.total || 0
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    /** 组装查询参数：日期范围转换为 epoch 毫秒上下界 */
    buildQueryParams() {
      const params = Object.assign({}, this.queryParams)
      if (Array.isArray(this.dateRange) && this.dateRange.length === 2 && this.dateRange[0] && this.dateRange[1]) {
        params.uploadBeginTime = Number(this.dateRange[0])
        params.uploadEndTime = Number(this.dateRange[1]) + 24 * 60 * 60 * 1000 - 1
      }
      return params
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.dateRange = []
      this.resetForm('queryForm')
      this.handleQuery()
    },
    serviceNameLabel(serviceName) {
      return serviceName || '-'
    },
    /** 待上传任务是否已过期：视频不引入 EXPIRED 状态，仅由时间体现 */
    isPendingExpired(row) {
      if (!row || row.status !== 'PENDING' || !row.expireTime) return false
      return Number(row.expireTime) < Date.now()
    },
    /** 详情 */
    handleDetail(row) {
      this.openDetail = true
      this.loadingDetail = true
      this.detail = {}
      getVideoObject(row.objectId).then(response => {
        this.detail = response.data || {}
        this.loadingDetail = false
      }).catch(() => {
        this.loadingDetail = false
        this.openDetail = false
      })
    },
    /** 播放预览：仅 UPLOADED 返回播放地址 */
    handlePreview(row) {
      this.openPreview = true
      this.loadingPreview = true
      this.preview = {}
      previewVideoObject(row.objectId).then(response => {
        this.preview = response.data || {}
        this.loadingPreview = false
        if (!this.preview.playable) {
          this.$modal.msgWarning('当前状态不可播放（仅已上传对象提供播放地址）')
        }
      }).catch(() => {
        this.loadingPreview = false
        this.openPreview = false
      })
    },
    /** 打开上传对话框并重置状态 */
    handleUploadOpen() {
      this.videoFile = null
      this.videoFileList = []
      this.coverFile = null
      this.coverFileList = []
      this.uploadTask = null
      this.uploadResult = null
      this.uploadOpen = true
      this.$nextTick(() => {
        if (this.$refs.videoFile) this.$refs.videoFile.clearFiles()
        if (this.$refs.coverFile) this.$refs.coverFile.clearFiles()
      })
    },
    handleVideoFileChange(file, fileList) {
      const check = validateVideoFile(file.raw)
      if (!check.valid) {
        this.$modal.msgError(check.message)
        this.videoFile = null
        this.videoFileList = []
        this.$refs.videoFile.clearFiles()
        return
      }
      this.videoFile = file.raw
      this.videoFileList = fileList.slice(-1)
      // 更换文件必须重新申请上传凭证
      this.uploadTask = null
      this.uploadResult = null
    },
    handleVideoFileRemove() {
      this.videoFile = null
      this.videoFileList = []
      this.uploadTask = null
      this.uploadResult = null
    },
    handleCoverFileChange(file, fileList) {
      const check = validateCoverFile(file.raw)
      if (!check.valid) {
        this.$modal.msgError(check.message)
        this.coverFile = null
        this.coverFileList = []
        this.$refs.coverFile.clearFiles()
        return
      }
      this.coverFile = file.raw
      this.coverFileList = fileList.slice(-1)
      this.uploadTask = null
      this.uploadResult = null
    },
    handleCoverFileRemove() {
      this.coverFile = null
      this.coverFileList = []
      this.uploadTask = null
      this.uploadResult = null
    },
    handleFileExceed() {
      this.$modal.msgWarning('仅支持单个文件，请先移除已选文件')
    },
    /** 提交上传：申请凭证 → 视频直传 → 封面直传 → 完成确认；失败后复用同一 objectId 重试 */
    submitUpload() {
      if (this.uploading || this.uploadResult) return
      const videoCheck = validateVideoFile(this.videoFile)
      if (!videoCheck.valid) {
        this.$modal.msgError(videoCheck.message)
        return
      }
      let coverCheck = { valid: true, contentType: null }
      if (this.coverFile) {
        coverCheck = validateCoverFile(this.coverFile)
        if (!coverCheck.valid) {
          this.$modal.msgError(coverCheck.message)
          return
        }
      }
      const videoFile = this.videoFile
      const coverFile = this.coverFile
      const reusable = this.uploadTask &&
        this.uploadTask.videoFile === videoFile &&
        this.uploadTask.coverFile === coverFile
      this.uploading = true
      let stage = UPLOAD_STAGE.TICKET
      const prepare = reusable ? Promise.resolve(this.uploadTask) : generateVideoUpload({
        originalFilename: videoFile.name,
        contentType: videoCheck.contentType,
        size: videoFile.size,
        cover: coverFile
          ? {
              originalFilename: coverFile.name,
              contentType: coverCheck.contentType,
              size: coverFile.size
            }
          : undefined
      }).then(response => {
        const data = response.data || {}
        const task = {
          objectId: data.objectId,
          uploadUrl: data.uploadUrl,
          coverUploadUrl: data.cover ? data.cover.uploadUrl : null,
          videoContentType: videoCheck.contentType,
          coverContentType: coverCheck.contentType,
          videoUploaded: false,
          coverUploaded: false,
          videoFile: videoFile,
          coverFile: coverFile
        }
        this.uploadTask = task
        return task
      })
      prepare.then(task => {
        if (!task.videoUploaded) stage = UPLOAD_STAGE.VIDEO
        const videoPut = task.videoUploaded
          ? Promise.resolve()
          : this.putObjectToCos(task.uploadUrl, task.videoFile, task.videoContentType).then(() => {
            task.videoUploaded = true
          })
        return videoPut.then(() => {
          if (!task.coverFile || task.coverUploaded) return null
          stage = UPLOAD_STAGE.COVER
          return this.putObjectToCos(task.coverUploadUrl, task.coverFile, task.coverContentType).then(() => {
            task.coverUploaded = true
          })
        }).then(() => {
          stage = UPLOAD_STAGE.COMPLETE
          return completeVideoUpload(task.objectId)
        })
      }).then(response => {
        this.uploadResult = response.data || {}
        this.uploading = false
        this.uploadTask = null
        this.$modal.msgSuccess('视频上传成功')
        this.getList()
      }).catch(error => {
        // 申请、直传或完成确认失败：不伪造成功状态，保留任务与文件允许重试
        this.uploading = false
        this.notifyStageFailure(stage, error)
      })
    },
    /**
     * 分阶段提示失败原因：浏览器直传 COS 使用 fetch，不经平台 axios 拦截器，
     * 必须在此显式提示，否则用户只会看到无响应。
     */
    notifyStageFailure(stage, error) {
      console.error('[OSS] ' + stage + ' 失败', error)
      if (stage === UPLOAD_STAGE.VIDEO || stage === UPLOAD_STAGE.COVER) {
        const detail = error && error.message ? error.message : '未知错误'
        this.$modal.msgError(stage + '失败（' + detail + '）。请检查 Bucket CORS 是否允许当前站点 PUT 及 Content-Type 请求头，或凭证是否已过期、文件是否超限。')
        return
      }
      if (!(error && error.response)) {
        this.$modal.msgError(stage + '失败：' + (error && error.message ? error.message : '网络或未知错误'))
      }
    },
    /** 浏览器直传 COS：独立 fetch，仅携带签名的 Content-Type，不携带后台凭证或 Cookie */
    putObjectToCos(uploadUrl, file, contentType) {
      return fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: file,
        credentials: 'omit'
      }).then(response => {
        if (!response.ok) {
          throw new Error('COS 返回 HTTP ' + response.status)
        }
        return response
      })
    },
    /** 删除：UPLOADED 先删 COS 对象；PENDING 清理未完成确认的记录（BUGFIX-001 语义） */
    handleDelete(row) {
      const label = row.originalFilename || row.objectId
      const message = row.status === 'PENDING'
        ? '确认清理「' + label + '」？该记录尚未完成上传，将尝试删除 COS 对象并把记录置为已删除且不可恢复；之后可重新上传。'
        : '确认删除视频「' + label + '」？该操作将先删除 COS 视频对象与封面，再把记录置为已删除且不可恢复。'
      this.$modal.confirm(message)
        .then(() => delVideoObject(row.objectId))
        .then(() => {
          this.$modal.msgSuccess('删除成功')
          this.getList()
        })
        .catch(() => {})
    },
    /** 复制文本到剪贴板 */
    copyText(text) {
      if (!text) return
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          this.$modal.msgSuccess('复制成功')
        }).catch(() => {
          this.$modal.msgError('复制失败')
        })
      } else {
        const input = document.createElement('textarea')
        input.value = text
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
        this.$modal.msgSuccess('复制成功')
      }
    }
  }
}
</script>

<style scoped>
.upload-tip {
  color: #909399;
  font-size: 12px;
  line-height: 1.6;
  margin-top: 4px;
}

.cell-with-copy {
  display: flex;
  align-items: center;
  min-width: 0;
}

.cell-with-copy .cell-ellipsis {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.cell-with-copy .cell-copy {
  flex: none;
  margin-left: 2px;
  padding: 0;
  font-size: 14px;
}

.cover-slot {
  width: 48px;
  height: 32px;
  line-height: 32px;
  background: #f5f7fa;
  color: #c0c4cc;
}

.cover-placeholder {
  color: #909399;
  font-size: 12px;
}
</style>
