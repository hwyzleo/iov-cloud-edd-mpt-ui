# 列表页统一规范

参考设计规范 Notion Page：`4240ec7a4b9280909844f59e81e9afbc`。
全局样式入口：`src/assets/styles/list.scss`；列显隐工具：`src/utils/listColumns.js`；持久化 mixin：`src/mixins/columnVisibility.js`。

## 1. 操作列右固定

所有数据表格的"操作"列统一：

```html
<el-table-column label="操作" align="center" fixed="right" width="..." class-name="small-padding fixed-width">
```

## 2. 显隐列（所有列表必须提供）

```html
<el-row :gutter="10" class="mb8 list-toolbar">
  <!-- 新增 / 修改 / 删除 / 导出 等操作按钮 -->
  <right-toolbar :columns="columns" @queryTable="getList" />
</el-row>
```

```js
import { loadListColumns } from "@/utils/listColumns";

const COLUMN_DEFS = [
  { key: 0, label: "列名1" },
  { key: 1, label: "列名2" }
];

export default {
  name: "PageName",
  data() {
    return {
      columns: loadListColumns("PageName", COLUMN_DEFS)
    };
  }
};
```

表格列通过 `v-if="columns[i].visible"` 控制，索引从 0 连续递增。
多表格页面使用 `columns2`、`columns3`… 及缓存键 `PageName#columns2`。
列显隐状态由全局 mixin 自动按页面持久化到 localStorage。

## 3. 表格风格

已由 `list.scss` 全局统一：表头 `#F1F5F9`、行高 40px、分割线 `#E2E8F0`、悬浮 `#F1F5F9`、固定列阴影。
主列表 `<el-table>` 不再单独设置 `border` / `size`。

## 4. 分页

统一使用全局 `<pagination>` 组件（或带有 `class="pager"` 的 `el-pagination`），
`layout="total, sizes, prev, pager, next, jumper"`、`page-sizes="[10, 20, 30, 50]"`，右对齐，样式由全局 CSS 统一。

## 5. 列对齐

时间、日期、状态、类型、分类、排序、是否、级别、来源等列统一 `align="center"`；
金额等数值列保持 `align="right"`。

## 6. 查询区域

查询表单统一 `size="small"`、`:inline="true"`，控件宽度由全局样式统一（输入/选择 180px，日期范围 260px）；
操作按钮统一为「搜索（primary + search 图标）」+「重置（default + refresh 图标）」，`size="mini"`。

## 7. 工具按钮

工具栏（`.mb8` / `.list-toolbar`）按钮统一 `size="mini"`、`plain`：

| 操作 | type | icon |
| --- | --- | --- |
| 新增 | primary | el-icon-plus |
| 修改 | success | el-icon-edit |
| 删除 | danger | el-icon-delete |
| 导出 | warning | el-icon-download |

表格操作列内的行内按钮统一 `type="text" size="mini"`（紧凑型操作链 28px / 13px）。
