<template>
  <div class="app-container">
    <div class="head-container">
      <div class="content-box box-shadow">
        <!-- 批量操作栏 -->
        <div class="batch-toolbar">
          <el-button
            type="primary"
            icon="el-icon-check"
            :disabled="crud.selections.length === 0"
            class="batch-btn success"
            @click="handleBatchPass"
          >
            批量通过
          </el-button>
          <el-button
            type="danger"
            icon="el-icon-close"
            :disabled="crud.selections.length === 0"
            class="batch-btn danger"
            @click="handleBatchReject"
          >
            批量驳回
          </el-button>
        </div>

        <!-- 搜索区域 -->
        <div class="search-section" :class="{ 'is-expanded': isExpanded }">
          <el-form :model="crud.query" class="search-form">
            <div class="search-row">
              <div class="search-field">
                <span class="field-label">目标类型</span>
                <el-select v-model="crud.query.targetType" size="mini" placeholder="请选择目标类型" class="search-select">
                  <el-option
                    v-for="item in [
                      { label: '商家入驻审核', value: 1 },
                      { label: '门店信息修改', value: 2 },
                      { label: '门店头像修改', value: 3 },
                      { label: '商品审核', value: 4 },
                      { label: '骑手审核', value: 5 },
                      { label: '新增门店申请', value: 6 },
                    ]"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </div>
              <div class="search-field">
                <span class="field-label">申请人</span>
                <el-select
                  v-model="crud.query.applicantId"
                  size="mini"
                  placeholder="请选择申请人"
                  class="search-select"
                >
                  <el-option
                    v-for="item in [
                      { label: '商家信息', value: 1 },
                      { label: '门店修改', value: 2 },
                      { label: '骑士信息', value: 3 },
                    ]"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </div>
              <div class="search-field">
                <span class="field-label">审核人</span>
                <el-select
                  v-model="crud.query.operatorId"
                  size="mini"
                  placeholder="请选择审核人"
                  class="search-select"
                >
                  <el-option
                    v-for="item in [
                      { label: '商家信息', value: 1 },
                      { label: '门店修改', value: 2 },
                      { label: '骑士信息', value: 3 },
                    ]"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </div>
              <div class="search-field keyword-field">
                <span class="field-label">关键词</span>
                <el-input
                  v-model="crud.query.keyword"
                  size="mini"
                  placeholder="审核ID / 商家 / 门店 / 商品 / 申请人"
                  clearable
                  class="search-input"
                  @keyup.enter.native="loadAuditList"
                  @clear="loadAuditList"
                />
              </div>
              <div class="search-actions">
                <el-button
                  size="mini"
                  type="primary"
                  icon="el-icon-search"
                  class="search-submit"
                  @click="loadAuditList"
                >查询</el-button>
                <el-button
                  size="mini"
                  class="search-text-btn"
                  native-type="button"
                  icon="el-icon-refresh-left"
                  @click="resetSearch"
                >重置</el-button>
                <el-button class="search-text-btn expand-btn" size="mini" @click="toggleExpand">
                  {{ isExpanded ? '收起' : '展开' }}
                  <i :class="isExpanded ? 'el-icon-arrow-up' : 'el-icon-arrow-down'"></i>
                </el-button>
              </div>
            </div>
            <div class="search-row search-row-second">
              <div class="search-field date-field">
                <span class="field-label">提交时间</span>
                <el-date-picker
                  v-model="dateRange.createdAt"
                  type="daterange"
                  size="mini"
                  range-separator="至"
                  start-placeholder="开始日期"
                  end-placeholder="结束日期"
                  class="search-date"
                  @change="handleDateChange('createdAt')"
                />
              </div>
              <div class="search-field date-field">
                <span class="field-label">审核时间</span>
                <el-date-picker
                  v-model="dateRange.auditAt"
                  type="daterange"
                  size="mini"
                  range-separator="至"
                  start-placeholder="开始日期"
                  end-placeholder="结束日期"
                  class="search-date"
                  @change="handleDateChange('auditAt')"
                />
              </div>
            </div>
          </el-form>
        </div>

        <!-- 操作区域 -->
        <div class="action-section">
          <div class="action-left">
            <el-tabs
              v-model="activeStatus"
              @tab-click="handleTabChange"
              class="status-tabs"
            >
              <el-tab-pane
                :label="item.label"
                :name="item.value"
                v-for="(item, index) in statusList"
                :key="index"
              />
            </el-tabs>
          </div>
        </div>
        <el-table
          v-if="refreshTable"
          ref="table"
          :max-height="tableMaxHeight"
          :data="crud.data"
          row-key="id"
          @selection-change="crud.selectionChangeHandler"
        >
          <el-table-column
            type="selection"
            width="55"
            align="center"
            :reserve-selection="true"
            :selectable="canSelect"
          />
          <el-table-column prop="id" label="审核ID" align="center" width="80" />
          <el-table-column label="目标类型" prop="targetType" align="center" width="130">
            <template slot-scope="scope">
              <el-tag type="success" v-if="scope.row.targetType === 1"
                >商家</el-tag
              >
              <el-tag v-if="scope.row.targetType === 2">门店修改</el-tag>
              <el-tag type="danger" v-if="scope.row.targetType === 3"
                >修改门店头像</el-tag
              >
              <el-tag type="warning" v-if="scope.row.targetType === 4"
                >商品</el-tag
              >
              <el-tag type="info" v-if="scope.row.targetType === 6"
                >新增门店</el-tag
              >
            </template>
          </el-table-column>
          <el-table-column label="目标对象" prop="targetId" align="center" min-width="220" :show-overflow-tooltip="true">
            <template slot-scope="scope">
              <span v-if="scope.row.targetType === 1">商家</span>
              <span v-if="scope.row.targetType === 2">
                {{ scope.row.store.id }} - {{ scope.row.store.storeName }}
              </span>
              <span v-if="scope.row.targetType === 3">修改门店头像</span>
              <span v-if="scope.row.targetType === 4">
                {{ scope.row.product ? scope.row.product.id + ' - ' + scope.row.product.productName : '商品' }}
              </span>
              <span v-if="scope.row.targetType === 6">
                {{ scope.row.store ? scope.row.store.id + ' - ' + scope.row.store.storeName : '新增门店' }}
              </span>
            </template>
          </el-table-column>
          <el-table-column
            label="申请人"
            prop="applicant.cname"
            align="center"
            width="90"
          />
          <el-table-column
            label="审核人"
            prop="operator.cname"
            align="center"
            width="80"
          >
            <template slot-scope="scope">
              {{ (scope.row.operator && scope.row.operator.cname) || '-' }}
            </template>
          </el-table-column>
          <el-table-column
            label="审核状态"
            prop="status"
            align="center"
            width="120"
          >
            <template slot-scope="scope">
              <span class="status-pending" v-if="scope.row.status == 0"
                >待审核</span
              >
              <span class="status-approved" v-else-if="scope.row.status == 1"
                >审核通过</span
              >
              <el-tooltip
                v-else-if="scope.row.status == 2"
                :content="parseRejectReason(scope.row.reason)"
                placement="top"
                popper-class="reject-reason-tip"
              >
                <span class="status-rejected">
                  已驳回 <i class="el-icon-info"></i>
                </span>
              </el-tooltip>
              <span v-else>-</span>
            </template>
          </el-table-column>
          <el-table-column
            prop="createdAt"
            label="提交时间"
            width="180"
            align="center"
          >
            <template slot-scope="scope">
              {{ formatDateTime(scope.row.createdAt) }}
            </template>
          </el-table-column>
          <el-table-column
            prop="auditAt"
            label="审核时间"
            width="180"
            align="center"
          >
            <template slot-scope="scope">
              {{ formatDateTime(scope.row.auditAt) }}
            </template>
          </el-table-column>
          <!-- 操作 -->
          <el-table-column label="操作" width="100px" align="center" fixed="right">
            <template slot-scope="scope">
              <el-button
                size="mini"
                class="detail-btn"
                icon="el-icon-view"
                @click="
                  $router.push({
                    name: 'auditLogDetail',
                    query: { id: scope.row.id },
                  })
                "
                >详情</el-button
              >
            </template>
          </el-table-column>
        </el-table>
        
        <!-- 分页组件 -->
        <div class="pagination-container">
          <el-pagination
            :current-page="crud.page.page"
            :page-size="crud.page.size"
            :total="crud.page.total"
            :page-sizes="[10, 20, 50, 100]"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleSizeChange"
            @current-change="handleCurrentChange"
          />
        </div>
      </div>
    </div>
  </div>
