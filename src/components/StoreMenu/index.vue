 <template>
  <div class="business-store-container">
    <!-- 门店下拉选择 -->
    <el-dropdown trigger="click" @command="handleStoreCommand">
      <span class="el-dropdown-link">
        {{ storeInfo.storeName || '请选择门店' }}<i class="el-icon-arrow-down el-icon--right"></i>
      </span>
      <el-dropdown-menu slot="dropdown" class="store-switch-dropdown">
        <el-dropdown-item
          v-for="item in storeList"
          :key="item.id"
          :command="item.id"
          :class="{ 'is-active-store': String(item.id) === String(storeInfo.id) }"
        >
          <i
            v-if="String(item.id) === String(storeInfo.id)"
            class="el-icon-check"
            style="margin-right: 6px; color: #409eff"
          ></i>{{ item.storeName }}
        </el-dropdown-item>
      </el-dropdown-menu>
    </el-dropdown>

    <!-- 门店状态popover -->
    <el-popover 
      width="316" 
      trigger="click" 
      placement="bottom" 
      :visible-arrow="false" 
      v-model="isPopoverVisible" 
      @show="handlePopoverOpen"
    >
      <div class="storeMenuItem">
        <!-- 门店名称+状态标签 -->
        <div class="store-name">
          {{ shopInfoVO.shopName }}
          <span 
            :style="{
              color: showMainStatus.statusRemarkColor || '#fff',
              backgroundColor: showMainStatus.statusBgColor || '#999',
              fontSize: '12px',
              padding: '2px 6px',
              borderRadius: '2px',
              marginLeft: '8px'
            }"
          >
            {{ showMainStatus.statusRemark || '未知状态' }}
          </span>
        </div>

        <!-- 状态提示区 -->
        <div class="store-down-online-desc"  :style="{
              color: showMainStatus.statusRemarkColor || '#fff',
              backgroundColor: showMainStatus.statusBgColor || '#999',
            }">
          <div class="flex">
            <div class="tipsLeft">
              <img src= />
              <span v-html="shopStatusClickDetail.statusDetailContent"></span>
            </div>
          </div>
        </div>
        <!-- 营业时间展示 -->
        <div class="now-store-status">
          <div class="hours-info">
            <div class="hours-title">{{ businessTimeLines.length ? '营业时间' : (showMainStatus.statusRemark === '营业中' ? '暂未设置营业时间' : '今日不营业') }}</div>
            <div v-if="businessTimeLines.length" class="hours-lines">
              <div v-for="(line, index) in businessTimeLines" :key="index" class="hours-line">{{ line }}</div>
            </div>
          </div>
          <span class="edit" @click.stop="goBusinessInfo('second')">修改</span>
        </div>

        <!-- 分割线 -->
        <div class="divider"></div>

        <!-- 预订单设置 -->
        <div class="order-settiing">
          <div class="item-content">
            <div class="order-settiing-title">{{ preOrderInfo.preOrderTitle || '预订单设置' }}</div>
            <div class="order-settiing-desc">
              {{ preOrderInfo.preOrderContent || '提前0-1天预订，支持休息时预订'}}
            </div>
          </div>
          <span class="edit" @click.stop="goOrderSetting">修改</span>
        </div>

        <!-- 操作按钮区 -->
        <div v-if="shopStatusClickDetail.operationDetailsForApp && shopStatusClickDetail.operationDetailsForApp.length" class="divider"></div>
        <div class="operation-buttons" v-if="shopStatusClickDetail.operationDetailsForApp && shopStatusClickDetail.operationDetailsForApp.length">
          <el-button 
            v-for="(btn, index) in shopStatusClickDetail.operationDetailsForApp" 
            :key="index"
            :type="btn.code === 1 ? 'primary' : (btn.code === 3 || btn.code === 4 ? 'danger' : 'default')"
            :disabled="btn.setAsh"
            size="small"
            class="operation-btn"
            @click="handleOperation(btn)"
          >
            {{ btn.operationTitle }}
          </el-button>
        </div>
      </div>

      <!-- 状态参考区（动态适配所有状态） -->
      <div slot="reference" class="store-status" style="cursor: pointer;">
        <div class="span-line" :class="getStatusClass()"></div>
        {{ showMainStatus.statusRemark || '门店已下线' }}
        <i 
          style="color: #999; margin-left: 4px;" 
          :class="isPopoverVisible ? 'el-icon-caret-top' : 'el-icon-caret-bottom'"
        ></i>
      </div>
    </el-popover>

    <el-divider direction="vertical"></el-divider>
    <i class="el-icon-bell right-icon"></i>
    <i class="el-icon-question right-icon"></i>
  </div>
