<template>
  <div class="app-container">
    <el-tabs v-model="activeTab" type="border-card">
      <!-- ==================== 车体图资源 ==================== -->
      <el-tab-pane label="车体图资源" name="asset">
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
            <el-select v-model="queryParams.bodyColorOptionCode" placeholder="请选择车身颜色" clearable filterable style="width: 200px">
              <el-option v-for="item in colorOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
            </el-select>
          </el-form-item>
          <el-form-item label="车体状态" prop="stateCode">
            <el-select v-model="queryParams.stateCode" placeholder="请选择车体状态" clearable filterable style="width: 180px">
              <el-option v-for="item in stateOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </el-form-item>
          <el-form-item label="资源形态" prop="assetRole">
            <el-select v-model="queryParams.assetRole" placeholder="请选择资源形态" clearable style="width: 160px">
              <el-option label="完整整图" value="FULL_IMAGE" />
              <el-option label="透明叠加层" value="OVERLAY" />
            </el-select>
          </el-form-item>
          <el-form-item label="适用选装" prop="optionCode">
            <el-select v-model="queryParams.optionCode" placeholder="请选择适用选装码" clearable filterable style="width: 220px">
              <el-option v-for="item in overlayCodeOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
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
            <el-button v-hasPermi="['mdm:product:vehicleBody:asset:add']" type="primary" plain icon="el-icon-plus" size="mini" @click="handleUpload">上传车体图</el-button>
          </el-col>
          <right-toolbar :show-search.sync="showSearch" @queryTable="getAssetList" :columns="columns" />
        </el-row>

        <el-table v-loading="assetLoading" :data="assetList">
          <el-table-column label="ID" prop="id" width="70" align="center" v-if="columns[0].visible" />
          <el-table-column label="车型" prop="modelCode" min-width="180" show-overflow-tooltip v-if="columns[1].visible" >
            <template slot-scope="scope">{{ getModelLabel(scope.row.modelCode) }}</template>
          </el-table-column>
          <el-table-column label="版本" prop="variantCode" min-width="160" show-overflow-tooltip v-if="columns[2].visible" >
            <template slot-scope="scope">{{ getVariantLabel(scope.row.variantCode) }}</template>
          </el-table-column>
          <el-table-column label="车身颜色" prop="bodyColorOptionCode" min-width="190" show-overflow-tooltip v-if="columns[3].visible" >
            <template slot-scope="scope">{{ getColorLabel(scope.row.bodyColorOptionCode) }}</template>
          </el-table-column>
          <el-table-column label="车体状态" prop="stateCode" width="180" show-overflow-tooltip v-if="columns[4].visible" align="center" />
          <el-table-column label="资源形态" prop="assetRole" width="110" align="center" v-if="columns[5].visible" >
            <template slot-scope="scope">{{ getRoleLabel(scope.row.assetRole) }}</template>
          </el-table-column>
          <el-table-column label="排序" prop="sortOrder" width="60" align="center" v-if="columns[6].visible" />
          <el-table-column label="适用选装" prop="appliesToOptionCodes" min-width="220" show-overflow-tooltip v-if="columns[7].visible" >
            <template slot-scope="scope">
              <template v-if="scope.row.appliesToOptionCodes && scope.row.appliesToOptionCodes.length">
                <el-tag v-for="code in scope.row.appliesToOptionCodes" :key="code" size="mini" style="margin-right: 4px">{{ getOptionCodeLabel(code) }}</el-tag>
              </template>
              <span v-else>—</span>
            </template>
          </el-table-column>
          <el-table-column label="上传状态" prop="uploadStatus" width="100" align="center" v-if="columns[8].visible" >
            <template slot-scope="scope">
              <el-tag :type="getUploadTagType(scope.row.uploadStatus)">{{ getUploadLabel(scope.row.uploadStatus) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="生命周期" prop="status" width="100" align="center" v-if="columns[9].visible" >
            <template slot-scope="scope">
              <el-tag :type="getStatusTagType(scope.row.status)">{{ getStatusLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="版本号" prop="version" width="70" align="center" v-if="columns[10].visible" />
          <el-table-column label="当前对象" prop="currentObjectId" min-width="150" show-overflow-tooltip v-if="columns[11].visible" />
          <el-table-column label="修改时间" align="center" width="140" v-if="columns[12].visible" >
            <template slot-scope="scope"><span>{{ parseTime(scope.row.modifyTime, "{y}-{m}-{d} {h}:{i}") }}</span></template>
          </el-table-column>
          <el-table-column label="操作" align="center" width="330" fixed="right" class-name="small-padding fixed-width">
            <template slot-scope="scope">
              <el-button v-hasPermi="['mdm:product:vehicleBody:asset:query']" size="mini" type="text" icon="el-icon-view" @click="handlePreview(scope.row)">预览</el-button>
              <el-button v-hasPermi="['mdm:product:vehicleBody:asset:query']" size="mini" type="text" icon="el-icon-time" @click="handleHistory(scope.row)">历史</el-button>
              <el-button v-if="scope.row.status !== 'DRAFT'" v-hasPermi="['mdm:product:vehicleBody:asset:edit']" size="mini" type="text" icon="el-icon-refresh" @click="handleReplace(scope.row)">替换</el-button>
              <el-button v-if="scope.row.status !== 'ACTIVE'" v-hasPermi="['mdm:product:vehicleBody:asset:edit']" size="mini" type="text" icon="el-icon-open" @click="handleActivate(scope.row)">激活</el-button>
              <el-button v-if="scope.row.status === 'ACTIVE'" v-hasPermi="['mdm:product:vehicleBody:asset:edit']" size="mini" type="text" icon="el-icon-turn-off" @click="handleDeactivate(scope.row)">停用</el-button>
              <el-button v-if="scope.row.status === 'DRAFT'" v-hasPermi="['mdm:product:vehicleBody:asset:remove']" size="mini" type="text" icon="el-icon-delete" @click="handleDelete(scope.row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>

        <pagination v-show="assetTotal>0" :total="assetTotal" :page.sync="queryParams.page" :limit.sync="queryParams.size" @pagination="getAssetList" />
      </el-tab-pane>

      <!-- ==================== 离线资源包 ==================== -->
      <el-tab-pane label="离线资源包" name="package">
        <el-form v-show="showSearch" ref="packageQueryForm" :model="packageQueryParams" size="small" :inline="true">
          <el-form-item label="车型" prop="modelCode">
            <el-select v-model="packageQueryParams.modelCode" placeholder="请选择车型" clearable filterable style="width: 200px">
              <el-option v-for="item in modelOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
            </el-select>
          </el-form-item>
          <el-form-item label="车身颜色" prop="bodyColorOptionCode">
            <el-select v-model="packageQueryParams.bodyColorOptionCode" placeholder="请选择车身颜色" clearable filterable style="width: 200px">
              <el-option v-for="item in colorOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
            </el-select>
          </el-form-item>
          <el-form-item label="包状态" prop="status">
            <el-select v-model="packageQueryParams.status" placeholder="请选择包状态" clearable style="width: 140px">
              <el-option label="生成中" value="GENERATING" />
              <el-option label="已就绪" value="READY" />
              <el-option label="失败" value="FAILED" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" icon="el-icon-search" size="mini" @click="handlePackageQuery">搜索</el-button>
            <el-button icon="el-icon-refresh" size="mini" @click="resetPackageQuery">重置</el-button>
          </el-form-item>
        </el-form>

        <el-row :gutter="10" class="mb8">
          <el-col :span="1.5">
            <el-button v-hasPermi="['mdm:product:vehicleBody:package:publish']" type="primary" plain icon="el-icon-upload" size="mini" @click="handlePublish">发布资源包</el-button>
          </el-col>
          <right-toolbar :show-search.sync="showSearch" @queryTable="getPackageList" :columns="columns2" />
        </el-row>

        <el-table v-loading="packageLoading" :data="packageList">
          <el-table-column label="资源包ID" prop="packageId" min-width="290" show-overflow-tooltip v-if="columns2[0].visible" />
          <el-table-column label="车型" prop="modelCode" min-width="180" show-overflow-tooltip v-if="columns2[1].visible" >
            <template slot-scope="scope">{{ getModelLabel(scope.row.modelCode) }}</template>
          </el-table-column>
          <el-table-column label="车身颜色" prop="bodyColorOptionCode" min-width="190" show-overflow-tooltip v-if="columns2[2].visible" >
            <template slot-scope="scope">{{ getColorLabel(scope.row.bodyColorOptionCode) }}</template>
          </el-table-column>
          <el-table-column label="版本" prop="packageVersion" width="70" align="center" v-if="columns2[3].visible" />
          <el-table-column label="状态" prop="status" width="100" align="center" v-if="columns2[4].visible" >
            <template slot-scope="scope">
              <el-tag :type="getPackageTagType(scope.row.status)">{{ getPackageLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="大小（字节）" prop="sizeBytes" width="120" align="center" v-if="columns2[5].visible" />
          <el-table-column label="SHA-256" prop="sha256" min-width="130" show-overflow-tooltip v-if="columns2[6].visible" />
          <el-table-column label="失败原因" prop="failureReason" min-width="140" show-overflow-tooltip v-if="columns2[7].visible" />
          <el-table-column label="发布时间" align="center" width="140" v-if="columns2[8].visible" >
            <template slot-scope="scope"><span>{{ parseTime(scope.row.publishedAt, "{y}-{m}-{d} {h}:{i}") }}</span></template>
          </el-table-column>
          <el-table-column label="操作" align="center" width="110" fixed="right" class-name="small-padding fixed-width">
            <template slot-scope="scope">
              <el-button v-hasPermi="['mdm:product:vehicleBody:package:query']" size="mini" type="text" icon="el-icon-view" @click="handlePackageDetail(scope.row)">详情</el-button>
            </template>
          </el-table-column>
        </el-table>

        <pagination v-show="packageTotal>0" :total="packageTotal" :page.sync="packageQueryParams.page" :limit.sync="packageQueryParams.size" @pagination="getPackageList" />
      </el-tab-pane>

      <!-- ==================== 3D 车模（MDM-DSN-CR-045） ==================== -->
      <el-tab-pane label="3D 车模" name="model3d">
        <vehicle-body-model3d-tab v-if="activeTab === 'model3d'" :model-options="modelOptions" :variant-options="variantOptions" :color-options="colorOptions" />
      </el-tab-pane>
    </el-tabs>

    <!-- 上传车体图对话框 -->
    <el-dialog title="上传车体图" :visible.sync="uploadOpen" width="560px" append-to-body>
      <el-form ref="uploadForm" :model="uploadForm" :rules="uploadRules" label-width="120px">
        <el-form-item label="车型" prop="modelCode">
          <el-select v-model="uploadForm.modelCode" placeholder="请选择车型" clearable filterable style="width: 100%" @change="handleUploadModelChange">
            <el-option v-for="item in modelOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="版本" prop="variantCode">
          <el-select v-model="uploadForm.variantCode" :placeholder="uploadForm.modelCode ? '可选；车型通用图留空' : '请先选择车型'" clearable filterable :disabled="!uploadForm.modelCode" style="width: 100%">
            <el-option v-for="item in uploadVariantOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="车身颜色" prop="bodyColorOptionCode">
          <el-select v-model="uploadForm.bodyColorOptionCode" placeholder="完整整图必填" clearable filterable style="width: 100%">
            <el-option v-for="item in colorOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="车体状态" prop="stateCode">
          <el-select v-model="uploadForm.stateCode" filterable style="width: 100%">
            <el-option v-for="item in stateOptions" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item label="资源形态" prop="assetRole">
          <el-radio-group v-model="uploadForm.assetRole" @change="handleUploadRoleChange">
            <el-radio label="FULL_IMAGE">完整整图</el-radio>
            <el-radio label="OVERLAY">透明叠加层</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="uploadForm.assetRole === 'OVERLAY'" label="叠加顺序" prop="sortOrder">
          <el-input-number v-model="uploadForm.sortOrder" :min="0" />
        </el-form-item>
        <el-form-item v-if="uploadForm.assetRole === 'OVERLAY'" label="适用外饰选装">
          <el-select v-model="uploadForm.overlayFamilyCodes" multiple collapse-tags placeholder="① 选选项族（仅用于筛选候选码，可不选）" style="width: 100%; margin-bottom: 6px" @change="handleOverlayFamilyChange">
            <el-option v-for="item in overlayFamilyOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
          <el-select v-model="uploadForm.appliesToOptionCodes" multiple filterable :multiple-limit="overlayMaxOptionCodes" placeholder="② 选适用选项码（多码为 AND，全部命中才叠加该层）" style="width: 100%">
            <el-option v-for="item in overlayCodeOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
          <div class="el-upload__tip">仅可选服务端白名单内的选项族（含外观可见的附件族，如备胎）；单层最多 {{ overlayMaxOptionCodes }} 个条件码；条件为空的层对该色所有配置生效</div>
        </el-form-item>
        <el-form-item label="图片文件" prop="file">
          <el-upload
            ref="uploadFile"
            :auto-upload="false"
            :limit="1"
            accept="image/jpeg,image/png,image/webp"
            :on-change="handleUploadFileChange"
            :on-remove="handleUploadFileRemove"
            :file-list="uploadFileList"
          >
            <el-button size="small" type="primary" icon="el-icon-folder-opened">选择文件</el-button>
            <div slot="tip" class="el-upload__tip">支持 JPEG / PNG / WebP，单图不超过 10 MiB；上传后浏览器直传 EDD-OSS</div>
          </el-upload>
        </el-form-item>
        <el-form-item label="声明宽高">
          <el-input-number v-model="uploadForm.width" :min="0" :controls="false" placeholder="宽" style="width: 110px" />
          <span style="margin: 0 8px">×</span>
          <el-input-number v-model="uploadForm.height" :min="0" :controls="false" placeholder="高" style="width: 110px" />
        </el-form-item>
        <el-form-item label="资源说明" prop="description">
          <el-input v-model="uploadForm.description" type="textarea" :rows="2" maxlength="512" show-word-limit />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="uploading" @click="submitUpload">上传并确认</el-button>
        <el-button @click="uploadOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 替换车体图对话框 -->
    <el-dialog title="替换车体图" :visible.sync="replaceOpen" width="520px" append-to-body>
      <el-alert type="info" :closable="false" show-icon title="替换完成前旧图片保持可用；完成后切换到新对象并自增版本，历史包不受影响。" />
      <el-form ref="replaceForm" :model="replaceForm" :rules="replaceRules" label-width="100px" style="margin-top: 12px">
        <el-form-item label="图片文件" prop="file">
          <el-upload
            ref="replaceFile"
            :auto-upload="false"
            :limit="1"
            accept="image/jpeg,image/png,image/webp"
            :on-change="handleReplaceFileChange"
            :on-remove="handleReplaceFileRemove"
            :file-list="replaceFileList"
          >
            <el-button size="small" type="primary" icon="el-icon-folder-opened">选择文件</el-button>
            <div slot="tip" class="el-upload__tip">替换不得变更资源维度；如需改维度请使用元数据修改</div>
          </el-upload>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="replacing" @click="submitReplace">替换并确认</el-button>
        <el-button @click="replaceOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 预览对话框 -->
    <el-dialog title="资源预览" :visible.sync="previewOpen" width="720px" append-to-body>
      <el-descriptions :column="2" border size="small">
        <el-descriptions-item label="资源ID">{{ preview.id }}</el-descriptions-item>
        <el-descriptions-item label="生命周期">{{ getStatusLabel(preview.status) }}</el-descriptions-item>
        <el-descriptions-item label="当前对象">{{ preview.currentObjectId || '—' }}</el-descriptions-item>
        <el-descriptions-item label="MIME">{{ preview.contentType || '—' }}</el-descriptions-item>
        <el-descriptions-item label="大小（字节）">{{ preview.sizeBytes || '—' }}</el-descriptions-item>
        <el-descriptions-item label="ETag">{{ preview.etag || '—' }}</el-descriptions-item>
        <el-descriptions-item label="声明宽高">{{ (preview.width || '—') + ' × ' + (preview.height || '—') }}</el-descriptions-item>
        <el-descriptions-item label="可预览">{{ preview.previewable ? '是' : '否（尚未完成上传确认）' }}</el-descriptions-item>
      </el-descriptions>
      <div v-if="preview.previewable" style="text-align: center; margin-top: 16px">
        <el-image style="max-width: 100%; max-height: 420px" :src="preview.accessUrl" :preview-src-list="[preview.accessUrl]" fit="contain" />
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="previewOpen = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 历史对话框 -->
    <el-dialog title="资源历史" :visible.sync="historyOpen" width="1000px" append-to-body>
      <el-table v-loading="historyLoading" :data="historyList" max-height="420">
        <el-table-column label="操作类型" prop="operationType" width="110" align="center" />
        <el-table-column label="业务版本" prop="version" width="90" align="center" />
        <el-table-column label="生命周期" prop="status" width="100" align="center">
          <template slot-scope="scope">{{ getStatusLabel(scope.row.status) }}</template>
        </el-table-column>
        <el-table-column label="上传状态" prop="uploadStatus" width="100" align="center">
          <template slot-scope="scope">{{ getUploadLabel(scope.row.uploadStatus) }}</template>
        </el-table-column>
        <el-table-column label="当前对象" prop="currentObjectId" min-width="150" show-overflow-tooltip />
        <el-table-column label="MIME" prop="currentContentType" width="110" align="center" />
        <el-table-column label="大小（字节）" prop="currentSizeBytes" width="110" align="center" />
        <el-table-column label="操作人" prop="operator" width="110" align="center" />
        <el-table-column label="快照时间" align="center" width="150">
          <template slot-scope="scope"><span>{{ parseTime(scope.row.snapshotTime, "{y}-{m}-{d} {h}:{i}:{s}") }}</span></template>
        </el-table-column>
      </el-table>
      <div slot="footer" class="dialog-footer">
        <el-button @click="historyOpen = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 发布资源包对话框 -->
    <el-dialog title="发布离线资源包" :visible.sync="publishOpen" width="520px" append-to-body>
      <el-alert type="info" :closable="false" show-icon title="发布将冻结当前 ACTIVE 资源快照并异步生成全量 ZIP；相同快照重复发布不会产生新版本。" />
      <el-form ref="publishForm" :model="publishForm" :rules="publishRules" label-width="100px" style="margin-top: 12px">
        <el-form-item label="车型" prop="modelCode">
          <el-select v-model="publishForm.modelCode" placeholder="请选择车型" clearable filterable style="width: 100%">
            <el-option v-for="item in modelOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="车身颜色" prop="bodyColorOptionCode">
          <el-select v-model="publishForm.bodyColorOptionCode" placeholder="请选择车身颜色" clearable filterable style="width: 100%">
            <el-option v-for="item in colorOptions" :key="item.code" :label="labelOf(item)" :value="item.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="请求幂等键" prop="requestId">
          <el-input v-model="publishForm.requestId" placeholder="同一作用域内唯一">
            <el-button slot="append" icon="el-icon-refresh" @click="regenerateRequestId">重新生成</el-button>
          </el-input>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="publishing" @click="submitPublish">发 布</el-button>
        <el-button @click="publishOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 资源包详情对话框 -->
    <el-dialog title="资源包详情" :visible.sync="packageDetailOpen" width="1000px" append-to-body>
      <el-descriptions :column="2" border size="small">
        <el-descriptions-item label="资源包ID" :span="2">{{ packageDetail.packageId }}</el-descriptions-item>
        <el-descriptions-item label="车型">{{ getModelLabel(packageDetail.modelCode) }}</el-descriptions-item>
        <el-descriptions-item label="车身颜色">{{ getColorLabel(packageDetail.bodyColorOptionCode) }}</el-descriptions-item>
        <el-descriptions-item label="版本">{{ packageDetail.packageVersion }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ getPackageLabel(packageDetail.status) }}</el-descriptions-item>
        <el-descriptions-item label="大小（字节）">{{ packageDetail.sizeBytes || '—' }}</el-descriptions-item>
        <el-descriptions-item label="发布时间">{{ parseTime(packageDetail.publishedAt, "{y}-{m}-{d} {h}:{i}") }}</el-descriptions-item>
        <el-descriptions-item label="整包 SHA-256" :span="2">{{ packageDetail.sha256 || '—' }}</el-descriptions-item>
        <el-descriptions-item label="manifest SHA-256" :span="2">{{ packageDetail.manifestSha256 || '—' }}</el-descriptions-item>
        <el-descriptions-item label="快照摘要" :span="2">{{ packageDetail.snapshotHash }}</el-descriptions-item>
        <el-descriptions-item label="失败原因" :span="2">{{ packageDetail.failureReason || '—' }}</el-descriptions-item>
      </el-descriptions>
      <el-divider content-position="left">快照项（发布时冻结，不可变）</el-divider>
      <el-table :data="packageDetail.items || []" max-height="320">
        <el-table-column label="资源ID" prop="assetId" width="80" align="center" />
        <el-table-column label="资源版本" prop="assetVersion" width="90" align="center" />
        <el-table-column label="版本维度" prop="variantCode" width="160" show-overflow-tooltip>
          <template slot-scope="scope">{{ getVariantLabel(scope.row.variantCode) }}</template>
        </el-table-column>
        <el-table-column label="状态" prop="stateCode" width="180" show-overflow-tooltip align="center" />
        <el-table-column label="形态" prop="assetRole" width="100" align="center">
          <template slot-scope="scope">{{ getRoleLabel(scope.row.assetRole) }}</template>
        </el-table-column>
        <el-table-column label="排序" prop="sortOrder" width="60" align="center" />
        <el-table-column label="适用选装" prop="appliesToOptionCodes" min-width="180" show-overflow-tooltip>
          <template slot-scope="scope">
            {{ (scope.row.appliesToOptionCodes && scope.row.appliesToOptionCodes.length) ? scope.row.appliesToOptionCodes.map(getOptionCodeLabel).join(', ') : '—' }}
          </template>
        </el-table-column>
        <el-table-column label="包内路径" prop="packagePath" min-width="160" show-overflow-tooltip />
        <el-table-column label="MIME" prop="contentType" width="110" align="center" />
        <el-table-column label="大小（字节）" prop="sizeBytes" width="110" align="center" />
        <el-table-column label="文件 SHA-256" prop="fileSha256" min-width="140" show-overflow-tooltip />
      </el-table>
      <div slot="footer" class="dialog-footer">
        <el-button @click="packageDetailOpen = false">关 闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  listVehicleBodyAssets,
  createVehicleBodyAssetUpload,
  completeVehicleBodyAssetUpload,
  beginVehicleBodyAssetReplacement,
  completeVehicleBodyAssetReplacement,
  delVehicleBodyAsset,
  activateVehicleBodyAsset,
  deactivateVehicleBodyAsset,
  listVehicleBodyAssetHistory,
  getVehicleBodyAssetPreview,
  getVehicleBodyOverlayScope,
  listVehicleBodyPackages,
  getVehicleBodyPackage,
  publishVehicleBodyPackage,
  putToCos
} from '@/api/mdm/vehicleBody'
import VehicleBodyModel3dTab from './components/VehicleBodyModel3dTab'
import { listModel } from '@/api/mdm/model'
import { listVariant } from '@/api/mdm/variant'
import { listOptionCode } from '@/api/mdm/optionCode'

const STATE_OPTIONS = [
  'NORMAL', 'LOCKED', 'UNLOCKED',
  'DOOR_FRONT_LEFT_OPEN', 'DOOR_FRONT_RIGHT_OPEN', 'DOOR_REAR_LEFT_OPEN', 'DOOR_REAR_RIGHT_OPEN',
  'WINDOW_FRONT_LEFT_OPEN', 'WINDOW_FRONT_RIGHT_OPEN', 'WINDOW_REAR_LEFT_OPEN', 'WINDOW_REAR_RIGHT_OPEN',
  'HOOD_OPEN', 'TRUNK_OPEN', 'SUNROOF_OPEN', 'MIRRORS_FOLDED',
  'CHARGE_PORT_OPEN', 'CHARGING',
  'LOW_BEAM_ON', 'HIGH_BEAM_ON', 'FOG_LIGHT_ON', 'TURN_LEFT_ON', 'TURN_RIGHT_ON', 'HAZARD_ON',
  'BRAKE_LIGHT_ON', 'REVERSE_LIGHT_ON'
]

const STATUS_MAP = { 'DRAFT': '草稿', 'ACTIVE': '已激活', 'INACTIVE': '已停用' }
const STATUS_TAG_MAP = { 'DRAFT': 'warning', 'ACTIVE': 'success', 'INACTIVE': 'info' }
const UPLOAD_MAP = { 'PENDING': '待上传', 'UPLOADED': '已确认', 'FAILED': '失败' }
const UPLOAD_TAG_MAP = { 'PENDING': 'warning', 'UPLOADED': 'success', 'FAILED': 'danger' }
const ROLE_MAP = { 'FULL_IMAGE': '完整整图', 'OVERLAY': '叠加层' }
const PACKAGE_MAP = { 'GENERATING': '生成中', 'READY': '已就绪', 'FAILED': '失败' }
const PACKAGE_TAG_MAP = { 'GENERATING': 'warning', 'READY': 'success', 'FAILED': 'danger' }
// 车身颜色选项族固定 code，与 MDM VehicleBodyReferenceResolver 保持一致
const BODY_COLOR_OPTION_FAMILY = 'OF_EXT_BODY_COLOR'
// OVERLAY 适用条件可选族与上限由服务端白名单下发（edd.mdm.vehicle-body.overlay.*），前端不再按族前缀推断
// 服务端未下发时的兜底上限
const OVERLAY_MAX_OPTION_CODES_FALLBACK = 5
// 下拉全量查询时一次性拉取的单页上限（主数据量级远小于此值）
const OPTION_PAGE_SIZE = 1000

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "ID" },
  { key: 1, label: "车型" },
  { key: 2, label: "版本" },
  { key: 3, label: "车身颜色" },
  { key: 4, label: "车体状态" },
  { key: 5, label: "资源形态" },
  { key: 6, label: "排序" },
  { key: 7, label: "适用选装" },
  { key: 8, label: "上传状态" },
  { key: 9, label: "生命周期" },
  { key: 10, label: "版本号" },
  { key: 11, label: "当前对象" },
  { key: 12, label: "修改时间" }
];

// 列显隐定义（columns2，与表格列顺序一致）
const COLUMN_DEFS_2 = [
  { key: 0, label: "资源包ID" },
  { key: 1, label: "车型" },
  { key: 2, label: "车身颜色" },
  { key: 3, label: "版本" },
  { key: 4, label: "状态" },
  { key: 5, label: "大小（字节）" },
  { key: 6, label: "SHA-256" },
  { key: 7, label: "失败原因" },
  { key: 8, label: "发布时间" }
];

export default {
  name: 'MdmVehicleBody',
  components: { VehicleBodyModel3dTab },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns2: loadListColumns("MdmVehicleBody#columns2", COLUMN_DEFS_2),
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("MdmVehicleBody", COLUMN_DEFS),
      activeTab: 'asset',
      showSearch: true,
      stateOptions: STATE_OPTIONS,
      // 主数据下拉源（均为 ACTIVE 数据）
      modelOptions: [],
      variantOptions: [],
      colorOptions: [],
      queryVariantOptions: [],
      uploadVariantOptions: [],
      // 叠加层适用选装条件候选（仅外饰选项族）
      overlayFamilyOptions: [],
      overlayCodeOptions: [],
      overlayCodeCache: {},
      overlayMaxOptionCodes: OVERLAY_MAX_OPTION_CODES_FALLBACK,
      // 资源列表
      assetLoading: true,
      assetList: [],
      assetTotal: 0,
      queryParams: {
        page: 1,
        size: 10,
        modelCode: undefined,
        variantCode: undefined,
        bodyColorOptionCode: undefined,
        stateCode: undefined,
        assetRole: undefined,
        status: undefined,
        optionCode: undefined
      },
      // 上传
      uploadOpen: false,
      uploading: false,
      uploadFileList: [],
      uploadForm: {
        modelCode: undefined,
        variantCode: undefined,
        bodyColorOptionCode: undefined,
        stateCode: 'NORMAL',
        assetRole: 'FULL_IMAGE',
        sortOrder: 0,
        overlayFamilyCodes: [],
        appliesToOptionCodes: [],
        width: undefined,
        height: undefined,
        description: undefined,
        file: null
      },
      uploadRules: {
        modelCode: [{ required: true, message: '请选择车型', trigger: 'change' }],
        stateCode: [{ required: true, message: '车体状态不能为空', trigger: 'change' }],
        assetRole: [{ required: true, message: '资源形态不能为空', trigger: 'change' }],
        file: [{ required: true, message: '请选择图片文件', trigger: 'change' }]
      },
      // 替换
      replaceOpen: false,
      replacing: false,
      replaceAssetId: undefined,
      replaceFileList: [],
      replaceForm: { file: null },
      replaceRules: {
        file: [{ required: true, message: '请选择图片文件', trigger: 'change' }]
      },
      // 预览
      previewOpen: false,
      preview: {},
      // 历史
      historyOpen: false,
      historyLoading: false,
      historyList: [],
      // 资源包
      packageLoading: true,
      packageList: [],
      packageTotal: 0,
      packageQueryParams: {
        page: 1,
        size: 10,
        modelCode: undefined,
        bodyColorOptionCode: undefined,
        status: undefined
      },
      publishOpen: false,
      publishing: false,
      publishForm: {
        modelCode: undefined,
        bodyColorOptionCode: undefined,
        requestId: undefined
      },
      publishRules: {
        modelCode: [{ required: true, message: '请选择车型', trigger: 'change' }],
        bodyColorOptionCode: [{ required: true, message: '请选择车身颜色', trigger: 'change' }],
        requestId: [{ required: true, message: '幂等键不能为空', trigger: 'blur' }]
      },
      packageDetailOpen: false,
      packageDetail: {}
    }
  },
  created() {
    this.getModelOptions()
    this.getVariantOptions()
    this.getColorOptions()
    this.getOverlayScope()
    this.getAssetList()
    this.getPackageList()
  },
  methods: {
    // ==================== 主数据下拉源 ====================
    getModelOptions() {
      listModel({ page: 1, size: OPTION_PAGE_SIZE }).then(response => {
        this.modelOptions = (response.data && response.data.rows) || []
      }).catch(() => {
        this.modelOptions = []
      })
    },
    getVariantOptions() {
      listVariant({ page: 1, size: OPTION_PAGE_SIZE }).then(response => {
        this.variantOptions = (response.data && response.data.rows) || []
      }).catch(() => {
        this.variantOptions = []
      })
    },
    getColorOptions() {
      listOptionCode({ page: 1, size: OPTION_PAGE_SIZE, optionFamilyCode: BODY_COLOR_OPTION_FAMILY }).then(response => {
        this.colorOptions = (response.data && response.data.rows) || []
      }).catch(() => {
        this.colorOptions = []
      })
    },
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
    variantsOfModel(modelCode) {
      if (!modelCode) {
        return []
      }
      return this.variantOptions.filter(item => item.modelCode === modelCode)
    },
    handleQueryModelChange(modelCode) {
      // 车型变化后清空不兼容的版本选择，避免跨车型堆积筛选
      if (modelCode && this.queryParams.variantCode &&
        !this.variantsOfModel(modelCode).some(item => item.code === this.queryParams.variantCode)) {
        this.queryParams.variantCode = undefined
      }
      this.queryVariantOptions = this.variantsOfModel(modelCode)
    },
    handleUploadModelChange(modelCode) {
      if (modelCode && this.uploadForm.variantCode &&
        !this.variantsOfModel(modelCode).some(item => item.code === this.uploadForm.variantCode)) {
        this.uploadForm.variantCode = undefined
      }
      this.uploadVariantOptions = this.variantsOfModel(modelCode)
    },
    // ==================== 叠加层适用选装条件 ====================
    getOverlayScope() {
      return getVehicleBodyOverlayScope().then(response => {
        const scope = response.data || {}
        const families = scope.families || []
        this.overlayFamilyOptions = families.map(item => ({
          code: item.code,
          name: item.name,
          nameLocal: item.nameLocal
        }))
        this.overlayMaxOptionCodes = scope.maxOptionCodes || OVERLAY_MAX_OPTION_CODES_FALLBACK
        return this.getOverlayCodeOptions([])
      }).catch(() => {
        this.overlayFamilyOptions = []
        this.overlayCodeOptions = []
      })
    },
    getOverlayCodeOptions(familyCodes) {
      const codes = familyCodes && familyCodes.length ? familyCodes : this.overlayFamilyOptions.map(item => item.code)
      const missing = codes.filter(code => !this.overlayCodeCache[code])
      const tasks = missing.map(code => listOptionCode({ page: 1, size: OPTION_PAGE_SIZE, optionFamilyCode: code })
        .then(response => {
          this.$set(this.overlayCodeCache, code, (response.data && response.data.rows) || [])
        }).catch(() => {
          this.$set(this.overlayCodeCache, code, [])
        }))
      return Promise.all(tasks).then(() => {
        const merged = []
        const seen = {}
        codes.forEach(code => {
          (this.overlayCodeCache[code] || []).forEach(item => {
            if (!seen[item.code]) {
              seen[item.code] = true
              merged.push(item)
            }
          })
        })
        this.overlayCodeOptions = merged
        // 族变更后剔除不再属于候选范围的已选码，避免提交非白名单族条件
        const allowed = {}
        merged.forEach(item => { allowed[item.code] = true })
        if (this.uploadForm && this.uploadForm.appliesToOptionCodes) {
          this.uploadForm.appliesToOptionCodes = this.uploadForm.appliesToOptionCodes.filter(code => allowed[code])
        }
        return merged
      })
    },
    handleOverlayFamilyChange(familyCodes) {
      this.getOverlayCodeOptions(familyCodes)
    },
    handleUploadRoleChange(assetRole) {
      if (assetRole !== 'OVERLAY') {
        this.uploadForm.overlayFamilyCodes = []
        this.uploadForm.appliesToOptionCodes = []
      }
    },
    getOptionCodeLabel(code) {
      if (!code) {
        return ''
      }
      const hit = this.overlayCodeOptions.find(item => item.code === code)
      return hit ? this.labelOf(hit) : code
    },
    // ==================== 资源列表 ====================
    getAssetList() {
      this.assetLoading = true
      listVehicleBodyAssets(this.queryParams).then(response => {
        this.assetList = response.data.rows || []
        this.assetTotal = response.data.total || 0
        this.assetLoading = false
      }).catch(() => {
        this.assetLoading = false
      })
    },
    handleQuery() {
      this.queryParams.page = 1
      this.getAssetList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.queryParams.variantCode = undefined
      this.queryVariantOptions = this.variantsOfModel(this.queryParams.modelCode)
      this.handleQuery()
    },
    getStatusLabel(status) {
      return STATUS_MAP[status] || status
    },
    getStatusTagType(status) {
      return STATUS_TAG_MAP[status] || ''
    },
    getUploadLabel(uploadStatus) {
      return UPLOAD_MAP[uploadStatus] || uploadStatus
    },
    getUploadTagType(uploadStatus) {
      return UPLOAD_TAG_MAP[uploadStatus] || ''
    },
    getRoleLabel(role) {
      return ROLE_MAP[role] || role
    },

    // ==================== 上传 ====================
    handleUpload() {
      this.uploadForm = {
        modelCode: undefined,
        variantCode: undefined,
        bodyColorOptionCode: undefined,
        stateCode: 'NORMAL',
        assetRole: 'FULL_IMAGE',
        sortOrder: 0,
        overlayFamilyCodes: [],
        appliesToOptionCodes: [],
        width: undefined,
        height: undefined,
        description: undefined,
        file: null
      }
      this.uploadFileList = []
      this.uploadVariantOptions = []
      this.uploadOpen = true
      this.$nextTick(() => {
        this.$refs['uploadForm'] && this.$refs['uploadForm'].resetFields()
      })
    },
    handleUploadFileChange(file) {
      this.uploadForm.file = file.raw
      this.uploadFileList = [file]
    },
    handleUploadFileRemove() {
      this.uploadForm.file = null
      this.uploadFileList = []
    },
    submitUpload() {
      this.$refs['uploadForm'].validate(valid => {
        if (!valid) {
          return
        }
        const file = this.uploadForm.file
        if (!file) {
          this.$modal.msgWarning('请选择图片文件')
          return
        }
        const contentType = file.type || 'image/jpeg'
        this.uploading = true
        createVehicleBodyAssetUpload({
          modelCode: this.uploadForm.modelCode,
          variantCode: this.uploadForm.variantCode,
          bodyColorOptionCode: this.uploadForm.bodyColorOptionCode,
          viewCode: 'MAIN',
          stateCode: this.uploadForm.stateCode,
          assetRole: this.uploadForm.assetRole,
          sortOrder: this.uploadForm.assetRole === 'OVERLAY' ? this.uploadForm.sortOrder : 0,
          appliesToOptionCodes: this.uploadForm.assetRole === 'OVERLAY' ? this.uploadForm.appliesToOptionCodes : undefined,
          originalFilename: file.name,
          contentType: contentType,
          sizeBytes: file.size,
          width: this.uploadForm.width,
          height: this.uploadForm.height,
          description: this.uploadForm.description
        }).then(response => {
          const ticket = response.data
          return putToCos(ticket.uploadUrl, file, ticket.contentType || contentType).then(() => {
            return completeVehicleBodyAssetUpload(ticket.asset.id)
          })
        }).then(() => {
          this.uploading = false
          this.uploadOpen = false
          this.$modal.msgSuccess('上传完成')
          this.getAssetList()
        }).catch(error => {
          this.uploading = false
          this.$modal.msgError('上传失败：' + (error.message || '请检查 EDD-OSS 与 COS 配置'))
        })
      })
    },

    // ==================== 替换 ====================
    handleReplace(row) {
      this.replaceAssetId = row.id
      this.replaceForm = { file: null }
      this.replaceFileList = []
      this.replaceOpen = true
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
      const file = this.replaceForm.file
      if (!file) {
        this.$modal.msgWarning('请选择图片文件')
        return
      }
      const contentType = file.type || 'image/jpeg'
      this.replacing = true
      beginVehicleBodyAssetReplacement(this.replaceAssetId, {
        originalFilename: file.name,
        contentType: contentType,
        sizeBytes: file.size
      }).then(response => {
        const ticket = response.data
        return putToCos(ticket.uploadUrl, file, ticket.contentType || contentType).then(() => {
          return completeVehicleBodyAssetReplacement(this.replaceAssetId)
        })
      }).then(() => {
        this.replacing = false
        this.replaceOpen = false
        this.$modal.msgSuccess('替换完成')
        this.getAssetList()
      }).catch(error => {
        this.replacing = false
        this.$modal.msgError('替换失败：' + (error.message || '请检查 EDD-OSS 与 COS 配置'))
      })
    },

    // ==================== 预览 / 历史 / 启停 / 删除 ====================
    handlePreview(row) {
      getVehicleBodyAssetPreview(row.id).then(response => {
        this.preview = response.data
        this.previewOpen = true
      })
    },
    handleHistory(row) {
      this.historyOpen = true
      this.historyLoading = true
      this.historyList = []
      listVehicleBodyAssetHistory(row.id).then(response => {
        this.historyList = response.data || []
        this.historyLoading = false
      }).catch(() => {
        this.historyLoading = false
      })
    },
    handleActivate(row) {
      this.$modal.confirm('是否确认激活资源 #' + row.id + '？激活后可用于资源包发布。').then(() => {
        return activateVehicleBodyAsset(row.id)
      }).then(() => {
        this.getAssetList()
        this.$modal.msgSuccess('已激活')
      }).catch(() => {})
    },
    handleDeactivate(row) {
      this.$modal.confirm('是否确认停用资源 #' + row.id + '？已发布资源包不受影响。').then(() => {
        return deactivateVehicleBodyAsset(row.id)
      }).then(() => {
        this.getAssetList()
        this.$modal.msgSuccess('已停用')
      }).catch(() => {})
    },
    handleDelete(row) {
      this.$modal.confirm('是否确认删除草稿资源 #' + row.id + '？EDD-OSS 对象不会被删除，历史快照保留。').then(() => {
        return delVehicleBodyAsset(row.id)
      }).then(() => {
        this.getAssetList()
        this.$modal.msgSuccess('删除成功')
      }).catch(() => {})
    },

    // ==================== 资源包 ====================
    getPackageList() {
      this.packageLoading = true
      listVehicleBodyPackages(this.packageQueryParams).then(response => {
        this.packageList = response.data.rows || []
        this.packageTotal = response.data.total || 0
        this.packageLoading = false
      }).catch(() => {
        this.packageLoading = false
      })
    },
    handlePackageQuery() {
      this.packageQueryParams.page = 1
      this.getPackageList()
    },
    resetPackageQuery() {
      this.resetForm('packageQueryForm')
      this.handlePackageQuery()
    },
    getPackageLabel(status) {
      return PACKAGE_MAP[status] || status
    },
    getPackageTagType(status) {
      return PACKAGE_TAG_MAP[status] || ''
    },
    handlePublish() {
      const modelCode = this.queryParams.modelCode
      const colorCode = this.queryParams.bodyColorOptionCode
      this.publishForm = {
        modelCode: modelCode,
        bodyColorOptionCode: colorCode,
        requestId: this.generateRequestId()
      }
      this.publishOpen = true
      this.$nextTick(() => {
        this.$refs['publishForm'] && this.$refs['publishForm'].clearValidate()
      })
    },
    regenerateRequestId() {
      this.publishForm.requestId = this.generateRequestId()
    },
    generateRequestId() {
      const random = Math.random().toString(16).slice(2, 10)
      return 'vb-publish-' + Date.now() + '-' + random
    },
    submitPublish() {
      this.$refs['publishForm'].validate(valid => {
        if (!valid) {
          return
        }
        this.publishing = true
        publishVehicleBodyPackage(this.publishForm).then(response => {
          this.publishing = false
          this.publishOpen = false
          this.$modal.msgSuccess('已受理发布，版本 ' + response.data.packageVersion + '，状态 ' + this.getPackageLabel(response.data.status))
          this.getPackageList()
        }).catch(() => {
          this.publishing = false
        })
      })
    },
    handlePackageDetail(row) {
      getVehicleBodyPackage(row.packageId).then(response => {
        this.packageDetail = response.data
        this.packageDetailOpen = true
      })
    }
  }
}
</script>
