<template>
  <div class="app-container">
    <el-row :gutter="20">
      <splitpanes :horizontal="this.$store.getters.device === 'mobile'" class="default-theme">
        <!-- 组织架构数据 -->
        <pane size="16">
          <el-col>
            <div class="head-container">
              <el-input
                v-model="orgKey"
                placeholder="请输入组织名称"
                clearable
                size="small"
                prefix-icon="el-icon-search"
                style="margin-bottom: 20px"
              />
            </div>
            <div class="head-container">
              <el-tree
                ref="tree"
                :data="orgOptions"
                :props="defaultProps"
                :expand-on-click-node="false"
                :filter-node-method="filterNode"
                node-key="id"
                default-expand-all
                highlight-current
                @node-click="handleNodeClick"
              />
            </div>
          </el-col>
        </pane>
        <!-- 门店数据 -->
        <pane size="84">
          <el-col>
            <el-form
              v-show="showSearch"
              ref="queryForm"
              :model="queryParams"
              size="small"
              :inline="true"
            >
              <el-form-item label="门店代码" prop="code">
                <el-input
                  v-model="queryParams.code"
                  placeholder="请输入门店代码"
                  clearable
                  @keyup.enter.native="handleQuery"
                />
              </el-form-item>
              <el-form-item label="门店全称" prop="name">
                <el-input
                  v-model="queryParams.name"
                  placeholder="请输入门店全称"
                  clearable
                  @keyup.enter.native="handleQuery"
                />
              </el-form-item>
              <el-form-item label="大区" prop="regionCode">
                <el-select
                  v-model="queryParams.regionCode"
                  placeholder="请选择大区"
                  clearable
                  @change="handleQueryRegionChange"
                >
                  <el-option
                    v-for="region in queryRegionOptions"
                    :key="region.id"
                    :label="region.label"
                    :value="region.id"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="小区" prop="areaCode">
                <el-select
                  v-model="queryParams.areaCode"
                  placeholder="请选择小区"
                  clearable
                >
                  <el-option
                    v-for="area in queryAreaOptions"
                    :key="area.id"
                    :label="area.label"
                    :value="area.id"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="省" prop="provinceCode">
                <el-select
                  v-model="queryParams.provinceCode"
                  placeholder="请选择省"
                  clearable
                  @change="handleQueryProvinceChange"
                >
                  <el-option
                    v-for="item in queryRegionProvinces"
                    :key="item.code"
                    :label="item.name || item.fullName || item.code"
                    :value="item.code"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="市" prop="cityCode">
                <el-select
                  v-model="queryParams.cityCode"
                  placeholder="请选择市"
                  clearable
                  :disabled="!queryParams.provinceCode"
                  @change="handleQueryCityChange"
                >
                  <el-option
                    v-for="item in queryRegionCities"
                    :key="item.code"
                    :label="item.name || item.fullName || item.code"
                    :value="item.code"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="区县" prop="countyCode">
                <el-select
                  v-model="queryParams.countyCode"
                  placeholder="请选择区县"
                  clearable
                  :disabled="!queryParams.cityCode"
                >
                  <el-option
                    v-for="item in queryRegionCounties"
                    :key="item.code"
                    :label="item.name || item.fullName || item.code"
                    :value="item.code"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="服务类型" prop="serviceType">
                <el-select v-model="queryParams.serviceType" placeholder="请选择服务类型" clearable>
                  <el-option
                    v-for="item in serviceTypeOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="营业状态" prop="state">
                <el-select v-model="queryParams.state" placeholder="请选择营业状态" clearable>
                  <el-option
                    v-for="item in stateOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="启用状态" prop="enable">
                <el-select v-model="queryParams.enable" placeholder="请选择启用状态" clearable>
                  <el-option
                    v-for="item in enableOptions"
                    :key="String(item.value)"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="创建时间">
                <el-date-picker
                  v-model="dateRange"
                  value-format="yyyy-MM-dd"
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

            <el-row :gutter="10" class="mb8 list-toolbar">
              <el-col :span="1.5">
                <el-button
                  v-hasPermi="['org:dealership:info:add']"
                  type="primary"
                  plain
                  icon="el-icon-plus"
                  size="mini"
                  @click="handleAdd"
                >新增</el-button>
              </el-col>
              <el-col :span="1.5">
                <el-button
                  v-hasPermi="['org:dealership:info:edit']"
                  type="success"
                  plain
                  icon="el-icon-edit"
                  size="mini"
                  :disabled="single"
                  @click="handleUpdate"
                >修改</el-button>
              </el-col>
              <el-col :span="1.5">
                <el-button
                  v-hasPermi="['org:dealership:info:remove']"
                  type="danger"
                  plain
                  icon="el-icon-delete"
                  size="mini"
                  :disabled="multiple"
                  @click="handleDelete"
                >删除</el-button>
              </el-col>
              <el-col :span="1.5">
                <el-button
                  v-hasPermi="['org:dealership:info:import']"
                  type="info"
                  plain
                  icon="el-icon-upload2"
                  size="mini"
                  @click="handleImport"
                >导入</el-button>
              </el-col>
              <el-col :span="1.5">
                <el-button
                  v-hasPermi="['org:dealership:info:export']"
                  type="warning"
                  plain
                  icon="el-icon-download"
                  size="mini"
                  @click="handleExport"
                >导出</el-button>
              </el-col>
              <right-toolbar :show-search.sync="showSearch" :columns="columns" @queryTable="getList" />
            </el-row>

            <el-table
              v-loading="loading"
              :data="dealershipList"
              empty-text="暂无门店数据"
              @selection-change="handleSelectionChange"
            >
              <el-table-column type="selection" width="55" align="center" />
              <el-table-column
                v-if="columns[0].visible"
                label="门店代码"
                prop="code"
                width="120"
                align="center"
              />
              <el-table-column
                v-if="columns[1].visible"
                label="门店全称"
                prop="name"
                width="200"
                show-overflow-tooltip
              />
              <el-table-column
                v-if="columns[2].visible"
                label="门店简称"
                prop="shortName"
                width="160"
                show-overflow-tooltip
              />
              <el-table-column
                v-if="columns[3].visible"
                label="门店地址"
                prop="address"
                width="260"
                show-overflow-tooltip
              />
              <el-table-column v-if="columns[4].visible" label="服务类型" width="190" align="center">
                <template slot-scope="scope">
                  <div v-if="normalizeServiceTypes(scope.row.serviceType).length > 0" class="service-type-badges">
                    <status-badge
                      v-for="item in normalizeServiceTypes(scope.row.serviceType)"
                      :key="item"
                      class="service-type-badge"
                      :type="serviceTypeTag(item)"
                      :text="serviceTypeLabel(item)"
                      :dot="false"
                      :pulse="false"
                    />
                  </div>
                  <span v-else>—</span>
                </template>
              </el-table-column>
              <el-table-column v-if="columns[5].visible" label="经营类型" width="110" align="center">
                <template slot-scope="scope">
                  <status-badge
                    :type="storeFormatTag(scope.row.storeFormat)"
                    :text="storeFormatLabel(scope.row.storeFormat)"
                    :dot="false"
                    :pulse="false"
                  />
                </template>
              </el-table-column>
              <el-table-column v-if="columns[6].visible" label="营业状态" width="110" align="center">
                <template slot-scope="scope">
                  <status-badge
                    :type="dealershipStateTag(scope.row.state)"
                    :text="dealershipStateLabel(scope.row.state)"
                    :dot="false"
                    :pulse="false"
                  />
                </template>
              </el-table-column>
              <el-table-column v-if="columns[7].visible" label="启用状态" width="100" align="center">
                <template slot-scope="scope">
                  <status-badge
                    :type="enableTag(scope.row.enable)"
                    :text="enableLabel(scope.row.enable)"
                    :dot="false"
                    :pulse="false"
                  />
                </template>
              </el-table-column>
              <el-table-column v-if="columns[8].visible" label="排序" prop="sort" width="80" align="center" />
              <el-table-column v-if="columns[9].visible" label="创建时间" width="160" align="center">
                <template slot-scope="scope">
                  <span>{{ formatDealershipTime(scope.row.createTime) }}</span>
                </template>
              </el-table-column>
              <el-table-column
                label="操作"
                align="center"
                width="160"
                fixed="right"
                class-name="small-padding fixed-width"
              >
                <template slot-scope="scope">
                  <el-button
                    v-hasPermi="['org:dealership:info:edit']"
                    size="mini"
                    type="text"
                    icon="el-icon-edit"
                    @click="handleUpdate(scope.row)"
                  >修改</el-button>
                  <el-button
                    v-hasPermi="['org:dealership:info:remove']"
                    size="mini"
                    type="text"
                    icon="el-icon-delete"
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
          </el-col>
        </pane>
      </splitpanes>
    </el-row>

    <!-- 添加或修改门店对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="820px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="110px">
        <el-divider content-position="left">基础信息</el-divider>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="门店代码" prop="code">
              <el-input
                v-model="form.code"
                :disabled="isEdit"
                maxlength="50"
                placeholder="字母、数字、下划线或中划线"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="门店全称" prop="name">
              <el-input v-model="form.name" maxlength="255" placeholder="请输入门店全称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="门店简称" prop="shortName">
              <el-input v-model="form.shortName" maxlength="255" placeholder="请输入门店简称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="英文名称" prop="engName">
              <el-input v-model="form.engName" maxlength="255" placeholder="请输入英文名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="曾用名称" prop="formerName">
              <el-input v-model="form.formerName" maxlength="255" placeholder="请输入曾用名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="经营类型" prop="storeFormat">
              <el-select v-model="form.storeFormat" placeholder="请选择经营类型" clearable style="width: 100%">
                <el-option
                  v-for="item in storeFormatOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="服务类型" prop="serviceType">
              <el-select
                v-model="form.serviceType"
                placeholder="请选择服务类型"
                multiple
                collapse-tags
                style="width: 100%"
              >
                <el-option
                  v-for="item in serviceTypeOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="注册资本" prop="registeredCapital">
              <el-input v-model="form.registeredCapital" placeholder="非负数，最多2位小数" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="展厅面积" prop="showroomArea">
              <el-input v-model="form.showroomArea" maxlength="255" placeholder="请输入展厅面积" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="占地面积" prop="groundArea">
              <el-input v-model="form.groundArea" maxlength="255" placeholder="请输入占地面积" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="经营范围" prop="businessScope">
              <el-input v-model="form.businessScope" maxlength="255" placeholder="请输入经营范围" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">组织与区域</el-divider>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="组织" prop="orgCode">
              <el-input v-if="orgReadOnly" v-model="form.orgName" disabled />
              <el-select
                v-else
                v-model="form.orgCode"
                placeholder="请选择组织"
                clearable
                style="width: 100%"
                @change="handleOrgChange"
              >
                <el-option
                  v-for="org in orgList"
                  :key="org.id"
                  :label="org.label"
                  :value="org.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="大区" prop="regionCode">
              <el-input v-if="regionReadOnly" v-model="form.regionName" disabled />
              <el-select
                v-else
                v-model="form.regionCode"
                placeholder="请选择大区"
                clearable
                style="width: 100%"
                @change="handleRegionChange"
              >
                <el-option
                  v-for="region in regionList"
                  :key="region.id"
                  :label="region.label"
                  :value="region.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="小区" prop="areaCode">
              <el-input v-if="areaReadOnly" v-model="form.areaName" disabled />
              <el-select
                v-else
                v-model="form.areaCode"
                placeholder="请选择小区"
                clearable
                style="width: 100%"
                @change="handleAreaChange"
              >
                <el-option
                  v-for="area in areaList"
                  :key="area.id"
                  :label="area.label"
                  :value="area.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="省" prop="provinceCode">
              <el-select
                v-model="form.provinceCode"
                placeholder="请选择省"
                clearable
                style="width: 100%"
                @change="handleFormProvinceChange"
              >
                <el-option
                  v-for="item in formRegionProvinces"
                  :key="item.code"
                  :label="item.name || item.fullName || item.code"
                  :value="item.code"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="市" prop="cityCode">
              <el-select
                v-model="form.cityCode"
                placeholder="请选择市"
                clearable
                :disabled="!form.provinceCode"
                style="width: 100%"
                @change="handleFormCityChange"
              >
                <el-option
                  v-for="item in formRegionCities"
                  :key="item.code"
                  :label="item.name || item.fullName || item.code"
                  :value="item.code"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="区县" prop="countyCode">
              <el-select
                v-model="form.countyCode"
                placeholder="请选择区县"
                clearable
                :disabled="!form.cityCode"
                style="width: 100%"
              >
                <el-option
                  v-for="item in formRegionCounties"
                  :key="item.code"
                  :label="item.name || item.fullName || item.code"
                  :value="item.code"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="门店地址" prop="address">
              <el-input v-model="form.address" maxlength="255" placeholder="请输入门店地址" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="经度" prop="lon">
              <el-input v-model="form.lon" maxlength="50" placeholder="WGS84 经度 -180~180" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="纬度" prop="lat">
              <el-input v-model="form.lat" maxlength="50" placeholder="WGS84 纬度 -90~90" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="营业时间" prop="businessHours">
              <el-input v-model="form.businessHours" maxlength="255" placeholder="如 09:00-18:00 或 22:00-02:00" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider content-position="left">联系方式与其他</el-divider>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="电话" prop="tel">
              <el-input v-model="form.tel" maxlength="50" placeholder="请输入电话" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="服务电话" prop="serviceTel">
              <el-input v-model="form.serviceTel" maxlength="255" placeholder="请输入服务电话" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="手机" prop="mobile">
              <el-input v-model="form.mobile" maxlength="50" placeholder="请输入手机" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="传真" prop="fax">
              <el-input v-model="form.fax" maxlength="50" placeholder="请输入传真" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="邮编" prop="zipcode">
              <el-input v-model="form.zipcode" maxlength="50" placeholder="6位数字" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="邮箱" prop="email">
              <el-input v-model="form.email" maxlength="255" placeholder="请输入邮箱" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="法人" prop="legalPerson">
              <el-input v-model="form.legalPerson" maxlength="255" placeholder="请输入法人" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="店长" prop="manager">
              <el-input v-model="form.manager" maxlength="255" placeholder="请输入店长" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="营业状态" prop="state">
              <el-select v-model="form.state" placeholder="请选择营业状态" style="width: 100%">
                <el-option
                  v-for="item in stateOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="启用状态" prop="enable">
              <el-switch v-model="form.enable" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序" prop="sort">
              <el-input-number v-model="form.sort" controls-position="right" :min="0" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="备注" prop="description">
              <el-input
                v-model="form.description"
                type="textarea"
                maxlength="255"
                show-word-limit
                placeholder="请输入备注"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="submitting" @click="submitForm">确 定</el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 门店导入对话框 -->
    <el-dialog title="门店导入" :visible.sync="importOpen" width="460px" append-to-body>
      <div class="import-toolbar">
        <el-link type="primary" icon="el-icon-download" @click="downloadTemplate">下载导入模板</el-link>
      </div>
      <el-upload
        ref="upload"
        drag
        action=""
        :auto-upload="false"
        :limit="1"
        accept=".xlsx"
        :file-list="fileList"
        :on-change="handleFileChange"
        :on-remove="handleFileRemove"
      >
        <i class="el-icon-upload" />
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        <div slot="tip" class="el-upload__tip">
          仅支持 .xlsx 文件；导入仅新增，不更新已有门店；最大 1000 行；任一行校验失败整批不落库
        </div>
      </el-upload>
      <div v-if="importResult" class="import-result">
        <el-alert
          :type="importResult.success ? 'success' : 'warning'"
          :closable="false"
          :title="importResult.text"
          show-icon
        />
        <div class="import-summary">
          总数 {{ importResult.total }}，成功 {{ importResult.successCount }}，失败 {{ importResult.failedCount }}
        </div>
        <el-table v-if="importResult.errors.length > 0" :data="importResult.errors" size="mini" border>
          <el-table-column prop="row" label="行号" width="70" align="center" />
          <el-table-column prop="code" label="门店代码" width="110" show-overflow-tooltip />
          <el-table-column prop="message" label="失败原因" show-overflow-tooltip />
        </el-table>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="importing" @click="submitImport">确定</el-button>
        <el-button @click="closeImport">关 闭</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import {
  listDealership,
  getDealership,
  addDealership,
  updateDealership,
  delDealership,
  orgTreeSelect,
  listRegionOptions,
  importDealership
} from '@/api/org/dealership/info'
import {
  SERVICE_TYPE_OPTIONS,
  STORE_FORMAT_OPTIONS,
  DEALERSHIP_STATE_OPTIONS,
  ENABLE_OPTIONS,
  serviceTypeLabel,
  serviceTypeTag,
  storeFormatLabel,
  storeFormatTag,
  dealershipStateLabel,
  dealershipStateTag,
  enableLabel,
  enableTag,
  normalizeServiceTypes,
  buildDealershipQuery,
  buildDealershipPayload,
  validateDealershipForm,
  validateBusinessHours,
  summarizeImportResult,
  formatDealershipTime
} from '@/utils/org/dealership'
import StatusBadge from '@/components/StatusBadge'
import { Pane, Splitpanes } from 'splitpanes'
import 'splitpanes/dist/splitpanes.css'

