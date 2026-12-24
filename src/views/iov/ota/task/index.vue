<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" v-show="showSearch">
      <el-form-item label="任务名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入任务名称"
          clearable
          style="width: 150px"
          @keyup.enter.native="handleQuery"
        />
      </el-form-item>
      <el-form-item label="任务状态" prop="type">
        <el-select
          v-model="queryParams.state"
          placeholder="任务状态"
          clearable
          style="width: 140px"
        >
          <el-option
            v-for="taskState in this.taskStateList"
            :key="taskState.value"
            :label="taskState.label"
            :value="taskState.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="创建时间">
        <el-date-picker
          v-model="dateRange"
          style="width: 240px"
          value-format="yyyy-MM-dd"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
        ></el-date-picker>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" size="mini" @click="handleQuery">搜索</el-button>
        <el-button icon="el-icon-refresh" size="mini" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" size="mini" icon="el-icon-plus"
          plain
          @click="handleAdd"
          v-hasPermi="['ota:fota:task:add']"
        >新增
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="success"
          plain
          icon="el-icon-edit"
          size="mini"
          :disabled="single"
          @click="handleUpdate"
          v-hasPermi="['ota:fota:task:edit']"
        >修改
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="danger"
          plain
          icon="el-icon-delete"
          size="mini"
          :disabled="multiple"
          @click="handleDelete"
          v-hasPermi="['ota:fota:task:remove']"
        >删除
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
          type="warning"
          plain
          icon="el-icon-download"
          size="mini"
          @click="handleExport"
          v-hasPermi="['ota:fota:task:export']"
        >导出
        </el-button>
      </el-col>
      <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" :columns="columns" ></right-toolbar>
    </el-row>

    <el-table v-loading="loading" :data="taskList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="任务名称" prop="name" min-width="200" v-if="columns[0].visible" />
      <el-table-column label="车辆模式" width="120" align="center" v-if="columns[1].visible" >
        <template slot-scope="scope">
          <span v-if="getTargetMode(scope.row.target) === 'LIST'">手动选择</span>
          <span v-else-if="getTargetMode(scope.row.target) === 'IMPORT'">文件导入</span>
          <span v-else-if="getTargetMode(scope.row.target) === 'CONDITION'">条件匹配</span>
          <span v-else>未知</span>
        </template>
      </el-table-column>
      <el-table-column label="任务阶段" prop="phase" width="120" align="center" v-if="columns[2].visible" >
        <template slot-scope="scope">
          <span v-if="scope.row.phase === 1">验证</span>
          <span v-else-if="scope.row.phase === 2">灰度</span>
          <span v-else-if="scope.row.phase === 3">发布</span>
          <span v-else>未知</span>
        </template>
      </el-table-column>
      <el-table-column label="任务开始时间" align="center" prop="startTime" width="140" v-if="columns[3].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.startTime, '{y}-{m}-{d} {h}:{i}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="任务结束时间" align="center" prop="endTime" width="140" v-if="columns[4].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.endTime, '{y}-{m}-{d} {h}:{i}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="任务发布时间" align="center" prop="releaseTime" width="180" v-if="columns[5].visible" >
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.releaseTime, '{y}-{m}-{d} {h}:{i}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="升级模式" prop="upgradeMode" width="100" align="center" v-if="columns[6].visible" >
        <template slot-scope="scope">
          <span v-if="scope.row.upgradeMode === 1">普通</span>
          <span v-else-if="scope.row.upgradeMode === 2">强制</span>
          <span v-else-if="scope.row.upgradeMode === 3">预约静默</span>
          <span v-else-if="scope.row.upgradeMode === 4">远程静默</span>
          <span v-else-if="scope.row.upgradeMode === 5">工厂</span>
          <span v-else>未知</span>
        </template>
      </el-table-column>
      <el-table-column label="任务状态" prop="state" width="100" align="center" v-if="columns[7].visible" >
        <template slot-scope="scope">
          <span v-if="scope.row.state === 1">草稿</span>
          <span v-else-if="scope.row.state === 2">待审批</span>
          <span v-else-if="scope.row.state === 3">已审批</span>
          <span v-else-if="scope.row.state === 4">已驳回</span>
          <span v-else-if="scope.row.state === 5">已排程</span>
          <span v-else-if="scope.row.state === 6">已发布</span>
          <span v-else-if="scope.row.state === 7">已暂停</span>
          <span v-else-if="scope.row.state === 8">已完成</span>
          <span v-else-if="scope.row.state === 9">已取消</span>
          <span v-else-if="scope.row.state === 10">已取代</span>
          <span v-else-if="scope.row.state === 11">执行中</span>
          <span v-else>未知</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="260" class-name="small-padding fixed-width" fixed="right">
        <template slot-scope="scope">
          <el-button
            size="mini"
            type="text"
            icon="el-icon-edit"
            @click="handleUpdate(scope.row)"
            v-if="scope.row.state === 1 || scope.row.state === 4"
            v-hasPermi="['ota:fota:task:edit']"
          >修改
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-finished"
            @click="handleAudit(scope.row)"
            v-if="scope.row.state === 2"
            v-hasPermi="['ota:fota:task:audit']"
          >审核
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-document"
            @click="handleApprovalRecord(scope.row)"
            v-if="scope.row.state === 2 || scope.row.state === 3"
            v-hasPermi="['ota:fota:task:list']"
          >审批记录
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-time"
            @click="handleSchedule(scope.row)"
            v-if="scope.row.state === 3 && isBeforeStartTime(scope.row.startTime)"
            v-hasPermi="['ota:fota:task:schedule']"
          >定时发布
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-time"
            @click="handleUnschedule(scope.row)"
            v-if="scope.row.state === 5"
            v-hasPermi="['ota:fota:task:unschedule']"
          >取消排程
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-s-flag"
            @click="handleRelease(scope.row)"
            v-if="(scope.row.state === 3 && isAfterStartTimeBeforeEndTime(scope.row.startTime, scope.row.endTime)) || scope.row.state === 5"
            v-hasPermi="['ota:fota:task:release']"
          >发布
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-video-pause"
            @click="handlePause(scope.row)"
            v-if="scope.row.state === 6 || scope.row.state === 11"
            v-hasPermi="['ota:fota:task:pause']"
          >暂停
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-video-play"
            @click="handleResume(scope.row)"
            v-if="scope.row.state === 7"
            v-hasPermi="['ota:fota:task:resume']"
          >恢复
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-zoom-out"
            @click="handleCancel(scope.row)"
            v-if="scope.row.state === 6 || scope.row.state === 7 || scope.row.state === 11"
            v-hasPermi="['ota:fota:task:cancel']"
          >取消
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-delete"
            @click="handleDelete(scope.row)"
            v-if="scope.row.state === 1 || scope.row.state === 4"
            v-hasPermi="['ota:fota:task:remove']"
          >删除
          </el-button>
          <el-button
            size="mini"
            type="text"
            icon="el-icon-document-checked"
            @click="handleConsent(scope.row)"
            v-hasPermi="['ota:fota:task:query']"
          >授权
          </el-button>
          <el-dropdown
            trigger="click"
            @command="(command) => handleOperateCommand(command, scope.row)"
            style="margin-left: 8px;"
            v-hasPermi="['ota:fota:task:query']"
          >
            <el-button size="mini" type="text" icon="el-icon-d-arrow-right">更多<i class="el-icon-arrow-down el-icon--right"></i></el-button>
            <el-dropdown-menu slot="dropdown">
              <el-dropdown-item command="stateLogs" icon="el-icon-document-copy">状态审计</el-dropdown-item>
              <el-dropdown-item command="metricReport" icon="el-icon-data-analysis">指标/报告</el-dropdown-item>
              <el-dropdown-item command="releaseGate" icon="el-icon-unlock">放行门禁</el-dropdown-item>
              <el-dropdown-item command="supersede" icon="el-icon-refresh-right" v-if="scope.row.state === 6 || scope.row.state === 7 || scope.row.state === 11" v-hasPermi="['ota:fota:task:supersede']">取代</el-dropdown-item>
              <el-dropdown-item command="finish" icon="el-icon-circle-check" v-if="scope.row.state === 6 || scope.row.state === 7 || scope.row.state === 11" v-hasPermi="['ota:fota:task:finish']">结束</el-dropdown-item>
            </el-dropdown-menu>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total>0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />

    <!-- 添加或修改升级任务对话框 -->
    <el-dialog :title="title" :visible.sync="open" width="1100px" append-to-body>
      <el-form ref="form" :model="form" :rules="rules" label-width="120px">
        <el-form-item label="任务名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入任务名称" :disabled="form.state === 2"/>
        </el-form-item>
        <el-row>
          <el-col :span="12">
            <el-form-item label="任务阶段" prop="phase">
              <el-select
                v-model="form.phase"
                placeholder="任务阶段"
                clearable
                :disabled="form.state === 2"
                style="width: 100%;"
              >
                <el-option :key="1" label="验证" :value="1"/>
                <el-option :key="2" label="灰度" :value="2"/>
                <el-option :key="3" label="发布" :value="3"/>
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="任务车辆" prop="target">
          <div style="width: 100%;">
            <el-radio-group v-model="targetMode" :disabled="form.state === 2" @change="handleTargetModeChange">
              <el-radio label="LIST">手动选择</el-radio>
              <el-radio label="IMPORT">文件导入</el-radio>
              <el-radio label="CONDITION">条件匹配</el-radio>
            </el-radio-group>
            <div style="margin-top: 10px;">
              <!-- LIST模式：手动输入VIN列表 -->
              <div v-if="targetMode === 'LIST'">
                <el-input
                  v-model="targetVins"
                  type="textarea"
                  :rows="4"
                  placeholder="请输入VIN号，多个VIN用逗号或换行分隔"
                  :disabled="form.state === 2"
                  @input="handleVinsChange"
                />
                <div style="margin-top: 5px; color: #909399; font-size: 12px;">
                  已输入 {{ targetVinsList.length }} 个VIN
                </div>
              </div>
              <!-- IMPORT模式：文件导入 -->
              <div v-if="targetMode === 'IMPORT'">
                <el-upload
                  action="#"
                  :auto-upload="false"
                  :on-change="handleFileChange"
                  :file-list="targetFileList"
                  :limit="1"
                  accept=".xlsx,.xls,.csv"
                  :disabled="form.state === 2"
                >
                  <el-button size="small" type="primary" :disabled="form.state === 2">选择文件</el-button>
                  <div slot="tip" class="el-upload__tip">支持xlsx、xls、csv格式文件（需包含VIN列，缺省取第1列）</div>
                </el-upload>
                <div style="margin-top: 5px; color: #909399; font-size: 12px;">
                  已导入 {{ targetVinsList.length }} 个VIN
                </div>
              </div>
              <!-- CONDITION模式：条件规则 -->
              <div v-if="targetMode === 'CONDITION'">
                <div style="margin-bottom: 10px;">
                  <el-radio-group v-model="targetLogic" :disabled="form.state === 2" @change="handleConditionChange">
                    <el-radio label="AND">满足所有条件</el-radio>
                    <el-radio label="OR">满足任一条件</el-radio>
                  </el-radio-group>
                </div>
                <div v-for="(condition, index) in targetConditions" :key="'target-condition-'+index"
                     style="margin-bottom: 10px; display: flex; align-items: center; gap: 10px;">
                  <el-select v-model="condition.field" placeholder="选择字段" :disabled="form.state === 2"
                             style="width: 200px;">
                    <el-option label="基线代码" value="baselineCode"/>
                    <el-option label="车型" value="modelCode"/>
                    <el-option label="年款" value="yearCode"/>
                    <el-option label="配置" value="configCode"/>
                  </el-select>
                  <el-select v-model="condition.operator" placeholder="操作符" :disabled="form.state === 2"
                             style="width: 100px;">
                    <el-option label="等于" value="="/>
                    <el-option label="不等于" value="!="/>
                    <el-option label="包含" value="IN"/>
                    <el-option label="不包含" value="NOT_IN"/>
                  </el-select>
                  <el-input v-model="condition.value" placeholder="请输入值" :disabled="form.state === 2"
                            style="flex: 1;"/>
                  <el-button type="danger" icon="el-icon-delete" circle size="mini"
                             v-if="form.state !== 2"
                             @click="targetConditions.splice(index, 1)"/>
                </div>
                <el-button type="primary" plain icon="el-icon-plus" size="mini"
                           v-if="form.state !== 2"
                           @click="targetConditions.push({field: '', operator: '=', value: ''})">
                  添加条件
                </el-button>
              </div>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="升级活动" prop="activityName">
          <div>
            <el-autocomplete
              v-model="form.activityName"
              :fetch-suggestions="queryActivity"
              placeholder="请查询升级活动"
              :trigger-on-focus="false"
              clearable
              @select="handleActivitySelect"
              :disabled="form.state === 2"
              style="width: 100%;"
            >
              <template #default="{ item }">
                <div>{{ item.name }}[{{ item.activityCode }}]</div>
              </template>
            </el-autocomplete>
          </div>
        </el-form-item>
        <el-row>
          <el-col :span="12">
            <el-form-item label="任务开始时间" prop="startTime">
              <el-date-picker
                v-model="form.startTime"
                type="datetime"
                placeholder="请选择任务开始时间"
                value-format="timestamp"
                format="yyyy-MM-dd HH:00"
                :picker-options="startTimePickerOptions"
                :disabled="form.state === 2"
                style="width: 100%;"
              >
              </el-date-picker>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="任务结束时间" prop="endTime">
              <el-date-picker
                v-model="form.endTime"
                type="datetime"
                placeholder="请选择任务结束时间"
                value-format="timestamp"
                format="yyyy-MM-dd HH:00"
                :picker-options="endTimePickerOptions"
                :disabled="form.state === 2"
                style="width: 100%;"
              >
              </el-date-picker>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row>
          <el-col :span="12">
            <el-form-item label="升级模式" prop="upgradeMode">
              <el-select
                v-model="form.upgradeMode"
                placeholder="升级模式"
                clearable
                :disabled="form.state === 2"
                style="width: 100%;"
              >
                <el-option :key="1" label="普通" :value="1"/>
                <el-option :key="2" label="强制" :value="2"/>
                <el-option :key="3" label="预约静默" :value="3"/>
                <el-option :key="4" label="远程静默" :value="4"/>
                <el-option :key="5" label="工厂" :value="5"/>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="通知类型" prop="noticeType">
              <el-input v-model="form.noticeType" placeholder="请输入通知类型" :disabled="form.state === 2"/>
            </el-form-item>
          </el-col>
        </el-row>

        <!-- 匹配条件 -->
        <el-divider content-position="left">匹配条件</el-divider>
        <div v-for="(restriction, index) in form.restrictions" :key="'restriction-'+index" class="condition-item">
          <el-row :gutter="10">
            <el-col :span="8">
              <el-form-item :label="index === 0 ? '条件类型' : ''">
                <el-select
                  v-model="restriction.type"
                  placeholder="选择条件类型"
                  :disabled="form.state === 2"
                  style="width: 100%;"
                >
                  <el-option label="过滤排除的基线号" value="BASELINE_EXCLUDE"/>
                  <el-option label="未对齐基线的车辆拉齐基线" value="BASELINE_UNIFICATION"/>
                  <el-option label="适配主体" value="ADAPTATION_SUBJECT"/>
                  <el-option label="比对基准" value="COMPARISON_CRITERIA"/>
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="14">
              <el-form-item :label="index === 0 ? '条件值' : ''">
                <el-input
                  v-if="restriction.type === 'BASELINE_EXCLUDE'"
                  v-model="restriction.expression"
                  placeholder="请输入排除的基线号"
                  :disabled="form.state === 2"
                />
                <el-select
                  v-else-if="restriction.type === 'ADAPTATION_SUBJECT'"
                  v-model="restriction.expression"
                  placeholder="选择适配主体"
                  :disabled="form.state === 2"
                  style="width: 100%;"
                >
                  <el-option label="基础软件零件号" value="1"/>
                  <el-option label="基础软件内部版本" value="2"/>
                  <el-option label="两者均要适配" value="3"/>
                  <el-option label="两者均不适配" value="4"/>
                </el-select>
                <el-switch
                  v-else
                  v-model="restriction.expression"
                  active-value="true"
                  inactive-value="false"
                  :disabled="form.state === 2"
                />
              </el-form-item>
            </el-col>
            <el-col :span="2" v-if="form.state !== 2">
              <el-button type="danger" icon="el-icon-delete" circle size="mini"
                         @click="form.restrictions.splice(index, 1)"/>
            </el-col>
          </el-row>
        </div>
        <el-button type="primary" plain icon="el-icon-plus" size="mini"
                   v-if="form.state !== 2"
                   @click="form.restrictions.push({type: '', expression: ''})">
          添加匹配条件
        </el-button>

        <!-- 安装条件 -->
        <el-divider content-position="left">安装条件</el-divider>
        <div v-for="(condition, index) in form.installConditions" :key="'condition-'+index" class="condition-item">
          <el-row :gutter="10">
            <el-col :span="10">
              <el-form-item :label="index === 0 ? '条件类型' : ''">
                <el-select
                  v-model="condition.conditionType"
                  placeholder="选择条件类型"
                  :disabled="form.state === 2"
                  style="width: 100%;"
                  @change="handleConditionTypeChange(condition)"
                >
                  <el-option
                    v-for="item in installConditionTypeList"
                    :key="item.code"
                    :label="item.name"
                    :value="item.code"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="10">
              <el-form-item :label="index === 0 ? '操作符' : ''">
                <el-select
                  v-model="condition.operator"
                  placeholder="操作符"
                  :disabled="form.state === 2"
                  style="width: 100%;"
                >
                  <el-option label="等于" value="EQ"/>
                  <el-option label="不等于" value="NE"/>
                  <el-option label="大于" value="GT"/>
                  <el-option label="大于等于" value="GE"/>
                  <el-option label="小于" value="LT"/>
                  <el-option label="小于等于" value="LE"/>
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="4" v-if="form.state !== 2">
              <el-form-item :label="index === 0 ? ' ' : ''">
                <el-button type="danger" icon="el-icon-delete" circle size="mini"
                           @click="form.installConditions.splice(index, 1)"/>
              </el-form-item>
            </el-col>
          </el-row>
          <el-row :gutter="10" style="margin-top: -10px;">
            <el-col :span="10">
              <el-form-item :label="index === 0 ? '阈值' : ''">
                <el-input
                  v-model="condition.threshold"
                  placeholder="请输入阈值"
                  :disabled="form.state === 2"
                >
                  <template slot="append" v-if="getConditionUnit(condition.conditionType)">
                    {{ getConditionUnit(condition.conditionType) }}
                  </template>
                </el-input>
              </el-form-item>
            </el-col>
            <el-col :span="10">
              <el-form-item :label="index === 0 ? '严重级别' : ''">
                <el-select
                  v-model="condition.severity"
                  placeholder="级别"
                  :disabled="form.state === 2"
                  style="width: 100%;"
                >
                  <el-option label="阻断" value="BLOCK"/>
                  <el-option label="警告" value="WARN"/>
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="4" v-if="form.state !== 2">
              <el-form-item :label="index === 0 ? ' ' : ''">
                <span></span>
              </el-form-item>
            </el-col>
          </el-row>
        </div>
        <el-button type="primary" plain icon="el-icon-plus" size="mini"
                   v-if="form.state !== 2"
                   @click="form.installConditions.push({conditionType: '', operator: 'EQ', threshold: '', severity: 'BLOCK'})">
          添加安装条件
        </el-button>

        <!-- 策略 -->
        <el-divider content-position="left">策略</el-divider>
        <div v-for="(strategy, index) in form.strategies" :key="'strategy-'+index" class="condition-item">
          <el-row :gutter="10">
            <el-col :span="8">
              <el-form-item :label="index === 0 ? '策略类型' : ''">
                <el-select
                  v-model="strategy.type"
                  placeholder="选择策略类型"
                  :disabled="form.state === 2"
                  style="width: 100%;"
                >
                  <el-option label="是否回滚" value="ROLLBACK"/>
                  <el-option label="刷写次数" value="FLASH_COUNT"/>
                  <el-option label="用车影响" value="IMPACT_VEHICLE_OPERATION"/>
                  <el-option label="保持驻车(P档)" value="KEEP_IN_PARK"/>
                  <el-option label="不在充电" value="NOT_CHARGING"/>
                  <el-option label="不对外供电" value="NO_EXTERNAL_POWER"/>
                  <el-option label="车窗、天窗、车门及尾门关闭" value="ALL_CLOSED"/>
                  <el-option label="高压电量" value="HV_SOC"/>
                  <el-option label="低压电量" value="LV_SOC"/>
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="14">
              <el-form-item :label="index === 0 ? '策略值' : ''">
                <el-input-number
                  v-if="strategy.type === 'FLASH_COUNT' || strategy.type === 'HV_SOC' || strategy.type === 'LV_SOC'"
                  v-model="strategy.strategy"
                  :min="strategy.type === 'FLASH_COUNT' ? 0 : 10"
                  :max="strategy.type === 'FLASH_COUNT' ? 3 : 100"
                  controls-position="right"
                  :disabled="form.state === 2"
                />
                <el-switch
                  v-else
                  v-model="strategy.strategy"
                  active-value="true"
                  inactive-value="false"
                  :disabled="form.state === 2"
                />
              </el-form-item>
            </el-col>
            <el-col :span="2" v-if="form.state !== 2">
              <el-button type="danger" icon="el-icon-delete" circle size="mini"
                         @click="form.strategies.splice(index, 1)"/>
            </el-col>
          </el-row>
        </div>
        <el-button type="primary" plain icon="el-icon-plus" size="mini"
                   v-if="form.state !== 2"
                   @click="form.strategies.push({type: '', strategy: ''})">
          添加策略
        </el-button>

        <el-form-item label="审批级别" prop="approvalLevel" v-if="title === '审核升级任务'">
          <el-select v-model="form.approvalLevel" placeholder="请选择审批级别" style="width: 100%">
            <el-option label="质量审批" value="QUALITY"/>
            <el-option label="产品审批" value="PRODUCT"/>
            <el-option label="安全审批" value="SECURITY"/>
          </el-select>
        </el-form-item>
        <el-form-item label="审批结果" prop="result" v-if="title === '审核升级任务'">
          <el-radio-group v-model="form.result">
            <el-radio label="APPROVED">通过</el-radio>
            <el-radio label="REJECTED">拒绝</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="审批意见" prop="comment" v-if="title === '审核升级任务' && form.result === 'REJECTED'">
          <el-input v-model="form.comment" type="textarea" placeholder="请输入审批意见"></el-input>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitForm" v-if="title !== '审核升级任务'">确 定</el-button>
        <el-button type="success" @click="handleSubmit" v-if="form.state === 1">提 交</el-button>
        <el-button type="success" @click="submitAuditForm" v-if="title === '审核升级任务' && form.state === 2">审 核
        </el-button>
        <el-button @click="cancel">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 审批记录对话框 -->
    <el-dialog title="审批记录" :visible.sync="openApprovalRecord" width="800px" append-to-body>
      <el-table v-loading="loadingApproval" :data="approvalList">
        <el-table-column label="审批级别" prop="level" width="120" align="center">
          <template slot-scope="scope">
            <span v-if="scope.row.level === 'QUALITY'">质量审批</span>
            <span v-else-if="scope.row.level === 'PRODUCT'">产品审批</span>
            <span v-else-if="scope.row.level === 'SECURITY'">安全审批</span>
            <span v-else>{{ scope.row.level }}</span>
          </template>
        </el-table-column>
        <el-table-column label="审批结果" prop="result" width="100" align="center">
          <template slot-scope="scope">
            <el-tag :type="scope.row.result === 'APPROVED' ? 'success' : 'danger'" size="small">
              {{ scope.row.result === 'APPROVED' ? '通过' : '拒绝' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="审批人" prop="approver" width="120" align="center"/>
        <el-table-column label="审批意见" prop="comment" show-overflow-tooltip/>
        <el-table-column label="审批时间" align="center" prop="decidedAt" width="160">
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.decidedAt, '{y}-{m}-{d} {h}:{i}') }}</span>
          </template>
        </el-table-column>
      </el-table>
      <div slot="footer" class="dialog-footer">
        <el-button @click="openApprovalRecord = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 定时发布对话框 -->
    <el-dialog title="定时发布" :visible.sync="openSchedule" width="500px" append-to-body>
      <el-form ref="scheduleForm" :model="scheduleForm" :rules="scheduleRules" label-width="120px">
        <el-form-item label="计划发布时间" prop="releaseTime">
          <el-date-picker
            v-model="scheduleForm.releaseTime"
            type="datetime"
            placeholder="请选择计划发布时间"
            value-format="timestamp"
            format="yyyy-MM-dd HH:mm"
            :picker-options="scheduleTimePickerOptions"
            style="width: 100%;"
          />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitScheduleForm">确 定</el-button>
        <el-button @click="openSchedule = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 授权汇总对话框 -->
    <el-dialog title="任务授权汇总" :visible.sync="openConsent" width="920px" append-to-body>
      <div v-loading="consentLoading">
        <el-form label-width="80px" size="small">
          <el-form-item label="授权分布">
            <template v-if="Object.keys(consentSummary).length">
              <el-tag
                v-for="(count, state) in consentSummary"
                :key="state"
                :type="consentStateType(state)"
                style="margin-right: 10px; margin-bottom: 6px;"
              >{{ consentStateLabel(state) }}：{{ count }}
              </el-tag>
            </template>
            <span v-else>暂无授权数据</span>
          </el-form-item>
        </el-form>
        <el-table :data="consentVehicleList" height="400">
          <el-table-column label="车辆" prop="vinMasked" width="190" show-overflow-tooltip/>
          <el-table-column label="授权状态" prop="consentState" width="110" align="center">
            <template slot-scope="scope">
              <el-tag :type="consentStateType(scope.row.consentState)">{{ consentStateLabel(scope.row.consentState) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="当前凭据ID" prop="currentReceiptId" min-width="170" show-overflow-tooltip/>
          <el-table-column label="条款版本" prop="articleVersion" width="100" align="center"/>
          <el-table-column label="更新时间" prop="consentUpdatedAt" width="160" align="center">
            <template slot-scope="scope">{{ parseTime(scope.row.consentUpdatedAt) }}</template>
          </el-table-column>
          <el-table-column label="无效原因" prop="invalidReason" min-width="120" show-overflow-tooltip/>
        </el-table>
        <div style="text-align: right; margin-top: 10px;">
          <el-button size="mini" :disabled="consentQueryParams.pageNum <= 1" @click="consentPageChange(-1)">上一页</el-button>
          <span style="margin: 0 12px; font-size: 13px;">第 {{ consentQueryParams.pageNum }} 页</span>
          <el-button size="mini" :disabled="consentVehicleList.length < consentQueryParams.pageSize" @click="consentPageChange(1)">下一页</el-button>
        </div>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="openConsent = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 状态迁移审计对话框 -->
    <el-dialog title="任务状态迁移审计" :visible.sync="openStateLogs" width="900px" append-to-body>
      <el-form :model="stateLogsQueryParams" size="small" :inline="true">
        <el-form-item label="操作时间">
          <el-date-picker
            v-model="stateLogsDateRange"
            style="width: 240px"
            value-format="yyyy-MM-dd"
            type="daterange"
            range-separator="-"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
          ></el-date-picker>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="el-icon-search" size="mini" @click="stateLogsQueryParams.pageNum = 1; loadStateLogs()">搜索</el-button>
        </el-form-item>
      </el-form>
      <el-table v-loading="stateLogsLoading" :data="stateLogsList">
        <el-table-column label="原状态" prop="fromState" width="120" align="center"/>
        <el-table-column label="目标状态" prop="toState" width="120" align="center"/>
        <el-table-column label="动作" prop="action" width="130" align="center"/>
        <el-table-column label="操作人" prop="operator" width="120" align="center" />
        <el-table-column label="原因" prop="reason" min-width="150" show-overflow-tooltip/>
        <el-table-column label="决定时间" prop="decidedAt" width="170" align="center">
          <template slot-scope="scope">{{ parseTime(scope.row.decidedAt) }}</template>
        </el-table-column>
      </el-table>
      <pagination v-show="stateLogsTotal>0" :total="stateLogsTotal" :page.sync="stateLogsQueryParams.pageNum" :limit.sync="stateLogsQueryParams.pageSize" @pagination="loadStateLogs"/>
      <div slot="footer" class="dialog-footer">
        <el-button @click="openStateLogs = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 指标/报告对话框 -->
    <el-dialog title="任务健康指标与报告" :visible.sync="openMetricReport" width="820px" append-to-body>
      <div v-loading="metricReportLoading">
        <el-descriptions title="健康指标" :column="3" border size="small">
          <el-descriptions-item label="总数">{{ metricData.totalCnt != null ? metricData.totalCnt : '-' }}</el-descriptions-item>
          <el-descriptions-item label="成功">{{ metricData.successCnt != null ? metricData.successCnt : '-' }}</el-descriptions-item>
          <el-descriptions-item label="失败">{{ metricData.failCnt != null ? metricData.failCnt : '-' }}</el-descriptions-item>
          <el-descriptions-item label="超时">{{ metricData.timeoutCnt != null ? metricData.timeoutCnt : '-' }}</el-descriptions-item>
          <el-descriptions-item label="完成率">{{ metricData.completeRate != null ? metricData.completeRate + '%' : '-' }}</el-descriptions-item>
          <el-descriptions-item label="成功率">{{ metricData.successRate != null ? metricData.successRate + '%' : '-' }}</el-descriptions-item>
          <el-descriptions-item label="失败率">{{ metricData.failRate != null ? metricData.failRate + '%' : '-' }}</el-descriptions-item>
          <el-descriptions-item label="门禁阈值">{{ metricData.gateThreshold != null ? metricData.gateThreshold + '%' : '-' }}</el-descriptions-item>
          <el-descriptions-item label="门禁状态">{{ metricData.gateState || '-' }}</el-descriptions-item>
        </el-descriptions>
        <el-divider/>
        <el-descriptions title="任务报告" :column="2" border size="small">
          <el-descriptions-item label="报告版本">{{ reportData.reportVersion != null ? reportData.reportVersion : '-' }}</el-descriptions-item>
          <el-descriptions-item label="临时统计">{{ reportData.provisional ? '是' : '否' }}</el-descriptions-item>
          <el-descriptions-item label="任务状态">{{ reportData.taskState || '-' }}</el-descriptions-item>
          <el-descriptions-item label="生成时间">{{ parseTime(reportData.genTime) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="完成率">{{ reportData.completeRate != null ? reportData.completeRate + '%' : '-' }}</el-descriptions-item>
          <el-descriptions-item label="成功率">{{ reportData.successRate != null ? reportData.successRate + '%' : '-' }}</el-descriptions-item>
          <el-descriptions-item label="失败分布" :span="2">{{ reportData.failCaseDist || '-' }}</el-descriptions-item>
        </el-descriptions>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button @click="openMetricReport = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 放行门禁对话框 -->
    <el-dialog title="放行门禁" :visible.sync="openReleaseGate" width="760px" append-to-body>
      <div v-loading="releaseGateLoading">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="门禁类型">{{ releaseGateData.gateType || '-' }}</el-descriptions-item>
          <el-descriptions-item label="门禁状态">{{ releaseGateData.gateState || '-' }}</el-descriptions-item>
          <el-descriptions-item label="前序任务">{{ releaseGateData.previousTaskId != null ? releaseGateData.previousTaskId : '-' }}</el-descriptions-item>
          <el-descriptions-item label="下一任务">{{ releaseGateData.nextTaskId != null ? releaseGateData.nextTaskId : '-' }}</el-descriptions-item>
          <el-descriptions-item label="阈值快照">{{ releaseGateData.gateThresholdSnapshot || '-' }}</el-descriptions-item>
          <el-descriptions-item label="报告引用">{{ releaseGateData.reportRef || '-' }}</el-descriptions-item>
          <el-descriptions-item label="是否人工放行">{{ releaseGateData.override ? '是' : '否' }}</el-descriptions-item>
          <el-descriptions-item label="审批引用">{{ releaseGateData.approvalRef || '-' }}</el-descriptions-item>
          <el-descriptions-item label="决定人">{{ releaseGateData.decidedBy || '-' }}</el-descriptions-item>
          <el-descriptions-item label="决定时间">{{ parseTime(releaseGateData.decidedAt) || '-' }}</el-descriptions-item>
          <el-descriptions-item label="说明" :span="2">{{ releaseGateData.description || '-' }}</el-descriptions-item>
        </el-descriptions>
        <el-divider/>
        <div class="drawer-title">人工放行（需原因与审批引用）</div>
        <el-form :model="releaseGateForm" label-width="110px" size="small">
          <el-form-item label="放行原因" required>
            <el-input v-model="releaseGateForm.reason" type="textarea" :rows="2" placeholder="请输入放行原因"/>
          </el-form-item>
          <el-form-item label="审批引用">
            <el-input v-model="releaseGateForm.approvalRef" placeholder="请输入审批引用（可选）"/>
          </el-form-item>
        </el-form>
      </div>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitReleaseGateOverride" v-hasPermi="['ota:fota:task:edit']">人工放行</el-button>
        <el-button @click="openReleaseGate = false">关 闭</el-button>
      </div>
    </el-dialog>

    <!-- 暂停原因对话框 -->
    <el-dialog title="暂停升级任务" :visible.sync="openPauseReason" width="500px" append-to-body>
      <el-form :model="pauseReasonForm" label-width="100px">
        <el-form-item label="暂停原因">
          <el-input v-model="pauseReasonForm.pauseReason" type="textarea" :rows="3" placeholder="请输入暂停原因（可选）"/>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitPauseReason">确 定</el-button>
        <el-button @click="openPauseReason = false">取 消</el-button>
      </div>
    </el-dialog>

    <!-- 取消原因对话框 -->
    <el-dialog title="取消升级任务" :visible.sync="openCancelReason" width="500px" append-to-body>
      <el-form :model="cancelReasonForm" label-width="100px">
        <el-form-item label="取消原因">
          <el-input v-model="cancelReasonForm.cancelReason" type="textarea" :rows="3" placeholder="请输入取消原因（可选）"/>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button type="primary" @click="submitCancelReason">确 定</el-button>
        <el-button @click="openCancelReason = false">取 消</el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import {
  addTask,
  delTask,
  getTask,
  listTask,
  listAllTaskState,
  updateTask,
  submitTask,
  auditTask,
  releaseTask,
  scheduleTask,
  unscheduleTask,
  pauseTask,
  resumeTask,
  cancelTask,
  listTaskApproval,
  listTaskConsents,
  listTaskStateLogs,
  getTaskMetric,
  getTaskReport,
  getTaskReleaseGate,
  overrideTaskReleaseGate,
  supersedeTask,
  finishTask,
  pauseTaskWithReason,
  cancelTaskWithReason
} from "@/api/iov/ota/task";
import {
  listActivity,
  getActivity
} from "@/api/iov/ota/activity";
import {
  listInstallConditionType
} from "@/api/iov/ota/installConditionType";
import {toEpochMillis, toIsoDateTime} from "@/utils/ruoyi";
import * as XLSX from 'xlsx';

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "任务名称" },
  { key: 1, label: "车辆模式" },
  { key: 2, label: "任务阶段" },
  { key: 3, label: "任务开始时间" },
  { key: 4, label: "任务结束时间" },
  { key: 5, label: "任务发布时间" },
  { key: 6, label: "升级模式" },
  { key: 7, label: "任务状态" }
];

export default {
  name: "Task",
  dicts: [],
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("Task", COLUMN_DEFS),
      // 遮罩层
      loading: true,
      // 选中数组
      ids: [],
      // 非单个禁用
      single: true,
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      // 总条数
      total: 0,
      // 升级任务表格数据
      taskList: [],
      taskStateList: [],
      installConditionTypeList: [],
      // 任务车辆相关
      targetMode: 'LIST',
      targetVins: '',
      targetVinsList: [],
      targetFileList: [],
      targetLogic: 'AND',
      targetConditions: [],
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 审批记录对话框
      openApprovalRecord: false,
      loadingApproval: false,
      approvalList: [],
      // 授权汇总对话框
      openConsent: false,
      consentLoading: false,
      consentSummary: {},
      consentVehicleList: [],
      consentTaskId: undefined,
      consentQueryParams: {
        pageNum: 1,
        pageSize: 10
      },
      // 状态迁移审计对话框
      openStateLogs: false,
      stateLogsLoading: false,
      stateLogsList: [],
      stateLogsTotal: 0,
      stateLogsTaskId: undefined,
      stateLogsDateRange: [],
      stateLogsQueryParams: {
        pageNum: 1,
        pageSize: 10
      },
      // 指标/报告对话框
      openMetricReport: false,
      metricReportLoading: false,
      metricData: {},
      reportData: {},
      // 放行门禁对话框
      openReleaseGate: false,
      releaseGateLoading: false,
      releaseGateData: {},
      releaseGateTaskId: undefined,
      releaseGateForm: {
        reason: undefined,
        approvalRef: undefined
      },
      // 暂停原因对话框
      openPauseReason: false,
      pauseReasonForm: {
        taskId: undefined,
        pauseReason: undefined
      },
      // 取消原因对话框
      openCancelReason: false,
      cancelReasonForm: {
        taskId: undefined,
        cancelReason: undefined
      },
      // 定时发布对话框
      openSchedule: false,
      scheduleForm: {
        taskId: undefined,
        releaseTime: undefined,
        rowVersion: undefined,
        startTime: undefined
      },
      scheduleRules: {
        releaseTime: [
          { required: true, message: "计划发布时间不能为空", trigger: "blur" }
        ]
      },
      scheduleTimePickerOptions: {
        disabledDate: (time) => {
          // 不能选择过去的时间
          if (time.getTime() < Date.now() - 86400000) {
            return true;
          }
          // 不能超过任务开始时间
          if (this.scheduleForm.startTime && time.getTime() > this.scheduleForm.startTime) {
            return true;
          }
          return false;
        },
        disabledMinutes: () => {
          return Array.from({ length: 59 }, (_, i) => i + 1);
        },
        disabledSeconds: () => {
          return Array.from({ length: 60 }, (_, i) => i);
        }
      },
      // 日期范围
      dateRange: [],
      // 时间选择器配置 - 开始时间
      startTimePickerOptions: {
        disabledMinutes: () => {
          // 只允许选择0分钟，禁用其他分钟
          return Array.from({ length: 59 }, (_, i) => i + 1);
        },
        disabledSeconds: () => {
          // 禁用所有秒
          return Array.from({ length: 60 }, (_, i) => i);
        }
      },
      // 时间选择器配置 - 结束时间
      endTimePickerOptions: {
        disabledMinutes: () => {
          return Array.from({ length: 59 }, (_, i) => i + 1);
        },
        disabledSeconds: () => {
          return Array.from({ length: 60 }, (_, i) => i);
        }
      },
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        name: [
          {required: true, message: "任务名称不能为空", trigger: "blur"}
        ],
        phase: [
          {required: true, message: "任务阶段不能为空", trigger: "blur"}
        ],
        activityName: [
          {required: true, message: "升级活动不能为空", trigger: "blur"}
        ],
        startTime: [
          {required: true, message: "任务开始时间不能为空", trigger: "blur"}
        ],
        endTime: [
          {required: true, message: "任务结束时间不能为空", trigger: "blur"}
        ],
        target: [
          {
            validator: (rule, value, callback) => {
              const target = this.parseTargetObject(value);
              const mode = target.mode || this.targetMode || 'LIST';
              if (mode === 'CONDITION') {
                const conditions = Array.isArray(target.conditions) ? target.conditions : [];
                const incomplete = conditions.filter(c => !c || !c.field || !c.operator || !String(c.value || '').trim());
                if (conditions.length === 0) {
                  callback(new Error('请至少添加一条匹配条件'));
                } else if (incomplete.length > 0) {
                  callback(new Error('存在未填写完整的匹配条件（字段/操作符/值）'));
                } else {
                  callback();
                }
                return;
              }
              const vins = (Array.isArray(target.vins) ? target.vins : []).filter(v => v);
              if (vins.length === 0) {
                callback(new Error(mode === 'IMPORT' ? '请上传包含VIN的车辆清单文件' : '请至少输入一个VIN号'));
              } else {
                callback();
              }
            },
            trigger: "change"
          }
        ],
        upgradeMode: [
          {required: true, message: "升级模式不能为空", trigger: "blur"}
        ],
        approvalLevel: [{
          validator: (rule, value, callback) => {
            if (this.form.state === 2) {
              if (!value) {
                callback(new Error('审批级别不能为空'));
              } else {
                callback();
              }
            } else {
              callback();
            }
          },
          trigger: "change"
        }],
        result: [{
          validator: (rule, value, callback) => {
            if (this.form.state === 2) {
              if (!value) {
                callback(new Error('审批结果不能为空'));
              } else {
                callback();
              }
            } else {
              callback();
            }
          },
          trigger: "change"
        }],
        comment: [{
          validator: (rule, value, callback) => {
            if (this.form.state === 2 && this.form.result === 'REJECTED') {
              if (!value || value.trim() === '') {
                callback(new Error('审批意见不能为空'));
              } else {
                callback();
              }
            } else {
              callback();
            }
          },
          trigger: ["blur", "change"]
        }]
      },
    };
  },
  created() {
    this.getTaskStateList();
    this.getInstallConditionTypeList();
    this.getList();
    // CR-023：从车辆升级详情按 taskId 深链时自动打开目标任务
    const taskId = this.$route.query.id;
    if (taskId && this.$auth.hasPermi('ota:fota:task:query')) {
      this.$nextTick(() => this.handleUpdate({ id: Number(taskId) }));
    }
  },
  methods: {
    /** 查询升级任务列表 */
    getList() {
      this.loading = true;
      listTask(this.addDateRange(this.queryParams, this.dateRange)).then(response => {
          this.taskList = response.data.items;
          this.total = response.data.total;
          this.loading = false;
        }
      );
    },
    getTaskStateList() {
      listAllTaskState().then(response => {
          this.taskStateList = response.data;
        }
      );
    },
    getInstallConditionTypeList() {
      listInstallConditionType().then(response => {
          this.installConditionTypeList = response.data;
        }
      );
    },
    queryActivity(queryString, cb) {
      listActivity({
        name: queryString,
        state: 5
      }).then(response => {
        const items = response.data ? response.data.items : (response.rows || []);
        if (items && items.length > 0) {
          const suggestions = items.map(item => {
            return {
              value: item.name + '[' + (item.baselineCode || '') + ']',
              ...item
            };
          });
          cb(suggestions);
        } else {
          cb([]);
        }
      }).catch(() => {
        cb([]);
      });
    },
    /** 取消按钮 */
    cancel() {
      this.open = false;
      this.reset();
    },
    /** 表单重置 */
    reset() {
      this.form = {
        id: undefined,
        name: undefined,
        phase: undefined,
        activityId: undefined,
        activityName: undefined,
        target: undefined,
        startTime: undefined,
        endTime: undefined,
        noticeType: undefined,
        upgradeMode: undefined,
        upgradeModeArg: undefined,
        restrictions: [],
        installConditions: [],
        strategies: [],
        state: undefined
      };
      this.targetMode = 'LIST';
      this.targetVins = '';
      this.targetVinsList = [];
      this.targetFileList = [];
      this.targetLogic = 'AND';
      this.targetConditions = [];
      this.resetForm("form");
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.dateRange = [];
      this.resetForm("queryForm");
      this.handleQuery();
    },
    /** 多选框选中数据 */
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id)
      this.single = selection.length != 1
      this.multiple = !selection.length
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.open = true;
      this.title = "添加升级任务";
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const taskId = row.id || this.ids
      getTask(taskId).then(response => {
        // CR-021：后端 JSON 时间已切换为 ISO-8601，el-date-picker(timestamp) 需回填数字
        this.form = this.toPickerTimeForm(response.data);
        this.parseTarget(this.form.target);
        getActivity(this.form.activityId).then(response2 => {
          const activity = response2.data;
          this.form.activityName = activity.name + "[" + (activity.baselineCode || '') + "]";
          this.open = true;
        });
      });
      this.title = "修改升级任务";
    },
    /** 审核按钮操作 */
    handleAudit(row) {
      this.reset();
      const taskId = row.id || this.ids
      getTask(taskId).then(response => {
        this.form = response.data;
        this.parseTarget(this.form.target);
        this.$set(this.form, 'approvalLevel', 'QUALITY');
        this.$set(this.form, 'result', 'APPROVED');
        getActivity(this.form.activityId).then(response2 => {
          const activity = response2.data;
          this.form.activityName = activity.name + "[" + (activity.baselineCode || '') + "]";
          this.open = true;
        });
      });
      this.title = "审核升级任务";
    },
    /** 排程按钮操作 */
    handleSchedule(row) {
      const taskId = row.id || this.ids
      this.scheduleForm = {
        taskId: taskId,
        releaseTime: undefined,
        // 乐观锁版本（历史行可能不返回，缺省时后端取库内当前版本）
        rowVersion: row.rowVersion,
        // 行数据时间为 ISO 字符串，选择器 disabledDate 需要 epoch 毫秒比较
        startTime: toEpochMillis(row.startTime)
      }
      this.openSchedule = true
    },
    /** 取消排程按钮操作 */
    handleUnschedule(row) {
      const taskId = row.id || this.ids
      this.$modal.confirm('是否确认取消排程该升级任务？').then(() => {
        if (taskId !== undefined) {
          unscheduleTask(taskId).then(response => {
            this.$modal.msgSuccess("取消排程成功");
            this.getList();
          });
        }
      }).catch(() => {
      });
    },
    /** 提交定时发布表单 */
    submitScheduleForm() {
      this.$refs["scheduleForm"].validate(valid => {
        if (valid) {
          // CR-021：选择器的 epoch 毫秒转带 offset 的 ISO-8601，不再发送无时区墙钟串
          const releaseTime = toIsoDateTime(this.scheduleForm.releaseTime);
          scheduleTask(this.scheduleForm.taskId, releaseTime, this.scheduleForm.rowVersion).then(response => {
            this.$modal.msgSuccess("排程成功");
            this.openSchedule = false;
            this.getList();
          });
        }
      });
    },
    /** 发布按钮操作 */
    handleRelease(row) {
      const taskId = row.id || this.ids
      this.$modal.confirm('是否确认发布该升级任务？').then(() => {
        if (taskId !== undefined) {
          releaseTask(taskId).then(response => {
            this.$modal.msgSuccess("发布成功");
            this.getList();
          });
        }
      }).catch(() => {
      });
    },
    /** 暂停按钮操作 */
    handlePause(row) {
      const taskId = row.id || this.ids
      this.pauseReasonForm = { taskId: taskId, pauseReason: undefined }
      this.openPauseReason = true
    },
    /** 提交暂停（支持原因） */
    submitPauseReason() {
      const taskId = this.pauseReasonForm.taskId
      const reason = this.pauseReasonForm.pauseReason
      const action = reason ? pauseTaskWithReason(taskId, { pauseReason: reason }) : pauseTask(taskId)
      action.then(response => {
        this.$modal.msgSuccess("暂停成功");
        this.openPauseReason = false;
        this.getList();
      }).catch(() => {
      });
    },
    /** 恢复按钮操作 */
    handleResume(row) {
      const taskId = row.id || this.ids
      this.$modal.confirm('是否确认恢复该升级任务？').then(() => {
        if (taskId !== undefined) {
          resumeTask(taskId).then(response => {
            this.$modal.msgSuccess("恢复成功");
            this.getList();
          });
        }
      }).catch(() => {
      });
    },
    /** 取消按钮操作 */
    handleCancel(row) {
      const taskId = row.id || this.ids
      this.cancelReasonForm = { taskId: taskId, cancelReason: undefined }
      this.openCancelReason = true
    },
    /** 提交取消（支持原因） */
    submitCancelReason() {
      const taskId = this.cancelReasonForm.taskId
      const reason = this.cancelReasonForm.cancelReason
      const action = reason ? cancelTaskWithReason(taskId, { cancelReason: reason }) : cancelTask(taskId)
      action.then(response => {
        this.$modal.msgSuccess("取消成功");
        this.openCancelReason = false;
        this.getList();
      }).catch(() => {
      });
    },
    /** 提交按钮 */
    submitForm: function () {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (this.form.id !== undefined) {
            updateTask(this.buildTimePayload(this.form)).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
            });
          } else {
            addTask(this.buildTimePayload(this.form)).then(response => {
              this.$modal.msgSuccess("新增成功");
              this.open = false;
              this.getList();
            });
          }
        }
      });
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const taskIds = row.id || this.ids;
      this.$modal.confirm('是否确认删除升级任务ID为"' + taskIds + '"的数据项？').then(function () {
        return delTask(taskIds);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {
      });
    },
    /** 导出按钮操作 */
    handleExport() {
      this.download('/iov-ota/api/mpt/task/v1/export', {
        ...this.queryParams
      }, `task_${new Date().getTime()}.xlsx`)
    },
    handleActivitySelect(item) {
      this.form.activityName = item.name + "[" + (item.activityCode || '') + "]";
      this.form.activityId = item.id;
    },
    getConditionUnit(conditionType) {
      const condition = this.installConditionTypeList.find(item => item.code === conditionType);
      return condition ? condition.unit : '';
    },
    handleConditionTypeChange(condition) {
      const conditionType = this.installConditionTypeList.find(item => item.code === condition.conditionType);
      if (conditionType) {
        condition.threshold = conditionType.defaultValue || '';
      }
    },
    handleTargetModeChange(mode) {
      this.targetMode = mode;
      // 模式切换时清理其他模式的残留数据，避免跨模式串用
      if (mode === 'LIST') {
        this.targetFileList = [];
      } else {
        this.targetFileList = [];
        this.targetVins = '';
        this.targetVinsList = [];
      }
      this.updateTarget();
    },
    handleVinsChange(value) {
      if (value) {
        this.targetVinsList = value.split(/[,，\n]/).map(v => v.trim()).filter(v => v);
      } else {
        this.targetVinsList = [];
      }
      this.updateTarget();
    },
    handleFileChange(file) {
      this.targetFileList = [file];
      this.parseVehicleFile(file);
    },
    /** 解析导入的车辆清单（xlsx/xls/csv），优先取表头含 VIN 的列，否则取第1列 */
    parseVehicleFile(file) {
      const raw = file && file.raw ? file.raw : file;
      if (!raw) {
        this.targetVinsList = [];
        this.targetVins = '';
        this.updateTarget();
        return;
      }
      const reader = new FileReader();
      reader.onload = e => {
        try {
          const workbook = XLSX.read(new Uint8Array(e.target.result), {type: 'array'});
          const sheet = workbook.Sheets[workbook.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json(sheet, {header: 1, blankrows: false, defval: ''});
          let columnIndex = 0;
          let startRow = 0;
          for (let i = 0; i < rows.length; i++) {
            const cells = rows[i] || [];
            const vinColumn = cells.findIndex(cell => /vin|车辆识别/i.test(String(cell || '').trim()));
            if (vinColumn >= 0) {
              columnIndex = vinColumn;
              startRow = i + 1;
              break;
            }
          }
          const vins = [];
          for (let i = startRow; i < rows.length; i++) {
            const cell = (rows[i] || [])[columnIndex];
            const vin = String(cell == null ? '' : cell).trim();
            // 过滤表头/空行：VIN 只允许字母数字
            if (vin && /^[A-Za-z0-9]{6,64}$/.test(vin)) {
              vins.push(vin);
            }
          }
          this.targetVinsList = Array.from(new Set(vins));
          this.targetVins = this.targetVinsList.join('\n');
          this.updateTarget();
          if (this.targetVinsList.length === 0) {
            this.$modal.msgWarning('未从文件中解析到VIN，请检查文件内容');
          }
        } catch (err) {
          this.targetVinsList = [];
          this.targetVins = '';
          this.updateTarget();
          this.$modal.msgError('文件解析失败：' + (err && err.message ? err.message : err));
        }
      };
      reader.onerror = () => {
        this.$modal.msgError('文件读取失败');
      };
      reader.readAsArrayBuffer(raw);
    },
    /** 安全解析 form.target 字符串，返回对象（解析失败返回空对象） */
    parseTargetObject(targetStr) {
      if (!targetStr) {
        return {};
      }
      if (typeof targetStr === 'object') {
        return targetStr;
      }
      try {
        return JSON.parse(targetStr) || {};
      } catch (e) {
        return {};
      }
    },
    handleConditionChange() {
      this.updateTarget();
    },
    updateTarget() {
      let target = {};
      switch (this.targetMode) {
        case 'LIST':
          target = {
            mode: 'LIST',
            vins: this.targetVinsList
          };
          break;
        case 'IMPORT':
          target = {
            mode: 'IMPORT',
            vins: this.targetVinsList
          };
          break;
        case 'CONDITION':
          target = {
            mode: 'CONDITION',
            logic: this.targetLogic,
            conditions: this.targetConditions
          };
          break;
      }
      this.form.target = JSON.stringify(target);
    },
    parseTarget(targetStr) {
      if (!targetStr) {
        this.targetMode = 'LIST';
        this.targetVins = '';
        this.targetVinsList = [];
        this.targetLogic = 'AND';
        this.targetConditions = [];
        return;
      }
      try {
        const target = JSON.parse(targetStr);
        this.targetMode = target.mode || 'LIST';
        switch (this.targetMode) {
          case 'LIST':
          case 'IMPORT':
            this.targetVinsList = target.vins || [];
            this.targetVins = this.targetVinsList.join('\n');
            break;
          case 'CONDITION':
            this.targetLogic = target.logic || 'AND';
            this.targetConditions = target.conditions || [];
            break;
        }
      } catch (e) {
        console.error('解析target失败:', e);
        this.targetMode = 'LIST';
        this.targetVins = targetStr;
        this.targetVinsList = [targetStr];
      }
    },
    handleSubmit() {
      this.$modal.confirm('是否确认提交该升级任务？').then(() => {
        this.$refs["form"].validate(valid => {
          if (valid && this.form.id !== undefined) {
            submitTask(this.form.id, this.buildTimePayload(this.form)).then(response => {
              this.$modal.msgSuccess("提交成功");
              this.open = false;
              this.getList();
            });
          }
        });
      }).catch(() => {
      });
    },
    submitAuditForm() {
      this.$modal.confirm('是否确认提交该升级任务审核结果？').then(() => {
        this.$refs["form"].validate(valid => {
          if (valid && this.form.id !== undefined) {
            auditTask(this.form.id, {
              id: this.form.id,
              approvalLevel: this.form.approvalLevel,
              result: this.form.result,
              comment: this.form.comment
            }).then(response => {
              this.$modal.msgSuccess("提交成功");
              this.open = false;
              this.getList();
            });
          }
        });
      }).catch(() => {
      });
    },
    /** 审批记录按钮操作 */
    handleApprovalRecord(row) {
      this.loadingApproval = true;
      this.openApprovalRecord = true;
      listTaskApproval(row.id).then(response => {
        this.approvalList = response.data;
        this.loadingApproval = false;
      }).catch(() => {
        this.loadingApproval = false;
      });
    },
    /** 授权汇总按钮操作 */
    handleConsent(row) {
      this.consentTaskId = row.id
      this.consentSummary = {}
      this.consentVehicleList = []
      this.consentQueryParams.pageNum = 1
      this.openConsent = true
      this.loadTaskConsents()
    },
    /** 加载任务授权汇总 */
    loadTaskConsents() {
      if (!this.consentTaskId) return
      this.consentLoading = true
      listTaskConsents(this.consentTaskId, this.consentQueryParams).then(response => {
        const data = response.data || {}
        this.consentSummary = data.consentStateSummary || {}
        this.consentVehicleList = data.vehicles || []
        this.consentLoading = false
      }).catch(() => {
        this.consentLoading = false
      })
    },
    /** 授权汇总分页切换 */
    consentPageChange(step) {
      this.consentQueryParams.pageNum += step
      this.loadTaskConsents()
    },
    /** 授权状态标签类型 */
    consentStateType(state) {
      const map = {
        NOT_REQUIRED: 'info',
        PENDING: 'warning',
        GRANTED: 'success',
        REJECTED: 'danger',
        REVOKED: 'warning',
        EXPIRED: 'info',
        INVALIDATED: 'danger'
      }
      return map[state] || 'info'
    },
    /** 授权状态文本 */
    consentStateLabel(state) {
      const map = {
        NOT_REQUIRED: '无需授权',
        PENDING: '待授权',
        GRANTED: '已同意',
        REJECTED: '已拒绝',
        REVOKED: '已撤回',
        EXPIRED: '已过期',
        INVALIDATED: '已失效'
      }
      return map[state] || state
    },
    /** 运营下拉命令 */
    handleOperateCommand(command, row) {
      const actions = {
        stateLogs: () => this.handleStateLogs(row),
        metricReport: () => this.handleMetricReport(row),
        releaseGate: () => this.handleReleaseGate(row),
        supersede: () => this.handleSupersede(row),
        finish: () => this.handleFinish(row)
      }
      const action = actions[command]
      if (action) action()
    },
    /** 状态迁移审计 */
    handleStateLogs(row) {
      this.stateLogsTaskId = row.id
      this.stateLogsDateRange = []
      this.stateLogsQueryParams = { pageNum: 1, pageSize: 10 }
      this.openStateLogs = true
      this.loadStateLogs()
    },
    /** 加载状态迁移审计 */
    loadStateLogs() {
      if (!this.stateLogsTaskId) return
      this.stateLogsLoading = true
      const query = this.addDateRange(this.stateLogsQueryParams, this.stateLogsDateRange)
      listTaskStateLogs(this.stateLogsTaskId, query).then(response => {
        this.stateLogsList = response.data.items || []
        this.stateLogsTotal = response.data.total || 0
        this.stateLogsLoading = false
      }).catch(() => {
        this.stateLogsLoading = false
      })
    },
    /** 健康指标与报告 */
    handleMetricReport(row) {
      this.openMetricReport = true
      this.metricReportLoading = true
      this.metricData = {}
      this.reportData = {}
      getTaskMetric(row.id).then(response => {
        this.metricData = response.data || {}
      })
      getTaskReport(row.id).then(response => {
        this.reportData = response.data || {}
      }).finally(() => {
        this.metricReportLoading = false
      })
    },
    /** 放行门禁 */
    handleReleaseGate(row) {
      this.releaseGateTaskId = row.id
      this.releaseGateForm = { reason: undefined, approvalRef: undefined }
      this.openReleaseGate = true
      this.loadReleaseGate()
    },
    /** 加载放行门禁 */
    loadReleaseGate() {
      if (!this.releaseGateTaskId) return
      this.releaseGateLoading = true
      getTaskReleaseGate(this.releaseGateTaskId).then(response => {
        this.releaseGateData = response.data || {}
        this.releaseGateLoading = false
      }).catch(() => {
        this.releaseGateLoading = false
      })
    },
    /** 人工放行 */
    submitReleaseGateOverride() {
      if (!this.releaseGateForm.reason) {
        this.$modal.msgWarning("请输入放行原因")
        return
      }
      overrideTaskReleaseGate(this.releaseGateTaskId, this.releaseGateForm).then(response => {
        this.$modal.msgSuccess("人工放行成功")
        this.loadReleaseGate()
      })
    },
    /** 取代 */
    handleSupersede(row) {
      const taskId = row.id || this.ids
      this.$modal.confirm('是否确认取代该升级任务？').then(() => {
        if (taskId !== undefined) {
          supersedeTask(taskId).then(response => {
            this.$modal.msgSuccess("取代成功");
            this.getList();
          });
        }
      }).catch(() => {
      });
    },
    /** 结束 */
    handleFinish(row) {
      const taskId = row.id || this.ids
      this.$modal.confirm('是否确认结束该升级任务？').then(() => {
        if (taskId !== undefined) {
          finishTask(taskId).then(response => {
            this.$modal.msgSuccess("结束成功");
            this.getList();
          });
        }
      }).catch(() => {
      });
    },
    getTargetMode(targetStr) {
      if (!targetStr) return 'LIST';
      try {
        const target = JSON.parse(targetStr);
        return target.mode || 'LIST';
      } catch (e) {
        return 'LIST';
      }
    },
    /** 判断当前时间是否在任务开始时间之前 */
    isBeforeStartTime(startTime) {
      const start = toEpochMillis(startTime);
      if (start === null) return false;
      return Date.now() < start;
    },
    /** 判断当前时间是否在任务开始时间之后且在结束时间之前 */
    isAfterStartTimeBeforeEndTime(startTime, endTime) {
      const start = toEpochMillis(startTime);
      const end = toEpochMillis(endTime);
      if (start === null || end === null) return false;
      const now = Date.now();
      return now >= start && now < end;
    },
    /**
     * 回显转换：把后端返回的 ISO 时间（或历史 epoch 数字）转换为 el-date-picker
     * value-format="timestamp" 所需的 epoch 毫秒，避免编辑弹窗时间控件空白。
     */
    toPickerTimeForm(data) {
      const form = Object.assign({}, data || {});
      form.startTime = toEpochMillis(form.startTime);
      form.endTime = toEpochMillis(form.endTime);
      return form;
    },
    /**
     * 提交转换：把选择器的 epoch 毫秒还原为后端契约要求的 ISO-8601 绝对时刻（带偏移）。
     */
    buildTimePayload(source) {
      const payload = Object.assign({}, source || {});
      payload.startTime = toIsoDateTime(payload.startTime);
      payload.endTime = toIsoDateTime(payload.endTime);
      payload.releaseTime = toIsoDateTime(payload.releaseTime);
      return payload;
    },
  }
};
</script>

<style scoped>
.condition-item {
  margin-bottom: 10px;
  padding: 10px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.condition-item .el-form-item {
  margin-bottom: 0;
}

.el-divider {
  margin: 20px 0 15px;
}
</style>
