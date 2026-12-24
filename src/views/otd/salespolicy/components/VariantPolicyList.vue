<template>
  <div>
    <el-alert
      title="说明"
      type="info"
      :closable="false"
      style="margin-bottom: 15px;"
    >
      <template slot="default">
        展示指定车型下 MDM 全部版本。可配置每个版本的销售状态、价格、营销信息等。
        <span style="color: #E6A23C;">空表视为 ALL 全开（但 variantPrice 为空的版本仍不可售）。</span>
      </template>
    </el-alert>

    <el-row :gutter="10" class="mb8">
      <el-col :span="6">
        <el-select v-model="selectedModelCode" placeholder="请选择车型" clearable @change="handleModelChange" size="small">
          <el-option
            v-for="item in modelOptions"
            :key="item.modelCode"
            :label="item.modelCode + ' - ' + item.modelName"
            :value="item.modelCode"
          />
        </el-select>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="primary"
          plain
          icon="el-icon-refresh"
          size="mini"
          @click="getList"
          v-hasPermi="['otd:saleModel:edit']"
        >刷新
        </el-button>
      </el-col>
    </el-row>

    
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" @queryTable="getList" />
    </el-row>

    <el-table
      v-loading="loading"
      :data="variantPolicyList"
      style="width: 100%"
    >
      <el-table-column label="版本代码" prop="variantCode" width="120" v-if="columns[0].visible" align="center" />
      <el-table-column label="版本名称" prop="variantName" min-width="150" show-overflow-tooltip v-if="columns[1].visible" />
      <el-table-column label="车型名称" prop="modelName" width="150" v-if="columns[2].visible" />
      <el-table-column label="MDM状态" align="center" width="100" v-if="columns[3].visible" >
        <template slot-scope="scope">
          <el-tag v-if="scope.row.status && scope.row.status.toLowerCase() === 'active'" type="success" size="mini">启用</el-tag>
          <el-tag v-else-if="scope.row.status && scope.row.status.toLowerCase() === 'inactive'" type="info" size="mini">停用</el-tag>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="销售状态" align="center" width="100" v-if="columns[4].visible" >
        <template slot-scope="scope">
          <template v-if="scope.row.inPolicy">
            <el-tag v-if="scope.row.saleStatus === 'active'" type="success" size="mini">在售</el-tag>
            <el-tag v-else-if="scope.row.saleStatus === 'off_shelf'" type="info" size="mini">下架</el-tag>
            <el-tag v-else-if="scope.row.saleStatus === 'coming_soon'" type="warning" size="mini">即将上市</el-tag>
          </template>
          <el-tag v-else type="info" size="mini">未配置</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="营销名称" prop="marketingName" min-width="200" v-if="columns[5].visible" />
      <el-table-column label="版本价格" align="center" width="100" v-if="columns[6].visible" >
        <template slot-scope="scope">
          <span style="color: #67C23A;">￥{{ scope.row.variantPrice || 0 }}</span>
        </template>
      </el-table-column>
      <el-table-column label="意向金" align="center" width="100" v-if="columns[7].visible" >
        <template slot-scope="scope">
          <span>￥{{ scope.row.earnestMoneyPrice || 0 }}</span>
        </template>
      </el-table-column>
      <el-table-column label="定金" align="center" width="100" v-if="columns[8].visible" >
        <template slot-scope="scope">
          <span>￥{{ scope.row.downPaymentPrice || 0 }}</span>
        </template>
      </el-table-column>

      <el-table-column label="操作" align="center" width="150" class-name="small-padding fixed-width" fixed="right" >
        <template slot-scope="scope">
          <el-button
            v-if="scope.row.inPolicy"
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-hasPermi="['otd:saleModel:edit']"
          >编辑
          </el-button>
          <el-button
            v-else
            size="mini"
            type="text"
            icon="el-icon-plus"
            @click="handleAddSingle(scope.row)"
            v-hasPermi="['otd:saleModel:edit']"
          >添加
          </el-button>
          <el-button
            v-if="scope.row.inPolicy"
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-hasPermi="['otd:saleModel:edit']"
          >删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 新增/修改对话框 -->
    <el-dialog
      :title="dialogTitle"
      :visible.sync="dialogOpen"
      width="960px"
      append-to-body
      class="scrollbar"
      :close-on-click-modal="false"
      @open="resetImageUploadState"
    >
      <el-form ref="policyForm" :model="policyForm" :rules="policyRules" label-width="110px" size="small" v-show="showSearch" >
        <el-alert
          title="提示"
          type="info"
          :closable="false"
          show-icon
          style="margin-bottom: 15px;"
        >
          <template slot="default">
            营销信息将在提交时更新，GET接口不再返回这些字段。
          </template>
        </el-alert>

        <el-divider content-position="left">基本信息</el-divider>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="版本" prop="variantCode">
              <el-input v-model="policyForm.variantCode" disabled />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="销售状态" prop="saleStatus">
              <el-radio-group v-model="policyForm.saleStatus">
                <el-radio label="active">在售</el-radio>
                <el-radio label="off_shelf">下架</el-radio>
                <el-radio label="coming_soon">即将上市</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">价格信息</el-divider>
        <el-row :gutter="16">
          <el-col :span="8">
            <el-form-item label="版本价格" prop="variantPrice">
              <el-input-number
                v-model="policyForm.variantPrice"
                :precision="2"
                :min="0"
                controls-position="right"
                placeholder="请输入版本价格"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="意向金价格">
              <el-input-number
                v-model="policyForm.earnestMoneyPrice"
                :precision="2"
                :min="0"
                controls-position="right"
                placeholder="请输入意向金价格"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="定金价格">
              <el-input-number
                v-model="policyForm.downPaymentPrice"
                :precision="2"
                :min="0"
                controls-position="right"
                placeholder="请输入定金价格"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">营销信息</el-divider>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="营销名称">
              <el-input v-model="policyForm.marketingName" placeholder="请输入营销名称"/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序权重">
              <el-input-number
                v-model="policyForm.sortWeight"
                controls-position="right"
                :min="0"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="营销图片">
          <MarketingImageField ref="marketingImageField" v-model="policyForm.marketingImage"/>
        </el-form-item>
        <el-form-item label="营销文案">
          <el-input v-model="policyForm.marketingCopy" type="textarea" :rows="3" placeholder="请输入营销文案"/>
        </el-form-item>

        <el-divider content-position="left">销售范围与有效期</el-divider>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="可售区域">
              <el-input v-model="policyForm.availableRegions" placeholder="请输入可售区域，多个用逗号分隔"/>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="销售渠道">
              <el-input v-model="policyForm.channels" placeholder="请输入销售渠道，多个用逗号分隔"/>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="生效时间">
              <el-date-picker
                v-model="policyForm.effectiveFrom"
                type="datetime"
                placeholder="请选择生效时间"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="失效时间">
              <el-date-picker
                v-model="policyForm.effectiveTo"
                type="datetime"
                placeholder="请选择失效时间"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitPolicyForm">确 定</el-button>
        <el-button @click="dialogOpen = false">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import { getVariantPolicy, getVariantPolicyDetail, createVariantPolicy, deleteVariantPolicy, getModelPolicy } from '@/api/otd/salespolicy'