// 列显隐定义（与表格列顺序一致，索引连续 0..9）
const COLUMN_DEFS = [
  { key: 0, label: '门店代码' },
  { key: 1, label: '门店全称' },
  { key: 2, label: '门店简称' },
  { key: 3, label: '门店地址' },
  { key: 4, label: '服务类型' },
  { key: 5, label: '经营类型' },
  { key: 6, label: '营业状态' },
  { key: 7, label: '启用状态' },
  { key: 8, label: '排序' },
  { key: 9, label: '创建时间' }
]

function emptyQuery(pageSize) {
  return {
    code: '',
    name: '',
    regionCode: '',
    areaCode: '',
    provinceCode: '',
    cityCode: '',
    countyCode: '',
    serviceType: '',
    state: '',
    enable: '',
    pageNum: 1,
    pageSize: pageSize || 10
  }
}

function emptyForm() {
  return {
    id: undefined,
    code: '',
    name: '',
    shortName: '',
    engName: '',
    formerName: '',
    storeFormat: null,
    serviceType: [],
    registeredCapital: '',
    showroomArea: '',
    groundArea: '',
    businessScope: '',
    orgCode: '',
    orgName: '',
    regionCode: '',
    regionName: '',
    areaCode: '',
    areaName: '',
    provinceCode: '',
    cityCode: '',
    countyCode: '',
    address: '',
    lon: '',
    lat: '',
    businessHours: '',
    tel: '',
    serviceTel: '',
    mobile: '',
    fax: '',
    zipcode: '',
    email: '',
    legalPerson: '',
    manager: '',
    state: '',
    enable: true,
    sort: 0,
    description: ''
  }
}

