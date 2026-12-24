<template>
  <div class="app-container mall-page">
    <el-tabs v-model="activeTab" @tab-click="handleTabClick">
      <!-- ================= 频道 ================= -->
      <el-tab-pane label="频道" name="channel">
        <el-form :inline="true" size="small" v-show="showSearch" >
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-plus" plain v-hasPermi="['mkt:mall:add']" @click="openChannel()">新增频道</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">频道编码创建后不可修改；停用后手机端不返回该频道</el-tag>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns" @queryTable="loadChannels" />
    </el-row>

    <el-table v-loading="loading" :data="channels">
          <el-table-column prop="channelCode" label="频道编码" width="160" v-if="columns[0].visible" />
          <el-table-column prop="name" label="名称" min-width="140" v-if="columns[1].visible" />
          <el-table-column prop="sortNo" label="排序" width="90" v-if="columns[2].visible" align="center" />
          <el-table-column label="状态" width="100" v-if="columns[3].visible" align="center" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ENABLED' ? 'success' : 'info'" size="mini">
                {{ scope.row.status === 'ENABLED' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="更新时间" width="180" v-if="columns[4].visible" align="center" >
            <template slot-scope="scope">{{ formatTime(scope.row.updatedAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:mall:edit']" type="text" size="mini" @click="openChannel(scope.row)">修改</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- ================= 类目 ================= -->
      <el-tab-pane label="类目" name="category">
        <el-form :inline="true" size="small">
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-plus" plain v-hasPermi="['mkt:mall:add']" @click="openCategory()">新增类目</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">两级类目树；商品归属唯一末级类目；停用类目及其子类目不返回手机端</el-tag>
          </el-form-item>
        </el-form>
        <el-row :gutter="10" class="mb8 list-toolbar">
          <right-toolbar :columns="columns2" @queryTable="loadCategories" />
        </el-row>

        <el-table
          v-loading="loading"
          :data="categories"
          row-key="categoryId"
          :tree-props="{ children: 'children' }"
          default-expand-all
        >
          <el-table-column prop="name" label="类目名称" min-width="220" v-if="columns2[0].visible" />
          <el-table-column prop="categoryCode" label="类目编码" width="180" v-if="columns2[1].visible" />
          <el-table-column label="层级" width="90" align="center" v-if="columns2[2].visible" >
            <template slot-scope="scope">{{ scope.row.level === 1 ? '一级' : '二级' }}</template>
          </el-table-column>
          <el-table-column prop="sortNo" label="排序" width="90" align="center" v-if="columns2[3].visible" />
          <el-table-column label="状态" width="100" align="center" v-if="columns2[4].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ENABLED' ? 'success' : 'info'" size="mini">
                {{ scope.row.status === 'ENABLED' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="更新时间" width="180" align="center" v-if="columns2[5].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.updatedAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="160" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:mall:edit']" type="text" size="mini" @click="openCategory(scope.row)">修改</el-button>
              <el-button v-hasPermi="['mkt:mall:edit']" type="text" size="mini" @click="toggleCategory(scope.row)">
                {{ scope.row.status === 'ENABLED' ? '停用' : '启用' }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- ================= 推荐位 ================= -->
      <el-tab-pane label="推荐位" name="slot">
        <el-form :inline="true" size="small">
          <el-form-item label="状态">
            <el-select v-model="slotQuery.status" clearable placeholder="全部" style="width: 140px" @change="handleSlotSearch">
              <el-option label="启用" value="ENABLED" />
              <el-option label="停用" value="DISABLED" />
            </el-select>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleSlotSearch">搜索</el-button>
            <el-button type="primary" size="mini" icon="el-icon-plus" plain v-hasPermi="['mkt:mall:add']" @click="openSlot()">新增推荐位</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">同一商品仅一个推荐位；手机端仅返回「启用且在售」商品</el-tag>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns3" @queryTable="handleSlotSearch" />
    </el-row>

    <el-table v-loading="loading" :data="slots">
          <el-table-column label="封面" width="100" align="center" v-if="columns3[0].visible" >
            <template slot-scope="scope">
              <img v-if="scope.row.product && scope.row.product.coverUrl" :src="scope.row.product.coverUrl" class="thumb" alt="">
            </template>
          </el-table-column>
          <el-table-column label="商品" min-width="200" v-if="columns3[1].visible" >
            <template slot-scope="scope">
              <span v-if="scope.row.product">{{ scope.row.product.title }}</span>
              <span v-else>{{ scope.row.productId }}</span>
            </template>
          </el-table-column>
          <el-table-column label="售价" width="120" align="center" v-if="columns3[2].visible" >
            <template slot-scope="scope">{{ scope.row.product ? formatMoney(scope.row.product.price) : '-' }}</template>
          </el-table-column>
          <el-table-column label="商品状态" width="110" align="center" v-if="columns3[3].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.product && scope.row.product.status === 'ON_SALE' ? 'success' : 'info'" size="mini">
                {{ scope.row.product && scope.row.product.status === 'ON_SALE' ? '在售' : '下架/缺失' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="sortNo" label="推荐排序" width="100" align="center" v-if="columns3[4].visible" />
          <el-table-column label="状态" width="90" align="center" v-if="columns3[5].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ENABLED' ? 'success' : 'info'" size="mini">
                {{ scope.row.status === 'ENABLED' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="更新时间" width="180" align="center" v-if="columns3[6].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.updatedAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="160" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:mall:edit']" type="text" size="mini" @click="openSlot(scope.row)">修改</el-button>
              <el-button v-hasPermi="['mkt:mall:edit']" type="text" size="mini" @click="toggleSlot(scope.row)">
                {{ scope.row.status === 'ENABLED' ? '停用' : '启用' }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination
          class="pager"
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="slotTotal"
          :page-size="slotQuery.size"
          :current-page="slotQuery.page + 1"
          :page-sizes="[10, 20, 50]"
          @current-change="handleSlotPage"
          @size-change="handleSlotSize"
        />
      </el-tab-pane>

      <!-- ================= 轮播图 ================= -->
      <el-tab-pane label="轮播图" name="banner">
        <el-form :inline="true" size="small">
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-plus" plain v-hasPermi="['mkt:mall:add']" @click="openBanner()">新增轮播图</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">仅启用且在生效时间内返回手机端；H5/NATIVE 目标受服务端白名单约束</el-tag>
          </el-form-item>
        </el-form>
        <el-row :gutter="10" class="mb8 list-toolbar">
          <right-toolbar :columns="columns4" @queryTable="loadBanners" />
        </el-row>

        <el-table v-loading="loading" :data="banners">
          <el-table-column label="主图" width="120" align="center" v-if="columns4[0].visible" >
            <template slot-scope="scope">
              <img v-if="scope.row.image" :src="scope.row.image.url" class="thumb" alt="">
            </template>
          </el-table-column>
          <el-table-column prop="title" label="标题" min-width="160" v-if="columns4[1].visible" />
          <el-table-column label="跳转目标" min-width="200" v-if="columns4[2].visible" >
            <template slot-scope="scope">
              <span v-if="scope.row.target">
                {{ targetTypeLabel(scope.row.target.type) }}
                <template v-if="scope.row.target.refId"> · {{ scope.row.target.refId }}</template>
                <template v-if="scope.row.target.url"> · {{ scope.row.target.url }}</template>
                <template v-if="scope.row.target.routeCode"> · {{ scope.row.target.routeCode }}</template>
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="sortNo" label="排序" width="80" align="center" v-if="columns4[3].visible" />
          <el-table-column label="状态" width="90" align="center" v-if="columns4[4].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ENABLED' ? 'success' : 'info'" size="mini">
                {{ scope.row.status === 'ENABLED' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="生效时间" width="320" align="center" v-if="columns4[5].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.startAt) }} ~ {{ formatTime(scope.row.endAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:mall:edit']" type="text" size="mini" @click="openBanner(scope.row)">修改</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- ================= 专题 ================= -->
      <el-tab-pane label="专题" name="topic">
        <el-form :inline="true" size="small">
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-plus" plain v-hasPermi="['mkt:mall:add']" @click="openTopic()">新增专题</el-button>
          </el-form-item>
          <el-form-item>
            <el-tag type="info">专题内商品按人工顺序展示；已下架商品手机端自动过滤</el-tag>
          </el-form-item>
        </el-form>
        <el-row :gutter="10" class="mb8 list-toolbar">
          <right-toolbar :columns="columns5" @queryTable="loadTopics" />
        </el-row>

        <el-table v-loading="loading" :data="topics">
          <el-table-column label="图片" width="120" align="center" v-if="columns5[0].visible" >
            <template slot-scope="scope">
              <img v-if="scope.row.image" :src="scope.row.image.url" class="thumb" alt="">
            </template>
          </el-table-column>
          <el-table-column prop="name" label="名称" min-width="160" v-if="columns5[1].visible" />
          <el-table-column prop="summary" label="摘要" min-width="220" show-overflow-tooltip v-if="columns5[2].visible" />
          <el-table-column prop="sortNo" label="排序" width="80" align="center" v-if="columns5[3].visible" />
          <el-table-column label="商品数" width="90" align="center" v-if="columns5[4].visible" >
            <template slot-scope="scope">{{ (scope.row.items || []).length }}</template>
          </el-table-column>
          <el-table-column label="状态" width="90" align="center" v-if="columns5[5].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ENABLED' ? 'success' : 'info'" size="mini">
                {{ scope.row.status === 'ENABLED' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:mall:edit']" type="text" size="mini" @click="openTopic(scope.row)">修改</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <!-- ================= 商品 ================= -->
      <el-tab-pane label="商品" name="product">
        <el-form :inline="true" size="small">
          <el-form-item label="状态">
            <el-select v-model="productQuery.status" clearable placeholder="全部" style="width: 140px" @change="handleProductSearch">
              <el-option label="已上架" value="ON_SALE" />
              <el-option label="已下架" value="OFF_SALE" />
            </el-select>
          </el-form-item>
          <el-form-item label="关键字">
            <el-input v-model="productQuery.keyword" placeholder="标题/摘要" clearable style="width: 200px" @keyup.enter.native="handleProductSearch" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleProductSearch">搜索</el-button>
            <el-button type="primary" size="mini" icon="el-icon-plus" plain v-hasPermi="['mkt:mall:add']" @click="openProduct()">新增商品</el-button>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns6" @queryTable="handleProductSearch" />
    </el-row>

    <el-table v-loading="loading" :data="products">
          <el-table-column label="封面" width="100" align="center" v-if="columns6[0].visible" >
            <template slot-scope="scope">
              <img v-if="scope.row.coverUrl" :src="scope.row.coverUrl" class="thumb" alt="">
            </template>
          </el-table-column>
          <el-table-column prop="title" label="标题" min-width="180" v-if="columns6[1].visible" />
          <el-table-column label="销售价" width="120" align="center" v-if="columns6[2].visible" >
            <template slot-scope="scope">{{ formatMoney(scope.row.price) }}</template>
          </el-table-column>
          <el-table-column label="原价" width="120" align="center" v-if="columns6[3].visible" >
            <template slot-scope="scope">{{ formatMoney(scope.row.originalPrice) }}</template>
          </el-table-column>
          <el-table-column prop="sortNo" label="排序" width="80" align="center" v-if="columns6[4].visible" />
          <el-table-column label="状态" width="100" align="center" v-if="columns6[5].visible" >
            <template slot-scope="scope">
              <el-tag :type="scope.row.status === 'ON_SALE' ? 'success' : 'info'" size="mini">
                {{ scope.row.status === 'ON_SALE' ? '已上架' : '已下架' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button v-hasPermi="['mkt:mall:edit']" type="text" size="mini" @click="openProduct(scope.row)">修改</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination
          class="pager"
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="productTotal"
          :page-size="productQuery.size"
          :current-page="productQuery.page + 1"
          :page-sizes="[10, 20, 50]"
          @current-change="handleProductPage"
          @size-change="handleProductSize"
        />
      </el-tab-pane>

      <!-- ================= 订单 ================= -->
      <el-tab-pane label="订单" name="order">
        <el-form :inline="true" size="small">
          <el-form-item label="状态">
            <el-select v-model="orderQuery.status" clearable placeholder="全部" style="width: 160px" @change="handleOrderSearch">
              <el-option label="待支付" value="PENDING_PAYMENT" />
              <el-option label="已支付" value="PAID" />
              <el-option label="已完成" value="FINISHED" />
              <el-option label="已取消" value="CANCELLED" />
            </el-select>
          </el-form-item>
          <el-form-item label="订单号">
            <el-input v-model="orderQuery.orderNo" placeholder="订单号（模糊）" clearable style="width: 220px" @keyup.enter.native="handleOrderSearch" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="mini" icon="el-icon-search" @click="handleOrderSearch">搜索</el-button>
          </el-form-item>
        </el-form>
        
    <el-row :gutter="10" class="mb8 list-toolbar">
      <right-toolbar :columns="columns7" @queryTable="handleOrderSearch" />
    </el-row>

    <el-table v-loading="loading" :data="orders">
          <el-table-column prop="orderNo" label="订单号" width="220" v-if="columns7[0].visible" />
          <el-table-column prop="userId" label="用户" min-width="140" v-if="columns7[1].visible" />
          <el-table-column label="总金额" width="120" align="center" v-if="columns7[2].visible" >
            <template slot-scope="scope">{{ formatMoney(scope.row.totalAmount) }}</template>
          </el-table-column>
          <el-table-column label="状态" width="110" align="center" v-if="columns7[3].visible" >
            <template slot-scope="scope">
              <el-tag :type="orderStatusTag(scope.row.status)" size="mini">{{ orderStatusLabel(scope.row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="180" align="center" v-if="columns7[4].visible" >
            <template slot-scope="scope">{{ formatTime(scope.row.createdAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="260" fixed="right" align="center" >
            <template slot-scope="scope">
              <el-button type="text" size="mini" @click="openOrder(scope.row)">详情</el-button>
              <el-button
                v-if="scope.row.status === 'PENDING_PAYMENT'"
                v-hasPermi="['mkt:mall:edit']"
                type="text"
                size="mini"
                @click="changeOrderStatus(scope.row, 'PAID')"
              >标记已支付</el-button>
              <el-button
                v-if="scope.row.status === 'PENDING_PAYMENT'"
                v-hasPermi="['mkt:mall:edit']"
                type="text"
                size="mini"
                style="color: #f56c6c"
                @click="changeOrderStatus(scope.row, 'CANCELLED')"
              >取消</el-button>
              <el-button
                v-if="scope.row.status === 'PAID'"
                v-hasPermi="['mkt:mall:edit']"
                type="text"
                size="mini"
                @click="changeOrderStatus(scope.row, 'FINISHED')"
              >完成</el-button>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination
          class="pager"
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="orderTotal"
          :page-size="orderQuery.size"
          :current-page="orderQuery.page + 1"
          :page-sizes="[10, 20, 50]"
          @current-change="handleOrderPage"
          @size-change="handleOrderSize"
        />
      </el-tab-pane>
    </el-tabs>

    <!-- ================= 频道弹窗 ================= -->
    <el-dialog :title="channelForm.channelCode ? '修改频道' : '新增频道'" :visible.sync="channelDialog" width="520px">
      <el-form ref="channelForm" :model="channelForm" :rules="channelRules" label-width="96px" size="small">
        <el-form-item label="频道编码" prop="channelCode">
          <el-input v-model="channelForm.channelCode" :disabled="!!channelForm.editingCode" maxlength="32" placeholder="大写字母开头，仅大写字母/数字/下划线" />
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="channelForm.name" maxlength="64" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="channelForm.sortNo" :min="0" :step="10" controls-position="right" style="width: 160px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="channelForm.status" style="width: 160px">
            <el-option label="启用" value="ENABLED" />
            <el-option label="停用" value="DISABLED" />
          </el-select>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="channelDialog = false">取消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="submitChannel">保存</el-button>
      </div>
    </el-dialog>

    <!-- ================= 轮播图弹窗 ================= -->
    <el-dialog :title="bannerForm.bannerId ? '修改轮播图' : '新增轮播图'" :visible.sync="bannerDialog" width="760px">
      <el-form ref="bannerForm" :model="bannerForm" :rules="bannerRules" label-width="96px" size="small">
        <el-form-item label="标题" prop="title">
          <el-input v-model="bannerForm.title" maxlength="255" />
        </el-form-item>
        <el-form-item label="主图" prop="image">
          <image-field v-model="bannerForm.image" :allowed-hosts="metadata.allowedImageHosts || []" />
        </el-form-item>
        <target-editor v-model="bannerForm.target" :products="productOptions" :topics="topics" :metadata="metadata" />
        <el-form-item label="排序">
          <el-input-number v-model="bannerForm.sortNo" :min="0" :step="10" controls-position="right" style="width: 160px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="bannerForm.status" style="width: 160px">
            <el-option label="启用" value="ENABLED" />
            <el-option label="停用" value="DISABLED" />
          </el-select>
        </el-form-item>
        <el-form-item label="生效时间">
          <el-date-picker v-model="bannerForm.startAt" type="datetime" placeholder="可选；空表示立即生效" style="width: 100%" />
        </el-form-item>
        <el-form-item label="失效时间">
          <el-date-picker v-model="bannerForm.endAt" type="datetime" placeholder="可选；空表示不到期" style="width: 100%" />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="bannerDialog = false">取消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="submitBanner">保存</el-button>
      </div>
    </el-dialog>

    <!-- ================= 专题弹窗 ================= -->
    <el-dialog :title="topicForm.topicId ? '修改专题' : '新增专题'" :visible.sync="topicDialog" width="820px">
      <el-form ref="topicForm" :model="topicForm" :rules="topicRules" label-width="96px" size="small">
        <el-form-item label="名称" prop="name">
          <el-input v-model="topicForm.name" maxlength="128" />
        </el-form-item>
        <el-form-item label="摘要">
          <el-input v-model="topicForm.summary" type="textarea" :rows="2" maxlength="1024" />
        </el-form-item>
        <el-form-item label="图片" prop="image">
          <image-field v-model="topicForm.image" :allowed-hosts="metadata.allowedImageHosts || []" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="topicForm.sortNo" :min="0" :step="10" controls-position="right" style="width: 160px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="topicForm.status" style="width: 160px">
            <el-option label="启用" value="ENABLED" />
            <el-option label="停用" value="DISABLED" />
          </el-select>
        </el-form-item>
        <el-form-item label="专题商品">
          <div class="topic-item-picker">
            <el-select v-model="topicProductToAdd" filterable placeholder="选择商品" style="width: 360px">
              <el-option
                v-for="product in productOptions"
                :key="product.productId"
                :label="(product.title || product.productId) + ' · ' + (product.status || '')"
                :value="product.productId"
              />
            </el-select>
            <el-button type="text" icon="el-icon-plus" @click="addTopicItem">添加</el-button>
          </div>
          <div v-if="topicForm.items.length === 0" class="empty-items">暂无商品，可保存空专题</div>
          <div v-for="(item, index) in topicForm.items" :key="item.productId" class="topic-item-row">
            <span class="topic-item-title">{{ productLabel(item.productId) }}</span>
            <el-input-number v-model="item.sortNo" :min="0" :step="1" size="mini" controls-position="right" style="width: 110px" />
            <el-button type="text" icon="el-icon-top" @click="moveTopicItem(index, -1)" />
            <el-button type="text" icon="el-icon-bottom" @click="moveTopicItem(index, 1)" />
            <el-button type="text" icon="el-icon-delete" style="color: #f56c6c" @click="removeTopicItem(index)" />
          </div>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="topicDialog = false">取消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="submitTopic">保存</el-button>
      </div>
    </el-dialog>

    <!-- ================= 商品弹窗 ================= -->
    <el-dialog :title="productForm.productId ? '修改商品' : '新增商品'" :visible.sync="productDialog" width="900px">
      <el-form ref="productForm" :model="productForm" :rules="productRules" label-width="100px" size="small">
        <el-form-item label="标题" prop="title">
          <el-input v-model="productForm.title" maxlength="255" />
        </el-form-item>
        <el-form-item label="摘要">
          <el-input v-model="productForm.summary" type="textarea" :rows="2" maxlength="1024" />
        </el-form-item>
        <el-form-item label="销售价(分)" prop="price">
          <el-input-number v-model="productForm.price" :min="0" :precision="0" :step="100" controls-position="right" style="width: 180px" />
        </el-form-item>
        <el-form-item label="原价(分)">
          <el-input-number v-model="productForm.originalPrice" :min="0" :precision="0" :step="100" controls-position="right" style="width: 180px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="productForm.status" style="width: 160px">
            <el-option label="已上架" value="ON_SALE" />
            <el-option label="已下架" value="OFF_SALE" />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="productForm.sortNo" :min="0" :step="10" controls-position="right" style="width: 160px" />
        </el-form-item>
        <el-form-item label="所属类目">
          <el-select
            v-model="productCategoryId"
            clearable
            filterable
            placeholder="仅末级类目；不选则不归属"
            style="width: 320px"
          >
            <el-option
              v-for="item in leafCategoryOptions"
              :key="item.categoryId"
              :label="item.path"
              :value="item.categoryId"
            />
          </el-select>
          <span v-if="productForm.productId && !productCategoryId" class="form-hint">未归属类目的商品无法通过类目浏览</span>
        </el-form-item>
        <el-form-item label="商品图片" prop="images">
          <image-list-field
            v-model="productForm.images"
            :max="metadata.maxProductImages || 9"
            :allowed-hosts="metadata.allowedImageHosts || []"
          />
        </el-form-item>
        <el-form-item label="详情" prop="detailBody">
          <editor v-model="productForm.detailBody" :min-height="240" />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="productDialog = false">取消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="submitProduct">保存</el-button>
      </div>
    </el-dialog>

    <!-- ================= 类目弹窗 ================= -->
    <el-dialog :title="categoryForm.categoryId ? '修改类目' : '新增类目'" :visible.sync="categoryDialog" width="560px">
      <el-form ref="categoryForm" :model="categoryForm" :rules="categoryRules" label-width="96px" size="small">
        <el-form-item label="上级类目">
          <el-select v-model="categoryForm.parentId" :disabled="!!categoryForm.categoryId" style="width: 100%">
            <el-option label="无（一级类目）" value="0" />
            <el-option
              v-for="item in categories"
              :key="item.categoryId"
              :label="item.name"
              :value="item.categoryId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="类目编码" prop="categoryCode">
          <el-input
            v-model="categoryForm.categoryCode"
            :disabled="!!categoryForm.categoryId"
            maxlength="32"
            placeholder="字母开头，仅字母/数字/下划线/中划线"
          />
        </el-form-item>
        <el-form-item label="名称" prop="name">
          <el-input v-model="categoryForm.name" maxlength="64" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="categoryForm.sortNo" :min="0" :step="10" controls-position="right" style="width: 160px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="categoryForm.status" style="width: 160px">
            <el-option label="启用" value="ENABLED" />
            <el-option label="停用" value="DISABLED" />
          </el-select>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="categoryDialog = false">取消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="submitCategory">保存</el-button>
      </div>
    </el-dialog>

    <!-- ================= 推荐位弹窗 ================= -->
    <el-dialog :title="slotForm.slotId ? '修改推荐位' : '新增推荐位'" :visible.sync="slotDialog" width="620px">
      <el-form ref="slotForm" :model="slotForm" :rules="slotRules" label-width="96px" size="small">
        <el-form-item label="商品" prop="productId">
          <el-select v-model="slotForm.productId" filterable placeholder="仅可推荐在售商品" style="width: 100%">
            <el-option
              v-for="product in productOptions"
              :key="product.productId"
              :label="(product.title || product.productId) + ' · ' + (product.status || '')"
              :value="product.productId"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="slotForm.sortNo" :min="0" :step="1" controls-position="right" style="width: 160px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="slotForm.status" style="width: 160px">
            <el-option label="启用" value="ENABLED" />
            <el-option label="停用" value="DISABLED" />
          </el-select>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="slotDialog = false">取消</el-button>
        <el-button type="primary" size="small" :loading="submitting" @click="submitSlot">保存</el-button>
      </div>
    </el-dialog>

    <!-- ================= 订单详情弹窗 ================= -->
    <el-dialog title="订单详情" :visible.sync="orderDialog" width="720px">
      <div v-if="orderView">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="订单号">{{ orderView.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ orderStatusLabel(orderView.status) }}</el-descriptions-item>
          <el-descriptions-item label="用户">{{ orderView.userId }}</el-descriptions-item>
          <el-descriptions-item label="总金额">{{ formatMoney(orderView.totalAmount) }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ formatTime(orderView.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="支付时间">{{ formatTime(orderView.paidAt) }}</el-descriptions-item>
          <el-descriptions-item label="完成时间">{{ formatTime(orderView.finishedAt) }}</el-descriptions-item>
          <el-descriptions-item label="取消时间">{{ formatTime(orderView.cancelledAt) }}</el-descriptions-item>
          <el-descriptions-item label="收货人">{{ orderView.receiverName || '-' }}</el-descriptions-item>
          <el-descriptions-item label="收货手机号">{{ orderView.receiverPhone || '-' }}</el-descriptions-item>
          <el-descriptions-item label="收货地址" :span="2">{{ orderView.receiverAddress || '-' }}</el-descriptions-item>
        </el-descriptions>
        <el-table :data="orderView.items || []" style="margin-top: 12px">
          <el-table-column prop="title" label="商品" min-width="200" />
          <el-table-column prop="productId" label="商品标识" width="200" />
          <el-table-column label="单价" width="110" align="center" >
            <template slot-scope="scope">{{ formatMoney(scope.row.price) }}</template>
          </el-table-column>
          <el-table-column prop="quantity" label="数量" width="80" align="center" />
          <el-table-column label="金额" width="110" align="center" >
            <template slot-scope="scope">{{ formatMoney(scope.row.amount) }}</template>
          </el-table-column>
        </el-table>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { loadListColumns } from "@/utils/listColumns";
import ImageField from './components/ImageField'
import ImageListField from './components/ImageListField'
import TargetEditor from './components/TargetEditor'
import {
  getMallMetadata,
  listMallChannels,
  createMallChannel,
  updateMallChannel,
  listMallBanners,
  createMallBanner,
  updateMallBanner,
  listMallTopics,
  getMallTopic,
  createMallTopic,
  updateMallTopic,
  listMallProducts,
  getMallProduct,
  createMallProduct,
  updateMallProduct,
  listMallOrders,
  getMallOrder,
  updateMallOrderStatus,
  listMallCategories,
  createMallCategory,
  updateMallCategory,
  updateMallCategoryStatus,
  listMallRecommendSlots,
  createMallRecommendSlot,
  updateMallRecommendSlot,
  updateMallRecommendSlotStatus,
  getMallProductCategory,
  assignMallProductCategory
} from '@/api/mall'

// 列显隐定义（与表格列顺序一致）
const COLUMN_DEFS = [
  { key: 0, label: "频道编码" },
  { key: 1, label: "名称" },
  { key: 2, label: "排序" },
  { key: 3, label: "状态" },
  { key: 4, label: "更新时间" }
];

// 列显隐定义（columns2，与表格列顺序一致）
const COLUMN_DEFS_2 = [
  { key: 0, label: "类目名称" },
  { key: 1, label: "类目编码" },
  { key: 2, label: "层级" },
  { key: 3, label: "排序" },
  { key: 4, label: "状态" },
  { key: 5, label: "更新时间" }
];

// 列显隐定义（columns3，与表格列顺序一致）
const COLUMN_DEFS_3 = [
  { key: 0, label: "封面" },
  { key: 1, label: "商品" },
  { key: 2, label: "售价" },
  { key: 3, label: "商品状态" },
  { key: 4, label: "推荐排序" },
  { key: 5, label: "状态" },
  { key: 6, label: "更新时间" }
];

// 列显隐定义（columns4，与表格列顺序一致）
const COLUMN_DEFS_4 = [
  { key: 0, label: "主图" },
  { key: 1, label: "标题" },
  { key: 2, label: "跳转目标" },
  { key: 3, label: "排序" },
  { key: 4, label: "状态" },
  { key: 5, label: "生效时间" }
];

// 列显隐定义（columns5，与表格列顺序一致）
const COLUMN_DEFS_5 = [
  { key: 0, label: "图片" },
  { key: 1, label: "名称" },
  { key: 2, label: "摘要" },
  { key: 3, label: "排序" },
  { key: 4, label: "商品数" },
  { key: 5, label: "状态" }
];

// 列显隐定义（columns6，与表格列顺序一致）
const COLUMN_DEFS_6 = [
  { key: 0, label: "封面" },
  { key: 1, label: "标题" },
  { key: 2, label: "销售价" },
  { key: 3, label: "原价" },
  { key: 4, label: "排序" },
  { key: 5, label: "状态" }
];

// 列显隐定义（columns7，与表格列顺序一致）
const COLUMN_DEFS_7 = [
  { key: 0, label: "订单号" },
  { key: 1, label: "用户" },
  { key: 2, label: "总金额" },
  { key: 3, label: "状态" },
  { key: 4, label: "创建时间" }
];

export default {
  name: 'MallManagement',
  components: { ImageField, ImageListField, TargetEditor },
  data() {
    return {
      // 列显隐（RightToolbar 统一显隐列）
      columns2: loadListColumns("MallManagement#columns2", COLUMN_DEFS_2),
      columns3: loadListColumns("MallManagement#columns3", COLUMN_DEFS_3),
      columns4: loadListColumns("MallManagement#columns4", COLUMN_DEFS_4),
      columns5: loadListColumns("MallManagement#columns5", COLUMN_DEFS_5),
      columns6: loadListColumns("MallManagement#columns6", COLUMN_DEFS_6),
      columns7: loadListColumns("MallManagement#columns7", COLUMN_DEFS_7),
      // 列显隐（RightToolbar 统一显隐列）
      columns: loadListColumns("MallManagement", COLUMN_DEFS),
      // 显示搜索条件
      showSearch: true,
      activeTab: 'channel',
      loading: false,
      submitting: false,
      metadata: {
        targetTypes: ['PRODUCT', 'TOPIC', 'H5', 'NATIVE'],
        allowedImageHosts: [],
        nativeRouteCodes: [],
        nativeParamKeys: [],
        maxProductImages: 9
      },
      channels: [],
      banners: [],
      topics: [],
      products: [],
      productTotal: 0,
      productOptions: [],
      orders: [],
      orderTotal: 0,
      categories: [],
      slots: [],
      slotTotal: 0,
      productQuery: { status: '', keyword: '', page: 0, size: 10 },
      orderQuery: { status: '', orderNo: '', page: 0, size: 10 },
      slotQuery: { status: '', page: 0, size: 10 },
      productCategoryId: '',

      channelDialog: false,
      channelForm: this.emptyChannel(),
      channelRules: {
        channelCode: [{ required: true, message: '频道编码不能为空', trigger: 'blur' }],
        name: [{ required: true, message: '频道名称不能为空', trigger: 'blur' }]
      },

      bannerDialog: false,
      bannerForm: this.emptyBanner(),
      bannerRules: {
        title: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
        image: [{ required: true, message: '主图不能为空', trigger: 'change' }]
      },

      topicDialog: false,
      topicForm: this.emptyTopic(),
      topicProductToAdd: '',
      topicRules: {
        name: [{ required: true, message: '专题名称不能为空', trigger: 'blur' }],
        image: [{ required: true, message: '专题图片不能为空', trigger: 'change' }]
      },

      productDialog: false,
      productForm: this.emptyProduct(),
      productRules: {
        title: [{ required: true, message: '商品标题不能为空', trigger: 'blur' }],
        price: [{ required: true, message: '销售价不能为空', trigger: 'blur' }],
        images: [{ type: 'array', required: true, min: 1, message: '至少上传 1 张图片', trigger: 'change' }],
        detailBody: [{ required: true, message: '商品详情不能为空', trigger: 'blur' }]
      },

      categoryDialog: false,
      categoryForm: this.emptyCategory(),
      categoryRules: {
        categoryCode: [{ required: true, message: '类目编码不能为空', trigger: 'blur' }],
        name: [{ required: true, message: '类目名称不能为空', trigger: 'blur' }]
      },

      slotDialog: false,
      slotForm: this.emptySlot(),
      slotRules: {
        productId: [{ required: true, message: '请选择商品', trigger: 'change' }]
      },

      orderDialog: false,
      orderView: null
    }
  },
  computed: {
    leafCategoryOptions() {
      const options = []
      ;(this.categories || []).forEach(root => {
        const children = root.children || []
        if (children.length === 0) {
          options.push({ categoryId: root.categoryId, path: root.name })
        }
        children.forEach(child => {
          options.push({ categoryId: child.categoryId, path: root.name + ' / ' + child.name })
        })
      })
      return options
    }
  },
  created() {
    this.loadMetadata()
    this.loadChannels()
    this.loadCategories()
  },
  methods: {
    emptyChannel() {
      return { channelCode: '', editingCode: '', name: '', sortNo: 0, status: 'ENABLED' }
    },
    emptyBanner() {
      return {
        bannerId: '', title: '', image: null,
        target: { type: 'PRODUCT', refId: '', url: '', routeCode: '', params: '' },
        sortNo: 0, status: 'ENABLED', startAt: null, endAt: null
      }
    },
    emptyTopic() {
      return {
        topicId: '', name: '', summary: '', image: null,
        sortNo: 0, status: 'ENABLED', items: []
      }
    },
    emptyCategory() {
      return { categoryId: '', categoryCode: '', name: '', parentId: '0', sortNo: 0, status: 'ENABLED' }
    },
    emptySlot() {
      return { slotId: '', productId: '', sortNo: 0, status: 'ENABLED' }
    },
    emptyProduct() {
      return {
        productId: '', title: '', summary: '', price: 0, originalPrice: null,
        status: 'OFF_SALE', sortNo: 0, images: [], detailBody: '', lockVersion: 0
      }
    },
    handleTabClick(tab) {
      if (tab.name === 'channel') this.loadChannels()
      if (tab.name === 'category') this.loadCategories()
      if (tab.name === 'slot') { this.loadRecommendSlots(); this.loadProductOptions() }
      if (tab.name === 'banner') { this.loadBanners(); this.loadProductOptions() }
      if (tab.name === 'topic') { this.loadTopics(); this.loadProductOptions() }
      if (tab.name === 'product') this.loadProducts()
      if (tab.name === 'order') this.loadOrders()
    },
    async loadMetadata() {
      try {
        const response = await getMallMetadata()
        const data = response.data || {}
        this.metadata = Object.assign({}, this.metadata, data)
      } catch (error) {
        // 元数据缺失不阻断页面，保存时由后端最终校验
      }
    },
    async loadChannels() {
      this.loading = true
      try {
        const response = await listMallChannels()
        this.channels = response.data || []
      } finally {
        this.loading = false
      }
    },
    async loadBanners() {
      this.loading = true
      try {
        const response = await listMallBanners()
        this.banners = response.data || []
      } finally {
        this.loading = false
      }
    },
    async loadTopics() {
      this.loading = true
      try {
        const response = await listMallTopics()
        this.topics = response.data || []
      } finally {
        this.loading = false
      }
    },
    async loadProductOptions() {
      try {
        const response = await listMallProducts({ page: 0, size: 50 })
        this.productOptions = (response.data && response.data.items) || []
      } catch (error) {
        this.productOptions = []
      }
    },
    async loadProducts() {
      this.loading = true
      try {
        const response = await listMallProducts(this.productQuery)
        const data = response.data || {}
        this.products = data.items || []
        this.productTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    async loadOrders() {
      this.loading = true
      try {
        const response = await listMallOrders(this.orderQuery)
        const data = response.data || {}
        this.orders = data.items || []
        this.orderTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleProductSearch() {
      this.productQuery.page = 0
      this.loadProducts()
    },
    handleProductPage(page) {
      this.productQuery.page = page - 1
      this.loadProducts()
    },
    handleProductSize(size) {
      this.productQuery.size = size
      this.productQuery.page = 0
      this.loadProducts()
    },
    handleOrderSearch() {
      this.orderQuery.page = 0
      this.loadOrders()
    },
    handleOrderPage(page) {
      this.orderQuery.page = page - 1
      this.loadOrders()
    },
    handleOrderSize(size) {
      this.orderQuery.size = size
      this.orderQuery.page = 0
      this.loadOrders()
    },
    openChannel(row) {
      this.channelForm = row
        ? { channelCode: row.channelCode, editingCode: row.channelCode, name: row.name, sortNo: row.sortNo, status: row.status }
        : this.emptyChannel()
      this.channelDialog = true
      this.$nextTick(() => this.$refs.channelForm && this.$refs.channelForm.clearValidate())
    },
    submitChannel() {
      this.$refs.channelForm.validate(async valid => {
        if (!valid) return
        this.submitting = true
        try {
          if (this.channelForm.editingCode) {
            await updateMallChannel(this.channelForm.editingCode, {
              name: this.channelForm.name,
              sortNo: this.channelForm.sortNo,
              status: this.channelForm.status
            })
          } else {
            await createMallChannel({
              channelCode: this.channelForm.channelCode,
              name: this.channelForm.name,
              sortNo: this.channelForm.sortNo,
              status: this.channelForm.status
            })
          }
          this.$modal.msgSuccess('保存成功')
          this.channelDialog = false
          this.loadChannels()
        } finally {
          this.submitting = false
        }
      })
    },
    async loadCategories() {
      try {
        const response = await listMallCategories()
        this.categories = response.data || []
      } catch (error) {
        this.categories = []
      }
    },
    openCategory(row) {
      this.categoryForm = row
        ? {
          categoryId: row.categoryId,
          categoryCode: row.categoryCode,
          name: row.name,
          parentId: row.parentId,
          sortNo: row.sortNo,
          status: row.status
        }
        : this.emptyCategory()
      this.categoryDialog = true
      this.$nextTick(() => this.$refs.categoryForm && this.$refs.categoryForm.clearValidate())
    },
    submitCategory() {
      this.$refs.categoryForm.validate(async valid => {
        if (!valid) return
        this.submitting = true
        try {
          if (this.categoryForm.categoryId) {
            await updateMallCategory(this.categoryForm.categoryId, {
              name: this.categoryForm.name,
              sortNo: this.categoryForm.sortNo,
              status: this.categoryForm.status
            })
          } else {
            await createMallCategory({
              categoryCode: this.categoryForm.categoryCode,
              name: this.categoryForm.name,
              parentId: this.categoryForm.parentId,
              sortNo: this.categoryForm.sortNo,
              status: this.categoryForm.status
            })
          }
          this.$modal.msgSuccess('保存成功')
          this.categoryDialog = false
          this.loadCategories()
        } finally {
          this.submitting = false
        }
      })
    },
    toggleCategory(row) {
      const target = row.status === 'ENABLED' ? 'DISABLED' : 'ENABLED'
      const label = target === 'ENABLED' ? '启用' : '停用'
      this.$modal.confirm('确认' + label + '类目「' + row.name + '」？停用后手机端不返回该类目及其子类目。').then(async() => {
        await updateMallCategoryStatus(row.categoryId, target)
        this.$modal.msgSuccess('操作成功')
        this.loadCategories()
      }).catch(() => {})
    },
    async loadRecommendSlots() {
      this.loading = true
      try {
        const response = await listMallRecommendSlots(this.slotQuery)
        const data = response.data || {}
        this.slots = data.items || []
        this.slotTotal = data.total || 0
      } finally {
        this.loading = false
      }
    },
    handleSlotSearch() {
      this.slotQuery.page = 0
      this.loadRecommendSlots()
    },
    handleSlotPage(page) {
      this.slotQuery.page = page - 1
      this.loadRecommendSlots()
    },
    handleSlotSize(size) {
      this.slotQuery.size = size
      this.slotQuery.page = 0
      this.loadRecommendSlots()
    },
    async openSlot(row) {
      await this.loadProductOptions()
      this.slotForm = row
        ? {
          slotId: row.slotId,
          productId: row.productId,
          sortNo: row.sortNo,
          status: row.status
        }
        : this.emptySlot()
      this.slotDialog = true
      this.$nextTick(() => this.$refs.slotForm && this.$refs.slotForm.clearValidate())
    },
    submitSlot() {
      this.$refs.slotForm.validate(async valid => {
        if (!valid) return
        this.submitting = true
        try {
          const payload = {
            productId: this.slotForm.productId,
            sortNo: this.slotForm.sortNo,
            status: this.slotForm.status
          }
          if (this.slotForm.slotId) {
            await updateMallRecommendSlot(this.slotForm.slotId, payload)
          } else {
            await createMallRecommendSlot(payload)
          }
          this.$modal.msgSuccess('保存成功')
          this.slotDialog = false
          this.loadRecommendSlots()
        } finally {
          this.submitting = false
        }
      })
    },
    toggleSlot(row) {
      const target = row.status === 'ENABLED' ? 'DISABLED' : 'ENABLED'
      const label = target === 'ENABLED' ? '启用' : '停用'
      this.$modal.confirm('确认' + label + '该推荐位？').then(async() => {
        await updateMallRecommendSlotStatus(row.slotId, target)
        this.$modal.msgSuccess('操作成功')
        this.loadRecommendSlots()
      }).catch(() => {})
    },
    async openBanner(row) {
      await this.loadProductOptions()
      if (!row) {
        this.bannerForm = this.emptyBanner()
      } else {
        this.bannerForm = {
          bannerId: row.bannerId,
          title: row.title,
          image: row.image,
          target: row.target || { type: 'PRODUCT', refId: '', url: '', routeCode: '', params: '' },
          sortNo: row.sortNo,
          status: row.status,
          startAt: row.startAt ? new Date(row.startAt) : null,
          endAt: row.endAt ? new Date(row.endAt) : null
        }
      }
      this.bannerDialog = true
      this.$nextTick(() => this.$refs.bannerForm && this.$refs.bannerForm.clearValidate())
    },
    submitBanner() {
      this.$refs.bannerForm.validate(async valid => {
        if (!valid) return
        if (!this.bannerForm.target || !this.bannerForm.target.type) {
          this.$modal.msgError('请选择跳转目标')
          return
        }
        this.submitting = true
        try {
          const payload = {
            title: this.bannerForm.title,
            image: this.bannerForm.image,
            target: this.bannerForm.target,
            sortNo: this.bannerForm.sortNo,
            status: this.bannerForm.status,
            startAt: this.toIso(this.bannerForm.startAt),
            endAt: this.toIso(this.bannerForm.endAt)
          }
          if (this.bannerForm.bannerId) {
            await updateMallBanner(this.bannerForm.bannerId, payload)
          } else {
            await createMallBanner(payload)
          }
          this.$modal.msgSuccess('保存成功')
          this.bannerDialog = false
          this.loadBanners()
        } finally {
          this.submitting = false
        }
      })
    },
    async openTopic(row) {
      await this.loadProductOptions()
      if (!row) {
        this.topicForm = this.emptyTopic()
        this.topicProductToAdd = ''
      } else {
        const response = await getMallTopic(row.topicId)
        const data = response.data || {}
        this.topicForm = {
          topicId: data.topicId,
          name: data.name,
          summary: data.summary,
          image: data.image,
          sortNo: data.sortNo,
          status: data.status,
          items: (data.items || []).slice()
        }
        this.topicProductToAdd = ''
      }
      this.topicDialog = true
      this.$nextTick(() => this.$refs.topicForm && this.$refs.topicForm.clearValidate())
    },
    addTopicItem() {
      const productId = this.topicProductToAdd
      if (!productId) return
      if (this.topicForm.items.some(item => item.productId === productId)) {
        this.$modal.msgError('该商品已在专题中')
        return
      }
      this.topicForm.items.push({ productId: productId, sortNo: this.topicForm.items.length + 1 })
      this.topicProductToAdd = ''
    },
    removeTopicItem(index) {
      this.topicForm.items.splice(index, 1)
    },
    moveTopicItem(index, offset) {
      const target = index + offset
      if (target < 0 || target >= this.topicForm.items.length) return
      const [current] = this.topicForm.items.splice(index, 1)
      this.topicForm.items.splice(target, 0, current)
    },
    productLabel(productId) {
      const product = this.productOptions.find(item => item.productId === productId)
      return product ? (product.title || productId) : productId
    },
    submitTopic() {
      this.$refs.topicForm.validate(async valid => {
        if (!valid) return
        this.submitting = true
        try {
          const payload = {
            name: this.topicForm.name,
            summary: this.topicForm.summary,
            image: this.topicForm.image,
            sortNo: this.topicForm.sortNo,
            status: this.topicForm.status,
            items: this.topicForm.items
          }
          if (this.topicForm.topicId) {
            await updateMallTopic(this.topicForm.topicId, payload)
          } else {
            await createMallTopic(payload)
          }
          this.$modal.msgSuccess('保存成功')
          this.topicDialog = false
          this.loadTopics()
        } finally {
          this.submitting = false
        }
      })
    },
    async openProduct(row) {
      await this.loadCategories()
      this.productCategoryId = ''
      if (!row) {
        this.productForm = this.emptyProduct()
      } else {
        const response = await getMallProduct(row.productId)
        const data = response.data || {}
        this.productForm = {
          productId: data.productId,
          title: data.title,
          summary: data.summary,
          price: data.price,
          originalPrice: data.originalPrice,
          status: data.status,
          sortNo: data.sortNo,
          images: (data.images || []).slice(),
          detailBody: data.detail ? data.detail.body : '',
          lockVersion: data.lockVersion
        }
        try {
          const categoryResponse = await getMallProductCategory(row.productId)
          this.productCategoryId = (categoryResponse.data && categoryResponse.data.categoryId) || ''
        } catch (error) {
          this.productCategoryId = ''
        }
      }
      this.productDialog = true
      this.$nextTick(() => this.$refs.productForm && this.$refs.productForm.clearValidate())
    },
    submitProduct() {
      this.$refs.productForm.validate(async valid => {
        if (!valid) return
        this.submitting = true
        try {
          const payload = {
            title: this.productForm.title,
            summary: this.productForm.summary,
            price: this.productForm.price,
            originalPrice: this.productForm.originalPrice,
            status: this.productForm.status,
            sortNo: this.productForm.sortNo,
            images: this.productForm.images,
            detail: { body: this.productForm.detailBody },
            lockVersion: this.productForm.lockVersion
          }
          let productId = this.productForm.productId
          if (productId) {
            await updateMallProduct(productId, payload)
          } else {
            const created = await createMallProduct(payload)
            productId = created.data && created.data.productId
          }
          if (productId && this.productCategoryId) {
            await assignMallProductCategory(productId, this.productCategoryId)
          }
          this.$modal.msgSuccess('保存成功')
          this.productDialog = false
          this.loadProducts()
        } finally {
          this.submitting = false
        }
      })
    },
    async openOrder(row) {
      const response = await getMallOrder(row.orderId)
      this.orderView = response.data
      this.orderDialog = true
    },
    changeOrderStatus(row, status) {
      const labels = { PAID: '标记已支付', CANCELLED: '取消', FINISHED: '完成' }
      this.$modal.confirm('确认将订单 ' + row.orderNo + ' ' + labels[status] + '？').then(async() => {
        await updateMallOrderStatus(row.orderId, status)
        this.$modal.msgSuccess('操作成功')
        this.loadOrders()
      }).catch(() => {})
    },
    formatMoney(value) {
      if (value === null || value === undefined) return '-'
      return (value / 100).toFixed(2) + ' 元'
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
    targetTypeLabel(type) {
      const labels = { PRODUCT: '商品', TOPIC: '商品专题', H5: 'H5', NATIVE: '原生' }
      return labels[type] || type
    },
    orderStatusLabel(status) {
      const labels = { PENDING_PAYMENT: '待支付', PAID: '已支付', FINISHED: '已完成', CANCELLED: '已取消' }
      return labels[status] || status
    },
    orderStatusTag(status) {
      const types = { PENDING_PAYMENT: 'warning', PAID: 'success', FINISHED: '', CANCELLED: 'info' }
      return types[status] || 'info'
    }
  }
}
</script>

<style scoped>
.mall-page {
  padding-bottom: 24px;
}
.thumb {
  width: 72px;
  height: 48px;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid #ebeef5;
}
.pager {
  margin-top: 12px;
  text-align: right;
}
.topic-item-picker {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.topic-item-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
  border-bottom: 1px dashed #ebeef5;
}
.topic-item-title {
  flex: 1;
  color: #303133;
  font-size: 13px;
}
.form-hint {
  margin-left: 8px;
  color: #e6a23c;
  font-size: 12px;
}
.empty-items {
  color: #909399;
  font-size: 12px;
  padding: 4px 0;
}
</style>