</template>
<script>
import CRUD, { presenter, form } from "@crud/crud";
import { auditPass, batchAuditReject } from "@/api/business/auditLog";
const defaultForm = {
  id: null,
  name: "",
  is_parent: 0,
  sort: 99,
  parent_id: 0,
  pic: "",
  created_at: undefined,
  updated_at: undefined,
};
import tableHeightMixin from '@/layout/mixin/tableHeightMixin';

export default {
  cruds() {
    return CRUD({
      title: "",
      url: "/auditLog/list",
      sort: "sort",
    });
  },
  mixins: [presenter(), form(defaultForm), tableHeightMixin],
  data() {
    return {
      // 重新渲染表格状态
      refreshTable: true,
      // 新增：当前选中的状态Tab
      activeStatus: "-1",
      // 日期范围
      dateRange: {
        createdAt: [],
        auditAt: [],
      },
      // 搜索展开/收起状态
      isExpanded: false,
      rules: {
        name: [{ required: true, message: "请输入品类名称", trigger: "blur" }],
        sort: [{ required: true, message: "请选择排序", trigger: "blur" }],
      },
      statusList: [
        { label: "全部数据", value: "-1" },
        { label: "待审核", value: "0" },
        { label: "已通过", value: "1" },
        { label: "已驳回", value: "2" },
      ],
    };
  },
  mounted() {
    // 初始化加载全部数据
    this.loadAuditList();
  },
  methods: {
    // 新增：加载审核列表（带状态筛选）
    loadAuditList() {
      this.refreshTable = false;
      // 组装筛选参数：商家名称 + 状态
      const params = {
        // 全部状态不传status，其他状态传对应值
        status: this.activeStatus === "-1" ? "" : this.activeStatus,
      };
      // 调用CRUD的查询方法，传入筛选参数
      this.crud.query = { ...this.crud.query, ...params };
      this.crud.toQuery();
      // 重新渲染表格
      this.$nextTick(() => {
        this.refreshTable = true;
      });
    },

    // 新增：Tab切换事件
    handleTabChange() {
      this.loadAuditList();
    },

    // 仅允许勾选待审核记录
    canSelect(row) {
      return row.status === 0;
    },

    // 时间格式化：空值或 1970 纪元时间统一显示 '-'
    formatDateTime(value) {
      if (!value) return '-';
      const text = String(value);
      if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(text)) {
        return text.startsWith('1970-01-01') ? '-' : text;
      }
      const date = new Date(text);
      if (isNaN(date.getTime()) || date.getTime() <= 0) return '-';
      const pad = (n) => String(n).padStart(2, '0');
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    },

    // 取出勾选的待审核记录ID
    getSelectedPendingIds() {
      const ids = this.crud.selections
        .filter((row) => row.status === 0)
        .map((row) => row.id);
      if (ids.length === 0) {
        this.$message.warning('请勾选待审核的记录');
      }
      return ids;
    },

    clearTableSelection() {
      if (this.$refs.table) {
        this.$refs.table.clearSelection();
      }
      this.crud.selections = [];
    },

    // 批量通过
    async handleBatchPass() {
      const auditIds = this.getSelectedPendingIds();
      if (auditIds.length === 0) return;
      try {
        await this.$confirm(
          `确定要通过选中的 ${auditIds.length} 条待审核记录吗？`,
          '批量通过',
          { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
        );
        const res = await auditPass({ auditIds });
        const result = res && res.result ? res.result : res;
        if (result && result.success === false) {
          this.$message.warning(result.message || '批量通过未全部成功');
        } else {
          this.$message.success((result && result.message) || '批量通过成功');
        }
        this.clearTableSelection();
        this.loadAuditList();
      } catch (error) {
        if (error !== 'cancel') {
          this.$message.error('批量通过失败：' + (error.message || ''));
        }
      }
    },

    // 批量驳回
    async handleBatchReject() {
      const auditIds = this.getSelectedPendingIds();
      if (auditIds.length === 0) return;
      try {
        const { value } = await this.$prompt(
          '请输入驳回原因（将应用到所有选中记录）',
          '批量驳回',
          {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            inputType: 'textarea',
            inputValidator: (val) => (!val || !val.trim() ? '请输入驳回原因' : true),
          }
        );
        const res = await batchAuditReject({
          auditIds,
          rejectReason: value.trim(),
        });
        const result = res && res.result ? res.result : res;
        if (result && result.success === false) {
          this.$message.warning(result.message || '批量驳回未全部成功');
        } else {
          this.$message.success((result && result.message) || '批量驳回成功');
        }
        this.clearTableSelection();
        this.loadAuditList();
      } catch (error) {
        if (error !== 'cancel') {
          this.$message.error('批量驳回失败：' + (error.message || ''));
        }
      }
    },

    // 展开/收起搜索
    toggleExpand() {
      this.isExpanded = !this.isExpanded;
    },

    /**
     * 通用解析不固定key的驳回原因
     * @param {string} reasonJson - JSON字符串
     * @param {boolean} isGroup - 是否分组展示（默认false：合并展示）
     * @returns {string|Object} 展示文本 / 分组对象
     */
    parseRejectReason(reasonJson, isGroup = false) {
      if (!reasonJson) return isGroup ? {} : "无驳回原因";

      try {
        const reasonObj = JSON.parse(reasonJson);
        const groupResult = {};
        const allReasons = [];

        // 遍历所有未知key
        Object.keys(reasonObj).forEach((fieldKey) => {
          const reasonList = reasonObj[fieldKey];
          if (Array.isArray(reasonList) && reasonList.length > 0) {
            const fieldReasons = reasonList
              .map((item) => item.reason || item.riskReason || item.riskName)
              .filter(Boolean); // 过滤空值

            if (fieldReasons.length > 0) {
              groupResult[fieldKey] = fieldReasons;
              allReasons.push(...fieldReasons);
            }
          }
        });

        // 分组/合并返回
        if (isGroup) {
          return groupResult;
        } else {
          return allReasons.length > 0 ? allReasons.join("；") : "无驳回原因";
        }
      } catch (e) {
        return isGroup ? { error: "解析失败" } : "驳回原因解析失败";
      }
    },

    // 日期范围变化
    handleDateChange(field) {
      const range = this.dateRange[field];
      if (range && range.length === 2) {
        this.crud.query[`${field}Start`] = this.formatDate(range[0]);
        this.crud.query[`${field}End`] = this.formatDate(range[1]);
      } else {
        delete this.crud.query[`${field}Start`];
        delete this.crud.query[`${field}End`];
      }
      this.loadAuditList();
    },

    // 格式化日期
    formatDate(date) {
      if (!date) return "";
      const d = new Date(date);
      return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}-${d.getDate().toString().padStart(2, "0")}`;
    },

    // 重置搜索条件
    resetSearch() {
      this.crud.query = {};
      this.dateRange = {
        createdAt: [],
        auditAt: [],
      };
      this.activeStatus = "-1";
      this.loadAuditList();
    },

    // 分页大小改变
    handleSizeChange(val) {
      this.crud.page.size = val;
      this.crud.page.page = 1;
      this.loadAuditList();
    },

    // 当前页改变
    handleCurrentChange(val) {
      this.crud.page.page = val;
      this.loadAuditList();
    },
  },
};
</script>

<style scoped>
/* 页面高度固定，超出部分在表格内部滚动 */
.app-container {
  height: calc(100vh - 84px);
  overflow: hidden;
  background: #f5f7fa;
  padding: 0;
}

.head-container {
  max-width: none;
  height: calc(100% - 28px);
  display: flex;
  flex-direction: column;
  margin: 12px 16px 16px;
}

.head-container > .content-box {
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.content-box {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 0;
  overflow: hidden;
  box-shadow: none !important;
}

.content-box >>> .el-button,
.content-box >>> .el-input__inner,
.content-box >>> .el-range-editor {
  border-radius: 0;
}

.head-container > .content-box > .el-table {
  flex: 1 !important;
  display: flex !important;
  flex-direction: column;
  min-height: 0;
}

.head-container > .content-box > .el-table >>> .el-table__header-wrapper {
  flex-shrink: 0;
}

.head-container > .content-box > .el-table >>> .el-table__body-wrapper {
  flex: 1 !important;
  min-height: 0;
  max-height: none !important;
  overflow-y: auto;
}

/* 搜索区域 */
.search-section {
  flex-shrink: 0;
  padding: 12px 16px;
  border-bottom: 1px solid #f0f0f0;
  background: #fff;
}

.search-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.search-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 20px;
}

.search-row-second {
  display: none;
}

.search-section.is-expanded .search-row-second {
  display: flex;
}

.search-field {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.field-label {
  font-size: 13px;
  color: #606266;
  white-space: nowrap;
}

.search-field .el-input__inner {
  font-size: 13px;
}

.search-select,
.search-input {
  width: 150px;
}

.keyword-field .search-input {
  width: 190px;
}

.search-date {
  width: 220px;
}

.search-actions {
  display: inline-flex;
  gap: 6px;
  align-items: center;
}

.search-submit {
  border-radius: 0;
  padding: 7px 14px;
}

.search-text-btn {
  color: #606266;
  border: none;
  background: transparent;
  font-size: 12px;
  padding: 5px 8px;
  border-radius: 0;
}

.search-text-btn:hover,
.search-text-btn:focus {
  color: #409eff;
  background: transparent;
}

.expand-btn i {
  margin-left: 2px;
  transition: transform 0.2s;
}

/* 批量操作栏 */
.batch-toolbar {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-start;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
}

/* 操作区域 */
.action-section {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #f0f0f0;
}

.action-left {
  flex: 1;
}

.status-tabs >>> .el-tabs__header {
  margin: 0;
}

.status-tabs >>> .el-tabs__nav-wrap::after {
  display: none;
}

.status-tabs >>> .el-tabs__item {
  font-size: 14px;
  color: #8c8c8c;
  padding: 0 20px;
  height: 40px;
  line-height: 40px;
}

.status-tabs >>> .el-tabs__item:hover {
  color: #409eff;
}

.status-tabs >>> .el-tabs__item.is-active {
  color: #409eff;
  font-weight: 600;
}

.status-tabs >>> .el-tabs__active-bar {
  background-color: #409eff;
  height: 2px;
  border-radius: 0;
}

.batch-btn {
  padding: 10px 20px;
  font-size: 13px;
  border-radius: 0;
  border: none;
  cursor: pointer;
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.batch-btn.success {
  background: #52c41a;
  color: #fff;
}

.batch-btn.success:hover:not(:disabled) {
  background: #73d13d;
}

.batch-btn.danger {
  background: #ff4d4f;
  color: #fff;
}

.batch-btn.danger:hover:not(:disabled) {
  background: #ff7875;
}

.batch-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

/* 表格样式优化 */
.el-table {
  --el-table-header-text-color: #595959;
  --el-table-row-hover-bg-color: #f5f9ff;
  font-size: 13px;
}

.el-table >>> .el-table__header-wrapper {
  background: #fafafa;
}

.el-table >>> .el-table__header-wrapper th {
  font-weight: 600;
  font-size: 13px;
  color: #404040;
  padding: 14px 0;
  background: #fafafa !important;
}

.el-table >>> .el-table__body-wrapper {
  font-size: 13px;
}

.el-table >>> .el-table__row {
  height: 54px;
  transition: background 0.2s;
}

.el-table >>> .el-table__row:hover > td {
  background: #f5f9ff !important;
}

.el-table >>> .el-table__row td {
  padding: 12px 0;
}

/* 表格标签样式优化 */
.el-table >>> .el-tag {
  border-radius: 0;
  padding: 0 8px;
  height: 24px;
  line-height: 22px;
  font-size: 12px;
}

.el-table >>> .el-tag--success {
  background: #f6ffed;
  border-color: #b7eb8f;
  color: #52c41a;
}

.el-table >>> .el-tag--danger {
  background: #fff2f0;
  border-color: #ffccc7;
  color: #ff4d4f;
}

/* 详情按钮样式 */
.el-table >>> .detail-btn {
  height: 26px;
  line-height: 24px;
  padding: 0 10px;
  font-size: 12px;
  color: #409eff;
  background: #ecf5ff;
  border: 1px solid #b3d8ff;
  border-radius: 0;
}

.el-table >>> .detail-btn:hover,
.el-table >>> .detail-btn:focus {
  color: #fff;
  background: #409eff;
  border-color: #409eff;
}

/* 分页容器样式 */
.pagination-container {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding: 14px 16px;
  border-top: 1px solid #f0f0f0;
  background: #fff;
}

.pagination-container >>> .el-pagination {
  font-size: 14px;
}

.pagination-container >>> .el-pagination__total {
  color: #8c8c8c;
  margin-right: 16px;
}

.pagination-container >>> .el-pagination__sizes {
  margin: 0 12px;
}

.pagination-container >>> .el-pagination__sizes .el-input__inner {
  border-radius: 0;
  border-color: #d9d9d9;
}

.pagination-container >>> .el-pager li {
  border-radius: 0;
  margin: 0 2px;
  min-width: 32px;
  height: 32px;
  line-height: 32px;
}

.pagination-container >>> .el-pager li.active {
  background-color: #409eff;
  color: #fff;
}

.pagination-container >>> .el-pager li:hover:not(.active) {
  color: #409eff;
}

.pagination-container >>> .el-pagination__jump {
  margin-left: 12px;
}

.pagination-container >>> .el-pagination__editor {
  border-radius: 0;
}

.pagination-container >>> .btn-prev,
.pagination-container >>> .btn-next {
  border-radius: 0 !important;
}

/* 复选框样式 */
.el-table >>> .el-checkbox__inner {
  border-radius: 0;
}

.el-table >>> .el-checkbox__inner:hover {
  border-color: #409eff;
}

.el-table >>> .el-checkbox__input.is-checked .el-checkbox__inner {
  background-color: #409eff;
  border-color: #409eff;
}

/* 状态标签样式 */
.status-pending,
.status-approved,
.status-rejected {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 0;
  font-size: 12px;
  font-weight: 500;
  line-height: 20px;
  border: 1px solid transparent;
}

.status-pending {
  color: #d48806;
  background: #fff7e6;
  border-color: #ffd591;
}

.status-approved {
  color: #389e0d;
  background: #f6ffed;
  border-color: #b7eb8f;
}

.status-rejected {
  color: #cf1322;
  background: #fff2f0;
  border-color: #ffccc7;
  cursor: help;
}

.status-rejected i {
  margin-left: 4px;
  font-size: 12px;
}
</style>

<style>
.reject-reason-tip {
  max-width: 320px;
  white-space: normal;
  line-height: 1.6;
  font-size: 12px;
}
</style>