export default {
  name: 'Dealership',
  components: { StatusBadge, Splitpanes, Pane },
  data() {
    const validateHoursRule = (rule, value, callback) => {
      const message = validateBusinessHours(value)
      if (message) {
        callback(new Error(message))
      } else {
        callback()
      }
    }
    return {
      columns: loadListColumns('Dealership', COLUMN_DEFS),
      serviceTypeOptions: SERVICE_TYPE_OPTIONS,
      storeFormatOptions: STORE_FORMAT_OPTIONS,
      stateOptions: DEALERSHIP_STATE_OPTIONS,
      enableOptions: ENABLE_OPTIONS,
      loading: false,
      ids: [],
      selectedRows: [],
      single: true,
      multiple: true,
      showSearch: true,
      total: 0,
      dealershipList: [],
      orgOptions: [],
      orgList: [],
      regionList: [],
      areaList: [],
      orgReadOnly: false,
      regionReadOnly: false,
      areaReadOnly: false,
      title: '',
      open: false,
      submitting: false,
      isEdit: false,
      orgKey: '',
      currentNode: { data: null, node: null },
      dateRange: [],
      queryParams: emptyQuery(10),
      queryRegionProvinces: [],
      queryRegionCities: [],
      queryRegionCounties: [],
      formRegionProvinces: [],
      formRegionCities: [],
      formRegionCounties: [],
      form: emptyForm(),
      importOpen: false,
      importing: false,
      importFile: null,
      fileList: [],
      importResult: null,
      defaultProps: {
        children: 'children',
        label: 'label'
      },
      rules: {
        code: [
          { required: true, message: '门店代码不能为空', trigger: 'blur' },
          { max: 50, message: '门店代码长度不能超过50个字符', trigger: 'blur' }
        ],
        name: [
          { required: true, message: '门店全称不能为空', trigger: 'blur' },
          { max: 255, message: '门店全称长度不能超过255个字符', trigger: 'blur' }
        ],
        orgCode: [{ required: true, message: '组织不能为空', trigger: 'change' }],
        regionCode: [{ required: true, message: '大区不能为空', trigger: 'change' }],
        areaCode: [{ required: true, message: '小区不能为空', trigger: 'change' }],
        serviceType: [{ required: true, type: 'array', min: 1, message: '服务类型至少选择一项', trigger: 'change' }],
        state: [{ required: true, message: '营业状态不能为空', trigger: 'change' }],
        businessHours: [{ validator: validateHoursRule, trigger: 'blur' }],
        businessScope: [{ max: 255, message: '经营范围长度不能超过255个字符', trigger: 'blur' }],
        description: [{ max: 255, message: '备注长度不能超过255个字符', trigger: 'blur' }]
      }
    }
  },
  computed: {
    queryRegionOptions() {
      const orgs = this.orgOptions || []
      const regionCode = this.queryParams.regionCode
      if (regionCode) {
        for (let i = 0; i < orgs.length; i++) {
          const regions = orgs[i].children || []
          if (regions.some(item => item.id === regionCode)) return regions
        }
      }
      for (let i = 0; i < orgs.length; i++) {
        const regions = orgs[i].children || []
        if (regions.length > 0) return regions
      }
      return []
    },
    queryAreaOptions() {
      const regionCode = this.queryParams.regionCode
      if (!regionCode) {
        const areas = []
        this.queryRegionOptions.forEach(function(region) {
          const children = region.children || []
          children.forEach(function(area) {
            areas.push(area)
          })
        })
        return areas
      }
      const region = this.queryRegionOptions.find(item => item.id === regionCode)
      return region && region.children ? region.children : []
    }
  },
  watch: {
    orgKey(value) {
      if (this.$refs.tree) this.$refs.tree.filter(value)
    }
  },
  created() {
    this.getList()
    this.getOrgTree()
    this.loadQueryProvinces()
    this.loadFormProvinces()
  },
  methods: {
    normalizeServiceTypes,
    serviceTypeLabel,
    serviceTypeTag,
    storeFormatLabel,
    storeFormatTag,
    dealershipStateLabel,
    dealershipStateTag,
    enableLabel,
    enableTag,
    formatDealershipTime,
    /** 查询门店列表 */
    async getList() {
      this.loading = true
      const params = buildDealershipQuery(this.queryParams, this.dateRange)
      try {
        const response = await listDealership(params)
        this.dealershipList = (response.data && response.data.items) || []
        this.total = (response.data && response.data.total) || 0
      } catch (err) {
        this.dealershipList = []
        this.total = 0
      } finally {
        this.loading = false
      }
    },
    /** 查询组织下拉树结构 */
    async getOrgTree() {
      try {
        const res = await orgTreeSelect()
        this.orgOptions = (res && res.data) || []
      } catch (err) {
        this.orgOptions = []
      }
      this.orgList = this.orgOptions
    },
    /** 省市区选项加载（EDD-ORG regionOptions） */
    async loadQueryProvinces() {
      try {
        const res = await listRegionOptions({ level: 'PROVINCE', limit: 100 })
        this.queryRegionProvinces = (res && res.data) || []
      } catch (err) {
        this.queryRegionProvinces = []
        this.$modal.msgWarning('行政区划加载失败，不影响其他筛选条件')
      }
    },
    async loadQueryCities(provinceCode) {
      if (!provinceCode) {
        this.queryRegionCities = []
        return
      }
      try {
        const res = await listRegionOptions({ level: 'CITY', parentCode: provinceCode, limit: 100 })
        this.queryRegionCities = (res && res.data) || []
      } catch (err) {
        this.queryRegionCities = []
        this.$modal.msgWarning('行政区划加载失败，不影响其他筛选条件')
      }
    },
    async loadQueryCounties(cityCode) {
      if (!cityCode) {
        this.queryRegionCounties = []
        return
      }
      try {
        const res = await listRegionOptions({ level: 'COUNTY', parentCode: cityCode, limit: 100 })
        this.queryRegionCounties = (res && res.data) || []
      } catch (err) {
        this.queryRegionCounties = []
        this.$modal.msgWarning('行政区划加载失败，不影响其他筛选条件')
      }
    },
    async loadFormProvinces() {
      try {
        const res = await listRegionOptions({ level: 'PROVINCE', limit: 100 })
        this.formRegionProvinces = (res && res.data) || []
      } catch (err) {
        this.formRegionProvinces = []
      }
    },
    async loadFormCities(provinceCode) {
      if (!provinceCode) {
        this.formRegionCities = []
        return
      }
      try {
        const res = await listRegionOptions({ level: 'CITY', parentCode: provinceCode, limit: 100 })
        this.formRegionCities = (res && res.data) || []
      } catch (err) {
        this.formRegionCities = []
      }
    },
    async loadFormCounties(cityCode) {
      if (!cityCode) {
        this.formRegionCounties = []
        return
      }
      try {
        const res = await listRegionOptions({ level: 'COUNTY', parentCode: cityCode, limit: 100 })
        this.formRegionCounties = (res && res.data) || []
      } catch (err) {
        this.formRegionCounties = []
      }
    },
    handleQueryRegionChange() {
      this.queryParams.areaCode = ''
    },
    handleQueryProvinceChange(provinceCode) {
      this.queryParams.cityCode = ''
      this.queryParams.countyCode = ''
      this.queryRegionCities = []
      this.queryRegionCounties = []
      this.loadQueryCities(provinceCode)
    },
    handleQueryCityChange(cityCode) {
      this.queryParams.countyCode = ''
      this.queryRegionCounties = []
      this.loadQueryCounties(cityCode)
    },
    handleFormProvinceChange(provinceCode) {
      this.form.cityCode = ''
      this.form.countyCode = ''
      this.formRegionCities = []
      this.formRegionCounties = []
      this.loadFormCities(provinceCode)
    },
    handleFormCityChange(cityCode) {
      this.form.countyCode = ''
      this.formRegionCounties = []
      this.loadFormCounties(cityCode)
    },
    handleOrgChange(orgId) {
      this.form.regionCode = ''
      this.form.regionName = ''
      this.form.areaCode = ''
      this.form.areaName = ''
      this.regionList = []
      this.areaList = []
      const list = this.orgOptions || []
      const selected = list.find(item => item.id === orgId)
      if (selected) {
        this.form.orgName = selected.label
        this.regionList = selected.children || []
      }
    },
    handleRegionChange(regionId) {
      this.form.areaCode = ''
      this.form.areaName = ''
      this.areaList = []
      const selected = (this.regionList || []).find(item => item.id === regionId)
      if (selected) {
        this.form.regionName = selected.label
        this.areaList = selected.children || []
      }
    },
    handleAreaChange(areaId) {
      const selected = (this.areaList || []).find(item => item.id === areaId)
      if (selected) {
        this.form.areaName = selected.label
      }
    },
    filterNode(value, data) {
      if (!value) return true
      return data.label && data.label.indexOf(value) !== -1
    },
    findOrgInfoFromTree(orgCode, regionCode, areaCode) {
      const result = {
        orgCode: undefined,
        orgName: undefined,
        regionName: undefined,
        areaName: undefined,
        regionList: [],
        areaList: []
      }
      const orgs = this.orgOptions || []
      if (orgs.length === 0) return result
      let org = null
      if (orgCode) {
        org = orgs.find(item => item.id === orgCode) || null
      }
      if (!org) org = orgs[0]
      result.orgCode = org.id
      result.orgName = org.label
      result.regionList = org.children || []
      if (regionCode) {
        const region = result.regionList.find(item => item.id === regionCode)
        if (region) {
          result.regionName = region.label
          result.areaList = region.children || []
          if (areaCode) {
            const area = result.areaList.find(item => item.id === areaCode)
            if (area) result.areaName = area.label
          }
        }
      }
      return result
    },
    handleNodeClick(data, node) {
      this.currentNode = { data: data, node: node }
      if (data.type === 'REGION') {
        this.queryParams.regionCode = data.id
        this.queryParams.areaCode = ''
      } else if (data.type === 'AREA') {
        const parentRegion = node && node.parent ? node.parent.data : null
        this.queryParams.regionCode = parentRegion ? parentRegion.id : ''
        this.queryParams.areaCode = data.id
      } else {
        this.queryParams.regionCode = ''
        this.queryParams.areaCode = ''
      }
      this.handleQuery()
    },
    cancel() {
      this.open = false
      this.reset()
    },
    reset() {
      this.form = emptyForm()
      this.formRegionCities = []
      this.formRegionCounties = []
      this.$nextTick(() => {
        if (this.$refs.form) this.$refs.form.clearValidate()
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      const pageSize = this.queryParams.pageSize
      this.dateRange = []
      this.queryParams = emptyQuery(pageSize)
      this.queryRegionCities = []
      this.queryRegionCounties = []
      this.currentNode = { data: null, node: null }
      if (this.$refs.tree) this.$refs.tree.setCurrentKey(null)
      if (this.$refs.queryForm) this.$refs.queryForm.resetFields()
      this.handleQuery()
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection || []
      this.ids = selection.map(item => item.id)
      this.single = selection.length !== 1
      this.multiple = !selection.length
    },
    async handleAdd() {
      this.reset()
      this.isEdit = false
      this.title = '添加门店'
      this.orgReadOnly = false
      this.regionReadOnly = false
      this.areaReadOnly = false
      this.orgList = this.orgOptions || []
      this.regionList = []
      this.areaList = []
      const current = this.currentNode.data
      if (current) {
        const node = this.currentNode.node
        if (current.type === 'ORG') {
          this.$set(this.form, 'orgCode', current.id)
          this.$set(this.form, 'orgName', current.label)
          this.orgReadOnly = true
          this.regionList = current.children || []
        } else if (current.type === 'REGION') {
          this.$set(this.form, 'orgCode', node && node.parent ? node.parent.data.id : '')
          this.$set(this.form, 'orgName', node && node.parent ? node.parent.data.label : '')
          this.$set(this.form, 'regionCode', current.id)
          this.$set(this.form, 'regionName', current.label)
          this.orgReadOnly = true
          this.regionReadOnly = true
          this.areaList = current.children || []
        } else if (current.type === 'AREA') {
          this.$set(this.form, 'orgCode', node && node.parent && node.parent.parent ? node.parent.parent.data.id : '')
          this.$set(this.form, 'orgName', node && node.parent && node.parent.parent ? node.parent.parent.data.label : '')
          this.$set(this.form, 'regionCode', node && node.parent ? node.parent.data.id : '')
          this.$set(this.form, 'regionName', node && node.parent ? node.parent.data.label : '')
          this.$set(this.form, 'areaCode', current.id)
          this.$set(this.form, 'areaName', current.label)
          this.orgReadOnly = true
          this.regionReadOnly = true
          this.areaReadOnly = true
        }
      }
      this.open = true
      if (this.formRegionProvinces.length === 0) this.loadFormProvinces()
    },
    async handleUpdate(row) {
      const targetId = row && row.id ? row.id : this.ids[0]
      if (!targetId) {
        this.$modal.msgWarning('请选择要修改的门店')
        return
      }
      this.reset()
      this.isEdit = true
      this.title = '修改门店'
      this.orgReadOnly = false
      this.regionReadOnly = false
      this.areaReadOnly = false
      this.orgList = this.orgOptions || []
      try {
        const res = await getDealership(targetId)
        const data = (res && res.data) || {}
        const form = emptyForm()
        Object.keys(form).forEach(function(key) {
          if (data[key] !== undefined && data[key] !== null) form[key] = data[key]
        })
        form.id = data.id !== undefined ? data.id : targetId
        form.serviceType = normalizeServiceTypes(data.serviceType)
        form.storeFormat = data.storeFormat === null || data.storeFormat === undefined || data.storeFormat === ''
          ? null
          : Number(data.storeFormat)
        form.enable = !(data.enable === false || data.enable === 'false' || data.enable === 0)
        form.sort = data.sort === null || data.sort === undefined || data.sort === '' ? 0 : Number(data.sort)
        this.form = form
        const orgInfo = this.findOrgInfoFromTree(this.form.orgCode, this.form.regionCode, this.form.areaCode)
        if (!this.form.orgCode && orgInfo.orgCode) this.form.orgCode = orgInfo.orgCode
        this.form.orgName = orgInfo.orgName || ''
        this.form.regionName = orgInfo.regionName || ''
        this.form.areaName = orgInfo.areaName || ''
        this.regionList = orgInfo.regionList || []
        this.areaList = orgInfo.areaList || []
        this.open = true
        if (this.formRegionProvinces.length === 0) await this.loadFormProvinces()
        if (this.form.provinceCode) await this.loadFormCities(this.form.provinceCode)
        if (this.form.cityCode) await this.loadFormCounties(this.form.cityCode)
      } catch (err) {
        // 错误由响应拦截器统一提示
      }
    },
    submitForm() {
      this.$refs.form.validate(valid => {
        if (!valid) return
        const errors = validateDealershipForm(this.form)
        const errorKeys = Object.keys(errors)
        if (errorKeys.length > 0) {
          this.$modal.msgWarning(errors[errorKeys[0]])
          return
        }
        const mode = this.isEdit ? 'edit' : 'add'
        const payload = buildDealershipPayload(this.form, mode)
        this.submitting = true
        const request = this.isEdit ? updateDealership(payload) : addDealership(payload)
        request.then(() => {
          this.$modal.msgSuccess(this.isEdit ? '修改成功' : '新增成功')
          this.open = false
          this.getList()
        }).catch(() => {
          // 保留弹窗与输入，由拦截器提示可读错误
        }).finally(() => {
          this.submitting = false
        })
      })
    },
    handleDelete(row) {
      let ids = []
      let label = ''
      if (row && row.id) {
        ids = [row.id]
        label = (row.code ? row.code + ' ' : '') + (row.name || '')
      } else {
        ids = this.ids.slice()
        label = this.selectedRows.map(item => item.code || item.name || '').filter(Boolean).join('、')
      }
      if (ids.length === 0) {
        this.$modal.msgWarning('请选择要删除的门店')
        return
      }
      const display = label || ids.join(',')
      this.$modal.confirm(
        '确认删除门店「' + display + '」？删除后门店基础资料将不再在列表展示（逻辑删除保留历史数据）'
      ).then(() => {
        return delDealership(ids.join(','))
      }).then(() => {
        this.$modal.msgSuccess('删除成功')
        this.getList()
      }).catch(() => {})
    },
    handleExport() {
      const params = buildDealershipQuery(this.queryParams, this.dateRange, { paging: false })
      this.download('/edd-org/api/mpt/dealership/v1/export', params, `dealership_${Date.now()}.xlsx`)
    },
    handleImport() {
      this.importFile = null
      this.fileList = []
      this.importResult = null
      this.importOpen = true
      this.$nextTick(() => {
        if (this.$refs.upload) this.$refs.upload.clearFiles()
      })
    },
    handleFileChange(file, fileList) {
      this.importFile = file.raw || file
      this.fileList = (fileList || []).slice(-1)
    },
    handleFileRemove() {
      this.importFile = null
      this.fileList = []
    },
    downloadTemplate() {
      this.download('/edd-org/api/mpt/dealership/v1/importTemplate', {}, `dealership_template_${Date.now()}.xlsx`)
    },
    submitImport() {
      if (!this.importFile) {
        this.$modal.msgWarning('请先选择要导入的 Excel 文件')
        return
      }
      this.importing = true
      importDealership(this.importFile).then(res => {
        const summary = summarizeImportResult(res)
        this.importResult = summary
        if (summary.success) {
          this.$modal.msgSuccess('导入成功')
          this.getList()
        } else {
          this.$modal.msgWarning('导入存在失败行，请查看失败原因')
        }
      }).catch(() => {
        // 保留文件与弹窗，由拦截器提示可读错误
      }).finally(() => {
        this.importing = false
      })
    },
    closeImport() {
      this.importOpen = false
      this.importFile = null
      this.fileList = []
      this.importResult = null
      if (this.$refs.upload) this.$refs.upload.clearFiles()
    }
  }
}
</script>

<style scoped lang="scss">
.service-type-badges {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: nowrap;
  gap: 4px;
  white-space: nowrap;
}

.service-type-badges .service-type-badge {
  flex-shrink: 0;
}

.import-toolbar {
  margin-bottom: 12px;
}

.import-result {
  margin-top: 16px;

  .import-summary {
    margin: 8px 0;
    color: #475569;
    font-size: 13px;
  }
}
</style>
