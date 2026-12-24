<template>
  <div class="app-container">
    <div class="head-container">
      <div class="content-box">
        <!-- 状态标签 + 订单列表 -->
        <div class="action-section">
          <div class="action-left">
            <el-tabs v-model="activeStatus" @tab-click="handleTabChange" class="status-tabs">
              <el-tab-pane name="all">
                <span slot="label">全部<span class="tab-count">{{ totalOrderCount }}</span></span>
              </el-tab-pane>
              <el-tab-pane name="1">
                <span slot="label">待接单<span class="tab-count">{{ statistics.pendingAccept }}</span></span>
              </el-tab-pane>
              <el-tab-pane name="2">
                <span slot="label">备货中<span class="tab-count">{{ statistics.preparing }}</span></span>
              </el-tab-pane>
              <el-tab-pane name="3">
                <span slot="label">待配送<span class="tab-count">{{ statistics.pendingDelivery }}</span></span>
              </el-tab-pane>
              <el-tab-pane name="4">
                <span slot="label">配送中<span class="tab-count">{{ statistics.delivering }}</span></span>
              </el-tab-pane>
              <el-tab-pane name="5">
                <span slot="label">已完成<span class="tab-count">{{ statistics.completed }}</span></span>
              </el-tab-pane>
              <el-tab-pane name="6,7">
                <span slot="label">已取消<span class="tab-count">{{ statistics.canceled }}</span></span>
              </el-tab-pane>
              <el-tab-pane name="0">
                <span slot="label">待支付<span class="tab-count">{{ statistics.pendingPay }}</span></span>
              </el-tab-pane>
            </el-tabs>
          </div>
        </div>

        <el-table
          v-loading="loading"
          :data="orderList"
          row-key="id"
        >
        <el-table-column type="expand">
          <template slot-scope="props">
            <el-form label-position="left" inline class="order-expand-form">
              <el-form-item label="订单编号">
                <span>{{ props.row.orderNo }}</span>
              </el-form-item>
              <el-form-item label="收货人">
                <span>{{ props.row.addressName }}</span>
              </el-form-item>
              <el-form-item label="联系电话">
                <span>{{ props.row.addressPhone }}</span>
              </el-form-item>
              <el-form-item label="收货地址">
                <span>{{ props.row.addressDetail }}</span>
              </el-form-item>
              <el-form-item label="订单备注">
                <span>{{ props.row.remark || '无' }}</span>
              </el-form-item>
              <el-form-item label="配送时间">
                <span>{{ props.row.deliveryTime || '尽快送达' }}</span>
              </el-form-item>
              <el-form-item label="骑手信息" v-if="props.row.riderName">
                <span>{{ props.row.riderName }} {{ props.row.riderPhone }}</span>
              </el-form-item>
            </el-form>
            <div class="order-items">
              <div class="items-title">商品明细：</div>
              <el-table :data="props.row.items" size="small" border>
                <el-table-column prop="goodsName" label="商品名称" min-width="150" />
                <el-table-column prop="specName" label="规格" width="120" />
                <el-table-column prop="quantity" label="数量" width="80" />
                <el-table-column prop="unitPrice" label="单价" width="100">
                  <template slot-scope="scope">¥{{ scope.row.unitPrice }}</template>
                </el-table-column>
                <el-table-column prop="totalPrice" label="小计" width="100">
                  <template slot-scope="scope">¥{{ scope.row.totalPrice }}</template>
                </el-table-column>
              </el-table>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="orderNo" label="订单号" align="center" width="180" show-overflow-tooltip />
        <el-table-column prop="addressName" label="顾客姓名" align="center" width="100" />
        <el-table-column prop="addressPhone" label="顾客电话" align="center" width="130" />
        <el-table-column prop="finalTotal" label="订单金额" align="center" width="100">
          <template slot-scope="scope">
            <span class="price">¥{{ scope.row.finalTotal }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="goodsTotal" label="商品总额" align="center" width="100">
          <template slot-scope="scope">¥{{ scope.row.goodsTotal }}</template>
        </el-table-column>
        <el-table-column prop="deliveryFee" label="配送费" align="center" width="80">
          <template slot-scope="scope">¥{{ scope.row.deliveryFee }}</template>
        </el-table-column>
        <el-table-column prop="createdAt" label="下单时间" align="center" width="160">
          <template slot-scope="scope">{{ formatDateTime(scope.row.createdAt) }}</template>
        </el-table-column>
        <el-table-column prop="orderStatus" label="订单状态" align="center" width="100">
          <template slot-scope="scope">
            <el-tag :type="getStatusType(scope.row.orderStatus)">
              {{ getStatusText(scope.row.orderStatus) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" align="center" fixed="right">
          <template slot-scope="scope">
            <!-- 待接单 -->
            <template v-if="scope.row.orderStatus === 1">
              <el-button type="primary" size="mini" class="op-btn" @click="handleAccept(scope.row)">
                <i class="el-icon-check"></i> 接单
              </el-button>
              <el-button type="danger" size="mini" class="op-btn" @click="handleReject(scope.row)">
                <i class="el-icon-close"></i> 拒单
              </el-button>
            </template>
            <!-- 备货中 -->
            <template v-if="scope.row.orderStatus === 2">
              <el-button type="success" size="mini" class="op-btn" @click="handleFinishPrepare(scope.row)">
                <i class="el-icon-box"></i> 备货完成
              </el-button>
            </template>
            <!-- 待配送 -->
            <template v-if="scope.row.orderStatus === 3">
              <el-button type="warning" size="mini" class="op-btn" @click="handleAssignRider(scope.row)">
                <i class="el-icon-user"></i> 分配骑手
              </el-button>
            </template>
            <!-- 配送中 -->
            <template v-if="scope.row.orderStatus === 4">
              <el-button type="primary" size="mini" class="op-btn" @click="handleComplete(scope.row)">
                <i class="el-icon-finished"></i> 确认送达
              </el-button>
            </template>
            <el-button size="mini" class="detail-btn" @click="viewOrderDetail(scope.row)">
              <i class="el-icon-view"></i> 详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          :current-page="pagination.page"
          :page-sizes="[10, 20, 50, 100]"
          :page-size="pagination.pageSize"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
        />
      </div>
      </div>
    </div>

    <!-- 拒单对话框 -->
    <el-dialog title="拒绝接单" :visible.sync="rejectDialogVisible" width="400px">
      <el-form :model="rejectForm" label-width="80px">
        <el-form-item label="取消原因" required>
          <el-input
            type="textarea"
            v-model="rejectForm.cancelReason"
            placeholder="请输入取消原因"
            :rows="3"
          />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="rejectDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmReject">确定</el-button>
      </div>
    </el-dialog>

    <!-- 分配骑手对话框 -->
    <el-dialog title="分配骑手" :visible.sync="riderDialogVisible" width="400px">
      <el-form :model="riderForm" label-width="100px" :rules="riderRules" ref="riderForm">
        <el-form-item label="骑手姓名" prop="riderName">
          <el-input v-model="riderForm.riderName" placeholder="请输入骑手姓名" />
        </el-form-item>
        <el-form-item label="骑手电话" prop="riderPhone">
          <el-input v-model="riderForm.riderPhone" placeholder="请输入骑手电话" />
        </el-form-item>
        <el-form-item label="骑手ID">
          <el-input-number v-model="riderForm.riderId" :min="1" placeholder="骑手ID" />
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button @click="riderDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAssignRider">确定</el-button>
      </div>
    </el-dialog>

    <!-- 订单详情对话框 -->
    <el-dialog title="订单详情" :visible.sync="detailDialogVisible" width="700px">
      <div v-if="currentOrder" class="order-detail">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="订单编号">{{ currentOrder.orderNo }}</el-descriptions-item>
          <el-descriptions-item label="订单状态">
            <el-tag :type="getStatusType(currentOrder.orderStatus)">
              {{ getStatusText(currentOrder.orderStatus) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="顾客姓名">{{ currentOrder.addressName }}</el-descriptions-item>
          <el-descriptions-item label="联系电话">{{ currentOrder.addressPhone }}</el-descriptions-item>
          <el-descriptions-item label="收货地址" :span="2">{{ currentOrder.addressDetail }}</el-descriptions-item>
          <el-descriptions-item label="商品总额">¥{{ currentOrder.goodsTotal }}</el-descriptions-item>
          <el-descriptions-item label="配送费">¥{{ currentOrder.deliveryFee }}</el-descriptions-item>
          <el-descriptions-item label="店铺优惠">-¥{{ currentOrder.discount }}</el-descriptions-item>
          <el-descriptions-item label="优惠券">-¥{{ currentOrder.couponDiscount }}</el-descriptions-item>
          <el-descriptions-item label="实付金额">
            <span class="price-highlight">¥{{ currentOrder.finalTotal }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="支付方式">{{ currentOrder.payMethod }}</el-descriptions-item>
          <el-descriptions-item label="下单时间">{{ formatDateTime(currentOrder.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="订单备注" :span="2">{{ currentOrder.remark || '无' }}</el-descriptions-item>
          <el-descriptions-item label="骑手信息" :span="2" v-if="currentOrder.riderName">
            {{ currentOrder.riderName }} {{ currentOrder.riderPhone }}
          </el-descriptions-item>
          <el-descriptions-item label="取消原因" :span="2" v-if="currentOrder.cancelReason">
            {{ currentOrder.cancelReason }}
          </el-descriptions-item>
        </el-descriptions>
        <div class="detail-section">
          <div class="section-title">商品明细</div>
          <el-table :data="currentOrder.items" border size="small">
            <el-table-column prop="goodsName" label="商品名称" min-width="150" />
            <el-table-column prop="specName" label="规格" width="120" />
            <el-table-column prop="quantity" label="数量" width="80" />
            <el-table-column prop="unitPrice" label="单价" width="100">
              <template slot-scope="scope">¥{{ scope.row.unitPrice }}</template>
            </el-table-column>
            <el-table-column prop="totalPrice" label="小计" width="100">
              <template slot-scope="scope">¥{{ scope.row.totalPrice }}</template>
            </el-table-column>
          </el-table>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import {
  getOrderList,
  acceptOrder,
  rejectOrder,
  finishPreparation,
  assignRider,
  completeDelivery,
  getOrderStatistics
} from "@/api/business/order";

// 订单状态映射
const OrderStatus = {
  UNPAID: 0, // 待支付
  PENDING_ACCEPT: 1, // 待接单
  ACCEPTED_PREPARE: 2, // 备货中
  DAIPEISONG: 3, // 待配送
  PEISONGZHONG: 4, // 配送中
  YIWANCHENG: 5, // 已完成
  CANCELED_MANUAL: 6, // 人工取消
  CANCELED_TIMEOUT: 7, // 超时关闭
  REFUND_ALL_PART: 8 // 全额/部分退款
};

// 状态文本映射
const OrderStatusText = {
  [OrderStatus.UNPAID]: "待支付",
  [OrderStatus.PENDING_ACCEPT]: "待接单",
  [OrderStatus.ACCEPTED_PREPARE]: "备货中",
  [OrderStatus.DAIPEISONG]: "待配送",
  [OrderStatus.PEISONGZHONG]: "配送中",
  [OrderStatus.YIWANCHENG]: "已完成",
  [OrderStatus.CANCELED_MANUAL]: "已取消",
  [OrderStatus.CANCELED_TIMEOUT]: "超时关闭",
  [OrderStatus.REFUND_ALL_PART]: "已退款"
};

export default {
  name: "OrderProcessing",
  data() {
    return {
      activeStatus: "all",
      loading: false,
      orderList: [],
      pagination: {
        page: 1,
        pageSize: 10,
        total: 0
      },
      statistics: {
        pendingPay: 0,
        pendingAccept: 0,
        preparing: 0,
        pendingDelivery: 0,
        delivering: 0,
        completed: 0,
        canceled: 0
      },
      // 拒单对话框
      rejectDialogVisible: false,
      rejectForm: {
        orderId: null,
        cancelReason: ""
      },
      // 骑手对话框
      riderDialogVisible: false,
      riderForm: {
        orderId: null,
        riderId: null,
        riderName: "",
        riderPhone: ""
      },
      riderRules: {
        riderName: [{ required: true, message: "请输入骑手姓名", trigger: "blur" }],
        riderPhone: [{ required: true, message: "请输入骑手电话", trigger: "blur" }]
      },
      // 详情对话框
      detailDialogVisible: false,
      currentOrder: null
    };
  },
  computed: {
    totalOrderCount() {
      return (
        this.statistics.pendingPay +
        this.statistics.pendingAccept +
        this.statistics.preparing +
        this.statistics.pendingDelivery +
        this.statistics.delivering +
        this.statistics.completed +
        this.statistics.canceled
      );
    }
  },
  created() {
    // 支持从首页待办带 status 参数跳转，自动定位对应状态 tab
    const queryStatus = this.$route.query && this.$route.query.status;
    const validStatuses = ["all", "0", "1", "2", "3", "4", "5", "6,7"];
    if (queryStatus !== undefined && validStatuses.includes(String(queryStatus))) {
      this.activeStatus = String(queryStatus);
    }
    this.fetchOrders();
    this.fetchStatistics();
    // 监听刷新订单列表事件（来自订单推送组件）
    if (this.$eventBus) {
      this.$eventBus.$on("refresh-order-list", this.handleRefresh);
    }
  },
  beforeDestroy() {
    // 移除事件监听
    if (this.$eventBus) {
      this.$eventBus.$off("refresh-order-list", this.handleRefresh);
    }
  },
  methods: {
    // 获取订单列表
    async fetchOrders() {
      this.loading = true;
      try {
        const params = {
          page: this.pagination.page,
          pageSize: this.pagination.pageSize
        };
        // 处理状态筛选
        if (this.activeStatus !== "all") {
          if (this.activeStatus.includes(",")) {
            // 多个状态（如已取消包含6,7）
            params.statusList = this.activeStatus.split(",").map(Number);
          } else {
            params.status = parseInt(this.activeStatus);
          }
        }
        const res = await getOrderList(params);
        if (res.code === 0 || res.success) {
          let list = (res.result && res.result.content) || (res.data && res.data.content) || [];
          // 转换数据格式：将后端返回的 goods/items 转换为前端需要的 items
          list = list.map(order => {
            // 如果后端直接返回 items，需要转换字段名
            if (order.items && Array.isArray(order.items)) {
              order.items = order.items.map(item => ({
                goodsName: item.productName || item.goodsName || '',
                specName: item.specName || '',
                quantity: item.count || item.quantity || 0,
                unitPrice: item.price || item.unitPrice || '0.00',
                totalPrice: (parseFloat(item.price || item.unitPrice || 0) * parseInt(item.count || item.quantity || 0)).toFixed(2),
                img: item.img || item.image || item.imageUrl || item.picUrl || item.productImage || item.goodsImage || item.cover || ''
              }));
            } else if (order.goods && Array.isArray(order.goods)) {
              order.items = order.goods.map(good => ({
                goodsName: good.productName || good.goodsName || '',
                specName: good.specName || '',
                quantity: good.count || good.quantity || 0,
                unitPrice: good.price || good.unitPrice || '0.00',
                totalPrice: (parseFloat(good.price || good.unitPrice || 0) * parseInt(good.count || good.quantity || 0)).toFixed(2),
                img: good.img || good.image || good.imageUrl || good.picUrl || good.productImage || good.goodsImage || good.cover || ''
              }));
            }
            return order;
          });
          this.orderList = list;
          this.pagination.total = (res.result && res.result.totalElements) || 0;
        } else {
          this.$message.error(res.message || "获取订单列表失败");
        }
      } catch (error) {
        this.$message.error("获取订单列表失败");
      } finally {
        this.loading = false;
      }
    },

    // 获取订单统计
    async fetchStatistics() {
      try {
        const res = await getOrderStatistics({});
        if (res.code === 0 || res.success) {
          this.statistics = res.result || res.data || this.statistics;
        }
      } catch (error) {
      }
    },

    // 标签切换
    handleTabChange() {
      this.pagination.page = 1;
      this.fetchOrders();
    },

    // 分页大小改变
    handleSizeChange(size) {
      this.pagination.pageSize = size;
      this.fetchOrders();
    },

    // 页码改变
    handleCurrentChange(page) {
      this.pagination.page = page;
      this.fetchOrders();
    },

    // 接单
    handleAccept(row) {
      this.$confirm("确定要接单吗？", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning"
      })
        .then(async () => {
          try {
            const res = await acceptOrder({ orderId: row.id });
            if (res.code === 0 || res.success) {
              this.$message.success("接单成功");
              this.fetchOrders();
              this.fetchStatistics();
            } else {
              this.$message.error(res.message || "接单失败");
            }
          } catch (error) {
            this.$message.error("接单失败");
          }
        })
        .catch(() => {});
    },

    // 拒单
    handleReject(row) {
      this.rejectForm.orderId = row.id;
      this.rejectForm.cancelReason = "";
      this.rejectDialogVisible = true;
    },

    // 确认拒单
    async confirmReject() {
      if (!this.rejectForm.cancelReason.trim()) {
        this.$message.warning("请输入取消原因");
        return;
      }
      try {
        const res = await rejectOrder({
          orderId: this.rejectForm.orderId,
          cancelReason: this.rejectForm.cancelReason
        });
        if (res.code === 0 || res.success) {
          this.$message.success("已拒绝接单");
          this.rejectDialogVisible = false;
          this.fetchOrders();
          this.fetchStatistics();
        } else {
          this.$message.error(res.message || "操作失败");
        }
      } catch (error) {
        this.$message.error("操作失败");
      }
    },

    // 备货完成
    handleFinishPrepare(row) {
      this.$confirm("确定备货已完成吗？", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning"
      })
        .then(async () => {
          try {
            const res = await finishPreparation({ orderId: row.id });
            if (res.code === 0 || res.success) {
              this.$message.success("备货完成");
              this.fetchOrders();
              this.fetchStatistics();
            } else {
              this.$message.error(res.message || "操作失败");
            }
          } catch (error) {
            this.$message.error("操作失败");
          }
        })
        .catch(() => {});
    },

    // 分配骑手
    handleAssignRider(row) {
      this.riderForm = {
        orderId: row.id,
        riderId: null,
        riderName: "",
        riderPhone: ""
      };
      this.riderDialogVisible = true;
    },

    // 确认分配骑手
    async confirmAssignRider() {
      this.$refs.riderForm.validate(async valid => {
        if (valid) {
          try {
            const res = await assignRider({
              orderId: this.riderForm.orderId,
              riderId: this.riderForm.riderId,
              riderName: this.riderForm.riderName,
              riderPhone: this.riderForm.riderPhone
            });
            if (res.code === 0 || res.success) {
              this.$message.success("骑手分配成功");
              this.riderDialogVisible = false;
              this.fetchOrders();
              this.fetchStatistics();
            } else {
              this.$message.error(res.message || "操作失败");
            }
          } catch (error) {
            this.$message.error("操作失败");
          }
        }
      });
    },

    // 确认送达
    handleComplete(row) {
      this.$confirm("确定订单已送达吗？", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning"
      })
        .then(async () => {
          try {
            const res = await completeDelivery({ orderId: row.id });
            if (res.code === 0 || res.success) {
              this.$message.success("订单已完成");
              this.fetchOrders();
              this.fetchStatistics();
            } else {
              this.$message.error(res.message || "操作失败");
            }
          } catch (error) {
            this.$message.error("操作失败");
          }
        })
        .catch(() => {});
    },

    // 查看订单详情
    viewOrderDetail(row) {
      this.currentOrder = row;
      this.detailDialogVisible = true;
    },

    // 获取状态文本
    getStatusText(status) {
      return OrderStatusText[status] || "未知状态";
    },

    // 获取状态标签类型
    getStatusType(status) {
      const typeMap = {
        [OrderStatus.UNPAID]: "info",
        [OrderStatus.PENDING_ACCEPT]: "danger",
        [OrderStatus.ACCEPTED_PREPARE]: "warning",
        [OrderStatus.DAIPEISONG]: "",
        [OrderStatus.PEISONGZHONG]: "primary",
        [OrderStatus.YIWANCHENG]: "success",
        [OrderStatus.CANCELED_MANUAL]: "info",
        [OrderStatus.CANCELED_TIMEOUT]: "info",
        [OrderStatus.REFUND_ALL_PART]: "info"
      };
      return typeMap[status] || "";
    },

    // 格式化日期时间
    formatDateTime(dateStr) {
      if (!dateStr) return "-";
      const date = new Date(dateStr);
      return date.toLocaleString("zh-CN");
    },
    
    // 处理刷新事件
    handleRefresh() {
      this.fetchOrders();
      this.fetchStatistics();
    }
  }
};
</script>

<style scoped>
/* 与审核列表保持统一的页面容器与内容块，页面高度固定、表格内部滚动 */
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

/* 表格占满剩余高度，表头固定，超出部分在表格内部滚动 */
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

/* 操作区域与状态标签 */
.tab-count {
  display: inline-block;
  margin-left: 6px;
  padding: 0 6px;
  min-width: 18px;
  height: 18px;
  line-height: 18px;
  text-align: center;
  font-size: 12px;
  font-weight: 500;
  color: #8c8c8c;
  background: #f0f2f5;
  border-radius: 9px;
}

.status-tabs >>> .el-tabs__item.is-active .tab-count {
  color: #409eff;
  background: #ecf5ff;
}

.action-section {
  flex-shrink: 0;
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

/* 表格样式 */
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

/* 操作按钮样式 */
.el-table >>> .op-btn {
  height: 26px;
  line-height: 24px;
  padding: 0 10px;
  font-size: 12px;
  border-radius: 0;
  margin-right: 4px;
}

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

/* 分页容器样式（固定在内容块底部） */
.pagination-container {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: 0 !important;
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

/* 金额高亮 */
.price {
  color: #ff4d4f;
  font-weight: 600;
}

.price-highlight {
  color: #ff4d4f;
  font-weight: 600;
  font-size: 16px;
}

/* 展开行样式 */
.order-expand-form {
  padding: 10px 20px;
}

.order-expand-form label {
  width: 90px;
  color: #8c8c8c;
}

.order-expand-form .el-form-item {
  margin-right: 0;
  margin-bottom: 0;
  width: 50%;
}

.order-items {
  margin: 15px 20px;
  padding: 15px;
  background: #f5f7fa;
  border-radius: 0;
}

.items-title {
  font-weight: 600;
  margin-bottom: 10px;
  color: #606266;
}

/* 详情样式 */
.order-detail {
  padding: 10px;
}

.detail-section {
  margin-top: 20px;
}

.section-title {
  font-weight: 600;
  margin-bottom: 10px;
  color: #606266;
  font-size: 14px;
}
</style>