import MarketingImageField from './MarketingImageField.vue'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "版本代码" },
  { key: 1, label: "版本名称" },
  { key: 2, label: "车型名称" },
  { key: 3, label: "MDM状态" },
  { key: 4, label: "销售状态" },
  { key: 5, label: "营销名称" },
  { key: 6, label: "版本价格" },
  { key: 7, label: "意向金" },
  { key: 8, label: "定金" }
];

export default {
  name: 'VariantPolicyList',
  components: {
    MarketingImageField
  },
  props: {
    saleModelCode: {
      type: String,
      required: true
    }
  },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("VariantPolicyList", COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
      loading: false,
      variantPolicyList: [],
      modelOptions: [],
      selectedModelCode: '',
      dialogOpen: false,
      dialogTitle: '',
      isEdit: false,
      policyForm: {
        saleModelCode: '',
        variantCode: '',
        saleStatus: 'active',
        variantPrice: 0,
        earnestMoneyPrice: 0,
        downPaymentPrice: 0,
        marketingName: '',
        marketingImage: '',
        marketingCopy: '',
        availableRegions: '',
        channels: '',
        sortWeight: 99,
        effectiveFrom: null,
        effectiveTo: null
      },
      policyRules: {
        variantCode: [
          { required: true, message: '请选择版本', trigger: 'change' }
        ],
        saleStatus: [
          { required: true, message: '请选择销售状态', trigger: 'change' }
        ],
        variantPrice: [
          { required: true, message: '请输入版本价格', trigger: 'blur' }
        ]
      }
    }
  },
  created() {
    this.getModelOptions()
  },
  methods: {
    getModelOptions() {
      getModelPolicy(this.saleModelCode).then(response => {
        this.modelOptions = response.data || []
        if (this.modelOptions.length > 0) {
          this.selectedModelCode = this.modelOptions[0].modelCode
          this.getList()
        }
      }).catch(() => {})
    },
    handleModelChange() {
      this.getList()
    },
    getList() {
      if (!this.selectedModelCode) {
        this.variantPolicyList = []
        return
      }
      this.loading = true
      getVariantPolicy(this.saleModelCode, this.selectedModelCode).then(response => {
        this.variantPolicyList = response.data || []
        this.loading = false
      }).catch(() => {
        this.loading = false
      })
    },
    handleAddSingle(row) {
      this.dialogTitle = '添加版本销售策略'
      this.isEdit = false
      this.policyForm = {
        saleModelCode: this.saleModelCode,
        variantCode: row.variantCode,
        saleStatus: 'active',
        variantPrice: 0,
        earnestMoneyPrice: 0,
        downPaymentPrice: 0,
        marketingName: '',
        marketingImage: '',
        marketingCopy: '',
        availableRegions: '',
        channels: '',
        sortWeight: 99,
        effectiveFrom: null,
        effectiveTo: null
      }
      this.dialogOpen = true
    },
    handleUpdate(row) {
      this.dialogTitle = '编辑版本销售策略'
      this.isEdit = true
      // 先设置基本信息，然后调用详情接口获取完整数据
      this.policyForm = {
        saleModelCode: this.saleModelCode,
        variantCode: row.variantCode,
        saleStatus: row.saleStatus || 'active',
        variantPrice: row.variantPrice || 0,
        earnestMoneyPrice: row.earnestMoneyPrice || 0,
        downPaymentPrice: row.downPaymentPrice || 0,
        marketingName: '',
        marketingImage: '',
        marketingCopy: '',
        availableRegions: '',
        channels: '',
        sortWeight: 99,
        effectiveFrom: null,
        effectiveTo: null
      }
      this.dialogOpen = true
      // 调用详情接口获取完整策略数据
      getVariantPolicyDetail(this.saleModelCode, row.variantCode).then(response => {
        if (response.data) {
          const detail = response.data
          this.policyForm = {
            saleModelCode: this.saleModelCode,
            variantCode: row.variantCode,
            saleStatus: detail.saleStatus || row.saleStatus || 'active',
            variantPrice: detail.variantPrice !== undefined ? detail.variantPrice : (row.variantPrice || 0),
            earnestMoneyPrice: detail.earnestMoneyPrice !== undefined ? detail.earnestMoneyPrice : (row.earnestMoneyPrice || 0),
            downPaymentPrice: detail.downPaymentPrice !== undefined ? detail.downPaymentPrice : (row.downPaymentPrice || 0),
            marketingName: detail.marketingName || '',
            marketingImage: detail.marketingImage || '',
            marketingCopy: detail.marketingCopy || '',
            availableRegions: Array.isArray(detail.availableRegions) ? detail.availableRegions.join(', ') : (detail.availableRegions || ''),
            channels: Array.isArray(detail.channels) ? detail.channels.join(', ') : (detail.channels || ''),
            sortWeight: detail.sortWeight !== undefined ? detail.sortWeight : 99,
            effectiveFrom: detail.effectiveFrom || null,
            effectiveTo: detail.effectiveTo || null
          }
        }
      }).catch(() => {
        this.$modal.msgError('获取策略详情失败')
      })
    },
    handleDelete(row) {
      this.$modal.confirm('是否确认删除版本[' + row.variantCode + ']的销售策略?').then(() => {
        return deleteVariantPolicy(this.saleModelCode, row.variantCode)
      }).then(() => {
        this.getList()
        this.$modal.msgSuccess('删除成功')
      }).catch(() => {})
    },
    submitPolicyForm() {
      // 营销图片仍在直传/确认中时不提交，避免未回填地址就保存
      if (this.isImageUploading()) {
        this.$modal.msgWarning('营销图片正在上传，请等待上传完成后再保存')
        return
      }
      this.$refs['policyForm'].validate(valid => {
        if (valid) {
          const submitData = {
            ...this.policyForm,
            modelCode: this.selectedModelCode,
            availableRegions: this.policyForm.availableRegions ? this.policyForm.availableRegions.split(',').map(s => s.trim()).filter(s => s) : [],
            channels: this.policyForm.channels ? this.policyForm.channels.split(',').map(s => s.trim()).filter(s => s) : [],
            effectiveFrom: this.policyForm.effectiveFrom ? Math.floor(new Date(this.policyForm.effectiveFrom).getTime() / 1000) : null,
            effectiveTo: this.policyForm.effectiveTo ? Math.floor(new Date(this.policyForm.effectiveTo).getTime() / 1000) : null
          }
          createVariantPolicy(this.saleModelCode, submitData).then(() => {
            this.$modal.msgSuccess(this.isEdit ? '修改成功' : '新增成功')
            this.dialogOpen = false
            this.getList()
          }).catch(() => {})
        }
      })
    },
    /** 营销图片字段上传状态（OTD-VSO-DSN-CR-004 §4.2） */
    isImageUploading() {
      const field = this.$refs.marketingImageField
      return !!(field && field.isUploading && field.isUploading())
    },
    /** 打开或切换记录时丢弃上一次营销图片上传的迟到结果 */
    resetImageUploadState() {
      this.$nextTick(() => {
        const field = this.$refs.marketingImageField
        if (field && field.resetUploadState) field.resetUploadState()
      })
    }
  }
}
</script>

<style lang="scss" scoped>
@import '~@/assets/styles/form-section.scss';
</style>
