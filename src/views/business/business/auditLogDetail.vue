<template>
  <div class="app-container">
    <!-- 固定的头部返回行 -->
    <div class="fixed-header">
      <div class="header-left">
        <el-button type="text" @click="goBack" class="back-btn">
          <i class="el-icon-arrow-left"></i> 返回
        </el-button>
        <span class="page-title">{{ pageTitle }}</span>
      </div>
    </div>

    <!-- 可滚动的内容区域 -->
    <div class="scrollable-content">
      <!-- 基本信息 -->
      <div class="detail-header">
        <div class="info-grid-wrapper">
          <div class="info-grid">
            <div class="info-item">
              <span class="label">审核ID</span>
              <span class="value">{{ getVal(auditData, 'id') || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="label">申请人</span>
              <span class="value">{{ getVal(auditData, 'applicant.cname') || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="label">状态</span>
              <span class="value">{{ statusText }}</span>
            </div>
            <div class="info-item">
              <span class="label">审核人</span>
              <span class="value">{{ getVal(auditData, 'operator.cname') || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="label">提交时间</span>
              <span class="value">{{ formatDate(getVal(auditData, 'createdAt')) || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="label">审核时间</span>
              <span class="value">{{ formatDate(getVal(auditData, 'auditAt')) || '-' }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 审核意见 / 驳回问题 -->
      <div class="section" v-if="hasAuditOpinion">
        <div class="section-title">{{ getVal(auditData, 'status') === 2 ? '驳回问题' : '审核意见' }}</div>
        <div v-if="reasonGroups.length" class="problem-list">
          <div v-for="group in reasonGroups" :key="group.fieldKey" class="problem-item">
            <span class="problem-title">{{ getFieldName(group.fieldKey) }}</span>
            <div v-for="(desc, index) in group.reasons" :key="index" class="problem-desc">
              {{ index + 1 }}. {{ desc }}
            </div>
          </div>
        </div>
        <div v-else class="opinion-text">{{ auditOpinionText }}</div>
      </div>

      <!-- 内容区域 -->
      <div class="content-area">
        <!-- 商品基本信息 -->
        <div class="section" v-if="isProduct">
          <div class="section-title">商品基本信息</div>
          <div class="compare-box single-col">
            <div class="compare-col">
              <div class="col-title">提交信息</div>
              <div class="info-row" :class="{ 'is-changed': isChanged('beforeData.productName', 'afterData.productName') }"><span class="label">商品名称</span><span class="value">{{ getVal(auditData, 'afterData.productName') || '-' }}</span></div>
              <div class="info-row"><span class="label">商品描述</span><span class="value">{{ getVal(auditData, 'afterData.description') || '-' }}</span></div>
              <div class="info-row"><span class="label">商品图片</span><span class="value">
                <img
                  v-if="productFirstImage"
                  :src="productFirstImage"
                  alt="商品图片"
                  style="width: 80px; height: 80px; object-fit: cover; border-radius: 0;"
                  @click="previewImage(productFirstImage)"
                >
                <template v-else>-</template>
              </span></div>
            </div>
          </div>
        </div>

        <!-- 商家基本信息 -->
        <div class="section" v-if="isBusiness">
          <div class="section-title">商家基本信息</div>
          <div class="compare-box">
            <div class="compare-col">
              <div class="col-title">修改前</div>
              <div v-if="hasBeforeData" class="info-list">
                <div class="info-row"><span class="label">商家名称</span><span class="value">{{ getVal(auditData, 'beforeData.business.businessName') || '-' }}</span></div>
                <div class="info-row"><span class="label">详细地址</span><span class="value">{{ getVal(auditData, 'beforeData.business.detailAddress') || '-' }}</span></div>
                <div class="info-row"><span class="label">联系人</span><span class="value">{{ getVal(auditData, 'beforeData.business.contactPerson') || '-' }}</span></div>
                <div class="info-row"><span class="label">联系电话</span><span class="value">{{ getVal(auditData, 'beforeData.business.contactPhone') || '-' }}</span></div>
              </div>
              <div v-else class="empty-compare">暂无修改前数据</div>
            </div>
            <div class="compare-col">
              <div class="col-title">修改后</div>
              <div class="info-list">
                <div class="info-row" :class="{ 'is-changed': isChanged('beforeData.business.businessName', 'afterData.business.businessName') }"><span class="label">商家名称</span><span class="value">{{ getVal(auditData, 'afterData.business.businessName') || '-' }}</span></div>
                <div class="info-row" :class="{ 'is-changed': isChanged('beforeData.business.detailAddress', 'afterData.business.detailAddress') }"><span class="label">详细地址</span><span class="value">{{ getVal(auditData, 'afterData.business.detailAddress') || '-' }}</span></div>
                <div class="info-row" :class="{ 'is-changed': isChanged('beforeData.business.contactPerson', 'afterData.business.contactPerson') }"><span class="label">联系人</span><span class="value">{{ getVal(auditData, 'afterData.business.contactPerson') || '-' }}</span></div>
                <div class="info-row" :class="{ 'is-changed': isChanged('beforeData.business.contactPhone', 'afterData.business.contactPhone') }"><span class="label">联系电话</span><span class="value">{{ getVal(auditData, 'afterData.business.contactPhone') || '-' }}</span></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 门店基本信息 -->
        <div class="section" v-if="isStore">
          <div class="section-title">门店基本信息</div>
          <div class="compare-box" :class="{ 'single-col': isNewStore }">
            <div class="compare-col" v-if="!isNewStore">
              <div class="col-title">修改前</div>
              <div v-if="hasBeforeData" class="info-list">
                <div class="info-row"><span class="label">门店名称</span><span class="value">{{ getVal(auditData, 'beforeData.store.storeName') || '-' }}</span></div>
                <div class="info-row"><span class="label">详细地址</span><span class="value">{{ getVal(auditData, 'beforeData.store.detailAddress') || '-' }}</span></div>
                <div class="info-row"><span class="label">联系电话</span><span class="value">{{ getVal(auditData, 'beforeData.store.contactPhone') || '-' }}</span></div>
                <div class="info-row"><span class="label">经度</span><span class="value">{{ getVal(auditData, 'beforeData.store.longitude') || '-' }}</span></div>
                <div class="info-row"><span class="label">纬度</span><span class="value">{{ getVal(auditData, 'beforeData.store.latitude') || '-' }}</span></div>
              </div>
              <div v-else class="empty-compare">暂无修改前数据</div>
            </div>
            <div class="compare-col">
              <div class="col-title">{{ isNewStore ? '提交信息' : '修改后' }}</div>
              <div class="info-list">
                <div class="info-row" :class="{ 'is-changed': !isNewStore && isChanged('beforeData.store.storeName', 'afterData.store.storeName') }"><span class="label">门店名称</span><span class="value">{{ getVal(auditData, 'afterData.store.storeName') || '-' }}</span></div>
                <div class="info-row" :class="{ 'is-changed': !isNewStore && isChanged('beforeData.store.detailAddress', 'afterData.store.detailAddress') }"><span class="label">详细地址</span><span class="value">{{ getVal(auditData, 'afterData.store.detailAddress') || '-' }}</span></div>
                <div class="info-row" :class="{ 'is-changed': !isNewStore && isChanged('beforeData.store.contactPhone', 'afterData.store.contactPhone') }"><span class="label">联系电话</span><span class="value">{{ getVal(auditData, 'afterData.store.contactPhone') || '-' }}</span></div>
                <div class="info-row" :class="{ 'is-changed': !isNewStore && isChanged('beforeData.store.longitude', 'afterData.store.longitude') }"><span class="label">经度</span><span class="value">{{ getVal(auditData, 'afterData.store.longitude') || '-' }}</span></div>
                <div class="info-row" :class="{ 'is-changed': !isNewStore && isChanged('beforeData.store.latitude', 'afterData.store.latitude') }"><span class="label">纬度</span><span class="value">{{ getVal(auditData, 'afterData.store.latitude') || '-' }}</span></div>
              </div>
            </div>
          </div>
        </div>

        <!-- 门店头像 -->
        <div class="section" v-if="isStore && (getVal(auditData, 'beforeData.store.avatarImg') || getVal(auditData, 'afterData.store.avatarUrl'))">
          <div class="section-title">门店头像</div>
          <div class="compare-box" :class="{ 'single-col': isNewStore }">
            <div class="compare-col" v-if="!isNewStore">
              <div class="col-title">修改前</div>
              <div class="avatar-box" @click="previewImage(getVal(auditData, 'beforeData.store.avatarImg'))">
                <img v-if="getVal(auditData, 'beforeData.store.avatarImg')" :src="getVal(auditData, 'beforeData.store.avatarImg')" alt="头像">
                <span v-else class="no-img">暂无</span>
              </div>
            </div>
            <div class="compare-col">
              <div class="col-title">{{ isNewStore ? '提交信息' : '修改后' }}</div>
              <div class="avatar-box" @click="previewImage(getVal(auditData, 'afterData.store.avatarUrl'))">
                <img v-if="getVal(auditData, 'afterData.store.avatarUrl')" :src="getVal(auditData, 'afterData.store.avatarUrl')" alt="头像">
                <span v-else class="no-img">暂无</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 资质信息 -->
        <div class="section" v-if="isBusiness || isStore">
          <div class="section-title">资质信息</div>
          <div class="compare-box" :class="{ 'single-col': isNewStore }">
            <div class="compare-col" v-if="!isNewStore">
              <div class="col-title">修改前</div>
              <div class="cert-list">
                <div class="cert-item">
                  <span class="cert-label">营业执照</span>
                  <div class="cert-img" @click="previewImage(getVal(auditData, 'beforeData.licenseInfo.license_pic') || getVal(auditData, 'beforeData.store.licensePic'))">
                    <img v-if="getVal(auditData, 'beforeData.licenseInfo.license_pic') || getVal(auditData, 'beforeData.store.licensePic')" :src="getVal(auditData, 'beforeData.licenseInfo.license_pic') || getVal(auditData, 'beforeData.store.licensePic')" alt="营业执照">
                    <span v-else class="no-img">暂无</span>
                  </div>
                  <div class="cert-info">注册号：{{ getVal(auditData, 'beforeData.licenseInfo.license_no') || getVal(auditData, 'beforeData.store.licenseNo') || '-' }}</div>
                </div>
                <div class="cert-item" v-if="isStore">
                  <span class="cert-label">食品经营许可证</span>
                  <div class="cert-img" @click="previewImage(getVal(auditData, 'beforeData.permitInfo.permit_pic') || getVal(auditData, 'beforeData.store.permitPic'))">
                    <img v-if="getVal(auditData, 'beforeData.permitInfo.permit_pic') || getVal(auditData, 'beforeData.store.permitPic')" :src="getVal(auditData, 'beforeData.permitInfo.permit_pic') || getVal(auditData, 'beforeData.store.permitPic')" alt="许可证">
                    <span v-else class="no-img">暂无</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="compare-col">
              <div class="col-title">{{ isNewStore ? '提交信息' : '修改后' }}</div>
              <div class="cert-list">
                <div class="cert-item">
                  <span class="cert-label">营业执照</span>
                  <div class="cert-img" @click="previewImage(getVal(auditData, 'afterData.licenseInfo.license_pic') || getVal(auditData, 'afterData.store.licensePic'))">
                    <img v-if="getVal(auditData, 'afterData.licenseInfo.license_pic') || getVal(auditData, 'afterData.store.licensePic')" :src="getVal(auditData, 'afterData.licenseInfo.license_pic') || getVal(auditData, 'afterData.store.licensePic')" alt="营业执照">
                    <span v-else class="no-img">暂无</span>
                  </div>
                  <div class="cert-info">注册号：{{ getVal(auditData, 'afterData.licenseInfo.license_no') || getVal(auditData, 'afterData.store.licenseNo') || '-' }}</div>
                </div>
                <div class="cert-item" v-if="isStore">
                  <span class="cert-label">食品经营许可证</span>
                  <div class="cert-img" @click="previewImage(getVal(auditData, 'afterData.permitInfo.permit_pic') || getVal(auditData, 'afterData.store.permitPic'))">
                    <img v-if="getVal(auditData, 'afterData.permitInfo.permit_pic') || getVal(auditData, 'afterData.store.permitPic')" :src="getVal(auditData, 'afterData.permitInfo.permit_pic') || getVal(auditData, 'afterData.store.permitPic')" alt="许可证">
                    <span v-else class="no-img">暂无</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 门店照片 -->
        <div class="section" v-if="isStore">
          <div class="section-title">门店照片</div>
          <div class="compare-box" :class="{ 'single-col': isNewStore }">
            <div class="compare-col" v-if="!isNewStore">
              <div class="col-title">修改前</div>
              <div class="photo-list">
                <div class="photo-item" v-for="group in beforePhotoGroups" :key="group.key">
                  <span class="photo-label">{{ group.label }}</span>
                  <div class="photo-thumb-list">
                    <div class="photo-img" v-for="(url, idx) in group.photos" :key="idx" @click="previewImage(url)">
                      <img :src="url" :alt="group.label">
                    </div>
                    <span v-if="!group.photos.length" class="no-img">暂无</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="compare-col">
              <div class="col-title">{{ isNewStore ? '提交信息' : '修改后' }}</div>
              <div class="photo-list">
                <div class="photo-item" v-for="group in afterPhotoGroups" :key="group.key">
                  <span class="photo-label">{{ group.label }}</span>
                  <div class="photo-thumb-list">
                    <div class="photo-img" v-for="(url, idx) in group.photos" :key="idx" @click="previewImage(url)">
                      <img :src="url" :alt="group.label">
                    </div>
                    <span v-if="!group.photos.length" class="no-img">暂无</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 审核日志 -->
        <div class="section">
          <div class="section-title">审核日志</div>
          <div class="timeline">
            <div class="timeline-item">
              <div class="timeline-dot"></div>
              <div class="timeline-content">
                <span class="time">{{ formatDate(getVal(auditData, 'createdAt')) }}</span>
                <span class="desc">{{ getVal(auditData, 'applicant.cname') || '系统' }} 提交审核申请</span>
              </div>
            </div>
            <div class="timeline-item" v-if="getVal(auditData, 'auditAt') && getVal(auditData, 'auditAt') !== '-'">
              <div class="timeline-dot" :class="getVal(auditData, 'status') === 1 ? 'success' : 'danger'"></div>
              <div class="timeline-content">
                <span class="time">{{ formatDate(getVal(auditData, 'auditAt')) }}</span>
                <span class="desc" :class="getVal(auditData, 'status') === 1 ? 'success' : 'danger'">
                  {{ getVal(auditData, 'operator.cname') || '系统' }} {{ getVal(auditData, 'status') === 1 ? '审核通过' : '审核驳回' }}
                  <span v-if="auditOpinionText">：{{ auditOpinionText }}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 驳回原因面板 -->
      <div class="section" v-if="getVal(auditData, 'status') === 0">
        <div class="section-title">驳回原因（至少选择一项）</div>
        <div class="reject-content">
          <div class="reject-section" v-for="(risks, fieldKey) in rejectRiskLibrary" :key="fieldKey">
            <div class="section-label">{{ getFieldName(fieldKey) }}</div>
            <div class="risk-list">
              <div v-for="(risk, index) in risks" :key="index" class="risk-item" :class="{ active: checkedRisks[fieldKey] && checkedRisks[fieldKey].includes(index) }">
                <el-checkbox v-model="checkedRisks[fieldKey]" :label="index" @change="handleRiskCheck">
                  {{ risk.riskName }}
                </el-checkbox>
                <el-input
                  v-if="checkedRisks[fieldKey] && checkedRisks[fieldKey].includes(index)"
                  v-model="customReason[fieldKey + '_' + index]"
                  placeholder="补充说明"
                  size="small"
                  class="reason-input"
                ></el-input>
              </div>
            </div>
          </div>
        </div>
        <div class="action-bar" v-if="getVal(auditData, 'status') === 0">
          <el-button type="danger" plain class="audit-action-btn" @click="handleReject" :disabled="!hasCheckedAnyRisk()">驳回</el-button>
          <el-button type="success" class="audit-action-btn" @click="handlePass">通过</el-button>
        </div>
      </div>

      <!-- 图片预览 -->
      <el-dialog title="图片预览" :visible.sync="previewVisible" width="600px" append-to-body>
        <div class="preview-box">
          <img :src="previewUrl" alt="预览图片" class="preview-img" />
        </div>
      </el-dialog>
    </div>
  </div>
</template>

<script>
import { getAuditLogDetail, auditPass, auditReject } from '@/api/business/auditLog';

export default {
  name: 'AuditLogDetail',
  data() {
    return {
      auditData: {},
      rejectRiskLibrary: {
        address: [
          { riskName: '地址策略标-证地不一致', reason: '门店文本地址（详细地址）须与证照地址一致' },
          { riskName: '地址格式错误', reason: '地址需包含省市区+详细地址，格式不符合要求' }
        ],
        mainlicensepic: [
          { riskName: '主体资质-禁止无效门店无商户主体变更营业执照', reason: '该门店缺少商户主体' },
          { riskName: '主体资质-非证件照片', reason: '上传有误，请上传正确的营业执照图片' }
        ],
        doorpic: [{ riskName: '门面-不为门面照', reason: '不得上传与店铺门面无关的照片' }],
        indoorpic: [{ riskName: '大堂-不为大堂图', reason: '请勿上传与店铺大堂无关的图片' }],
        kitchenpic: [{ riskName: '后厨-不为后厨图', reason: '请勿上传与店铺后厨备餐环境无关的图片' }],
        otherpic: [{ riskName: '其他-图片不合格', reason: '请上传与门店相关的其他环境照片' }],
        industrylicensepic: [{ riskName: '行业资质-非证件照片', reason: '上传有误，请上传正确的行业资质图片' }]
      },
      checkedRisks: {
        address: [],
        mainlicensepic: [],
        doorpic: [],
        indoorpic: [],
        kitchenpic: [],
        otherpic: [],
        industrylicensepic: []
      },
      customReason: {},
      previewVisible: false,
      previewUrl: '',
      statusText: '',
      statusDesc: '',
      pageTitle: '',
      isStore: false,
      isBusiness: false,
      isProduct: false,
      isNewStore: false
    };
  },
  computed: {
    statusClass() {
      const status = this.getVal(this.auditData, 'status');
      switch (status) {
        case 1:
          return 'success';
        case 2:
          return 'danger';
        default:
          return 'pending';
      }
    },
    productFirstImage() {
      const imageUrl = this.getVal(this.auditData, 'afterData.imageUrl');
      if (!imageUrl) return '';
      if (Array.isArray(imageUrl)) return imageUrl[0] || '';
      return String(imageUrl).split(',')[0] || '';
    },
    auditOpinion() {
      const raw = this.getVal(this.auditData, 'reason');
      if (!raw) return { groups: [], text: '' };
      const text = String(raw).trim();
      try {
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const groups = Object.keys(parsed)
            .map((fieldKey) => {
              const items = Array.isArray(parsed[fieldKey]) ? parsed[fieldKey] : [];
              const reasons = items
                .map((item) => (typeof item === 'string' ? item : item && (item.reason || item.riskReason || item.riskName)))
                .filter(Boolean);
              return { fieldKey, reasons };
            })
            .filter((group) => group.reasons.length > 0);
          const allReasons = groups.reduce((acc, group) => acc.concat(group.reasons), []);
          return { groups, text: allReasons.join('；') };
        }
      } catch (e) {
        // 非 JSON 文本，按纯文本展示
      }
      return { groups: [], text };
    },
    reasonGroups() {
      return this.auditOpinion.groups;
    },
    auditOpinionText() {
      return this.auditOpinion.text;
    },
    hasAuditOpinion() {
      return Boolean(this.auditOpinion.text);
    },
    hasBeforeData() {
      const before = this.getVal(this.auditData, 'beforeData');
      if (!before || typeof before !== 'object') return false;
      return Object.keys(before).some((key) => {
        const val = before[key];
        if (val && typeof val === 'object') {
          return Object.values(val).some((v) => v !== null && v !== undefined && v !== '');
        }
        return val !== null && val !== undefined && val !== '';
      });
    },
    beforePhotoGroups() {
      return this.buildPhotoGroups('beforeData');
    },
    afterPhotoGroups() {
      return this.buildPhotoGroups('afterData');
    }
  },
  mounted() {
    const auditId = this.$route.query.id;
    if (auditId) {
      this.loadAuditDetail(auditId);
    } else {
      this.$message.error('缺少审核记录ID');
      this.goBack();
    }
  },
  methods: {
    buildPhotoGroups(scope) {
      const categories = [
        { key: 'door', label: '门面', field: 'doorPhoto' },
        { key: 'hall', label: '大堂', field: 'envPhoto' },
        { key: 'kitchen', label: '后厨', field: 'kitchenPhoto' },
        { key: 'other', label: '其他', field: 'otherPhoto' },
      ];
      return categories.map((cat) => {
        const raw = this.getVal(this.auditData, `${scope}.store.${cat.field}`);
        const photos = (Array.isArray(raw) ? raw : String(raw || '').split(','))
          .map((t) => String(t || '').trim())
          .filter(Boolean);
        return { key: cat.key, label: cat.label, photos };
      });
    },
    getVal(obj, path) {
      if (!obj || !path) return '';
      const keys = path.split('.');
      let result = obj;
      for (const key of keys) {
        if (result === null || result === undefined) return '';
        result = result[key];
      }
      return result === null || result === undefined ? '' : result;
    },

    async loadAuditDetail(auditId) {
      try {
        const res = await getAuditLogDetail(auditId);
        this.auditData = res.result || {};
        this.normalizeStoreAuditData();
        this.setStatusInfo(this.getVal(this.auditData, 'status'));
        this.setTargetType(this.getVal(this.auditData, 'targetType'));
      } catch (error) {
        this.$message.error('加载审核详情失败：' + (error.message || ''));
        this.goBack();
      }
    },

    // 兼容历史审核快照中的字段别名（detail_address/address、contactInfo、avatarImg）
    normalizeStoreAuditData() {
      const normalize = (store) => {
        if (!store || typeof store !== 'object') return;
        const address = store.detailAddress || store.detail_address || store.address || '';
        store.detailAddress = address;
        store.detail_address = address;
        store.address = address;
        const phone = store.contactPhone || store.contactInfo || '';
        store.contactPhone = phone;
        store.contactInfo = phone;
        const avatar = store.avatarUrl || store.avatarImg || '';
        store.avatarUrl = avatar;
        store.avatarImg = avatar;
      };
      const after = this.getVal(this.auditData, 'afterData');
      const before = this.getVal(this.auditData, 'beforeData');
      if (after && after.store) normalize(after.store);
      if (before && before.store) normalize(before.store);
    },

    setTargetType(targetType) {
      this.isNewStore = false;
      switch (targetType) {
        case 1:
          this.pageTitle = '商家入驻审核详情';
          this.isBusiness = true;
          this.isStore = false;
          this.isProduct = false;
          break;
        case 2:
          this.pageTitle = '门店信息修改审核详情';
          this.isStore = true;
          this.isBusiness = false;
          this.isProduct = false;
          break;
        case 3:
          this.pageTitle = '门店头像修改审核详情';
          this.isStore = true;
          this.isBusiness = false;
          this.isProduct = false;
          break;
        case 4:
          this.pageTitle = '商品审核详情';
          this.isStore = false;
          this.isBusiness = false;
          this.isProduct = true;
          break;
        case 5:
          this.pageTitle = '骑手审核详情';
          this.isStore = false;
          this.isBusiness = false;
          this.isProduct = false;
          break;
        case 6:
          this.pageTitle = '新增门店审核详情';
          this.isStore = true;
          this.isBusiness = false;
          this.isProduct = false;
          this.isNewStore = true;
          break;
        default:
          this.pageTitle = '审核记录详情';
          this.isStore = false;
          this.isBusiness = false;
          this.isProduct = false;
      }
    },

    setStatusInfo(status) {
      const statusMap = {
        0: { text: '待审核', desc: '等待审核人员处理' },
        1: { text: '审核通过', desc: '审核已完成，信息已更新' },
        2: { text: '审核驳回', desc: '审核已完成，需修改后重新提交' }
      };
      const info = statusMap[status] || { text: '未知状态', desc: '' };
      this.statusText = info.text;
      this.statusDesc = info.desc;
    },

    formatDate(date) {
      if (!date || date === '-') return '-';
      const text = String(date);
      if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(text) && text.startsWith('1970-01-01')) return '-';
      const d = new Date(text.replace(/\/+/g, '-'));
      if (isNaN(d.getTime()) || d.getTime() <= 0) return '-';
      return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')} ${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
    },

    previewImage(url) {
      if (!url) return;
      this.previewUrl = url;
      this.previewVisible = true;
    },

    goBack() {
      this.$router.go(-1);
    },

    async handlePass() {
      try {
        await this.$confirm('确定要审核通过吗？', '温馨提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        });
        await auditPass({ auditId: this.getVal(this.auditData, 'id') });
        this.$message.success('审核通过成功');
        this.loadAuditDetail(this.getVal(this.auditData, 'id'));
      } catch (error) {
        if (error !== 'cancel') {
          this.$message.error('审核通过失败：' + (error.message || ''));
        }
      }
    },

    isChanged(beforePath, afterPath) {
      const before = this.getVal(this.auditData, beforePath);
      const after = this.getVal(this.auditData, afterPath);
      return Boolean(after) && String(before || '') !== String(after || '');
    },

    getFieldName(fieldKey) {
      const fieldMap = {
        address: '详细地址',
        mainlicensepic: '营业执照',
        doorpic: '门面',
        indoorpic: '大堂',
        kitchenpic: '后厨',
        otherpic: '其他',
        industrylicensepic: '食品经营许可证'
      };
      return fieldMap[fieldKey] || fieldKey;
    },

    handleRiskCheck() {
      this.$forceUpdate();
    },

    hasCheckedAnyRisk() {
      return Object.keys(this.checkedRisks).some(fieldKey => {
        return Array.isArray(this.checkedRisks[fieldKey]) && this.checkedRisks[fieldKey].length > 0;
      });
    },

    buildRejectReason() {
      const rejectReason = {};
      Object.keys(this.checkedRisks).forEach(fieldKey => {
        const riskIndexes = this.checkedRisks[fieldKey];
        if (Array.isArray(riskIndexes) && riskIndexes.length > 0) {
          rejectReason[fieldKey] = [];
          riskIndexes.forEach(index => {
            const risk = this.rejectRiskLibrary[fieldKey][index];
            if (!risk) return;
            rejectReason[fieldKey].push({
              name: null,
              riskName: risk.riskName,
              riskReason: risk.reason,
              reason: this.customReason[fieldKey + '_' + index] || risk.reason,
              advise: null,
              referArticleUrl: null,
              remark: null
            });
          });
        }
      });
      return rejectReason;
    },

    async handleReject() {
      if (!this.hasCheckedAnyRisk()) {
        this.$message.warning('请至少选择一项驳回原因');
        return;
      }
      try {
        await this.$confirm('确定要驳回此审核吗？', '温馨提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        });
        const res = await auditReject({
          auditId: this.getVal(this.auditData, 'id'),
          rejectReason: this.buildRejectReason()
        });
        if (res.success) {
          this.$message.success('审核驳回成功');
          this.loadAuditDetail(this.getVal(this.auditData, 'id'));
          Object.keys(this.checkedRisks).forEach(fieldKey => {
            this.checkedRisks[fieldKey] = [];
          });
          this.customReason = {};
        } else {
          this.$message.error(res.message || '驳回失败');
        }
      } catch (error) {
        if (error !== 'cancel') {
          this.$message.error('驳回失败：' + error.message);
        }
      }
    }
  }
};
</script>

<style scoped>
.app-container {
  padding: 12px 16px 16px;
  margin: 0;
  background: #f5f7fa;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: calc(100vh - 84px);
}

/* 固定的顶部返回行 */
.fixed-header {
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  min-height: 60px;
  padding: 14px 24px;
  box-sizing: border-box;
  background: #fff;
  border: 1px solid #ebeef5;
  border-bottom: 1px solid #ebeef5;
  border-radius: 0;
  margin-bottom: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.back-btn {
  color: #606266;
  font-size: 14px;
  padding: 0;
}

.back-btn:hover {
  color: #409eff;
}

.page-title {
  font-size: 16px;
  color: #303133;
  font-weight: 600;
}

/* 可滚动的内容区域 */
.scrollable-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 20px 24px 32px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-top: none;
  border-radius: 0;
}

.app-container >>> .el-button,
.app-container >>> .el-input__inner,
.app-container >>> .el-dialog {
  border-radius: 0;
}

.detail-header {
  padding: 0;
  margin-bottom: 24px;
}

.content-area {
  overflow: visible;
}

.section {
  padding: 0;
  margin-bottom: 24px;
  background: #fff;
}

.section-title {
  font-size: 14px;
  font-weight: 700;
  color: #303133;
  display: flex;
  align-items: center;
  margin-bottom: 14px;
}

.section-title::before {
  content: '';
  display: inline-block;
  width: 3px;
  height: 14px;
  margin-right: 7px;
  border-radius: 0;
  background: #409eff;
}

/* 扁平表单：字段上下结构，每个字段下方一条虚线 */
.info-grid-wrapper {
  padding: 0;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  column-gap: 32px;
  row-gap: 0;
}

.info-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  padding: 10px 0 12px;
  border-bottom: 1px dashed #dcdfe6;
  font-size: 14px;
  line-height: 1.6;
}

@media screen and (max-width: 1100px) {
  .info-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media screen and (max-width: 640px) {
  .info-grid {
    grid-template-columns: 1fr;
  }
}

.info-item .label {
  color: #909399;
  font-size: 14px;
}

.info-item .value {
  color: #303133;
  font-size: 14px;
  text-align: left;
  word-break: break-all;
}

.problem-list {
  display: flex;
  flex-direction: column;
}

.problem-item {
  padding: 8px 0;
  border-bottom: 1px dashed #dcdfe6;
}

.problem-item:last-child {
  border-bottom: none;
}

.problem-title {
  display: block;
  color: #303133;
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 4px;
}

.problem-desc {
  color: #303133;
  font-size: 14px;
  line-height: 1.6;
}

/* 扁平表格：浅灰表头 + 细实线边框 */
.compare-box {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border: 1px solid #ebeef5;
}

.compare-box.single-col {
  grid-template-columns: 1fr;
}

.compare-col {
  background: #fff;
  padding: 0;
}

.compare-col + .compare-col {
  border-left: 1px solid #ebeef5;
}

.col-title {
  font-weight: 600;
  color: #303133;
  margin: 0;
  padding: 9px 14px;
  border-bottom: 1px solid #ebeef5;
  background: #f5f7fa;
  font-size: 14px;
}

.info-list {
  padding: 0 14px;
}

.info-list .info-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px solid #f2f3f5;
  font-size: 14px;
  line-height: 1.6;
}

.info-list .info-row:last-child {
  border-bottom: none;
}

.info-list .info-row .label {
  color: #909399;
  flex: 0 0 76px;
}

.info-list .info-row .value {
  color: #303133;
  flex: 1;
  text-align: left;
  word-break: break-all;
}

.empty-compare {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 140px;
  color: #909399;
  font-size: 14px;
}

.opinion-text {
  padding: 8px 0;
  color: #303133;
  font-size: 14px;
  line-height: 1.7;
}

.avatar-box {
  width: 96px;
  height: 96px;
  border-radius: 50%;
  overflow: hidden;
  margin: 0 auto;
  border: 2px solid #e4e7ed;
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.avatar-box:hover {
  border-color: #409eff;
  box-shadow: 0 0 0 3px #ecf5ff;
}

.avatar-box img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cert-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.cert-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cert-label {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}

.cert-img {
  width: 100%;
  height: 140px;
  overflow: hidden;
  border: 1px solid #ebeef5;
  background: #f5f7fa;
  cursor: pointer;
}

.cert-img:hover,
.photo-img:hover {
  border-color: #409eff;
}

.cert-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cert-info {
  color: #909399;
  font-size: 14px;
}

.photo-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.photo-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.photo-label {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
}

.photo-thumb-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.photo-thumb-list .photo-img {
  width: 120px;
  height: 90px;
}

.photo-img {
  width: 100%;
  height: 160px;
  overflow: hidden;
  border: 1px solid #ebeef5;
  background: #f5f7fa;
  cursor: pointer;
}

.photo-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.no-img {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  background: #f5f7fa;
  color: #909399;
  font-size: 14px;
}

.timeline {
  padding-left: 6px;
}

.timeline-item {
  position: relative;
  padding: 0 0 14px 22px;
  border-left: 1px dashed #dcdfe6;
}

.timeline-item:last-child {
  border-left-color: transparent;
  padding-bottom: 0;
}

.timeline-dot {
  position: absolute;
  left: -5px;
  top: 5px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #409eff;
  border: 2px solid #fff;
}

.timeline-dot.success {
  background: #52c41a;
}

.timeline-dot.danger {
  background: #f56c6c;
}

.timeline-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0 0 2px;
  font-size: 14px;
}

.timeline-content .time {
  color: #909399;
  font-size: 14px;
}

.timeline-content .desc {
  color: #303133;
}

.action-bar {
  position: sticky;
  bottom: 0;
  z-index: 10;
  margin: 16px -24px 0;
  padding: 12px 24px;
  background: #fff;
  border-top: 1px solid #ebeef5;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.audit-action-btn {
  min-width: 88px;
}

.reject-content {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  border: 1px solid #ebeef5;
}

.reject-section {
  background: #fff;
  padding: 10px 14px;
  border-bottom: 1px solid #ebeef5;
  border-right: 1px solid #ebeef5;
}

.section-label {
  font-weight: 600;
  color: #303133;
  font-size: 14px;
  margin-bottom: 8px;
}

.risk-item .el-checkbox__label {
  font-size: 14px;
}

.risk-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.risk-item {
  padding: 6px 8px;
  background: #fff;
  border: 1px solid transparent;
  border-radius: 0;
}

.risk-item:hover {
  border-color: #b3d8ff;
}

.risk-item.active {
  border-color: #409eff;
  background: #ecf5ff;
}

.reason-input {
  margin-top: 8px;
  width: 100%;
}

.preview-box {
  display: flex;
  justify-content: center;
  align-items: center;
}

.preview-img {
  max-width: 100%;
  max-height: 500px;
}
</style>