</template>
  
<script>
import { queryShopStatusViewDetail,onlineShop,closeShopDelay,closeShopImmediate,offlineShop } from "@/api/business/store"; 

// 门店状态枚举（与后端对齐）
const StoreStatusEnum = {
  OFFLINE: 0,        // 已下线
  PENDING_AUDIT: 1,  // 审核中
  AUDIT_APPROVED: 2, // 审核通过
  ONLINE: 3,         // 营业中
  PAUSE: 4,          // 暂停营业
  FORBIDDEN: 5,      // 永久封禁
  AUDIT_REJECTED: 6  // 审核驳回
};

export default {
  name: 'StoreStatus',
  data() {
    return {
      isPopoverVisible: false,
      shopStatusViewDetail: {},
      preOrderInfo: {}, 
      shopInfoVO: {}, 
      shopStatusClickDetail: {}, 
      showMainStatus: {},
      StoreStatusEnum,
    };
  },
  watch: {
    'storeInfo.id'(newId, oldId) {
      if (newId && String(newId) !== String(oldId)) {
        this.handlePopoverOpen();
      }
    },
  },
  mounted() {
    // 组件挂载时加载门店状态
    this.handlePopoverOpen();
  },
  computed: {
    storeList() {
      const user = this.$store.getters.user || {};
      return (user.business && user.business.store) || [];
    },
    storeInfo() {
      const currentId = this.$store.getters.currentStoreId;
      return (
        this.storeList.find((t) => String(t.id) === String(currentId)) ||
        this.storeList.find((t) => Number(t.isDefault) === 1) ||
        this.storeList[0] ||
        {}
      );
    },
    // ✅ 仅保留computed中的isTodayOpen计算属性
    isTodayOpen() {
      if (!this.shopStatusClickDetail.businessTimeWeeks || !this.shopStatusClickDetail.businessTimeWeeks.length) {
        return false;
      }
      // 后端返回的weeks是1-7（0转7），前端getDay()是0-6
      const today = new Date().getDay();
      const todayAdapt = today === 0 ? 7 : today;
      return this.shopStatusClickDetail.businessTimeWeeks.includes(todayAdapt);
    },
    // 营业时间格式化：去掉秒数，合并连续星期为「周一至周四 09:00-18:00」
    businessTimeLines() {
      const list = this.shopStatusClickDetail.flexibleServingTimeStrList;
      if (!Array.isArray(list) || !list.length) return [];
      const dayNumMap = {
        '周一': 1, '周二': 2, '周三': 3, '周四': 4, '周五': 5, '周六': 6, '周日': 7
      };
      const dayLabelMap = {
        1: '周一', 2: '周二', 3: '周三', 4: '周四', 5: '周五', 6: '周六', 7: '周日'
      };
      return list
        .map((item) => {
          const text = String(item || '')
            .replace(/(\d{1,2}:\d{2}):\d{2}/g, '$1')
            .replace(/\s+/g, ' ')
            .trim();
          const spaceIdx = text.indexOf(' ');
          if (spaceIdx === -1) return text;
          const dayPart = text.slice(0, spaceIdx);
          const timePart = text.slice(spaceIdx + 1).trim();
          const nums = dayPart
            .split('、')
            .map((s) => dayNumMap[s.trim()])
            .filter(Boolean)
            .sort((a, b) => a - b);
          if (!nums.length) return text;
          const isContinuous = nums.every((n, i) => i === 0 || n === nums[i - 1] + 1);
          if (isContinuous && nums.length >= 3) {
            return `${dayLabelMap[nums[0]]}至${dayLabelMap[nums[nums.length - 1]]} ${timePart}`;
          }
          return `${nums.map((n) => dayLabelMap[n]).join('、')} ${timePart}`;
        })
        .filter(Boolean);
    }
  },
  methods: {
    // 切换当前门店：持久化到 Vuex/sessionStorage 并同步刷新门店状态弹层
    handleStoreCommand(storeId) {
      if (!storeId || String(storeId) === String(this.storeInfo.id)) return;
      this.$store.commit('SET_CURRENT_STORE_ID', storeId);
      this.$nextTick(() => {
        this.handlePopoverOpen();
      });
    },
    // 从权限路由树按菜单标题解析完整路径（兼容嵌套菜单）
    resolveMenuFullPath(title, fallbackPath) {
      const joinPath = (base, child) =>
        ('/' + String(base || '').replace(/^\/+|\/+$/g, '') + '/' + String(child || '').replace(/^\/+/, ''))
          .replace(/\/+/g, '/')
          .replace(/^\/$/, '/');
      const walk = (routes, basePath) => {
        for (const r of routes || []) {
          const full = r.path && r.path.startsWith('/')
            ? r.path
            : joinPath(basePath, r.path);
          if (r.meta && r.meta.title === title) return full;
          const childFound = walk(r.children, full);
          if (childFound) return childFound;
        }
        return '';
      };
      return walk(this.$store.getters.permission_routers || [], '') || fallbackPath;
    },
    // 跳转到门店信息-营业信息 tab，并关闭弹层
    goBusinessInfo(tabName = 'second') {
      this.isPopoverVisible = false;
      const targetPath = this.resolveMenuFullPath('门店信息', '/store/info');
      const query = { name: tabName, _t: Date.now() };
      this.$router.push({ path: targetPath, query }).catch(() => {});
    },
    // 预订单/接单设置修改，跳订单设置页
    goOrderSetting() {
      this.isPopoverVisible = false;
      const targetPath = this.resolveMenuFullPath('订单设置', '/setting');
      this.$router.push({ path: targetPath }).catch(() => {});
    },
    /**
     * 打开popover加载数据
     */
    async handlePopoverOpen() {
      if (!this.storeInfo || !this.storeInfo.id) {
        this.shopStatusViewDetail = {};
        this.preOrderInfo = {};
        this.showMainStatus = {};
        this.shopInfoVO = {};
        this.shopStatusClickDetail = {};
        return;
      }
      try {
        // 传递门店ID给接口
        const params = { storeId: this.storeInfo.id };
        const res = await queryShopStatusViewDetail(params);

        this.shopStatusViewDetail = res.result || {};
        const shopStatusView = this.shopStatusViewDetail.shopStatusView || {};
        this.preOrderInfo = shopStatusView.preOrderInfo || {};
        this.showMainStatus = shopStatusView.showMainStatus || {};
        this.shopInfoVO = this.shopStatusViewDetail.shopInfoVO || { shopName: this.storeInfo.storeName };
        this.shopStatusClickDetail = this.shopStatusViewDetail.shopStatusClickDetail || {};

      } catch (error) {
        this.$message.error('加载门店状态失败：' + (error.message || '请求异常'));
      }
    },

    /**
     * 根据状态获取圆点样式类
     */
    getStatusClass() {
      const statusRemark = this.showMainStatus.statusRemark || '';
      switch (true) {
        case /营业中/.test(statusRemark):
          return 'on-line'; // 绿色
        case /审核中/.test(statusRemark):
        case /休息中/.test(statusRemark):
        case /暂停营业/.test(statusRemark):
        case /审核通过/.test(statusRemark):
          return 'pending-line'; // 黄色
        case /已下线/.test(statusRemark):
        case /被平台暂停/.test(statusRemark):
        case /审核驳回/.test(statusRemark):
        case /永久封禁/.test(statusRemark):
          return 'off-line'; // 红色
        default:
          return 'off-line';
      }
    },

    /**
     * 处理操作按钮点击
     */
    async handleOperation(btn) {
      const { code, operationTitle, operationRemark } = btn;
      
      // 确认弹窗
      const confirmText = `${operationRemark ? operationRemark + '，' : ''}确定要${operationTitle}吗？`;
      try {
        await this.$confirm(confirmText, '操作确认', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: code === 3 || code === 4 ? 'warning' : 'info'
        });

        // 模拟接口调用（替换为真实接口）
        // 根据按钮code区分操作类型
        let apiRes;
        switch (code) {
          case 1: // 立即上线/恢复营业
            apiRes = await onlineShop({ storeId: this.storeInfo.id });
            this.$message.success(operationTitle + '成功');
            break;
          case 2: // 5分钟后关店
            apiRes = await closeShopDelay({ storeId: this.storeInfo.id, delay: 5 });
            this.$message.success('已设置5分钟后关店');
            break;
          case 3: // 立即关店
            apiRes = await closeShopImmediate({ storeId: this.storeInfo.id });
            this.$message.success('门店已立即关店');
            break;
          case 4: // 门店下线
            apiRes = await offlineShop({ storeId: this.storeInfo.id });
            this.$message.success('门店已下线');
            break;
          default:
            this.$message.info('暂未实现该操作');
            return;
        }

        // 重新加载状态与商家门店缓存
        await this.handlePopoverOpen();
        this.$store.dispatch('GetInfo').catch(() => {});
        
      } catch (error) {
        if (error !== 'cancel') {
          this.$message.error(operationTitle + '失败：' + (error.message || '操作异常'));
        } else {
          this.$message.info('已取消' + operationTitle);
        }
      }
    }
  },
};
</script>
  
