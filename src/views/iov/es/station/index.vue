<template>
  <div class="app-container">
    <div v-hasPermi="['iov:es:station:list']">
      <el-form v-show="showSearch" ref="queryForm" :model="queryParams" size="small" :inline="true" label-width="88px">
        <el-form-item label="站点名称" prop="nameKeyword">
          <el-input v-model="queryParams.nameKeyword" placeholder="请输入站点名称关键字" clearable style="width: 200px" @keyup.enter.native="handleQuery" />
        </el-form-item>
        <el-form-item label="站点编码" prop="stationCode">
          <el-input v-model="queryParams.stationCode" placeholder="请输入站点编码" clearable style="width: 180px" @keyup.enter.native="handleQuery" />
        </el-form-item>
        <el-form-item label="行政区划" prop="adcode">
          <el-input v-model="queryParams.adcode" placeholder="行政区划代码或名称" clearable style="width: 220px" @keyup.enter.native="handleQuery" />
        </el-form-item>
        <el-form-item label="来源标识" prop="sourceId">
          <source-select v-model="queryParams.sourceId" placeholder="请选择来源" style="width: 250px" />
        </el-form-item>
        <el-form-item label="上下架" prop="status">
          <el-select v-model="queryParams.status" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="item in stationStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="营业状态" prop="businessStatus">
          <el-select v-model="queryParams.businessStatus" placeholder="全部" clearable style="width: 140px">
            <el-option v-for="item in businessStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
          <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>

      <el-row :gutter="10" class="mb8">
        <el-col :span="1.5">
          <el-button v-hasPermi="['iov:es:station:add']" type="primary" plain icon="el-icon-plus" size="mini" @click="handleAdd">新增站点</el-button>
        </el-col>
        <right-toolbar :show-search.sync="showSearch" :columns="columns" @queryTable="getList" />
      </el-row>

      <el-table v-loading="loading" :data="stationList">
        <el-table-column v-if="columns[0].visible" label="站点编码" prop="stationCode" min-width="140" show-overflow-tooltip />
        <el-table-column v-if="columns[1].visible" label="站点名称" prop="stationName" min-width="150" show-overflow-tooltip />
        <el-table-column v-if="columns[2].visible" label="行政区划" min-width="150">
          <template slot-scope="scope">
            <span>{{ scope.row.adcode || '--' }}</span>
            <span v-if="scope.row.regionName">（{{ scope.row.regionName }}）</span>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[3].visible" label="来源标识" min-width="150" show-overflow-tooltip>
          <template slot-scope="scope">
            <span>{{ sourceText(scope.row.sourceId) }}</span>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[4].visible" label="上下架状态" width="100" align="center">
          <template slot-scope="scope">
            <el-tag :type="tagOf(stationStatusOptions, scope.row.status)" size="mini">{{ labelOf(stationStatusOptions, scope.row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[5].visible" label="营业状态" width="100" align="center">
          <template slot-scope="scope">
            <el-tag :type="tagOf(businessStatusOptions, scope.row.businessStatus)" size="mini">{{ labelOf(businessStatusOptions, scope.row.businessStatus) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="columns[6].visible" label="详细地址" prop="address" min-width="180" show-overflow-tooltip />
        <el-table-column v-if="columns[7].visible" label="服务电话" prop="servicePhone" width="130" />
        <el-table-column v-if="columns[8].visible" label="来源更新时间" width="160" align="center">
          <template slot-scope="scope">
            <span>{{ timeText(scope.row.sourceUpdateTime) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="300" align="center" fixed="right" class-name="small-padding fixed-width">
          <template slot-scope="scope">
            <el-button v-hasPermi="['iov:es:station:query']" type="text" size="mini" icon="el-icon-view" @click="handleDetail(scope.row)">查看</el-button>
            <el-button v-hasPermi="['iov:es:station:edit']" type="text" size="mini" icon="el-icon-edit" @click="handleEdit(scope.row)">编辑</el-button>
            <el-button v-if="scope.row.status !== 'PUBLISHED'" v-hasPermi="['iov:es:station:publish']" type="text" size="mini" icon="el-icon-upload2" @click="handlePublish(scope.row)">上架</el-button>
            <el-button v-if="scope.row.status === 'PUBLISHED'" v-hasPermi="['iov:es:station:offline']" type="text" size="mini" icon="el-icon-download" @click="handleOffline(scope.row)">下架</el-button>
            <el-button v-hasPermi="['iov:es:station:delete']" type="text" size="mini" icon="el-icon-delete" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <pagination v-show="total > 0" :total="total" :page.sync="queryParams.pageNum" :limit.sync="queryParams.pageSize" @pagination="getList" />
    </div>

    <!-- 站点新增/编辑弹窗 -->
    <el-dialog :title="stationFormTitle" :visible.sync="stationFormOpen" width="880px" append-to-body :close-on-click-modal="false">
      <el-alert title="坐标口径：请输入声明坐标系（coordinateSystem）下的原始坐标，提交后由后端按所选坐标系归一化为 WGS-84 存储；入口坐标为 WGS-84（可选）。" type="info" :closable="false" show-icon style="margin-bottom: 12px" />
      <el-form ref="stationForm" :model="stationForm" :rules="stationRules" label-width="120px">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="站点编码" prop="stationCode">
              <el-input v-model="stationForm.stationCode" placeholder="请输入内部站点编码（全局唯一）" maxlength="64" :disabled="!!stationForm.id" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="站点名称" prop="stationName">
              <el-input v-model="stationForm.stationName" placeholder="请输入站点名称" maxlength="128" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="来源标识" prop="sourceId">
              <source-select v-model="stationForm.sourceId" placeholder="请选择来源（可选）" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="外部站点标识" prop="externalId">
              <el-input v-model="stationForm.externalId" placeholder="外部站点标识（可选）" maxlength="64" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="24">
            <el-form-item label="行政区划" prop="adcode">
              <region-select
                v-model="stationForm.adcode"
                :region-name="stationForm.regionName"
                placeholder="请选择省/市/区县"
                @region-change="handleRegionChange"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="24">
            <el-form-item label="区域名称" prop="regionName">
              <el-input v-model="stationForm.regionName" placeholder="选择区划后自动带出，可微调" maxlength="128" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="24">
            <el-form-item label="详细地址" prop="address">
              <el-input v-model="stationForm.address" placeholder="请输入详细地址（上架必填）" maxlength="255" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="经度（原始）" prop="longitude">
              <el-input v-model="stationForm.longitude" placeholder="例如 114.057868" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="纬度（原始）" prop="latitude">
              <el-input v-model="stationForm.latitude" placeholder="例如 22.543099" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="声明坐标系" prop="coordinateSystem">
              <el-select v-model="stationForm.coordinateSystem" placeholder="请选择坐标系" style="width: 100%">
                <el-option v-for="item in coordinateSystemOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="营业状态" prop="businessStatus">
              <el-select v-model="stationForm.businessStatus" placeholder="请选择营业状态" style="width: 100%">
                <el-option v-for="item in businessStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="入口经度" prop="entranceLongitude">
              <el-input v-model="stationForm.entranceLongitude" placeholder="WGS-84 入口经度（可选）" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="入口纬度" prop="entranceLatitude">
              <el-input v-model="stationForm.entranceLatitude" placeholder="WGS-84 入口纬度（可选）" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="营业时间" prop="businessHours">
              <el-input v-model="stationForm.businessHours" placeholder="例如 00:00-24:00" maxlength="64" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="服务电话" prop="servicePhone">
              <el-input v-model="stationForm.servicePhone" placeholder="请输入服务电话" maxlength="32" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="24">
            <el-form-item label="停车说明" prop="parkingInfo">
              <el-input v-model="stationForm.parkingInfo" type="textarea" :rows="2" placeholder="停车费及说明（留空=未知）" maxlength="255" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="来源更新时间" prop="sourceUpdateTime">
              <el-date-picker v-model="stationForm.sourceUpdateTime" type="datetime" value-format="yyyy-MM-dd HH:mm:ss" placeholder="选填" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="stationSubmitting" @click="submitStationForm">确 定</el-button>
        <el-button @click="stationFormOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 站点详情抽屉：价格 + 桩/枪层级 -->
    <el-drawer title="站点详情" :visible.sync="detailOpen" direction="rtl" size="760px" :append-to-body="true" :destroy-on-close="false">
      <div v-loading="detailLoading" class="es-drawer-body">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="站点编码">{{ detailStation.stationCode || '--' }}</el-descriptions-item>
          <el-descriptions-item label="站点名称">{{ detailStation.stationName || '--' }}</el-descriptions-item>
          <el-descriptions-item label="上下架状态">
            <el-tag :type="tagOf(stationStatusOptions, detailStation.status)" size="mini">{{ labelOf(stationStatusOptions, detailStation.status) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="营业状态">
            <el-tag :type="tagOf(businessStatusOptions, detailStation.businessStatus)" size="mini">{{ labelOf(businessStatusOptions, detailStation.businessStatus) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="行政区划">{{ detailStation.adcode || '--' }} {{ detailStation.regionName || '' }}</el-descriptions-item>
          <el-descriptions-item label="来源标识">{{ sourceText(detailStation.sourceId) }}</el-descriptions-item>
          <el-descriptions-item label="详细地址" :span="2">{{ detailStation.address || '--' }}</el-descriptions-item>
          <el-descriptions-item label="WGS-84 经度">{{ coordinateText(detailStation.longitude) }}</el-descriptions-item>
          <el-descriptions-item label="WGS-84 纬度">{{ coordinateText(detailStation.latitude) }}</el-descriptions-item>
          <el-descriptions-item label="原始经度">{{ coordinateText(detailStation.origLongitude) }}</el-descriptions-item>
          <el-descriptions-item label="原始纬度">{{ coordinateText(detailStation.origLatitude) }}</el-descriptions-item>
          <el-descriptions-item label="声明坐标系">{{ detailStation.coordinateSystem || '--' }}</el-descriptions-item>
          <el-descriptions-item label="入口坐标">{{ coordinateText(detailStation.entranceLongitude) }}, {{ coordinateText(detailStation.entranceLatitude) }}</el-descriptions-item>
          <el-descriptions-item label="营业时间">{{ detailStation.businessHours || '--' }}</el-descriptions-item>
          <el-descriptions-item label="服务电话">{{ detailStation.servicePhone || '--' }}</el-descriptions-item>
          <el-descriptions-item label="停车说明" :span="2">{{ detailStation.parkingInfo || '未知' }}</el-descriptions-item>
          <el-descriptions-item label="外部标识">{{ detailStation.externalId || '--' }}</el-descriptions-item>
          <el-descriptions-item label="来源更新时间">{{ timeText(detailStation.sourceUpdateTime) }}</el-descriptions-item>
        </el-descriptions>

        <div v-hasPermi="['iov:es:price:query']" class="es-section">
          <div class="es-section-header">
            <span class="es-section-title">站点价格</span>
            <div>
              <el-tag :type="priceKnown ? 'success' : 'info'" size="mini">{{ priceKnown ? '价格已知' : '价格未知' }}</el-tag>
              <el-button v-hasPermi="['iov:es:price:edit']" type="text" size="mini" icon="el-icon-edit" @click="openPriceEdit">编辑价格</el-button>
            </div>
          </div>
          <el-descriptions :column="3" border size="small">
            <el-descriptions-item label="电费（元/度）">{{ moneyText(detailPrice && detailPrice.electricityFee) }}</el-descriptions-item>
            <el-descriptions-item label="服务费（元/度）">{{ moneyText(detailPrice && detailPrice.serviceFee) }}</el-descriptions-item>
            <el-descriptions-item label="币种/单位">{{ (detailPrice && detailPrice.currency) || '--' }} / {{ (detailPrice && detailPrice.unit) || '--' }}</el-descriptions-item>
            <el-descriptions-item label="生效时间">{{ timeText(detailPrice && detailPrice.effectiveTime) }}</el-descriptions-item>
            <el-descriptions-item label="计价说明" :span="2">{{ (detailPrice && detailPrice.priceDesc) || '--' }}</el-descriptions-item>
            <el-descriptions-item label="价格来源">{{ (detailPrice && detailPrice.sourceId) || '随站点来源' }}</el-descriptions-item>
            <el-descriptions-item label="价格更新时间">{{ timeText(detailPrice && detailPrice.sourceUpdateTime) }}</el-descriptions-item>
          </el-descriptions>
        </div>

        <div v-hasPermi="['iov:es:pile:list']" class="es-section">
          <div class="es-section-header">
            <span class="es-section-title">桩与枪层级</span>
            <div>
              <el-button v-hasPermi="['iov:es:pile:add']" type="primary" plain size="mini" icon="el-icon-plus" @click="openPileAdd">新增桩</el-button>
              <el-button size="mini" icon="el-icon-refresh" @click="loadPiles">刷新</el-button>
            </div>
          </div>
          <el-table :data="detailPiles" row-key="id" size="small" @expand-change="handlePileExpand">
            <el-table-column type="expand">
              <template slot-scope="scope">
                <div v-hasPermi="['iov:es:gun:list']" class="es-gun-panel">
                  <div class="es-gun-header">
                    <span>枪列表（{{ (scope.row.guns || []).length }}）</span>
                    <el-button v-hasPermi="['iov:es:gun:add']" type="primary" plain size="mini" icon="el-icon-plus" @click="openGunAdd(scope.row)">新增枪</el-button>
                  </div>
                  <el-table :data="scope.row.guns || []" size="mini">
                    <el-table-column label="枪编码" prop="gunCode" min-width="120" />
                    <el-table-column label="接口标准" prop="interfaceStandard" min-width="120" />
                    <el-table-column label="来源" min-width="130" show-overflow-tooltip>
                      <template slot-scope="gunScope">
                        <span>{{ sourceText(gunScope.row.sourceId) }}</span>
                      </template>
                    </el-table-column>
                    <el-table-column label="额定功率(kW)" prop="ratedPower" width="100" />
                    <el-table-column label="电压范围" prop="voltageRange" width="110" />
                    <el-table-column label="电流范围" prop="currentRange" width="110" />
                    <el-table-column label="启停用" width="80" align="center">
                      <template slot-scope="gunScope">
                        <el-tag :type="tagOf(entityStatusOptions, gunScope.row.status)" size="mini">{{ labelOf(entityStatusOptions, gunScope.row.status) }}</el-tag>
                      </template>
                    </el-table-column>
                    <el-table-column label="枪状态" width="90" align="center">
                      <template slot-scope="gunScope">
                        <el-tag v-if="gunScope.row.gunStatus" :type="tagOf(gunStatusOptions, gunScope.row.gunStatus.status)" size="mini">{{ labelOf(gunStatusOptions, gunScope.row.gunStatus.status) }}</el-tag>
                        <span v-else>--</span>
                      </template>
                    </el-table-column>
                    <el-table-column label="操作" width="300" align="center" fixed="right">
                      <template slot-scope="gunScope">
                        <el-button v-hasPermi="['iov:es:gun:query']" type="text" size="mini" @click="openGunDetail(gunScope.row)">查看</el-button>
                        <el-button v-hasPermi="['iov:es:gun:edit']" type="text" size="mini" @click="openGunEdit(scope.row, gunScope.row)">编辑</el-button>
                        <el-button v-if="gunScope.row.status !== 'ENABLED'" v-hasPermi="['iov:es:gun:enable']" type="text" size="mini" @click="handleGunEnable(scope.row, gunScope.row)">启用</el-button>
                        <el-button v-if="gunScope.row.status === 'ENABLED'" v-hasPermi="['iov:es:gun:disable']" type="text" size="mini" @click="handleGunDisable(scope.row, gunScope.row)">停用</el-button>
                        <el-button v-hasPermi="['iov:es:gun:delete']" type="text" size="mini" @click="handleGunDelete(scope.row, gunScope.row)">删除</el-button>
                      </template>
                    </el-table-column>
                  </el-table>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="桩编码" prop="pileCode" min-width="130" />
            <el-table-column label="桩名称" prop="pileName" min-width="120" show-overflow-tooltip />
            <el-table-column label="来源" min-width="130" show-overflow-tooltip>
              <template slot-scope="scope">
                <span>{{ sourceText(scope.row.sourceId) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="设备类型" width="100" align="center">
              <template slot-scope="scope">
                <el-tag :type="tagOf(deviceTypeOptions, scope.row.deviceType)" size="mini">{{ labelOf(deviceTypeOptions, scope.row.deviceType) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="额定功率(kW)" prop="ratedPower" width="100" align="center" />
            <el-table-column label="启停用" width="80" align="center">
              <template slot-scope="scope">
                <el-tag :type="tagOf(entityStatusOptions, scope.row.status)" size="mini">{{ labelOf(entityStatusOptions, scope.row.status) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="260" align="center" fixed="right">
              <template slot-scope="scope">
                <el-button v-hasPermi="['iov:es:pile:query']" type="text" size="mini" @click="openPileDetail(scope.row)">查看</el-button>
                <el-button v-hasPermi="['iov:es:pile:edit']" type="text" size="mini" @click="openPileEdit(scope.row)">编辑</el-button>
                <el-button v-if="scope.row.status !== 'ENABLED'" v-hasPermi="['iov:es:pile:enable']" type="text" size="mini" @click="handlePileEnable(scope.row)">启用</el-button>
                <el-button v-if="scope.row.status === 'ENABLED'" v-hasPermi="['iov:es:pile:disable']" type="text" size="mini" @click="handlePileDisable(scope.row)">停用</el-button>
                <el-button v-hasPermi="['iov:es:pile:delete']" type="text" size="mini" @click="handlePileDelete(scope.row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="!detailPiles.length" description="暂无桩数据" :image-size="60" />
        </div>
      </div>
    </el-drawer>

    <!-- 桩新增/编辑弹窗 -->
    <el-dialog :title="pileFormTitle" :visible.sync="pileFormOpen" width="640px" append-to-body :close-on-click-modal="false">
      <el-form ref="pileForm" :model="pileForm" :rules="pileRules" label-width="110px">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="桩编码" prop="pileCode">
              <el-input v-model="pileForm.pileCode" placeholder="请输入内部桩编码" maxlength="64" :disabled="!!pileForm.id" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="桩名称" prop="pileName">
              <el-input v-model="pileForm.pileName" placeholder="请输入设备名称" maxlength="128" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="设备类型" prop="deviceType">
              <el-select v-model="pileForm.deviceType" placeholder="请选择设备类型" style="width: 100%">
                <el-option v-for="item in deviceTypeOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="额定功率(kW)" prop="ratedPower">
              <el-input v-model="pileForm.ratedPower" placeholder="例如 120.00" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="生产商" prop="manufacturer">
              <el-input v-model="pileForm.manufacturer" placeholder="请输入生产商" maxlength="128" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="来源标识" prop="sourceId">
              <source-select v-model="pileForm.sourceId" placeholder="请选择来源（可选）" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="外部设备标识" prop="externalId">
              <el-input v-model="pileForm.externalId" placeholder="可选" maxlength="64" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="来源更新时间" prop="sourceUpdateTime">
              <el-date-picker v-model="pileForm.sourceUpdateTime" type="datetime" value-format="yyyy-MM-dd HH:mm:ss" placeholder="选填" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="pileSubmitting" @click="submitPileForm">确 定</el-button>
        <el-button @click="pileFormOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 枪新增/编辑弹窗 -->
    <el-dialog :title="gunFormTitle" :visible.sync="gunFormOpen" width="680px" append-to-body :close-on-click-modal="false">
      <el-form ref="gunForm" :model="gunForm" :rules="gunRules" label-width="110px">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="枪编码" prop="gunCode">
              <el-input v-model="gunForm.gunCode" placeholder="请输入内部枪编码" maxlength="64" :disabled="!!gunForm.id" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="接口标准" prop="interfaceStandard">
              <el-select v-model="gunForm.interfaceStandard" placeholder="请选择接口标准" filterable style="width: 100%">
                <el-option v-for="item in interfaceStandardOptions" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="额定功率(kW)" prop="ratedPower">
              <el-input v-model="gunForm.ratedPower" placeholder="例如 60.00" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="电压范围" prop="voltageRange">
              <el-input v-model="gunForm.voltageRange" placeholder="例如 500-750V" maxlength="64" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="电流范围" prop="currentRange">
              <el-input v-model="gunForm.currentRange" placeholder="例如 0-250A" maxlength="64" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="来源标识" prop="sourceId">
              <source-select v-model="gunForm.sourceId" placeholder="请选择来源（可选）" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="外部接口标识" prop="externalId">
              <el-input v-model="gunForm.externalId" placeholder="可选" maxlength="64" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="来源更新时间" prop="sourceUpdateTime">
              <el-date-picker v-model="gunForm.sourceUpdateTime" type="datetime" value-format="yyyy-MM-dd HH:mm:ss" placeholder="选填" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="gunSubmitting" @click="submitGunForm">确 定</el-button>
        <el-button @click="gunFormOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 站点价格编辑弹窗 -->
    <el-dialog title="编辑站点价格" :visible.sync="priceFormOpen" width="560px" append-to-body :close-on-click-modal="false">
      <el-alert title="电费与服务费精度两位小数，留空表示未知；停车费请在站点编辑中维护（parkingInfo）；币种/单位固定 CNY/元/度。" type="info" :closable="false" show-icon style="margin-bottom: 12px" />
      <el-form ref="priceForm" :model="priceForm" :rules="priceRules" label-width="120px">
        <el-form-item label="电费(元/度)" prop="electricityFee">
          <el-input v-model="priceForm.electricityFee" placeholder="留空=未知，最多两位小数" />
        </el-form-item>
        <el-form-item label="服务费(元/度)" prop="serviceFee">
          <el-input v-model="priceForm.serviceFee" placeholder="留空=未知，最多两位小数" />
        </el-form-item>
        <el-form-item label="生效时间" prop="effectiveTime">
          <el-date-picker v-model="priceForm.effectiveTime" type="datetime" value-format="yyyy-MM-dd HH:mm:ss" placeholder="选填" style="width: 100%" />
        </el-form-item>
        <el-form-item label="计价说明" prop="priceDesc">
          <el-input v-model="priceForm.priceDesc" type="textarea" :rows="3" placeholder="请输入计价说明（可选）" maxlength="255" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" :loading="priceSubmitting" @click="submitPriceForm">确 定</el-button>
        <el-button @click="priceFormOpen = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 桩详情弹窗 -->
    <el-dialog title="桩详情" :visible.sync="pileDetailOpen" width="600px" append-to-body>
      <el-descriptions :column="2" border size="small">
        <el-descriptions-item label="桩编码">{{ pileDetail.pileCode || '--' }}</el-descriptions-item>
        <el-descriptions-item label="桩名称">{{ pileDetail.pileName || '--' }}</el-descriptions-item>
        <el-descriptions-item label="设备类型">{{ labelOf(deviceTypeOptions, pileDetail.deviceType) }}</el-descriptions-item>
        <el-descriptions-item label="额定功率(kW)">{{ pileDetail.ratedPower === null || pileDetail.ratedPower === undefined ? '--' : pileDetail.ratedPower }}</el-descriptions-item>
        <el-descriptions-item label="生产商">{{ pileDetail.manufacturer || '--' }}</el-descriptions-item>
        <el-descriptions-item label="启停用">
          <el-tag :type="tagOf(entityStatusOptions, pileDetail.status)" size="mini">{{ labelOf(entityStatusOptions, pileDetail.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="来源标识">{{ sourceText(pileDetail.sourceId) }}</el-descriptions-item>
        <el-descriptions-item label="外部设备标识">{{ pileDetail.externalId || '--' }}</el-descriptions-item>
        <el-descriptions-item label="来源更新时间" :span="2">{{ timeText(pileDetail.sourceUpdateTime) }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>

    <!-- 枪详情弹窗 -->
    <el-dialog title="枪详情" :visible.sync="gunDetailOpen" width="600px" append-to-body>
      <el-descriptions :column="2" border size="small">
        <el-descriptions-item label="枪编码">{{ gunDetail.gunCode || '--' }}</el-descriptions-item>
        <el-descriptions-item label="接口标准">{{ gunDetail.interfaceStandard || '--' }}</el-descriptions-item>
        <el-descriptions-item label="额定功率(kW)">{{ gunDetail.ratedPower === null || gunDetail.ratedPower === undefined ? '--' : gunDetail.ratedPower }}</el-descriptions-item>
        <el-descriptions-item label="启停用">
          <el-tag :type="tagOf(entityStatusOptions, gunDetail.status)" size="mini">{{ labelOf(entityStatusOptions, gunDetail.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="电压范围">{{ gunDetail.voltageRange || '--' }}</el-descriptions-item>
        <el-descriptions-item label="电流范围">{{ gunDetail.currentRange || '--' }}</el-descriptions-item>
        <el-descriptions-item label="来源标识">{{ sourceText(gunDetail.sourceId) }}</el-descriptions-item>
        <el-descriptions-item label="外部接口标识">{{ gunDetail.externalId || '--' }}</el-descriptions-item>
        <el-descriptions-item label="来源更新时间" :span="2">{{ timeText(gunDetail.sourceUpdateTime) }}</el-descriptions-item>
      </el-descriptions>
      <div v-if="gunDetail.gunStatus" class="es-section">
        <div class="es-section-header">
          <span class="es-section-title">枪状态</span>
        </div>
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="状态">
            <el-tag :type="tagOf(gunStatusOptions, gunDetail.gunStatus.status)" size="mini">{{ labelOf(gunStatusOptions, gunDetail.gunStatus.status) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="状态时间">{{ timeText(gunDetail.gunStatus.statusTime) }}</el-descriptions-item>
          <el-descriptions-item label="模拟标记">{{ gunDetail.gunStatus.simulated ? '模拟' : '真实/未知' }}</el-descriptions-item>
          <el-descriptions-item label="是否有效">{{ gunDetail.gunStatus.valid === false ? '已过期（视为未知）' : '有效' }}</el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from '@/utils/listColumns'
import {
  STATION_STATUS_OPTIONS,
  BUSINESS_STATUS_OPTIONS,
  ENTITY_STATUS_OPTIONS,
  GUN_STATUS_OPTIONS,
  DEVICE_TYPE_OPTIONS,
  COORDINATE_SYSTEM_OPTIONS,
  optionLabel,
  optionTag,
  formatMoney,
  isValidFee,
  normalizeQuery,
  normalizeOptions,
  buildStationPayload,
  buildPilePayload,
  buildGunPayload,
  buildPricePayload,
  normalizeSourceOptions,
  buildSourceSearchParams,
  formatSourceDisplay,
  hasPermission,
  isPriceKnown
} from '../esMeta'
import SourceSelect from '../components/SourceSelect.vue'
import RegionSelect from '../components/RegionSelect.vue'
import { listSource } from '@/api/iov/es/source'
import {
  listStation,
  getStation,
  addStation,
  updateStation,
  publishStation,
  offlineStation,
  deleteStation
} from '@/api/iov/es/station'
import {
  listPile,
  getPile,
  addPile,
  updatePile,
  enablePile,
  disablePile,
  deletePile
} from '@/api/iov/es/pile'
import {
  listGun,
  getGun,
  addGun,
  updateGun,
  enableGun,
  disableGun,
  deleteGun
} from '@/api/iov/es/gun'
import { getStationPrice, updateStationPrice } from '@/api/iov/es/price'
import { getInterfaceStandardOptions } from '@/api/iov/es/dict'

const COLUMN_DEFS = [
  { key: 0, label: '站点编码' },
  { key: 1, label: '站点名称' },
  { key: 2, label: '行政区划' },
  { key: 3, label: '来源标识' },
  { key: 4, label: '上下架状态' },
  { key: 5, label: '营业状态' },
  { key: 6, label: '详细地址' },
  { key: 7, label: '服务电话' },
  { key: 8, label: '来源更新时间' }
]

const validateAdcode = (rule, value, callback) => {
  const text = value === null || value === undefined ? '' : String(value).trim()
  if (text === '' || /^\d{6}$/.test(text)) {
    callback()
    return
  }
  callback(new Error('行政区划代码须为6位数字'))
}

const validateCoordinate = (min, max, name) => (rule, value, callback) => {
  const text = value === null || value === undefined ? '' : String(value).trim()
  if (text === '') {
    callback()
    return
  }
  if (!/^-?\d+(\.\d{1,6})?$/.test(text)) {
    callback(new Error(name + '最多6位小数'))
    return
  }
  const number = Number(text)
  if (number < min || number > max) {
    callback(new Error(name + '须在 ' + min + ' ~ ' + max + ' 之间'))
    return
  }
  callback()
}

const validateFee = (rule, value, callback) => {
  if (isValidFee(value)) {
    callback()
    return
  }
  callback(new Error('请输入非负金额，最多两位小数'))
}

const emptyStationForm = () => ({
  id: undefined,
  stationCode: '',
  sourceId: '',
  stationName: '',
  adcode: '',
  regionName: '',
  address: '',
  longitude: '',
  latitude: '',
  coordinateSystem: 'WGS84',
  entranceLongitude: '',
  entranceLatitude: '',
  businessHours: '',
  servicePhone: '',
  parkingInfo: '',
  businessStatus: 'UNKNOWN',
  externalId: '',
  sourceUpdateTime: null
})

function stationToForm(data) {
  const source = data || {}
  const hasOrigLng = source.origLongitude !== null && source.origLongitude !== undefined
  const hasOrigLat = source.origLatitude !== null && source.origLatitude !== undefined
  return {
    id: source.id,
    stationCode: source.stationCode || '',
    sourceId: source.sourceId || '',
    stationName: source.stationName || '',
    adcode: source.adcode || '',
    regionName: source.regionName || '',
    address: source.address || '',
    longitude: hasOrigLng ? source.origLongitude : (source.longitude === null || source.longitude === undefined ? '' : source.longitude),
    latitude: hasOrigLat ? source.origLatitude : (source.latitude === null || source.latitude === undefined ? '' : source.latitude),
    coordinateSystem: source.coordinateSystem || 'WGS84',
    entranceLongitude: source.entranceLongitude === null || source.entranceLongitude === undefined ? '' : source.entranceLongitude,
    entranceLatitude: source.entranceLatitude === null || source.entranceLatitude === undefined ? '' : source.entranceLatitude,
    businessHours: source.businessHours || '',
    servicePhone: source.servicePhone || '',
    parkingInfo: source.parkingInfo || '',
    businessStatus: source.businessStatus || 'UNKNOWN',
    externalId: source.externalId || '',
    sourceUpdateTime: source.sourceUpdateTime || null
  }
}

export default {
  name: 'IovEsStation',
  components: { SourceSelect, RegionSelect },
  data() {
    return {
      columns: loadListColumns('IovEsStation', COLUMN_DEFS),
      showSearch: true,
      loading: false,
      total: 0,
      stationList: [],
      sourceOptions: [],
      stationStatusOptions: STATION_STATUS_OPTIONS,
      businessStatusOptions: BUSINESS_STATUS_OPTIONS,
      entityStatusOptions: ENTITY_STATUS_OPTIONS,
      gunStatusOptions: GUN_STATUS_OPTIONS,
      deviceTypeOptions: DEVICE_TYPE_OPTIONS,
      coordinateSystemOptions: COORDINATE_SYSTEM_OPTIONS,
      queryParams: {
        pageNum: 1,
        pageSize: 20,
        nameKeyword: undefined,
        stationCode: undefined,
        adcode: undefined,
        sourceId: undefined,
        status: undefined,
        businessStatus: undefined
      },
      stationFormOpen: false,
      stationFormTitle: '',
      stationSubmitting: false,
      stationForm: emptyStationForm(),
      stationRules: {
        stationCode: [
          { required: true, message: '站点编码不能为空', trigger: 'blur' },
          { max: 64, message: '站点编码长度不能超过64', trigger: 'blur' }
        ],
        stationName: [{ max: 128, message: '站点名称长度不能超过128', trigger: 'blur' }],
        address: [{ max: 255, message: '详细地址长度不能超过255', trigger: 'blur' }],
        adcode: [{ validator: validateAdcode, trigger: 'blur' }],
        longitude: [{ validator: validateCoordinate(-180, 180, '经度'), trigger: 'blur' }],
        latitude: [{ validator: validateCoordinate(-90, 90, '纬度'), trigger: 'blur' }],
        entranceLongitude: [{ validator: validateCoordinate(-180, 180, '入口经度'), trigger: 'blur' }],
        entranceLatitude: [{ validator: validateCoordinate(-90, 90, '入口纬度'), trigger: 'blur' }]
      },
      detailOpen: false,
      detailLoading: false,
      detailStation: {},
      detailPrice: null,
      detailPiles: [],
      pileFormOpen: false,
      pileFormTitle: '',
      pileSubmitting: false,
      pileForm: {},
      pileRules: {
        pileCode: [{ required: true, message: '桩编码不能为空', trigger: 'blur' }],
        pileName: [{ max: 128, message: '桩名称长度不能超过128', trigger: 'blur' }],
        ratedPower: [{ pattern: /^\d+(\.\d{1,2})?$/, message: '额定功率须为非负数字，最多两位小数', trigger: 'blur' }]
      },
      gunFormOpen: false,
      gunFormTitle: '',
      gunSubmitting: false,
      gunForm: {},
      gunParentPile: null,
      gunRules: {
        gunCode: [{ required: true, message: '枪编码不能为空', trigger: 'blur' }],
        interfaceStandard: [{ required: true, message: '请选择接口标准', trigger: 'change' }],
        ratedPower: [{ pattern: /^\d+(\.\d{1,2})?$/, message: '额定功率须为非负数字，最多两位小数', trigger: 'blur' }]
      },
      interfaceStandardOptions: [],
      priceFormOpen: false,
      priceSubmitting: false,
      priceForm: {
        electricityFee: '',
        serviceFee: '',
        effectiveTime: null,
        priceDesc: ''
      },
      priceRules: {
        electricityFee: [{ validator: validateFee, trigger: 'blur' }],
        serviceFee: [{ validator: validateFee, trigger: 'blur' }]
      },
      pileDetailOpen: false,
      pileDetail: {},
      gunDetailOpen: false,
      gunDetail: {}
    }
  },
  computed: {
    priceKnown() {
      return isPriceKnown(this.detailPrice)
    }
  },
  created() {
    this.getList()
    this.loadInterfaceStandards()
    this.loadSourceCatalog()
  },
  methods: {
    labelOf(options, value) {
      return optionLabel(options, value)
    },
    tagOf(options, value) {
      return optionTag(options, value)
    },
    moneyText(value) {
      return formatMoney(value)
    },
    timeText(value) {
      return this.parseTime(value) || '--'
    },
    pickerTime(value) {
      return this.parseTime(value) || null
    },
    coordinateText(value) {
      if (value === null || value === undefined || value === '') {
        return '--'
      }
      return String(value)
    },
    hasPermi(code) {
      const permissions = (this.$store && this.$store.getters && this.$store.getters.permissions) || []
      return hasPermission(permissions, code)
    },
    sourceText(sourceId) {
      return formatSourceDisplay(sourceId, this.sourceOptions)
    },
    loadSourceCatalog() {
      if (!this.hasPermi('iov:es:source:list')) {
        this.sourceOptions = []
        return
      }
      listSource(normalizeQuery(buildSourceSearchParams(''))).then(response => {
        const data = (response && response.data) || {}
        const items = data.items || data.list || data.rows || []
        this.sourceOptions = normalizeSourceOptions(items)
      }).catch(() => {
        this.sourceOptions = []
      })
    },
    loadInterfaceStandards() {
      getInterfaceStandardOptions().then(response => {
        this.interfaceStandardOptions = normalizeOptions(response && response.data)
      }).catch(() => {
        this.interfaceStandardOptions = []
      })
    },
    getList() {
      this.loading = true
      listStation(normalizeQuery(this.queryParams)).then(response => {
        const data = (response && response.data) || {}
        this.stationList = data.items || data.list || data.rows || []
        this.total = data.total || 0
      }).catch(() => {
        this.stationList = []
        this.total = 0
      }).finally(() => {
        this.loading = false
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams = {
        pageNum: 1,
        pageSize: 20,
        nameKeyword: undefined,
        stationCode: undefined,
        adcode: undefined,
        sourceId: undefined,
        status: undefined,
        businessStatus: undefined
      }
      this.handleQuery()
    },
    handleAdd() {
      this.stationForm = emptyStationForm()
      this.stationFormTitle = '新增站点'
      this.stationFormOpen = true
      this.$nextTick(() => {
        if (this.$refs.stationForm) {
          this.$refs.stationForm.clearValidate()
        }
      })
    },
    handleEdit(row) {
      const toForm = data => {
        const form = stationToForm(data)
        form.sourceUpdateTime = this.pickerTime(form.sourceUpdateTime)
        return form
      }
      // 站点编辑回填 adcode/regionName：下拉未命中选项时由 RegionSelect 兜底显示 regionName（adcode）
      this.stationForm = toForm(row)
      this.stationFormTitle = '编辑站点'
      if (this.hasPermi('iov:es:station:query')) {
        getStation(row.id).then(response => {
          this.stationForm = toForm(response && response.data)
          this.stationFormOpen = true
        }).catch(() => {
          this.stationFormOpen = true
        })
      } else {
        this.stationFormOpen = true
      }
      this.$nextTick(() => {
        if (this.$refs.stationForm) {
          this.$refs.stationForm.clearValidate()
        }
      })
    },
    handleRegionChange(region) {
      if (!region || !region.adcode) {
        this.stationForm.adcode = ''
        this.stationForm.regionName = ''
        return
      }
      this.stationForm.adcode = region.adcode
      this.stationForm.regionName = region.regionName || ''
      this.$nextTick(() => {
        if (this.$refs.stationForm) {
          this.$refs.stationForm.clearValidate('adcode')
        }
      })
    },
    submitStationForm() {
      this.$refs.stationForm.validate(valid => {
        if (!valid) {
          return
        }
        const payload = buildStationPayload(this.stationForm)
        const request = this.stationForm.id ? updateStation(payload) : addStation(payload)
        this.stationSubmitting = true
        request.then(() => {
          this.$modal.msgSuccess(this.stationForm.id ? '修改成功' : '新增成功')
          this.stationFormOpen = false
          this.getList()
        }).catch(() => {
          // 错误提示由 request 拦截器统一展示
        }).finally(() => {
          this.stationSubmitting = false
        })
      })
    },
    handlePublish(row) {
      this.$modal.confirm('是否确认上架站点"' + (row.stationName || row.stationCode) + '"？上架将强制校验站名/行政区划/地址/有效坐标。').then(() => {
        return publishStation(row.id)
      }).then(() => {
        this.$modal.msgSuccess('上架成功')
        this.getList()
      }).catch(() => {})
    },
    handleOffline(row) {
      this.$modal.confirm('是否确认下架站点"' + (row.stationName || row.stationCode) + '"？下架后站点、桩、枪不再出现在对外查询。').then(() => {
        return offlineStation(row.id)
      }).then(() => {
        this.$modal.msgSuccess('下架成功')
        this.getList()
      }).catch(() => {})
    },
    handleDelete(row) {
      this.$modal.confirm('是否确认删除站点"' + (row.stationName || row.stationCode) + '"？删除前须先下架且站点下无桩。').then(() => {
        return deleteStation(row.id)
      }).then(() => {
        this.$modal.msgSuccess('删除成功')
        this.getList()
      }).catch(() => {})
    },
    handleDetail(row) {
      this.detailOpen = true
      this.detailLoading = true
      this.detailStation = row || {}
      this.detailPrice = null
      this.detailPiles = []
      getStation(row.id).then(response => {
        this.detailStation = (response && response.data) || row || {}
      }).catch(() => {
        this.detailStation = row || {}
      }).finally(() => {
        this.detailLoading = false
        this.loadPrice()
        this.loadPiles()
      })
    },
    loadPrice() {
      if (!this.detailStation.id || !this.hasPermi('iov:es:price:query')) {
        return
      }
      getStationPrice(this.detailStation.id).then(response => {
        this.detailPrice = (response && response.data) || null
      }).catch(() => {
        this.detailPrice = null
      })
    },
    loadPiles() {
      if (!this.detailStation.id || !this.hasPermi('iov:es:pile:list')) {
        this.detailPiles = []
        return
      }
      listPile({ stationId: this.detailStation.id, pageNum: 1, pageSize: 100 }).then(response => {
        const data = (response && response.data) || {}
        const items = data.items || data.list || data.rows || []
        this.detailPiles = items.map(item => {
          return Object.assign({}, item, { guns: item.guns || [] })
        })
      }).catch(() => {
        this.detailPiles = []
      })
    },
    handlePileExpand(row, expandedRows) {
      const expanded = (expandedRows || []).some(item => item.id === row.id)
      if (expanded) {
        this.loadGuns(row)
      }
    },
    loadGuns(pile) {
      if (!pile || !pile.id || !this.hasPermi('iov:es:gun:list')) {
        if (pile) {
          this.$set(pile, 'guns', [])
        }
        return
      }
      listGun({ pileId: pile.id, pageNum: 1, pageSize: 100 }).then(response => {
        const data = (response && response.data) || {}
        this.$set(pile, 'guns', data.items || data.list || data.rows || [])
      }).catch(() => {
        this.$set(pile, 'guns', [])
      })
    },
    openPileAdd() {
      this.pileForm = {
        id: undefined,
        stationId: this.detailStation.id,
        pileCode: '',
        pileName: '',
        deviceType: 'DC',
        ratedPower: '',
        manufacturer: '',
        sourceId: this.detailStation.sourceId || '',
        externalId: '',
        sourceUpdateTime: null
      }
      this.pileFormTitle = '新增桩'
      this.pileFormOpen = true
      this.$nextTick(() => {
        if (this.$refs.pileForm) {
          this.$refs.pileForm.clearValidate()
        }
      })
    },
    openPileEdit(row) {
      this.pileForm = {
        id: row.id,
        stationId: row.stationId || this.detailStation.id,
        pileCode: row.pileCode || '',
        pileName: row.pileName || '',
        deviceType: row.deviceType || 'DC',
        ratedPower: row.ratedPower === null || row.ratedPower === undefined ? '' : row.ratedPower,
        manufacturer: row.manufacturer || '',
        sourceId: row.sourceId || '',
        externalId: row.externalId || '',
        sourceUpdateTime: this.pickerTime(row.sourceUpdateTime)
      }
      this.pileFormTitle = '编辑桩'
      this.pileFormOpen = true
      this.$nextTick(() => {
        if (this.$refs.pileForm) {
          this.$refs.pileForm.clearValidate()
        }
      })
    },
    submitPileForm() {
      this.$refs.pileForm.validate(valid => {
        if (!valid) {
          return
        }
        const payload = buildPilePayload(this.pileForm)
        const request = this.pileForm.id ? updatePile(payload) : addPile(payload)
        this.pileSubmitting = true
        request.then(() => {
          this.$modal.msgSuccess(this.pileForm.id ? '桩修改成功' : '桩新增成功')
          this.pileFormOpen = false
          this.loadPiles()
        }).catch(() => {
          // 错误提示由 request 拦截器统一展示
        }).finally(() => {
          this.pileSubmitting = false
        })
      })
    },
    handlePileEnable(row) {
      this.$modal.confirm('是否确认启用桩"' + row.pileCode + '"？').then(() => {
        return enablePile(row.id)
      }).then(() => {
        this.$modal.msgSuccess('启用成功')
        this.loadPiles()
      }).catch(() => {})
    },
    handlePileDisable(row) {
      this.$modal.confirm('是否确认停用桩"' + row.pileCode + '"？').then(() => {
        return disablePile(row.id)
      }).then(() => {
        this.$modal.msgSuccess('停用成功')
        this.loadPiles()
      }).catch(() => {})
    },
    handlePileDelete(row) {
      this.$modal.confirm('是否确认删除桩"' + row.pileCode + '"？桩下存在枪时不可删除。').then(() => {
        return deletePile(row.id)
      }).then(() => {
        this.$modal.msgSuccess('删除成功')
        this.loadPiles()
      }).catch(() => {})
    },
    openPileDetail(row) {
      this.pileDetail = row
      this.pileDetailOpen = true
      getPile(row.id).then(response => {
        this.pileDetail = (response && response.data) || row
      }).catch(() => {})
    },
    openGunAdd(pile) {
      this.gunParentPile = pile
      this.gunForm = {
        id: undefined,
        pileId: pile.id,
        gunCode: '',
        interfaceStandard: '',
        ratedPower: '',
        voltageRange: '',
        currentRange: '',
        sourceId: pile.sourceId || this.detailStation.sourceId || '',
        externalId: '',
        sourceUpdateTime: null
      }
      this.gunFormTitle = '新增枪'
      this.gunFormOpen = true
      this.$nextTick(() => {
        if (this.$refs.gunForm) {
          this.$refs.gunForm.clearValidate()
        }
      })
    },
    openGunEdit(pile, gun) {
      this.gunParentPile = pile
      this.gunForm = {
        id: gun.id,
        pileId: gun.pileId || pile.id,
        gunCode: gun.gunCode || '',
        interfaceStandard: gun.interfaceStandard || '',
        ratedPower: gun.ratedPower === null || gun.ratedPower === undefined ? '' : gun.ratedPower,
        voltageRange: gun.voltageRange || '',
        currentRange: gun.currentRange || '',
        sourceId: gun.sourceId || '',
        externalId: gun.externalId || '',
        sourceUpdateTime: this.pickerTime(gun.sourceUpdateTime)
      }
      this.gunFormTitle = '编辑枪'
      this.gunFormOpen = true
      this.$nextTick(() => {
        if (this.$refs.gunForm) {
          this.$refs.gunForm.clearValidate()
        }
      })
    },
    submitGunForm() {
      this.$refs.gunForm.validate(valid => {
        if (!valid) {
          return
        }
        const payload = buildGunPayload(this.gunForm)
        const request = this.gunForm.id ? updateGun(payload) : addGun(payload)
        this.gunSubmitting = true
        request.then(() => {
          this.$modal.msgSuccess(this.gunForm.id ? '枪修改成功' : '枪新增成功')
          this.gunFormOpen = false
          if (this.gunParentPile) {
            this.loadGuns(this.gunParentPile)
          }
        }).catch(() => {
          // 错误提示由 request 拦截器统一展示
        }).finally(() => {
          this.gunSubmitting = false
        })
      })
    },
    handleGunEnable(pile, gun) {
      this.$modal.confirm('是否确认启用枪"' + gun.gunCode + '"？').then(() => {
        return enableGun(gun.id)
      }).then(() => {
        this.$modal.msgSuccess('启用成功')
        this.loadGuns(pile)
      }).catch(() => {})
    },
    handleGunDisable(pile, gun) {
      this.$modal.confirm('是否确认停用枪"' + gun.gunCode + '"？').then(() => {
        return disableGun(gun.id)
      }).then(() => {
        this.$modal.msgSuccess('停用成功')
        this.loadGuns(pile)
      }).catch(() => {})
    },
    handleGunDelete(pile, gun) {
      this.$modal.confirm('是否确认删除枪"' + gun.gunCode + '"？').then(() => {
        return deleteGun(gun.id)
      }).then(() => {
        this.$modal.msgSuccess('删除成功')
        this.loadGuns(pile)
      }).catch(() => {})
    },
    openGunDetail(gun) {
      this.gunDetail = gun
      this.gunDetailOpen = true
      getGun(gun.id).then(response => {
        this.gunDetail = (response && response.data) || gun
      }).catch(() => {})
    },
    openPriceEdit() {
      const price = this.detailPrice || {}
      this.priceForm = {
        electricityFee: price.electricityFee === null || price.electricityFee === undefined ? '' : String(price.electricityFee),
        serviceFee: price.serviceFee === null || price.serviceFee === undefined ? '' : String(price.serviceFee),
        effectiveTime: this.pickerTime(price.effectiveTime),
        priceDesc: price.priceDesc || ''
      }
      this.priceFormOpen = true
      this.$nextTick(() => {
        if (this.$refs.priceForm) {
          this.$refs.priceForm.clearValidate()
        }
      })
    },
    submitPriceForm() {
      this.$refs.priceForm.validate(valid => {
        if (!valid) {
          return
        }
        const payload = buildPricePayload(this.priceForm)
        this.priceSubmitting = true
        updateStationPrice(this.detailStation.id, payload).then(() => {
          this.$modal.msgSuccess('价格保存成功')
          this.priceFormOpen = false
          this.loadPrice()
        }).catch(() => {
          // 错误提示由 request 拦截器统一展示
        }).finally(() => {
          this.priceSubmitting = false
        })
      })
    }
  }
}
</script>

<style scoped>
.es-drawer-body {
  padding: 0 16px 16px;
}

.es-section {
  margin-top: 16px;
}

.es-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}

.es-section-title {
  font-size: 14px;
  font-weight: 600;
  color: #1f2937;
}

.es-gun-panel {
  padding: 8px 12px 12px;
  background: #f8fafc;
  border-radius: 6px;
}

.es-gun-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
  color: #475569;
}
</style>
