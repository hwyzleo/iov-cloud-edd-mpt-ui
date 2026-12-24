<template>
  <div>
    <el-form v-show="showSearch" ref="queryForm" :model="queryParams" size="small" :inline="true">
      <el-form-item label="车型" prop="modelCode">
        <el-select v-model="queryParams.modelCode" placeholder="请选择车型" clearable filterable style="width: 200px" @change="handleQueryModelChange">
          <el-option v-for="item in modelOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
        </el-select>
      </el-form-item>
      <el-form-item label="版本" prop="variantCode">
        <el-select v-model="queryParams.variantCode" :placeholder="queryParams.modelCode ? '请选择版本（可不选）' : '请先选择车型'" clearable filterable :disabled="!queryParams.modelCode" style="width: 200px">
          <el-option v-for="item in queryVariantOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
        </el-select>
      </el-form-item>
      <el-form-item label="车身颜色" prop="bodyColorOptionCode">
        <el-select v-model="queryParams.bodyColorOptionCode" placeholder="请选择车身颜色（可不选）" clearable filterable style="width: 220px">
          <el-option v-for="item in colorOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
        </el-select>
      </el-form-item>
      <el-form-item label="生命周期" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择生命周期" clearable style="width: 140px">
          <el-option label="草稿" value="DRAFT" />
          <el-option label="已激活" value="ACTIVE" />
          <el-option label="已停用" value="INACTIVE" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button v-hasPermi="['mdm:product:vehicleBody:model3d:add']" type="primary" plain icon="el-icon-plus" size="mini" @click="handleUpload">上传 3D 车模</el-button>
      </el-col>
      <right-toolbar :show-search.sync="showSearch" @queryTable="getList" :columns="columns" />
    </el-row>

    <el-table v-loading="loading" :data="list">
      <el-table-column label="ID" prop="id" width="70" align="center" v-if="columns[0].visible" />
      <el-table-column label="车型" prop="modelCode" min-width="180" show-overflow-tooltip v-if="columns[1].visible" >
        <template slot-scope="scope">{{ getModelLabel(scope.row.modelCode) }}</template>
      </el-table-column>
      <el-table-column label="版本" prop="variantCode" min-width="150" show-overflow-tooltip v-if="columns[2].visible" >
        <template slot-scope="scope">{{ getVariantLabel(scope.row.variantCode) }}</template>
      </el-table-column>
      <el-table-column label="车身颜色" prop="bodyColorOptionCode" min-width="190" show-overflow-tooltip v-if="columns[3].visible" >
        <template slot-scope="scope">{{ getColorLabel(scope.row.bodyColorOptionCode) }}</template>
      </el-table-column>
      <el-table-column label="GLB" min-width="120" align="center" v-if="columns[4].visible" >
        <template slot-scope="scope">
          <el-tag :type="getUploadTagType(scope.row.glbUploadStatus)">{{ getUploadLabel(scope.row.glbUploadStatus) }}</el-tag>
          <div v-if="scope.row.glbSizeBytes" class="file-meta">{{ formatBytes(scope.row.glbSizeBytes) }}</div>
        </template>
      </el-table-column>
      <el-table-column label="USDZ" min-width="120" align="center" v-if="columns[5].visible" >
        <template slot-scope="scope">
          <template v-if="scope.row.usdzUploadStatus || scope.row.usdzObjectId">
            <el-tag :type="getUploadTagType(scope.row.usdzUploadStatus)">{{ getUploadLabel(scope.row.usdzUploadStatus) }}</el-tag>
            <div v-if="scope.row.usdzSizeBytes" class="file-meta">{{ formatBytes(scope.row.usdzSizeBytes) }}</div>
          </template>
          <span v-else>未上传</span>
        </template>
      </el-table-column>
      <el-table-column label="生命周期" prop="status" width="100" align="center" v-if="columns[6].visible" >
        <template slot-scope="scope">
          <el-tag :type="getStatusTagType(scope.row.status)">{{ getStatusLabel(scope.row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="版本号" prop="version" width="70" align="center" v-if="columns[7].visible" />
      <el-table-column label="当前 GLB 对象" prop="glbObjectId" min-width="150" show-overflow-tooltip v-if="columns[8].visible" />
      <el-table-column label="当前 USDZ 对象" prop="usdzObjectId" min-width="150" show-overflow-tooltip v-if="columns[9].visible" >
        <template slot-scope="scope">{{ scope.row.usdzObjectId || '—' }}</template>
      </el-table-column>
      <el-table-column label="说明" prop="description" min-width="150" show-overflow-tooltip v-if="columns[10].visible" />
      <el-table-column label="修改时间" align="center" width="140" v-if="columns[11].visible" >
        <template slot-scope="scope"><span>{{ parseTime(scope.row.modifyTime, "{y}-{m}-{d} {h}:{i}") }}</span></template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="400" fixed="right" class-name="small-padding fixed-width">
        <template slot-scope="scope">
          <el-button v-hasPermi="['mdm:product:vehicleBody:model3d:query']" size="mini" type="text" icon="el-icon-view" @click="handlePreview(scope.row)">预览</el-button>
          <el-button v-hasPermi="['mdm:product:vehicleBody:model3d:query']" size="mini" type="text" icon="el-icon-time" @click="handleHistory(scope.row)">历史</el-button>
          <el-button v-hasPermi="['mdm:product:vehicleBody:model3d:edit']" size="mini" type="text" icon="el-icon-edit" @click="handleEdit(scope.row)">编辑</el-button>
          <el-button v-if="scope.row.glbObjectId" v-hasPermi="['mdm:product:vehicleBody:model3d:edit']" size="mini" type="text" icon="el-icon-refresh" @click="handleReplace(scope.row)">替换</el-button>
          <el-button v-if="scope.row.status !== 'ACTIVE'" v-hasPermi="['mdm:product:vehicleBody:model3d:edit']" size="mini" type="text" icon="el-icon-open" @click="handleActivate(scope.row)">激活</el-button>
          <el-button v-if="scope.row.status === 'ACTIVE'" v-hasPermi="['mdm:product:vehicleBody:model3d:edit']" size="mini" type="text" icon="el-icon-turn-off" @click="handleDeactivate(scope.row)">停用</el-button>
          <el-button v-if="scope.row.status === 'DRAFT'" v-hasPermi="['mdm:product:vehicleBody:model3d:remove']" size="mini" type="text" icon="el-icon-delete" @click="handleDelete(scope.row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination v-show="total > 0" :total="total" :page.sync="queryParams.page" :limit.sync="queryParams.size" @pagination="getList" />

    <!-- 上传 3D 车模对话框 -->
    <el-dialog title="上传 3D 车模" :visible.sync="uploadOpen" width="580px" append-to-body>
      <el-alert type="info" :closable="false" show-icon title="GLB 必传，USDZ 可选（手动上传，系统不做自动转码）；文件经预签名地址直传 EDD-OSS 私有资源包。" />
      <el-form ref="uploadForm" :model="uploadForm" :rules="uploadRules" label-width="110px" style="margin-top: 12px">
        <el-form-item label="车型" prop="modelCode">
          <el-select v-model="uploadForm.modelCode" placeholder="请选择车型" clearable filterable style="width: 100%" @change="handleUploadModelChange">
            <el-option v-for="item in modelOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="版本" prop="variantCode">
          <el-select v-model="uploadForm.variantCode" :placeholder="uploadForm.modelCode ? '可选；车型通用 3D 模型留空' : '请先选择车型'" clearable filterable :disabled="!uploadForm.modelCode" style="width: 100%">
            <el-option v-for="item in uploadVariantOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="车身颜色" prop="bodyColorOptionCode">
          <el-select v-model="uploadForm.bodyColorOptionCode" placeholder="可选；颜色无关 3D 模型留空" clearable filterable style="width: 100%">
            <el-option v-for="item in colorOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="GLB 文件" prop="glbFile">
          <el-upload
            ref="uploadGlb"
            :auto-upload="false"
            :limit="1"
            accept=".glb,model/gltf-binary"
            :on-change="handleUploadGlbChange"
            :on-remove="handleUploadGlbRemove"
            :file-list="uploadGlbFileList"
          >
            <el-button size="small" type="primary" icon="el-icon-folder-opened">选择 GLB 文件</el-button>
            <div slot="tip" class="el-upload__tip">必传；glTF 2.0 二进制（.glb / model/gltf-binary），默认上限 128 MiB（以服务端配置为准）</div>
          </el-upload>
        </el-form-item>
        <el-form-item label="USDZ 文件" prop="usdzFile">
          <el-upload
            ref="uploadUsdz"
            :auto-upload="false"
            :limit="1"
            accept=".usdz,model/vnd.usdz+zip"
            :on-change="handleUploadUsdzChange"
            :on-remove="handleUploadUsdzRemove"
            :file-list="uploadUsdzFileList"
          >
            <el-button size="small" type="primary" icon="el-icon-folder-opened">选择 USDZ 文件（可选）</el-button>
            <div slot="tip" class="el-upload__tip">可选；iOS AR Quick Look 用（.usdz / model/vnd.usdz+zip），不做 GLB→USDZ 自动转码</div>
          </el-upload>
        </el-form-item>
        <el-form-item label="资源说明" prop="description">
          <el-input v-model="uploadForm.description" type="textarea" :rows="2" maxlength="512" show-word-limit />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="uploading" @click="submitUpload">{{ uploading ? uploadingText : '上传并确认' }}</el-button>
        <el-button :disabled="uploading" @click="uploadOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 编辑 3D 车模元数据对话框 -->
    <el-dialog title="编辑 3D 车模" :visible.sync="editOpen" width="560px" append-to-body>
      <el-form ref="editForm" :model="editForm" :rules="editRules" label-width="110px">
        <el-form-item label="车型" prop="modelCode">
          <el-select v-model="editForm.modelCode" placeholder="请选择车型" clearable filterable style="width: 100%" @change="handleEditModelChange">
            <el-option v-for="item in modelOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="版本" prop="variantCode">
          <el-select v-model="editForm.variantCode" :placeholder="editForm.modelCode ? '可选；车型通用留空' : '请先选择车型'" clearable filterable :disabled="!editForm.modelCode" style="width: 100%">
            <el-option v-for="item in editVariantOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="车身颜色" prop="bodyColorOptionCode">
          <el-select v-model="editForm.bodyColorOptionCode" placeholder="可选；颜色无关留空" clearable filterable style="width: 100%">
            <el-option v-for="item in colorOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="资源说明" prop="description">
          <el-input v-model="editForm.description" type="textarea" :rows="2" maxlength="512" show-word-limit />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="editing" @click="submitEdit">保 存</el-button>
        <el-button @click="editOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 替换 3D 文件对话框 -->
    <el-dialog title="替换 3D 文件" :visible.sync="replaceOpen" width="540px" append-to-body>
      <el-alert type="info" :closable="false" show-icon title="GLB 或 USDZ 单独替换；替换完成前旧文件保持可用，完成后切换到新对象并自增版本。" />
      <el-form ref="replaceForm" :model="replaceForm" :rules="replaceRules" label-width="100px" style="margin-top: 12px">
        <el-form-item label="替换文件类型" prop="fileType">
          <el-radio-group v-model="replaceForm.fileType" @change="handleReplaceFileTypeChange">
            <el-radio label="GLB" :disabled="!replaceRow.glbObjectId">GLB</el-radio>
            <el-radio label="USDZ">{{ replaceRow.usdzObjectId ? 'USDZ' : 'USDZ（新增）' }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="文件" prop="file">
          <el-upload
            ref="replaceFile"
            :auto-upload="false"
            :limit="1"
            :accept="replaceAccept"
            :on-change="handleReplaceFileChange"
            :on-remove="handleReplaceFileRemove"
            :file-list="replaceFileList"
          >
            <el-button size="small" type="primary" icon="el-icon-folder-opened">选择文件</el-button>
            <div slot="tip" class="el-upload__tip">{{ replaceFileTip }}</div>
          </el-upload>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="replacing" @click="submitReplace">{{ replacing ? replacingText : '替换并确认' }}</el-button>
        <el-button :disabled="replacing" @click="replaceOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 预览对话框 -->
    <el-dialog title="3D 车模预览" :visible.sync="previewOpen" width="720px" append-to-body>
      <el-descriptions :column="2" border size="small">
        <el-descriptions-item label="资源ID">{{ preview.id }}</el-descriptions-item>
        <el-descriptions-item label="生命周期">{{ getStatusLabel(preview.status) }}</el-descriptions-item>
        <el-descriptions-item label="业务版本">{{ preview.version || '—' }}</el-descriptions-item>
        <el-descriptions-item label="可预览">{{ preview.previewable ? '是' : '否（尚未完成 GLB 上传确认）' }}</el-descriptions-item>
      </el-descriptions>
      <template v-if="preview.previewable">
        <el-divider content-position="left">GLB</el-divider>
        <el-descriptions v-if="preview.glb" :column="2" border size="small">
          <el-descriptions-item label="对象ID">{{ preview.glb.objectId || '—' }}</el-descriptions-item>
          <el-descriptions-item label="MIME">{{ preview.glb.contentType || '—' }}</el-descriptions-item>
          <el-descriptions-item label="大小">{{ formatBytes(preview.glb.sizeBytes) }}</el-descriptions-item>
          <el-descriptions-item label="地址有效期至">{{ parseTime(preview.glb.downloadExpiresAt, "{y}-{m}-{d} {h}:{i}:{s}") }}</el-descriptions-item>
          <el-descriptions-item label="SHA-256" :span="2">{{ preview.glb.sha256 || '—' }}</el-descriptions-item>
          <el-descriptions-item label="短期下载地址" :span="2">
            <el-link v-if="preview.glb.downloadUrl" type="primary" :href="preview.glb.downloadUrl" target="_blank" :underline="false">{{ preview.glb.downloadUrl }}</el-link>
            <span v-else>—</span>
          </el-descriptions-item>
        </el-descriptions>
        <el-divider content-position="left">USDZ</el-divider>
        <el-descriptions v-if="preview.usdz" :column="2" border size="small">
          <el-descriptions-item label="对象ID">{{ preview.usdz.objectId || '—' }}</el-descriptions-item>
          <el-descriptions-item label="MIME">{{ preview.usdz.contentType || '—' }}</el-descriptions-item>
          <el-descriptions-item label="大小">{{ formatBytes(preview.usdz.sizeBytes) }}</el-descriptions-item>
          <el-descriptions-item label="地址有效期至">{{ parseTime(preview.usdz.downloadExpiresAt, "{y}-{m}-{d} {h}:{i}:{s}") }}</el-descriptions-item>
          <el-descriptions-item label="SHA-256" :span="2">{{ preview.usdz.sha256 || '—' }}</el-descriptions-item>
          <el-descriptions-item label="短期下载地址" :span="2">
            <el-link v-if="preview.usdz.downloadUrl" type="primary" :href="preview.usdz.downloadUrl" target="_blank" :underline="false">{{ preview.usdz.downloadUrl }}</el-link>
            <span v-else>—</span>
          </el-descriptions-item>
        </el-descriptions>
        <div v-else class="file-meta" style="margin-top: 8px">未上传 USDZ（iOS AR Quick Look 可选）</div>
      </template>
      <div slot="footer" class="dialog-footer">
        <el-button @click="previewOpen = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 历史对话框 -->
    <el-dialog title="3D 车模历史" :visible.sync="historyOpen" width="1100px" append-to-body>
      <el-table v-loading="historyLoading" :data="historyList" max-height="420">
        <el-table-column label="操作类型" prop="operationType" width="110" align="center" />
        <el-table-column label="业务版本" prop="version" width="90" align="center" />
        <el-table-column label="生命周期" prop="status" width="100" align="center">
          <template slot-scope="scope">{{ getStatusLabel(scope.row.status) }}</template>
        </el-table-column>
        <el-table-column label="GLB 状态" prop="glbUploadStatus" width="100" align="center">
          <template slot-scope="scope">{{ getUploadLabel(scope.row.glbUploadStatus) }}</template>
        </el-table-column>
        <el-table-column label="USDZ 状态" prop="usdzUploadStatus" width="100" align="center">
          <template slot-scope="scope">{{ getUploadLabel(scope.row.usdzUploadStatus) }}</template>
        </el-table-column>
        <el-table-column label="GLB 对象" prop="glbObjectId" min-width="150" show-overflow-tooltip>
          <template slot-scope="scope">{{ scope.row.glbObjectId || scope.row.glbPendingObjectId || '—' }}</template>
        </el-table-column>
        <el-table-column label="USDZ 对象" prop="usdzObjectId" min-width="150" show-overflow-tooltip>
          <template slot-scope="scope">{{ scope.row.usdzObjectId || scope.row.usdzPendingObjectId || '—' }}</template>
        </el-table-column>
        <el-table-column label="说明" prop="description" min-width="140" show-overflow-tooltip />
        <el-table-column label="操作人" prop="operator" width="110" align="center" />
        <el-table-column label="快照时间" align="center" width="150">
          <template slot-scope="scope"><span>{{ parseTime(scope.row.snapshotTime, "{y}-{m}-{d} {h}:{i}:{s}") }}</span></template>
        </el-table-column>
      </el-table>
      <div slot="footer" class="dialog-footer">
        <el-button @click="historyOpen = false">关 闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  listVehicleBodyModel3ds,
  createVehicleBodyModel3dUpload,
  completeVehicleBodyModel3dUpload,
  beginVehicleBodyModel3dReplacement,
  completeVehicleBodyModel3dReplacement,
  updateVehicleBodyModel3d,
  delVehicleBodyModel3d,
  activateVehicleBodyModel3d,
  deactivateVehicleBodyModel3d,
  listVehicleBodyModel3dHistory,
  getVehicleBodyModel3dPreview,
  putModel3dFileToCos
} from '@/api/mdm/vehicleBody'
import {
  acceptOfFileType,
  buildModel3dCreatePayload,
  buildModel3dFileDeclaration,
  buildModel3dReplacePayload,
  contentTypeOfFileType,
  ensureModel3dFile,
  fileTypeOfName,
  MODEL3D_DEFAULT_MAX_SIZE_BYTES,
  sha256HexOfFile
} from '@/utils/edd/vehicleBodyModel3d'

const STATUS_MAP = { 'DRAFT': '草稿', 'ACTIVE': '已激活', 'INACTIVE': '已停用' }
const STATUS_TAG_MAP = { 'DRAFT': 'warning', 'ACTIVE': 'success', 'INACTIVE': 'info' }
const UPLOAD_MAP = { 'PENDING': '待上传', 'UPLOADED': '已确认', 'FAILED': '失败' }
const UPLOAD_TAG_MAP = { 'PENDING': 'warning', 'UPLOADED': 'success', 'FAILED': 'danger' }

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "ID" },
  { key: 1, label: "车型" },
  { key: 2, label: "版本" },
  { key: 3, label: "车身颜色" },
  { key: 4, label: "GLB" },
  { key: 5, label: "USDZ" },
  { key: 6, label: "生命周期" },
  { key: 7, label: "版本号" },
  { key: 8, label: "当前 GLB 对象" },
  { key: 9, label: "当前 USDZ 对象" },
  { key: 10, label: "说明" },
  { key: 11, label: "修改时间" }
];

export default {
  name: 'VehicleBodyModel3dTab',
  props: {
    modelOptions: { type: Array, default: () => [] },
    variantOptions: { type: Array, default: () => [] },
    colorOptions: { type: Array, default: () => [] }
  },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("VehicleBodyModel3dTab", COLUMN_DEFS),
      showSearch: true,
      loading: true,
      list: [],
      total: 0,
      queryVariantOptions: [],
      queryParams: {
        page: 1,
        size: 10,
        modelCode: undefined,
        variantCode: undefined,
        bodyColorOptionCode: undefined,
        status: undefined
      },
      // 上传
      uploadOpen: false,
      uploading: false,
      uploadingText: '上传并确认',
      uploadVariantOptions: [],
      uploadGlbFileList: [],
      uploadUsdzFileList: [],
      uploadForm: {
        modelCode: undefined,
        variantCode: undefined,
        bodyColorOptionCode: undefined,
        description: undefined,
        glbFile: null,
        usdzFile: null
      },
      uploadRules: {
        modelCode: [{ required: true, message: '请选择车型', trigger: 'change' }],
        glbFile: [{ required: true, message: '请选择 GLB 文件', trigger: 'change' }]
      },
      // 编辑
      editOpen: false,
      editing: false,
      editId: undefined,
      editVariantOptions: [],
      editForm: {
        modelCode: undefined,
        variantCode: undefined,
        bodyColorOptionCode: undefined,
        description: undefined
      },
      editRules: {
        modelCode: [{ required: true, message: '请选择车型', trigger: 'change' }]
      },
      // 替换
      replaceOpen: false,
      replacing: false,
      replacingText: '替换并确认',
      replaceRow: {},
      replaceFileList: [],
      replaceForm: {
        fileType: 'GLB',
        file: null
      },
      replaceRules: {
        fileType: [{ required: true, message: '请选择替换文件类型', trigger: 'change' }],
        file: [{ required: true, message: '请选择文件', trigger: 'change' }]
      },
      // 预览
      previewOpen: false,
      preview: {},
      // 历史
      historyOpen: false,
      historyLoading: false,
      historyList: []
    }
  },
  computed: {
    replaceAccept() {
      return acceptOfFileType(this.replaceForm.fileType)
    },
    replaceFileTip() {
      if (this.replaceForm.fileType === 'USDZ') {
        return 'USDZ（.usdz / model/vnd.usdz+zip），默认上限 128 MiB；可新增或替换现有 USDZ，不做自动转码'
      }
      return 'GLB（.glb / model/gltf-binary），默认上限 128 MiB；替换完成前旧 GLB 保持可用'
    }
  },
  created() {
    this.getList()
  },
  methods: {
    labelOf(item) {
      if (!item) {
        return ''
      }
      if (item.nameLocal && item.name) {
        return item.nameLocal + '(' + item.name + ')'
      }
      return item.nameLocal || item.name || item.code
    },
    codeOf(list, code) {
      const hit = (list || []).find(item => item.code === code)
      return hit ? this.labelOf(hit) : code
    },
    getModelLabel(code) {
      return code ? this.codeOf(this.modelOptions, code) : '—'
    },
    getVariantLabel(code) {
      return code ? this.codeOf(this.variantOptions, code) : '—'
    },
    getColorLabel(code) {
      return code ? this.codeOf(this.colorOptions, code) : '—'
    },
    variantsOfModel(list, modelCode) {
      if (!modelCode) {
        return []
      }
      return (list || []).filter(item => item.modelCode === modelCode)
    },
    handleQueryModelChange(modelCode) {
      const allowed = this.variantsOfModel(this.variantOptions, modelCode)
      if (modelCode && this.queryParams.variantCode &&
        !allowed.some(item => item.code === this.queryParams.variantCode)) {
        this.queryParams.variantCode = undefined
      }
      this.queryVariantOptions = allowed
    },
    handleUploadModelChange(modelCode) {
      const allowed = this.variantsOfModel(this.variantOptions, modelCode)
      if (modelCode && this.uploadForm.variantCode &&
        !allowed.some(item => item.code === this.uploadForm.variantCode)) {
        this.uploadForm.variantCode = undefined
      }
      this.uploadVariantOptions = allowed
    },
    handleEditModelChange(modelCode) {
      const allowed = this.variantsOfModel(this.variantOptions, modelCode)
      if (modelCode && this.editForm.variantCode &&
        !allowed.some(item => item.code === this.editForm.variantCode)) {
        this.editForm.variantCode = undefined
      }
      this.editVariantOptions = allowed
    },
    getStatusLabel(status) {
      return STATUS_MAP[status] || status || '—'
    },
    getStatusTagType(status) {
      return STATUS_TAG_MAP[status] || ''
    },
    getUploadLabel(uploadStatus) {
      return uploadStatus ? (UPLOAD_MAP[uploadStatus] || uploadStatus) : '—'
    },
    getUploadTagType(uploadStatus) {
      return UPLOAD_TAG_MAP[uploadStatus] || 'info'
    },
    formatBytes(size) {
      if (size === null || size === undefined || size === '') {
        return '—'
      }
      const bytes = Number(size)
      if (Number.isNaN(bytes)) {
        return String(size)
      }
      if (bytes >= 1024 * 1024) {
        return (bytes / (1024 * 1024)).toFixed(2) + ' MiB'
      }
      if (bytes >= 1024) {
        return (bytes / 1024).toFixed(2) + ' KiB'
      }
      return bytes + ' B'
    },
    // ==================== 列表 ====================
    getList() {
      this.loading = true
      listVehicleBodyModel3ds(this.queryParams).then(response => {
        this.list = (response.data && response.data.rows) || []
        this.total = (response.data && response.data.total) || 0
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    handleQuery() {
      this.queryParams.page = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.queryParams.variantCode = undefined
      this.queryVariantOptions = this.variantsOfModel(this.variantOptions, this.queryParams.modelCode)
      this.handleQuery()
    },
    // ==================== 文件校验与摘要 ====================
    checkFileSize(file, label) {
      if (file.size > MODEL3D_DEFAULT_MAX_SIZE_BYTES) {
        this.$modal.msgWarning(label + ' 大小超过前端提示阈值 128 MiB，最终以服务端配置为准')
      }
    },
    computeDeclaration(file, expectedType, label) {
      ensureModel3dFile(file, expectedType)
      this.checkFileSize(file, label)
      return sha256HexOfFile(file).then(sha256Hex =>
        buildModel3dFileDeclaration(file, expectedType, sha256Hex))
    },
    putFileToCos(ticket, file) {
      const headers = Object.assign({ 'Content-Type': contentTypeOfFileType(fileTypeOfName(file.name)) },
        ticket.headers || {})
      return putModel3dFileToCos(ticket.uploadUrl, file, headers)
    },
    // ==================== 上传 ====================
    handleUpload() {
      this.uploadForm = {
        modelCode: undefined,
        variantCode: undefined,
        bodyColorOptionCode: undefined,
        description: undefined,
        glbFile: null,
        usdzFile: null
      }
      this.uploadGlbFileList = []
      this.uploadUsdzFileList = []
      this.uploadVariantOptions = []
      this.uploadOpen = true
      this.$nextTick(() => {
        this.$refs['uploadForm'] && this.$refs['uploadForm'].resetFields()
      })
    },
    handleUploadGlbChange(file) {
      this.uploadForm.glbFile = file.raw
      this.uploadGlbFileList = [file]
    },
    handleUploadGlbRemove() {
      this.uploadForm.glbFile = null
      this.uploadGlbFileList = []
    },
    handleUploadUsdzChange(file) {
      this.uploadForm.usdzFile = file.raw
      this.uploadUsdzFileList = [file]
    },
    handleUploadUsdzRemove() {
      this.uploadForm.usdzFile = null
      this.uploadUsdzFileList = []
    },
    submitUpload() {
      this.$refs['uploadForm'].validate(valid => {
        if (!valid) {
          return
        }
        const glbFile = this.uploadForm.glbFile
        const usdzFile = this.uploadForm.usdzFile
        if (!glbFile) {
          this.$modal.msgWarning('请选择 GLB 文件')
          return
        }
        this.uploading = true
        this.uploadingText = '计算文件摘要…'
        let created = null
        let glbBuilt = null
        Promise.all([
          this.computeDeclaration(glbFile, 'GLB', 'GLB 文件'),
          usdzFile ? this.computeDeclaration(usdzFile, 'USDZ', 'USDZ 文件') : Promise.resolve(null)
        ]).then(([glb, usdz]) => {
          glbBuilt = glb
          this.uploadingText = '申请上传任务…'
          return createVehicleBodyModel3dUpload(buildModel3dCreatePayload(this.uploadForm, glb, usdz)).then(response => {
            created = response.data
            const model3dId = created.model3d.id
            this.uploadingText = '直传 GLB 到 EDD-OSS…'
            return this.putFileToCos(created.glb, glbFile).then(() => {
              if (usdz && created.usdz) {
                this.uploadingText = '直传 USDZ 到 EDD-OSS…'
                return this.putFileToCos(created.usdz, usdzFile)
              }
              return null
            }).then(() => {
              this.uploadingText = '确认上传结果…'
              return completeVehicleBodyModel3dUpload(model3dId)
            })
          })
        }).then(() => {
          this.uploading = false
          this.uploadingText = '上传并确认'
          this.uploadOpen = false
          this.$modal.msgSuccess('3D 车模上传完成')
          this.getList()
        }).catch(error => {
          this.uploading = false
          this.uploadingText = '上传并确认'
          const suffix = created ? '（草稿 ID ' + created.model3d.id + ' 已创建，可在列表继续确认或删除）' : ''
          this.$modal.msgError('上传失败：' + ((error && error.message) || '请检查 EDD-OSS 与网络配置') + suffix)
          if (created) {
            this.getList()
          }
        })
      })
    },
    // ==================== 编辑 ====================
    handleEdit(row) {
      this.editId = row.id
      this.editForm = {
        modelCode: row.modelCode,
        variantCode: row.variantCode || undefined,
        bodyColorOptionCode: row.bodyColorOptionCode || undefined,
        description: row.description || undefined
      }
      this.editVariantOptions = this.variantsOfModel(this.variantOptions, row.modelCode)
      this.editOpen = true
      this.$nextTick(() => {
        this.$refs['editForm'] && this.$refs['editForm'].clearValidate()
      })
    },
    submitEdit() {
      this.$refs['editForm'].validate(valid => {
        if (!valid) {
          return
        }
        this.editing = true
        updateVehicleBodyModel3d(this.editId, {
          modelCode: this.editForm.modelCode,
          variantCode: this.editForm.variantCode || undefined,
          bodyColorOptionCode: this.editForm.bodyColorOptionCode || undefined,
          description: this.editForm.description || undefined
        }).then(() => {
          this.editing = false
          this.editOpen = false
          this.$modal.msgSuccess('保存成功')
          this.getList()
        }).catch(() => {
          this.editing = false
        })
      })
    },
    // ==================== 替换 ====================
    handleReplace(row) {
      this.replaceRow = row
      this.replaceForm = { fileType: 'GLB', file: null }
      this.replaceFileList = []
      this.replaceOpen = true
      this.$nextTick(() => {
        this.$refs['replaceForm'] && this.$refs['replaceForm'].clearValidate()
        this.$refs['replaceFile'] && this.$refs['replaceFile'].clearFiles()
      })
    },
    handleReplaceFileTypeChange() {
      this.replaceForm.file = null
      this.replaceFileList = []
      this.$nextTick(() => {
        this.$refs['replaceFile'] && this.$refs['replaceFile'].clearFiles()
      })
    },
    handleReplaceFileChange(file) {
      this.replaceForm.file = file.raw
      this.replaceFileList = [file]
    },
    handleReplaceFileRemove() {
      this.replaceForm.file = null
      this.replaceFileList = []
    },
    submitReplace() {
      this.$refs['replaceForm'].validate(valid => {
        if (!valid) {
          return
        }
        const fileType = this.replaceForm.fileType
        const file = this.replaceForm.file
        if (!file) {
          this.$modal.msgWarning('请选择文件')
          return
        }
        const model3dId = this.replaceRow.id
        this.replacing = true
        this.replacingText = '计算文件摘要…'
        this.computeDeclaration(file, fileType, fileType + ' 文件').then(built => {
          this.replacingText = '申请替换任务…'
          return beginVehicleBodyModel3dReplacement(model3dId,
            buildModel3dReplacePayload(fileType, built)).then(response => {
            const data = response.data || {}
            const ticket = fileType === 'GLB' ? data.glb : data.usdz
            if (!ticket || !ticket.uploadUrl) {
              throw new Error('未返回上传票据，请检查服务端状态')
            }
            this.replacingText = '直传文件到 EDD-OSS…'
            return this.putFileToCos(ticket, file)
          }).then(() => {
            this.replacingText = '确认替换结果…'
            return completeVehicleBodyModel3dReplacement(model3dId, fileType)
          })
        }).then(() => {
          this.replacing = false
          this.replacingText = '替换并确认'
          this.replaceOpen = false
          this.$modal.msgSuccess('替换完成')
          this.getList()
        }).catch(error => {
          this.replacing = false
          this.replacingText = '替换并确认'
          this.$modal.msgError('替换失败：' + ((error && error.message) || '请检查 EDD-OSS 与网络配置'))
        })
      })
    },
    // ==================== 预览 / 历史 / 启停 / 删除 ====================
    handlePreview(row) {
      getVehicleBodyModel3dPreview(row.id).then(response => {
        this.preview = response.data || {}
        this.previewOpen = true
      })
    },
    handleHistory(row) {
      this.historyOpen = true
      this.historyLoading = true
      this.historyList = []
      listVehicleBodyModel3dHistory(row.id).then(response => {
        this.historyList = response.data || []
        this.historyLoading = false
      }).catch(() => {
        this.historyLoading = false
      })
    },
    handleActivate(row) {
      this.$modal.confirm('是否确认激活 3D 车模 #' + row.id + '？激活后 Service 查询可解析到该模型。').then(() => {
        return activateVehicleBodyModel3d(row.id)
      }).then(() => {
        this.getList()
        this.$modal.msgSuccess('已激活')
      }).catch(() => {})
    },
    handleDeactivate(row) {
      this.$modal.confirm('是否确认停用 3D 车模 #' + row.id + '？停用后 Service 查询不再返回该模型。').then(() => {
        return deactivateVehicleBodyModel3d(row.id)
      }).then(() => {
        this.getList()
        this.$modal.msgSuccess('已停用')
      }).catch(() => {})
    },
    handleDelete(row) {
      this.$modal.confirm('是否确认删除草稿 3D 车模 #' + row.id + '？EDD-OSS 对象不会被删除，历史快照保留。').then(() => {
        return delVehicleBodyModel3d(row.id)
      }).then(() => {
        this.getList()
        this.$modal.msgSuccess('删除成功')
      }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.file-meta {
  color: #909399;
  font-size: 12px;
  line-height: 18px;
}
</style>