<style lang="scss" scoped>
.business-store-container {
  display: inline-block;
  cursor: pointer;
  vertical-align: text-bottom;
  color: #333333;
  font-size: 14px;
  
  .el-dropdown {
    padding-right: 10px;
    .el-dropdown-link {
      color: #333333;
      cursor: pointer;
    }
  }

  .store-status {
    display: inline-block;
    .span-line {
      width: 4px;
      height: 4px;
      display: inline-block;
      border-radius: 50%;
      padding-bottom: 3px;
      padding-right: 4px;
      vertical-align: middle;
    }
    // 状态圆点样式
    .on-line {
      background: #30b08f; // 营业中-绿色
    }
    .off-line {
      background: #ff4949; // 已下线/封禁-红色
    }
    .pending-line {
      background: #ff9100; // 审核中/暂停/审核通过-黄色
    }
  }

  .right-icon {
    vertical-align: middle;
    font-size: 18px;
    padding-right: 20px;
    cursor: pointer;
  }
}

.storeMenuItem {
  padding: 10px;
  
  .store-name {
    font-size: 14px;
    padding-right: 10px;
    font-weight: 500;
    display: flex;
    align-items: center;
  }

  .store-down-online-desc {
    background-color: rgb(253, 246, 234);
    margin-top: 12px;
    border-radius: 8px;
    font-size: 12px;
    padding: 6px 8px;
    .tipsLeft {
      img {
        width: 12px;
        height: 12px;
        margin-right: 5px;
        vertical-align: middle;
      }
    }
    font {
      color: rgb(255, 145, 0);
      font-size: 12px;
    }
  }

  .edit {
    color: #409eff;
    font-weight: 400;
    font-size: 14px;
    line-height: 22px;
    cursor: pointer;
    user-select: none;
    flex-shrink: 0;

    &:hover {
      color: #66b1ff;
    }
  }

  .now-store-status {
    margin-top: 16px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;

    .hours-info {
      flex: 1;
      min-width: 0;
    }

    .hours-title {
      font-size: 14px;
      color: #333;
      font-weight: 500;
      line-height: 22px;
    }

    .hours-lines {
      margin-top: 6px;
    }

    .hours-line {
      font-size: 12px;
      color: #666;
      line-height: 1.8;
      white-space: nowrap;
    }
  }

  .divider {
    height: 1px;
    width: 100%;
    vertical-align: middle;
    background-color: #ebeef5;
    margin: 12px 0;
  }

  .order-settiing {
    font-size: 14px;
    color: #333;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;

    .item-content {
      flex: 1;
      min-width: 0;
    }

    .order-settiing-title {
      font-weight: 500;
      line-height: 22px;
    }

    .order-settiing-desc {
      margin-top: 4px;
      color: #999;
      font-size: 12px;
      line-height: 1.6;
    }
  }

  // 操作按钮组
  .operation-buttons {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 10px;
    
    .operation-btn {
      width: 100%;
      height: 32px;
      font-size: 14px;
    }
  }
}
</style>