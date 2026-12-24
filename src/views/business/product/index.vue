<template>
  <div class="app-container product-manage-page">
      <!-- 产品批量修改分组 -->
      <my-dialog append-to-body :close-on-click-modal="false" :visible.sync="batchEditDialog" @close="batchEditDialog=false" :title="title" :width="editDialogWidth" custom-class="xin-dialog">
            <template #content>
                <el-form ref="batchForm" :model="batchForm" :rules="batchRules" size="medium" label-width="85px">
                    <el-row :gutter="24">
                         <!-- 批量改分组 -->
                        <el-col :span="24" v-if="batchEditType==1">
                            <el-form-item label="移动到:" prop="groupId">
                               <el-select v-model="batchForm.groupId" placeholder="请选择" clearable style="width: 100%;">
                                   <el-option v-for="item in productGroupList" :key="item.id" :label="item.name" :value="item.id"/>
                               </el-select>
                           </el-form-item>
                        </el-col>
                         <!-- 批量改商品描述 -->
                        <el-col :span="24" v-if="batchEditType==2">
                            <el-form-item label="商品描述:">
                                <el-input v-model="batchForm.description" minlength="5" maxlength="450" show-word-limit clearable placeholder="限5-450字" rows="4" type="textarea"></el-input>
                           </el-form-item>
                        </el-col>
                        <!-- 批量改打包费 -->
                        <el-col :span="24" v-if="batchEditType==3">
                            <el-form-item label="打包费:" prop="packingPrice">
                                <el-input v-model="batchForm.packingPrice">
                                    <template slot="append">元</template>
                                </el-input>
                           </el-form-item>
                        </el-col>
                        <el-col :span="24" v-if="batchEditType==3">
                           <el-form-item label="每:" prop="unitInfo.number">
                                <el-input v-model="batchForm.unitInfo.number">
                                    <template slot="append">份</template>
                                </el-input>
                           </el-form-item>
                        </el-col>
                    </el-row>
                       <el-row :gutter="24" style="margin-bottom:20px;"><el-alert v-if="batchEditType==4 || batchEditType==5" type="warning" show-icon>
                           <div style="font-size:14px;color:#333;">保存后，原商品信息将被替换，请谨慎操作</div>
                       </el-alert></el-row>
                       <!-- 份量规格组件 -->
                       <product-spec :form="batchForm" v-if="batchEditType==4" @addSpec="addSpec" @deleteSpec="deleteSpec"></product-spec>
                       <!-- 属性规格组件 -->
                       <product-properties :form="batchForm" v-if="batchEditType==5" @addProperties="addProperties" @deleteProperties="deleteProperties" @addPropertiesOption="addPropertiesOption" @deletePropertiesOption="deletePropertiesOption" @autoAddProperties="autoAddProperties"></product-properties>
                </el-form>
            </template>
            <!-- 底部操作按钮 -->
            <template #footer>
                <slot name="footer">
                  <el-button type="default" @click="resetForm('batchForm')">取消</el-button>
                  <el-button :loading="!batchEditDialog" type="primary" @click="batchSubmit('batchForm')">确定</el-button>
                </slot>
            </template>
    </my-dialog> 
    <!-- 选择要复制的商品弹窗 -->
    <my-dialog
      append-to-body
      :close-on-click-modal="false"
      :visible.sync="copyDialogVisible"
      @close="copyDialogVisible = false"
      title="选择要复制的商品"
      width="860px"
      custom-class="xin-dialog"
    >
      <template #content>
        <div class="copy-product-body">
          <div class="copy-tip">①选择已有的相似商品，点击"复制"，在对应商品信息基础上稍做调整，即可快速完成新建</div>
          <div class="copy-container">
            <div class="copy-group-list">
              <div
                v-for="item in productGroupList"
                :key="item.id"
                class="copy-group-item"
                :class="{ checked: copyGroupId === item.id }"
                @click="selectCopyGroup(item.id)"
              >
                <span class="group-name">{{ item.name }}</span>
                <span class="group-count">({{ item.product_count || 0 }})</span>
              </div>
            </div>
            <div class="copy-product-list">
              <div class="copy-search-bar">
                <el-input
                  v-model="copyKeyword"
                  class="copy-search-input"
                  size="small"
                  clearable
                  prefix-icon="el-icon-search"
                  placeholder="搜索商品名称"
                  @keyup.enter.native="searchCopyProducts"
                  @clear="searchCopyProducts"
                />
                <el-button size="small" class="copy-search-btn" @click="searchCopyProducts">搜索</el-button>
              </div>
              <div v-loading="copyLoading" class="copy-items">
                <div v-for="item in copyProductList" :key="item.id" class="copy-item">
                  <el-image
                    class="copy-item-img"
                    fit="cover"
                    referrerpolicy="no-referrer"
                    :src="firstImage(item)"
                  >
                    <div slot="placeholder" class="thumb-empty"><i class="el-icon-picture-outline"></i></div>
                    <div slot="error" class="thumb-empty"><i class="el-icon-picture-outline"></i></div>
                  </el-image>
                  <div class="copy-item-info">
                    <div class="copy-item-name">{{ item.productName }}</div>
                    <div class="copy-item-sub">{{ item.groupNames || '未分组' }}</div>
                    <div class="copy-item-price">¥{{ priceText(item.specs) }}</div>
                  </div>
                  <el-button
                    size="small"
                    class="copy-btn"
                    :loading="copyingId === item.id"
                    @click="handleCopyProduct(item)"
                  >复制</el-button>
                </div>
                <div v-if="!copyLoading && copyProductList.length === 0" class="copy-empty">暂无商品</div>
              </div>
              <div class="copy-pagination" v-if="copyPage.total > copyPage.size">
                <el-pagination
                  background
                  small
                  layout="prev, pager, next"
                  :current-page="copyPage.page"
                  :page-size="copyPage.size"
                  :total="copyPage.total"
                  @current-change="handleCopyPageChange"
                />
              </div>
            </div>
          </div>
        </div>
      </template>
      <template #footer><span></span></template>
    </my-dialog>
    <addGroupMenu />
    <el-row :gutter="24">
      <el-col :xs="24" :sm="24" :md="24" :lg="24" :xl="24">
        <div class="head-container">
          <div class="content-box box-shadow">
            <div class="text item">
              <el-row :gutter="24">
                <el-col :span="24">
                  <el-row :gutter="24">
                    <el-col :span="24" class="product-search-col">
                      <div class="product-active">
                        <div class="flex">
                            <div class="product-active-item" v-for="(item,index) in searchStatusList" :key="index" :class="['product-active-item', { checked:isActiveIndex == item.isActive }]"  @click="itemInActiveClick(item,index)">
                                {{ item.name }} <span class="count-num">{{ item.count }}</span>
                            </div>
                        </div>
                      </div>  
                      <el-form label-width="0px" class="product-search-form">
                        <el-form-item>
                          <el-input style="width:300px;"
                            v-model="crud.query.name"
                            clearable
                            size="small"
                            suffix-icon="el-icon-search"
                            placeholder="搜商品/份量/属性/加料/主料"
                            class="filter-item"
                            @keyup.enter.native="searchProducts"
                            @clear="searchProducts"
                          />
                        </el-form-item>
                      </el-form>
                      <div class="platform-filter" v-if="isPlatform">
                        <el-select
                          v-model="filter.businessId"
                          size="small"
                          clearable
                          filterable
                          remote
                          reserve-keyword
                          :remote-method="searchBusinessList"
                          :loading="businessLoading"
                          placeholder="搜商家"
                          style="width:220px;margin-right:12px;"
                          @change="onBusinessChange"
                          @clear="onBusinessChange"
                        >
                          <el-option v-for="item in businessList" :key="item.id" :label="item.title" :value="item.id" />
                        </el-select>
                        <el-select
                          v-model="filter.storeId"
                          size="small"
                          clearable
                          placeholder="选择门店"
                          :disabled="!filter.businessId"
                          :loading="storeLoading"
                          style="width:220px;margin-right:12px;"
                          @change="onStoreChange"
                        >
                          <el-option v-for="item in storeList" :key="item.id" :label="item.storeName" :value="item.id" />
                        </el-select>
                        <span class="platform-filter-tip" v-if="!canOperate">选定门店后可按商家端方式管理商品</span>
                      </div>
                    </el-col>
                  </el-row>
                </el-col>
              </el-row>
              <el-row :gutter="24" v-if="isActiveIndex==2">
                <div class="productTipInfo">
                    <i class="el-icon-warning-outline tip-icon"></i>
                    <span>已下架商品表示已暂停售卖，用户选购时不可见</span>
                </div>
              </el-row>
              <el-row :gutter="24" v-if="isActiveIndex==3">
                    <div class="productTipInfo">
                        <i class="el-icon-warning-outline tip-icon"></i>
                        <span>已售罄表示该商品库存为0，用户可以看到但无法购买</span>
                    </div>
              </el-row>
              <el-row :gutter="24">
                <el-col :span="24" class="product-options">
                        <div class="group-list" v-if="canOperate">
                                <div class="add-product" v-show="isActiveIndex==-1 && canOperate">
                                    <el-link :underline="false" type="primary" icon="el-icon-plus"  @click="crud.toAdd">新建分组</el-link>
                                </div>
                                <div :class="['group-item', { checked: groupSelectedIndex === index }]"  v-for="(item,index) in crud.data" :key="item.id" @click="groupItemClick(index,item)">
                                        <span class="group-name">{{item.name}}<span class="group-count">({{ item.product_count || 0 }})</span></span>
                                        <el-badge :value="selectProductList.length" class="item" v-show="groupSelectedIndex === index && selectProductList.length>0"></el-badge>
                                        <i class="el-icon-edit" style="display:none;" @click.stop="crud.toEdit(item)"></i>
                                </div>   
                        </div>
                        <div class="table">
                            <div class="batchAll" v-if="isActiveIndex==-1">
                                <div class="batchAll-top" v-if="canOperate">
                                    <div class="batchItem">
                                        <span class="batch-item-home">批量:</span>
                                        <span class="batch-selected" v-show="selectProductList.length>0">已选 <b>{{selectProductList.length}}</b> 个 <el-link :underline="false" style="margin-left:8px;color:#409eff;font-size:13px;" @click="crud.selectAllChange([])">取消选择</el-link></span>
                                        <span class="batch-item-list inActived" @click="updateIsActive(selectProductList,1)">上架</span>
                                        <span class="batch-item-list downActived" @click="updateIsActive(selectProductList,2)">下架</span>
                                        <span class="batch-item-list delActived">删除</span>
                                        <span class="batch-item-list inActived" @click="batchEditProduct('1',selectProductList)">改分组</span>
                                        <span class="batch-item-list inActived">改库存</span>
                                        <el-dropdown trigger="click" class="batch-item-list"  @command="handleMenuCommand">
                                            <span class="el-dropdown-link">
                                                更多<i class="el-icon-arrow-down el-icon--right"></i>
                                            </span>
                                            <el-dropdown-menu slot="dropdown">
                                                <el-dropdown-item command="3">改打包费</el-dropdown-item>
                                                <el-dropdown-item command="4">改份量规格</el-dropdown-item>
                                                <el-dropdown-item command="5">改属性规格</el-dropdown-item>
                                                <el-dropdown-item>改加料规格</el-dropdown-item>
                                                <el-dropdown-item command="2">改描述</el-dropdown-item>
                                            </el-dropdown-menu>
                                        </el-dropdown>
                                    </div>
                                </div>
                                <div class="batchAll-bottom">
                                    <div class="create-product" v-if="canOperate">
                                        <el-dropdown class="custom-dropdown" split-button type="primary" size="small" @command="createProductCommand">
                                            <span class="el-dropdown-link" style="vertical-align:bottom">快速录菜</span>
                                            <el-dropdown-menu slot="dropdown">
                                                <el-dropdown-item command="1">
                                                    手动录菜
                                                    <div><small class="grey-text">定制特色商品，突出商品卖点</small></div>
                                                </el-dropdown-item>
                                                <el-dropdown-item command="2">
                                                    新建套餐
                                                    <div><small class="grey-text">搭配单品为套餐，顾客可快速下单</small></div>
                                                </el-dropdown-item>
                                                <el-dropdown-item command="3">
                                                    复制新建
                                                    <div><small class="grey-text">复制店内商品，稍加修改即可发布</small></div>
                                                </el-dropdown-item>
                                            </el-dropdown-menu>
                                        </el-dropdown>
                                    </div>
                                    <div class="view-mode">
                                        <el-radio-group v-model="viewMode" size="small">
                                            <el-radio-button label="table">表格</el-radio-button>
                                            <el-radio-button label="card">卡片</el-radio-button>
                                        </el-radio-group>
                                    </div>
                                </div>
                            </div>
                            <!-- 表格展示方式：可操作模式与商家端完全一致（无表头，同淘宝闪购） -->
                            <el-table key="operate-table" ref="table" v-if="viewMode === 'table' && productList.length>0 && canOperate" :data="productList" highlight-current-row :show-header="false" @selection-change="changeTable">
                                <el-table-column v-if="isActiveIndex==-1" type="selection" align="center" width="45" />
                                <el-table-column>
                                    <template slot-scope="scope">
                                        <div class="product-cell">
                                                <div class="product-thumb">
                                                    <el-image class="product-img" fit="cover" referrerpolicy="no-referrer" :src="firstImage(scope.row)" :preview-src-list="imageList(scope.row)">
                                                        <div slot="placeholder" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                                        <div slot="error" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                                    </el-image>
                                                    <span v-show="scope.row.isActive==2" class="off-shelf-tag">已下架</span>
                                                </div>
                                                <div class="product-meta">
                                                    <div class="product-title-row">
                                                        <span class="product-title">{{ scope.row.productName }}</span>
                                                        <el-popover
                                                            placement="bottom-start"
                                                            width="270"
                                                            trigger="click"
                                                            popper-class="product-name-edit-popover"
                                                            :ref="'namePopover' + scope.row.id"
                                                        >
                                                            <div class="name-edit-box">
                                                                <div class="name-edit-label">修改商品名称</div>
                                                                <el-input
                                                                    v-model="nameDraft"
                                                                    size="small"
                                                                    maxlength="60"
                                                                    placeholder="请输入商品名称"
                                                                    @keyup.enter.native="saveProductName(scope.row)"
                                                                ></el-input>
                                                                <div class="name-edit-footer">
                                                                    <el-button size="mini" @click="cancelEditName(scope.row)">取消</el-button>
                                                                    <el-button size="mini" type="primary" :loading="nameSaving && nameEditId === scope.row.id" @click="saveProductName(scope.row)">保存</el-button>
                                                                </div>
                                                            </div>
                                                            <i slot="reference" class="el-icon-edit-outline name-edit-icon" title="修改商品名称" @click="openEditName(scope.row)"></i>
                                                        </el-popover>
                                                        <el-popover placement="bottom-start" width="300" trigger="hover" popper-class="product-id-popover">
                                                            <div class="id-copy-box">
                                                                <div class="id-copy-row">
                                                                    <span class="id-label">商品ID：</span>
                                                                    <span class="id-value">{{ scope.row.id }}</span>
                                                                    <el-button type="text" class="id-copy-btn" @click="copyText(scope.row.id)">复制</el-button>
                                                                </div>
                                                                <div class="id-copy-row">
                                                                    <span class="id-label">SKU ID：</span>
                                                                    <span class="id-value">{{ skuIdsText(scope.row) }}</span>
                                                                    <el-button type="text" class="id-copy-btn" @click="copyText(skuIdsText(scope.row))">复制</el-button>
                                                                </div>
                                                            </div>
                                                            <i slot="reference" class="el-icon-info id-info-icon" title="查看商品ID / SKU"></i>
                                                        </el-popover>
                                                    </div>
                                                    <span v-if="scope.row.status==0" class="audit-tag audit-pending">审核中</span>
                                                    <span v-if="scope.row.status==2" class="audit-tag audit-rejected">审核驳回</span>
                                                    <span class="product-sub">月售：0</span>
                                                </div>
                                        </div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="价格" width="180">
                                    <template slot-scope="scope">
                                        <div class="product-price-text">¥{{ priceText(scope.row.specs) }}</div>
                                        <div class="product-packing-text">打包费¥{{ packingText(scope.row.specs) }}</div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="库存" width="120">
                                    <template slot-scope="scope">
                                        <div class="product-stock-text">库存{{ stockText(scope.row.specs) }}</div>
                                    </template>
                                </el-table-column>
                                <!--   编辑与删除 -->
                                <el-table-column label="操作" width="130" align="left" fixed="right">
                                    <template slot-scope="scope">
                                        <div class="row-actions">
                                            <div class="row-shelf-line">
                                                <el-button size="mini" class="shelf-btn" v-if="scope.row.isActive==1" @click="updateIsActive([...scope.row],2)">下架</el-button>
                                                <el-button size="mini" class="shelf-btn" v-if="scope.row.isActive==2" @click="updateIsActive([...scope.row],1)">上架</el-button>
                                            </div>
                                            <div class="row-link-line">
                                                <el-link :underline="false" class="row-action" @click="editProduct(scope.row)">编辑</el-link>
                                                <el-link :underline="false" class="row-action" @click="remove(scope.row)">删除</el-link>
                                            </div>
                                        </div>
                                    </template>
                                </el-table-column>
                            </el-table>
                            <!-- 表格展示方式：跨门店只读总览 -->
                            <el-table key="overview-table" v-else-if="viewMode === 'table' && productList.length>0" :data="productList" highlight-current-row>
                                <el-table-column label="商家/门店" width="200">
                                    <template slot-scope="scope">
                                        <div style="color:#333;font-size:14px;">{{ scope.row.businessName || '—' }}</div>
                                        <div style="color:#999;font-size:12px;">{{ scope.row.storeName || '—' }}</div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="分组" width="140">
                                    <template slot-scope="scope">
                                        <div style="color:#333;font-size:14px;">{{ scope.row.groupNames || '未分组' }}</div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="商品">
                                    <template slot-scope="scope">
                                        <div class="product-cell">
                                                <div class="product-thumb">
                                                    <el-image class="product-img" fit="cover" referrerpolicy="no-referrer" :src="firstImage(scope.row)" :preview-src-list="imageList(scope.row)">
                                                        <div slot="placeholder" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                                        <div slot="error" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                                    </el-image>
                                                    <span v-show="scope.row.isActive==2" class="off-shelf-tag">已下架</span>
                                                </div>
                                                <div class="product-meta">
                                                    <div class="product-title-row">
                                                        <span class="product-title">{{ scope.row.productName }}</span>
                                                        <el-popover placement="bottom-start" width="300" trigger="hover" popper-class="product-id-popover">
                                                            <div class="id-copy-box">
                                                                <div class="id-copy-row">
                                                                    <span class="id-label">商品ID：</span>
                                                                    <span class="id-value">{{ scope.row.id }}</span>
                                                                    <el-button type="text" class="id-copy-btn" @click="copyText(scope.row.id)">复制</el-button>
                                                                </div>
                                                                <div class="id-copy-row">
                                                                    <span class="id-label">SKU ID：</span>
                                                                    <span class="id-value">{{ skuIdsText(scope.row) }}</span>
                                                                    <el-button type="text" class="id-copy-btn" @click="copyText(skuIdsText(scope.row))">复制</el-button>
                                                                </div>
                                                            </div>
                                                            <i slot="reference" class="el-icon-info id-info-icon" title="查看商品ID / SKU"></i>
                                                        </el-popover>
                                                    </div>
                                                    <span v-if="scope.row.status==0" class="audit-tag audit-pending">审核中</span>
                                                    <span v-if="scope.row.status==2" class="audit-tag audit-rejected">审核驳回</span>
                                                    <span class="product-sub">月售：0</span>
                                                </div>
                                        </div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="价格" width="180">
                                    <template slot-scope="scope">
                                        <div class="product-price-text">¥{{ priceText(scope.row.specs) }}</div>
                                        <div class="product-packing-text">打包费¥{{ packingText(scope.row.specs) }}</div>
                                    </template>
                                </el-table-column>
                                <el-table-column label="库存" width="120">
                                    <template slot-scope="scope">
                                        <div class="product-stock-text">库存{{ stockText(scope.row.specs) }}</div>
                                    </template>
                                </el-table-column>
                            </el-table>
                            
                            <!-- 卡片展示方式 -->
                            <div class="product-card-container" v-if="viewMode === 'card' && productList.length>0">
                                <div class="product-card" v-for="(product, index) in productList" :key="product.id">
                                    <div class="product-card-header">
                                        <div class="product-checkbox" v-if="isActiveIndex==-1 && canOperate">
                                            <el-checkbox v-model="product.checked" @change="handleProductCheck(product)"></el-checkbox>
                                        </div>
                                        <div class="product-status" v-if="product.isActive==2">
                                            已下架
                                        </div>
                                        <div class="product-status sold-out" v-else-if="stockText(product.specs)<=0">
                                            已售罄
                                        </div>
                                    </div>
                                    <div class="product-image">
                                        <el-image 
                                            fit="cover" 
                                            referrerpolicy="no-referrer" 
                                            :src="firstImage(product)" 
                                            :preview-src-list="imageList(product)"
                                        >
                                            <div slot="placeholder" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                            <div slot="error" class="thumb-empty"><i class="el-icon-picture-outline"></i><span>添加图片</span></div>
                                        </el-image>
                                    </div>
                                    <div class="product-info">
                                        <div class="product-name">{{ product.productName }}</div>
                                        <div class="product-sales" v-if="showScopeColumns">{{ product.businessName || '—' }} / {{ product.storeName || '—' }}</div>
                                        <div class="product-sales" v-if="showGroupColumn">分组：{{ product.groupNames || '未分组' }}</div>
                                        <div class="product-sales" v-if="canOperate">月售：0</div>
                                        <div class="product-price">
                                            ¥{{ priceText(product.specs) }}
                                        </div>
                                        <div class="product-packing">
                                            打包费¥{{ packingText(product.specs) }}
                                        </div>
                                        <div class="product-stock">
                                            库存{{ stockText(product.specs) }}
                                        </div>
                                    </div>
                                    <div class="product-actions" v-if="canOperate">
                                        <el-button
                                            size="small"
                                            class="shelf-btn"
                                            @click="updateIsActive([product], product.isActive==1?2:1)"
                                        >
                                            {{ product.isActive==1?'下架':'上架' }}
                                        </el-button>
                                        <el-button size="small" class="card-text-btn" @click="editProduct(product)">
                                            编辑
                                        </el-button>
                                        <el-button size="small" class="card-text-btn danger" @click="remove(product)">
                                            删除
                                        </el-button>
                                    </div>
                                </div>
                            </div>
                            <div v-else-if="productList.length==0" class="no-product">
                                <div class="empty">
                                </div>
                                <div class="text">
                                    <p>{{ canOperate ? '改分组下无商品' : '没有符合条件的商品' }}</p>
                                </div>
                            </div>
                            <div class="product-pagination" v-if="productPage.total > 0">
                                <el-pagination
                                    background
                                    small
                                    layout="total, sizes, prev, pager, next, jumper"
                                    :current-page="productPage.page"
                                    :page-size="productPage.size"
                                    :page-sizes="[10, 20, 50, 100]"
                                    :total="productPage.total"
                                    @size-change="handleSizeChange"
                                    @current-change="handlePageChange"
                                />
                            </div>
                    </div>
                   </el-col>
              </el-row>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>
  </div>
</template>
<script>
import CRUD, { presenter, form } from "@crud/crud";
import {productListPager} from "@/api/business/product";
import { getStatistics,updateProductStatus,updateProductName,batchUpdateInfo } from '@/api/business/product'
import OPTOperation from "@crud/OPT.operation";
import MyDialog from '@/components/my-dialog';
import ProductSpec from '@/views/business/components/productSpec.vue';
import productProperties from '@/views/business/components/productProperties.vue';
import  crudCategory  from "@/api/business";
import { getBusinessList, getStoreList } from "@/api/business/store";
import addGroupMenu from "../business/addGroupMenu";
const defaultForm = {
    id: null,
    name: "",
    sort: 99,
    description: "",
  };
export default {
  components: { OPTOperation,addGroupMenu,MyDialog,ProductSpec,productProperties },
  cruds() {
    return CRUD({
      title: "分组",
      url: "product_group/productGroupAll",
      crudMethod: { ...crudCategory },
    });
  },
  mixins: [presenter(), form(defaultForm)],
  data() {
    return {
      isActiveIndex:-1,  // 商品状态查询默认选中全部
      groupSelectedIndex:0, // 分组菜单默认选中第一个
      searchStatusList:[{isActive:-1,name:'全部'},{isActive:2,name:'已下架'},{isActive:3,name:'已售罄'}],
      productGroupList:[], // 获取分组数据
      groupItem:{},
      pendingSelectGroupName:"", // 新增分组保存成功后待选中的分组名称
      productCountObject:{},
      productList:[],
      productPage: { page: 1, size: 10, total: 0 }, // 商品分页
      filter: { businessId: "", storeId: "" }, // 平台端商家/门店筛选
      businessList: [],
      storeList: [],
      businessLoading: false,
      storeLoading: false,
      selectProductList:[],
      viewMode: 'table', // 展示方式：table（表格）、card（卡片）
      copyDialogVisible: false, // 选择要复制的商品弹窗
      copyGroupId: '', // 弹窗内选中的分组
      copyKeyword: '', // 弹窗内商品名称搜索词
      copyProductList: [], // 弹窗内商品列表
      copyLoading: false,
      copyingId: null,
      copyPage: { page: 1, size: 10, total: 0 },
      nameDraft: '', // 快捷改名输入内容
      nameEditId: null, // 正在改名的商品ID
      nameSaving: false,
      batchEditDialog:false, // 批量改分组
      batchEditType:"1",// 默认1 批量改分组
      title:'批量改分组', // 批量改分组
      editDialogWidth:'30%',
      batchForm:{
        groupId:'', // 分组ID
        description:'',
        packingPrice:"",
        unitInfo:{
            number:1,
            name:'克',
            values:["1","101"]
        },
        product_spea:[{weight:"",name:"",price:'',unitInfo:{number:1,values:['1','101'],name:'克'}}], // 批量改份量规格
        properties:[], // 产品售卖属性设置
      },
      batchRules: {
          groupId: [{ required: true, message: '请选择要移动到的分类。已经在当前分类下啦，不需要移动哦', trigger: "blur" }],
          packingPrice: [{ required: true, message: '不得为空，请输入', trigger: "blur" }],
          'unitInfo.number':   [{ required: true, message: '不得为空，请输入', trigger: "blur" }],
        },
    };
  },
  computed: {
    isPlatform() {
      const user = this.$store.getters.user;
      return !!user && Number(user.userType) === 1;
    },
    // 分组是门店维度的数据，平台端必须先锁定门店才能复用商家端的分组栏和操作
    canOperate() {
      return !this.isPlatform || !!this.filter.storeId;
    },
    // 跨门店总览才需要商家/门店归属列
    showScopeColumns() {
      return this.isPlatform && !this.filter.storeId;
    },
    // 选定门店后左侧分组栏已说明归属，分组列只在跨门店总览时展示
    showGroupColumn() {
      return this.isPlatform && !this.groupItem;
    },
  },
  mounted() {
        if (this.isPlatform) {
            this.searchBusinessList("");
        }
  },
  methods: {
      priceText(specs) {
        const list = specs || [];
        if (list.length === 0) {
          return "—";
        }
        const prices = list.map((t) => Number(t.price) || 0);
        if (list.length > 1 && prices.some((p) => p !== prices[0])) {
          return Math.min(...prices) + "~" + Math.max(...prices);
        }
        return prices[0];
      },
      packingText(specs) {
        const list = specs || [];
        if (list.length === 0) {
          return "—";
        }
        const prices = list.map((t) => Number(t.packingPrice) || 0);
        if (list.length > 1 && prices.some((p) => p !== prices[0])) {
          return Math.min(...prices) + "~" + Math.max(...prices);
        }
        return prices[0];
      },
      stockText(specs) {
        const list = specs || [];
        if (list.length === 0) {
          return 0;
        }
        return Math.max(...list.map((t) => Number(t.stock) || 0));
      },
      firstImage(row) {
        return ((row && row.imageUrl) || "").split(",")[0];
      },
      skuIdsText(row) {
        const specs = (row && row.specs) || [];
        const ids = specs.map((s) => s.id).filter(Boolean);
        return ids.length ? ids.join('、') : '-';
      },
      copyText(text) {
        const str = String(text === null || text === undefined ? '' : text).trim();
        if (!str || str === '-') return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(str)
            .then(() => this.$message.success('复制成功'))
            .catch(() => this.fallbackCopyText(str));
        } else {
          this.fallbackCopyText(str);
        }
      },
      fallbackCopyText(str) {
        const textarea = document.createElement('textarea');
        textarea.value = str;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        try {
          document.execCommand('copy');
          this.$message.success('复制成功');
        } catch (e) {
          this.$message.error('复制失败，请手动复制');
        } finally {
          document.body.removeChild(textarea);
        }
      },
      openEditName(row) {
        this.nameEditId = row.id;
        this.nameDraft = row.productName || '';
        this.nameSaving = false;
      },
      closeNamePopover(id) {
        const refs = this.$refs['namePopover' + id];
        const inst = Array.isArray(refs) ? refs[0] : refs;
        if (inst && inst.doClose) {
          inst.doClose();
        }
      },
      cancelEditName(row) {
        this.nameDraft = row.productName || '';
        this.closeNamePopover(row.id);
      },
      async saveProductName(row) {
        const name = (this.nameDraft || '').trim();
        if (!name) {
          this.$message.warning('请输入商品名称');
          return;
        }
        if (name.length > 60 || /[\r\n\t]/.test(name)) {
          this.$message.warning('商品名称不能超过60字或包含换行符');
          return;
        }
        if (name === row.productName) {
          this.closeNamePopover(row.id);
          return;
        }
        this.nameSaving = true;
        this.nameEditId = row.id;
        try {
          const res = await updateProductName({ id: row.id, productName: name });
          const result = (res && res.result) || {};
          if (result.success) {
            row.productName = result.productName || name;
            this.closeNamePopover(row.id);
            this.$message.success('商品名称已修改');
          } else {
            this.$message.error(result.message || '修改商品名称失败');
          }
        } catch (error) {
          this.$message.error('修改商品名称失败');
        } finally {
          this.nameSaving = false;
        }
      },
      imageList(row) {
        return ((row && row.imageUrl) || "").split(",").filter(Boolean);
      },
      // 平台端商家远程搜索
      async searchBusinessList(keyword) {
        if (!this.isPlatform) {
          return;
        }
        this.businessLoading = true;
        try {
          const res = await getBusinessList({ page: 1, size: 20, title: keyword || "" });
          this.businessList = (res.result && res.result.content) || [];
        } finally {
          this.businessLoading = false;
        }
      },
      async onBusinessChange() {
        this.filter.storeId = "";
        this.storeList = [];
        if (this.filter.businessId) {
          this.storeLoading = true;
          try {
            const res = await getStoreList({ businessId: this.filter.businessId });
            this.storeList = res.result || [];
          } finally {
            this.storeLoading = false;
          }
        }
        this.refreshPlatformProducts();
      },
      onStoreChange() {
        this.refreshPlatformProducts();
      },
      refreshPlatformProducts() {
        this.groupSelectedIndex = 0;
        this.productPage.page = 1;
        // 分组是门店维度的数据，平台端要把选中的门店带给分组接口
        this.crud.query.storeId = this.filter.storeId || "";
        this.crud.query.groupId = "";
        // 走一次 crud 查询，分组接口回来后由 afterRefresh 串联商品列表
        this.crud.toQuery();
      },
      searchProducts() {
        this.productPage.page = 1;
        this.loadProducts();
      },
      handlePageChange(page) {
        this.productPage.page = page;
        this.loadProducts();
      },
      handleSizeChange(size) {
        this.productPage.size = size;
        this.productPage.page = 1;
        this.loadProducts();
      },
      // 两端统一按左侧选中的分组查询；平台端未选门店时分组列表为空，即查全平台商品
      loadProducts() {
        this.productListByGroupId(this.groupItem, this.crud.query.isActive);
      },
      // 分组列表刷新之后
      [CRUD.HOOK.afterRefresh](crud, form) {
        const list = crud.data || [];
        this.productGroupList = list;
        let targetIndex = this.groupSelectedIndex;
        if (this.pendingSelectGroupName) {
          // 新增成功后选中新分组（同名时取最后一条）
          for (let i = list.length - 1; i >= 0; i--) {
            if (list[i].name === this.pendingSelectGroupName) {
              targetIndex = i;
              break;
            }
          }
          this.pendingSelectGroupName = "";
        }
        if (!list.length) {
          this.groupSelectedIndex = 0;
          this.groupItem = null;
        } else {
          if (typeof targetIndex !== "number" || targetIndex < 0 || targetIndex >= list.length) {
            targetIndex = 0;
          }
          this.groupSelectedIndex = targetIndex;
          this.groupItem = list[targetIndex];
        }
        this.loadProducts();
        this.productCountList();
     },
     // 平台端没有默认门店，分组要挂到当前选中的门店上
     [CRUD.HOOK.beforeSubmit](crud) {
       if (this.isPlatform && this.filter.storeId) {
         crud.form.storeId = this.filter.storeId;
       }
       if (crud.status.add === CRUD.STATUS.PREPARED) {
         this.pendingSelectGroupName = (crud.form.name || "").trim();
       }
     },
     [CRUD.HOOK.afterAddCancel]() {
       this.pendingSelectGroupName = "";
     },
     [CRUD.HOOK.afterAddError]() {
       this.pendingSelectGroupName = "";
     },
    async productListByGroupId(params,isActive){
        let pager = {
            order: "desc",
            page: this.productPage.page,
            size: this.productPage.size,
            sort: "id",
            productName: (this.crud.query.name || "").trim()
        }
        if(params){
            pager.groupId = params.id;
        }
        if(this.isPlatform){
            pager.businessId = this.filter.businessId || "";
            pager.storeId = this.filter.storeId || "";
        }
        let response = await productListPager({isActive, ...pager});
        const result = (response && response.result) || {};
        this.productList = result.content || [];
        this.productPage.total = result.totalElements || 0;
        // 左侧分组栏出现/消失会改变表格容器宽度，重新布局避免列宽错位
        this.$nextTick(() => {
            const table = this.$refs.table;
            table && table.doLayout && table.doLayout();
        });
    },
    async productCountList(){
        const query = {};
        if(this.isPlatform){
            if(this.filter.businessId){
                query.businessId = this.filter.businessId;
            }
            if(this.filter.storeId){
                query.storeId = this.filter.storeId;
            }
        }
        let data = await getStatistics(query);
        const result = (data && data.result) || {};
        this.productCountObject  = result;
        // 整合数据（添加count属性）
        this.searchStatusList.forEach((item, index) => {
            switch(index) {
                case 0:
                this.$set(item, 'count', result.productCount || 0);
                break
                case 1:
                this.$set(item, 'count', result.downActiveCount || 0);
                break
                case 2:
                this.$set(item, 'count', result.soldOutCount || 0);
                break
            }
        })
    },
    itemInActiveClick(item,index){
        this.isActiveIndex = item.isActive;
        this.groupSelectedIndex = 0;
        this.crud.query.isActive = item.isActive;
        this.crud.toQuery();
    },
    groupItemClick(index,dataItem){
        this.groupSelectedIndex = index;
        this.groupItem = dataItem;
        this.crud.query.groupId = this.groupItem.id;
        this.crud.refresh();
    },

    /***
     * 批量上下架
     */
    async updateProductStatus(params){
        const res = await updateProductStatus(params);
        if(res.result.success){
            this.$msg.alert(res.result.message,'success');
        }else{
            this.$msg.alert(res.result.message,'error');
        }
      
        this.crud.refresh();
        setTimeout(()=>{
            this.productCountList();
        },300)
    },

    /**
     * 
     * @param rows 批量更新产品信息
     */
    updateIsActive(row,isActive){
       if(row.length===0){
          this.$msg.alert('请选择商品','error');
          return false;
       }else{
        this.updateProductStatus(JSON.stringify({ids:row.map(t=>t.id),isActive}));
       }
    },

    /***
     * 勾选产品
     */
    changeTable(row){
      this.selectProductList=row;
    },
    /**
     * 处理商品选择
     */
    handleProductCheck(product){
      if(product.checked){
        this.selectProductList.push(product);
      }else{
        this.selectProductList = this.selectProductList.filter(item => item.id !== product.id);
      }
    },

    /**
     * 新建商品
     * @param command 
     */
    createProductCommand(command){
         if(command==1){
            this.$router.push({name:'productEdit',query:this.withStoreScope({groupId:this.groupItem && this.groupItem.id,mode:'create'})})
         }else if(command==3){
            this.openCopyDialog()
         }
    },
    /**
     * 打开「选择要复制的商品」弹窗
     */
    openCopyDialog(){
        if(!this.canOperate){
            this.$message.warning('请先选择门店后再复制商品');
            return;
        }
        if(!this.productGroupList.length && this.crud.data && this.crud.data.length){
            this.productGroupList = this.crud.data;
        }
        const firstGroup = (this.productGroupList && this.productGroupList[0]) || null;
        this.copyGroupId = firstGroup ? firstGroup.id : '';
        this.copyKeyword = '';
        this.copyPage.page = 1;
        this.copyDialogVisible = true;
        this.loadCopyProducts();
    },
    selectCopyGroup(groupId){
        this.copyGroupId = groupId === '' || groupId === null || groupId === undefined ? '' : groupId;
        this.copyPage.page = 1;
        this.loadCopyProducts();
    },
    searchCopyProducts(){
        this.copyPage.page = 1;
        this.loadCopyProducts();
    },
    handleCopyPageChange(page){
        this.copyPage.page = page;
        this.loadCopyProducts();
    },
    async loadCopyProducts(){
        if(this.copyLoading){
            return;
        }
        this.copyLoading = true;
        try {
            const params = {
                order: 'desc',
                sort: 'id',
                page: this.copyPage.page,
                size: this.copyPage.size,
                isActive: -1,
                productName: (this.copyKeyword || '').trim(),
            };
            if(this.copyGroupId !== ''){
                params.groupId = this.copyGroupId;
            }
            if(this.isPlatform){
                params.storeId = this.filter.storeId || '';
            }
            const response = await productListPager(params);
            const result = (response && response.result) || {};
            this.copyProductList = result.content || [];
            this.copyPage.total = result.totalElements || 0;
        } catch (error) {
            this.copyProductList = [];
            this.copyPage.total = 0;
        } finally {
            this.copyLoading = false;
        }
    },
    /**
     * 复用商品编辑页进行复制：传入 mode=copy 和来源商品 sourceId，商品名称在编辑页重新填写
     */
    handleCopyProduct(item){
        if(!item || !item.id){
            return;
        }
        this.copyingId = item.id;
        let groupId = this.copyGroupId;
        if(groupId === '' && Array.isArray(item.group) && item.group.length > 0){
            groupId = item.group[0].groupId;
        }
        const query = this.withStoreScope({
            mode: 'copy',
            sourceId: item.id,
        });
        if(groupId !== '' && groupId !== undefined && groupId !== null){
            query.groupId = groupId;
        }
        this.copyDialogVisible = false;
        this.copyingId = null;
        this.$router.push({ name: 'productEdit', query }).catch(() => {});
    },
    /**
     * 平台端没有默认门店，商品编辑页的门店上下文靠路由参数传递
     */
    withStoreScope(query){
        if(this.isPlatform){
            return {...query, storeId: this.filter.storeId}
        }
        return query
    },
     /**
     * 编辑商品
     * @param command 
     */
    editProduct(row){
        if(row.id>0){
            this.$router.push({name:'productEdit',query:this.withStoreScope({id:row.id, groupId:this.groupItem && this.groupItem.id,mode: 'edit' })})
        }
    },
    toDelete(datas) {
      this.$msg.confirm(`确认删除选中的${datas.length}条数据?`, {
        ok: () => {
          this.crud.delAllLoading = true;
          this.crud.doDelete(datas);
        },
        cancel: () => {},
      });
    },
    remove(row) {
      this.$msg.confirm(`确认删除此条数据吗，删除后不可恢复`, {
        ok: () => {
          this.crud.delAllLoading = true;
          this.crud.doDelete(row);
        },
        cancel: () => {},
      });
    },

    /**
     * 批量修改分组
     */
    batchEditProduct(type,row){
        if(row.length===0){
          this.$msg.alert('请选择商品','error');
          return false;
       }
       switch(type)
          {
              case "1": // 批量改分组
                    this.editDialogWidth = '30%';
                    this.batchEditDialog = true;
                    this.batchEditType = "1";
                    this.title = '批量改分组';
              break;
              case "2": // 批量改描述
                    this.editDialogWidth = '30%';
                    this.batchForm.description = '';
                    this.batchEditDialog = true;
                    this.batchEditType = "2";
                    this.title = '批量改商品描述';
              break;
              case "3": // 改打包费
                    this.editDialogWidth = '30%';
                    this.batchForm.packingPrice = '';
                    this.batchEditDialog = true;
                    this.batchEditType = "3";
                    this.title = '批量改打包费';
                break;
                case "4": //批量改份量规格
                    this.editDialogWidth = '45%';
                    this.batchForm.product_spea = [{weight:"",name:"",price:'',unitInfo:{number:1,values:['1','101'],name:'克'}}];
                    this.batchEditDialog = true;
                    this.batchEditType = "4";
                    this.title = '批量改份量规格';
                break;   
                case "5": //批量改属性规格
                    this.editDialogWidth = '45%';
                    this.batchForm.properties = [{name:'',id:null,details:[{id:null,name:'',saleStatus:1}]}];
                    this.batchEditDialog = true;
                    this.batchEditType = "5";
                    this.title = '批量改属性规格';
                break;    
        }
    },

    /**
     * 批量改打包费、份量规格、属性规格、改加料规格、改描述
     * @param type 
     */
    handleMenuCommand(type){
        switch(type){
            case "2":
                // 批量改备注
               this.batchEditProduct("2",this.selectProductList);
            break;
            case "3":
                // 批量改打包费
               this.batchEditProduct("3",this.selectProductList);
            break;
            case "4":
                // 批量改份量规格
               this.batchEditProduct("4",this.selectProductList);               
            break;
            case "5":
                // 批量改属性规格
               this.batchEditProduct("5",this.selectProductList);               
            break;
        }
    },
    // 添加规格信息
    addSpec(){
       this.batchForm.product_spea.push({weight:"",name:"",price:'',unitInfo:{number:1,values:["1","101"],name:'克'},stock:10000})
    },
    /**
     * 
     * @param index 删除份量规格
     */
    deleteSpec(index){
        this.batchForm.product_spea.splice(index,1)
    },

    // 新增规格属性组
    addProperties(){
        this.batchForm.properties.push({name:'',id:null,details:[{id:null,name:'',saleStatus:1}]})
    },
   // 删除规格属性组
    deleteProperties(index){
       this.batchForm.properties.splice(index,1)
    },

    /**
     * 添加属性组选项
     * @param index 属性组索引
     */
    addPropertiesOption(index){
        this.batchForm.properties[index].details.push({id:null,name:'',saleStatus:1})
    },
    /**
     * 删除属性组选项
     * @param index 属性组索引
     * @param cIndex 属性组选项索引
     */
     deletePropertiesOption(index,cIndex){
        this.batchForm.properties[index].details.splice(cIndex, 1)
    },
    /**
     * 自动填充属性组信息
     * @param item 
     */
    autoAddProperties(item){
       this.batchForm.properties.push({
            id:item.id,
            name: item.name,
            details: item.details.map(detail => ({
                id:detail.id,    
                name: detail.name,
                saleStatus: detail.saleStatus
            }))
        });
    },
    /**
     * 批量改分组、描述
     */
    batchSubmit(batchForm){
        this.$refs[batchForm].validate((valid) =>   {
          if (valid) {
            let mergeObj = {...this.batchForm,type:this.batchEditType,productIds:this.selectProductList.map(t=>t.id)}
             batchUpdateInfo(JSON.stringify(mergeObj)).then(response => {
                 this.$msg.alert(response.message);
                 this.batchEditDialog = false;
                 this.crud.query.groupId = this.groupItem && this.groupItem.id;  
                 this.$refs.table && this.$refs.table.clearSelection();
                 this.crud.refresh();
              }).catch(error => {
                // 错误已在上层处理
            });
          } 
        });
    },
    /**
     * 取消批量设置
     * @param form 
     */
    resetForm(batchForm) {
        this.batchEditDialog = false;
    },
  },
};
</script>
<style class="less">
.el-form-item__label {
  text-align: right;
  vertical-align: middle;
  float: left;
  font-size: 14px;
  color: #606266;
  line-height: 40px;
  padding: 0 12px 0 0;
  box-sizing: border-box;
  font-weight: 500;
}

.product-search-col{display: flex;justify-content: space-between;align-items: center;flex-wrap: wrap;min-height: 60px;border-bottom: 1px solid #f2f3f5;}

.product-manage-page .product-search-col .product-search-form{margin-left: auto;margin-bottom: 0;}

.product-manage-page .product-search-col .product-search-form .el-form-item{margin-bottom: 0 !important;}

.platform-filter{display: flex;align-items: center;}

.platform-filter-tip{color: #909399;font-size: 12px;}

.product-pagination{display: flex;justify-content: flex-end;padding: 14px 16px;border-top: 1px solid #f2f3f5;}

.product-active{
    display: inline-flex;
    align-items: stretch;
    align-self: stretch;
}
.product-active-item {
    height: 58px;
    box-sizing: border-box;
    padding: 0 14px;
    position: relative;
    cursor: pointer;
    color: #606266;
    font-size: 14px;
    display: inline-flex;
    align-items: center;
    transition: color 0.2s;
}

.product-active-item:first-child {
    padding-left: 4px;
}

.product-active-item:hover {
    color: #409eff;
}

.product-active-item .count-num {
    margin-left: 4px;
    padding: 0 4px;
    font-size: 14px;
    color: #909399;
    background: transparent;
    border-radius: 9px;
    line-height: 20px;
    display: inline-block;
}

.product-active-item.checked .count-num {
    color: #409eff;
    background: #ecf5ff;
}

.product-active-item::after {
  content: '';
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 0;
  height: 2px;
  border-radius: 2px;
  background-color: #409eff;
  opacity: 0;
  transition: opacity 0.2s;
}

/* 如果需要修改触发按钮的文字大小 */
.custom-dropdown .el-dropdown-link {
  font-size: 14px; /* 修改为你需要的大小 */
}
.custom-dropdown button:first-child{
    vertical-align: bottom;
}

/* 快速录菜按钮沿用淘宝闪购的橙色 */
.custom-dropdown .el-button--primary {
  background-color: #409eff;
  border-color: #409eff;
}
.custom-dropdown .el-button--primary:hover,
.custom-dropdown .el-button--primary:focus {
  background-color: #3a8ee6;
  border-color: #3a8ee6;
}

.product-active-item.checked::after {
  opacity: 1;
}

.product-active-item:first-child::after {
  left: 4px;
}
.product-active-item.checked{
  font-weight: 600;
  color: #409eff;
}
.el-icon-arrow-down {
    font-size: 14px;
}
 

.product-options {
    display: flex;
    align-items: stretch;
    gap: 0;
    margin-top: 12px;
    height: calc(100vh - 230px);
    min-height: 560px;
}

/* 左侧分组栏：参考商家端橙色风格 */
.product-options .group-list {
    flex: 0 0 220px;
    min-width: 220px;
    height: 100%;
    box-sizing: border-box;
    padding: 0 0 8px;
    background-color: #f4f6f9;
    border: 1px solid #e4e7ed;
    border-radius: 6px 0 0 6px;
    overflow-x: hidden;
    overflow-y: auto;
    cursor: default;
}

.product-options .group-list .add-product {
    position: sticky;
    top: 0;
    z-index: 2;
    min-height: 53px;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    padding: 10px 12px;
    margin-bottom: 0;
    background-color: #f2f6fc;
    border-bottom: 1px solid #e4e7ed;
}

.product-options .group-list .add-product .el-link {
    font-size: 14px !important;
}

.product-options .group-list .group-item {
    min-height: 52px;
    padding: 12px 12px 12px 12px;
    margin-bottom: 0;
    border-radius: 0;
    border-left: 3px solid transparent;
    position: relative;
    color: #606266;
    font-size: 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    box-sizing: border-box;
    transition: background-color 0.15s, color 0.15s;
}

.product-options .group-list .group-item:hover {
    background-color: #ebf3fc;
    color: #409eff;
}

.product-options .group-list .group-name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding-right: 8px;
}

.product-options .group-list .group-count {
    color: #909399;
    font-size: 13px;
    margin-left: 2px;
}

.group-list .group-item .el-icon-edit {
    display: none;
}

.group-list .group-item:hover .el-icon-edit {
    display: inline-block !important;
    color: #409eff !important;
    cursor: pointer;
    font-size: 14px;
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
}

.group-list .group-item:hover .group-count {
    visibility: visible;
}

.group-list .group-item:hover .group-name {
    padding-right: 20px;
}

.product-options .group-list .el-badge.item {
    position: absolute;
    right: 30px;
    top: 50%;
    transform: translateY(-50%);
}

@media screen and (max-width: 1200px) {
    .product-options .group-list {
        flex-basis: 200px;
        min-width: 200px;
    }
}

.product-options .group-list .group-item.checked {
    background-color: #ecf5ff;
    border-left-color: #409eff;
    color: #409eff;
    font-weight: 600;
}

.product-options .group-list .group-item.checked .group-count {
    color: #409eff;
}

/* 右侧表格面板 */
.product-options .table {
    flex: 1;
    min-width: 0;
    height: 100%;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    background: #fff;
    border: 1px solid #e4e7ed;
    border-left: 0;
    border-radius: 0 6px 6px 0;
    overflow: hidden;
}

.product-options .table .batchAll,
.product-options .table .product-pagination {
    flex-shrink: 0;
}

.product-options .table > .el-table,
.product-options .table > .product-card-container,
.product-options .table > .no-product {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
}

.product-options .table > .el-table {
    display: flex;
    flex-direction: column;
}

.product-options .table > .el-table .el-table__body-wrapper {
    flex: 1;
    overflow-y: auto;
}

.product-options .table .el-table th {
    background-color: #fafafa !important;
    color: #909399;
    font-weight: 500;
    font-size: 13px;
    height: 44px;
    padding: 0;
}

.product-options .table .el-table th.is-leaf {
    border-bottom: 1px solid #f2f3f5;
}

.product-options .table .el-table td {
    padding: 10px 0;
    border-bottom: 1px solid #f2f3f5;
}

.product-options .table .el-table tbody tr:hover > td {
    background-color: #f0f7ff;
}

.product-options .table .el-table tr:last-child td {
    border-bottom: none;
}

.product-options .table .el-table::before {
    display: none;
}

.productTipInfo{
    margin: 12px 0 0;
    padding: 9px 14px;
    border-radius: 4px;
    background-color: #fffbe6;
    border: 1px solid #ffe58f;
    color: #ad6800;
    font-size: 13px;
    display: flex;
    align-items: center;
    gap: 8px;
}

.productTipInfo .tip-icon {
    color: #fa8c16;
    font-size: 15px;
}

/* 批量操作条 */
.product-options .table .batchAll {
    background-color: #f2f6fc;
    padding: 10px 12px;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    border-bottom: 1px solid #e4e7ed;
}

.product-options .table .batchAll .batchAll-top,
.product-options .table .batchAll .batchAll-bottom {
    display: contents;
}

.product-options .table .batchAll .batchItem {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-wrap: wrap;
    margin-right: auto;
}

.product-options .table .batchAll .batch-item-home {
    color: #909399;
    font-size: 14px;
    margin-right: 4px;
}

.product-options .table .batchAll .batch-item-list {
    padding: 5px 10px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 14px;
    color: #606266;
    transition: background-color 0.15s, color 0.15s;
}

.product-options .table .batchAll .batch-item-list .el-dropdown-link {
    font-size: 14px;
}

.product-options .table .batchAll .batch-item-list:hover {
    color: #409eff;
    background: #ffffff;
}

.product-options .table .batchAll .batch-item-list.delActived:hover {
    color: #f56c6c;
    background: #fef0f0;
}

.batch-selected {
    color: #606266;
    font-size: 14px;
    margin: 0 6px;
}

.batch-selected b {
    color: #409eff;
    font-weight: 600;
}

.view-mode {
    margin-left: 12px;
    display: flex;
    align-items: center;
}

/* 商品单元格 */
.product-cell {
    display: flex;
    align-items: center;
}

.product-thumb {
    position: relative;
    flex: 0 0 auto;
}

.product-img {
    width: 56px;
    height: 56px;
    border-radius: 4px;
    display: block;
}

.thumb-empty {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    background: #fafafa;
    border: 1px dashed #dcdfe6;
    border-radius: 4px;
    color: #c0c4cc;
    font-size: 11px;
    box-sizing: border-box;
}

.thumb-empty i {
    font-size: 16px;
}

.off-shelf-tag {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    height: 20px;
    line-height: 20px;
    text-align: center;
    font-size: 12px;
    color: #fff;
    background: rgba(0, 0, 0, 0.5);
    border-radius: 0 0 4px 4px;
}

.audit-tag {
    display: inline-block;
    align-self: flex-start;
    margin-top: 2px;
    padding: 0 6px;
    height: 18px;
    line-height: 18px;
    font-size: 12px;
    border-radius: 2px;
}

.audit-pending {
    color: #e6a23c;
    background: #fdf6ec;
}

.audit-rejected {
    color: #f56c6c;
    background: #fef0f0;
}

.product-meta {
    padding-left: 14px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 0;
}

.product-title {
    color: #303133;
    font-size: 14px;
    line-height: 20px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.product-sub {
    color: #909399;
    font-size: 12px;
    margin-top: 4px;
}

.product-price-text {
    color: #ff6600;
    font-size: 14px;
    font-weight: 600;
}

.product-packing-text {
    color: #999;
    font-size: 12px;
    margin-top: 2px;
}

.product-stock-text {
    color: #333;
    font-size: 13px;
}

.row-actions {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
}

.row-actions .row-link-line {
    display: flex;
    align-items: center;
    gap: 14px;
}

.row-actions .shelf-btn,
.product-actions .shelf-btn {
    color: #333;
    border-color: #dcdfe6;
    background: #fff;
    margin-right: 0;
}

.row-actions .shelf-btn:hover,
.product-actions .shelf-btn:hover {
    color: #409eff;
    border-color: #409eff;
    background: #f0f7ff;
}

.product-manage-page .row-actions .row-action.el-link,
.row-action.el-link {
    color: #333 !important;
    font-size: 14px !important;
    margin-right: 0;
}

.product-manage-page .row-actions .row-action.el-link:hover,
.row-action.el-link:hover {
    color: #409eff !important;
}

.product-title {
    color: #333;
}

.product-title-row {
    display: flex;
    align-items: center;
    min-width: 0;
    max-width: 100%;
}

.product-title-row .product-title {
    min-width: 0;
    max-width: 220px;
}

.name-edit-icon,
.id-info-icon {
    margin-left: 6px;
    font-size: 14px;
    color: #999;
    cursor: pointer;
    flex-shrink: 0;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease;
}

/* 鼠标悬浮到当前行（或图标自身）时才显示这两个图标 */
.product-manage-page .el-table .el-table__body tr:hover .name-edit-icon,
.product-manage-page .el-table .el-table__body tr:hover .id-info-icon,
.product-manage-page .el-table .el-table__body tr.hover-row .name-edit-icon,
.product-manage-page .el-table .el-table__body tr.hover-row .id-info-icon,
.name-edit-icon:hover,
.id-info-icon:hover,
.name-edit-icon:focus {
    opacity: 1;
    pointer-events: auto;
}

.name-edit-icon:hover,
.id-info-icon:hover {
    color: #409eff;
}

.product-id-popover .id-copy-row,
.product-name-edit-popover .name-edit-footer {
    display: flex;
    align-items: center;
}

.product-id-popover .id-copy-row {
    padding: 6px 0;
}

.product-id-popover .id-label {
    color: #606266;
    font-size: 13px;
    width: 64px;
    flex-shrink: 0;
}

.product-id-popover .id-value {
    flex: 1;
    color: #303133;
    font-size: 13px;
    word-break: break-all;
}

.product-id-popover .id-copy-btn.el-button--text,
.product-id-popover .id-copy-btn {
    padding: 0 0 0 10px;
    color: #333 !important;
}

.product-id-popover .id-copy-btn:hover,
.product-id-popover .id-copy-btn:focus {
    color: #409eff !important;
}

.product-id-popover .id-label {
    color: #333;
}

.product-id-popover .id-value {
    color: #333;
}

.product-name-edit-popover .name-edit-label {
    font-size: 13px;
    color: #303133;
    font-weight: 600;
    margin-bottom: 10px;
}

.product-name-edit-popover .name-edit-footer {
    justify-content: flex-end;
    margin-top: 14px;
}

.product-name-edit-popover .el-button--primary {
    background-color: #409eff !important;
    border-color: #409eff !important;
}

.product-name-edit-popover .el-input__inner:focus {
    border-color: #409eff;
}

.card-text-btn {
    color: #606266;
    border-color: transparent;
    background: transparent;
}

.card-text-btn:hover {
    color: #409eff;
    border-color: transparent;
    background: transparent;
}

.card-text-btn.danger:hover {
    color: #f56c6c;
}

.product-options .table .no-product{
    display: flex;
    align-items: center;
    flex-direction: column;
    justify-content: center;
    position: relative;
}
.product-options .table .no-product .empty{
    background: url('~@/assets/images/noData.png') no-repeat center center;
    width:360px;
    height: 360px;
    background-size: 40%
}
.product-options .table .no-product .text{
    position:absolute;
    bottom: 80px;
    color:#333;
    text-align:center;
    font-size:14px;
}
.el-alert__icon.is-big{font-size: 16px;}
.el-alert.is-light .el-alert__closebtn{display: none;}

/* 商品卡片样式 */
.product-card-container {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    padding: 16px;
}

.product-card {
    width: 260px;
    background-color: #ffffff;
    border: 1px solid #ebeef5;
    border-radius: 12px;
    padding: 12px;
    position: relative;
    transition: box-shadow 0.2s ease;
}

.product-card:hover {
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
}

.product-card-header {
    position: relative;
    margin-bottom: 10px;
}

.product-checkbox {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 10;
}

.product-status {
    position: absolute;
    top: 10px;
    right: 10px;
    background-color: rgba(0, 0, 0, 0.6);
    color: #ffffff;
    font-size: 12px;
    padding: 2px 8px;
    border-radius: 10px;
}

.product-status.sold-out {
    background-color: #ff4d4f;
}

.product-image {
    width: 100%;
    height: 160px;
    margin-bottom: 12px;
    border-radius: 8px;
    overflow: hidden;
}

.product-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.product-image .el-image {
    display: block;
    width: 100%;
    height: 100%;
}

.product-image .thumb-empty {
    font-size: 13px;
}

.product-image .thumb-empty i {
    font-size: 28px;
}

.product-info {
    margin-bottom: 12px;
}

.product-name {
    font-size: 14px;
    font-weight: 500;
    color: #303133;
    margin-bottom: 6px;
    line-height: 20px;
    height: 40px;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
}

.product-sales {
    font-size: 12px;
    color: #909399;
    margin-bottom: 6px;
}

.product-price {
    font-size: 18px;
    font-weight: 600;
    color: #409eff;
    margin-bottom: 4px;
}

.product-packing {
    font-size: 12px;
    color: #909399;
    margin-bottom: 4px;
}

.product-stock {
    font-size: 12px;
    color: #909399;
}

.product-actions {
    display: flex;
    gap: 8px;
    justify-content: space-between;
}

.product-actions .el-button {
    flex: 1;
}

/* 响应式调整 */
@media screen and (max-width: 1200px) {
    .product-card {
        width: calc(33.333% - 14px);
    }
}

@media screen and (max-width: 992px) {
    .product-card {
        width: calc(50% - 10px);
    }
}

@media screen and (max-width: 768px) {
    .product-card {
        width: 100%;
    }
}

/* 商品管理页橙色主题：仅作用于本页，避免影响其他页面 */
.product-manage-page.app-container {
    padding: 12px 16px 24px;
    background: #f5f6f8;
}

.product-manage-page .head-container,
.product-manage-page .head-container > .content-box {
    height: auto;
    display: block;
    overflow: visible;
}

.product-manage-page .head-container > .content-box {
    padding: 0 12px;
}

.product-manage-page .content-box.box-shadow {
    box-shadow: none;
    background: #fff;
    border: 1px solid #ebeef5;
    border-radius: 6px;
}

.product-manage-page .content-box > .text.item {
    padding: 0 0 12px;
}

.product-manage-page .el-button--primary {
    background-color: #409eff;
    border-color: #409eff;
}

.product-manage-page .el-button--primary:hover,
.product-manage-page .el-button--primary:focus {
    background-color: #3a8ee6;
    border-color: #3a8ee6;
}

.product-manage-page .el-button--primary.is-plain {
    color: #409eff;
    background: #ecf5ff;
    border-color: #b3d8ff;
}

.product-manage-page .el-button--primary.is-plain:hover,
.product-manage-page .el-button--primary.is-plain:focus {
    color: #fff;
    background: #409eff;
    border-color: #409eff;
}

.product-manage-page .el-link--primary {
    color: #409eff;
}

.product-manage-page .el-link--primary:hover {
    color: #3a8ee6;
}

.product-manage-page .el-checkbox__input.is-checked .el-checkbox__inner,
.product-manage-page .el-checkbox__input.is-indeterminate .el-checkbox__inner {
    background-color: #409eff;
    border-color: #409eff;
}

.product-manage-page .el-checkbox__input.is-checked + .el-checkbox__label {
    color: #409eff;
}

.product-manage-page .el-radio-button__orig-radio:checked + .el-radio-button__inner {
    color: #fff;
    background-color: #409eff;
    border-color: #409eff;
    box-shadow: -1px 0 0 0 #409eff;
}

.product-manage-page .el-pagination.is-background .el-pager li:not(.disabled).active {
    background-color: #409eff;
    border-color: #409eff;
    color: #fff;
}

.product-manage-page .el-pagination.is-background .el-pager li:not(.disabled):hover,
.product-manage-page .el-pagination.is-background .btn-prev:not(:disabled):hover,
.product-manage-page .el-pagination.is-background .btn-next:not(:disabled):hover {
    color: #409eff;
}

.product-manage-page .el-pagination.is-background .el-pager li:not(.disabled).active:hover {
    color: #fff;
    background-color: #3a8ee6;
    border-color: #3a8ee6;
}

.product-manage-page .el-pagination:not(.is-background) .el-pager li.active,
.product-manage-page .el-pagination:not(.is-background) .el-pager li:not(.disabled):hover,
.product-manage-page .el-pagination:not(.is-background) .btn-prev:not(:disabled):hover,
.product-manage-page .el-pagination:not(.is-background) .btn-next:not(:disabled):hover {
    color: #409eff;
}

.product-manage-page .el-pagination__editor.el-input .el-input__inner:focus,
.product-manage-page .el-pagination .el-select .el-input__inner:focus {
    border-color: #409eff;
}

.product-manage-page .el-input__inner:focus,
.product-manage-page .el-select .el-input__inner:focus {
    border-color: #409eff;
}

.product-manage-page .el-dropdown-menu__item:not(.is-disabled):hover {
    color: #409eff;
    background-color: #ecf5ff;
}

.product-manage-page .el-input__inner {
    border-radius: 4px;
}

.product-manage-page .el-table .el-table__body tr:hover > td,
.product-manage-page .el-table .el-table__body tr.hover-row > td,
.product-manage-page .el-table--enable-row-hover .el-table__body tr:hover > td {
    background-color: #f0f7ff !important;
}

.product-manage-page .el-table .el-table__body tr.current-row:hover > td {
    background-color: #e3f0ff !important;
}

/* 选择要复制的商品弹窗 */
.copy-product-body .copy-tip {
    font-size: 13px;
    color: #409eff;
    background: #ecf5ff;
    padding: 9px 12px;
    border-radius: 4px;
    margin-bottom: 12px;
    line-height: 1.5;
}

.copy-product-body .copy-container {
    display: flex;
    height: 440px;
    border: 1px solid #ebeef5;
    border-radius: 4px;
    overflow: hidden;
}

.copy-product-body .copy-group-list {
    flex: 0 0 200px;
    width: 200px;
    overflow-y: auto;
    background: #fafbfc;
    border-right: 1px solid #ebeef5;
    padding: 6px 0;
}

.copy-product-body .copy-group-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    font-size: 13px;
    color: #303133;
    cursor: pointer;
    border-left: 3px solid transparent;
}

.copy-product-body .copy-group-item:hover {
    background: #f0f7ff;
}

.copy-product-body .copy-group-item.checked {
    background: #ecf5ff;
    color: #409eff;
    border-left-color: #409eff;
    font-weight: 600;
}

.copy-product-body .copy-group-item .group-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.copy-product-body .copy-group-item .group-count {
    color: #909399;
    margin-left: 6px;
    flex-shrink: 0;
}

.copy-product-body .copy-group-item.checked .group-count {
    color: #409eff;
}

.copy-product-body .copy-product-list {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    padding: 12px 16px 10px;
}

.copy-product-body .copy-search-bar {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    margin-bottom: 8px;
}

.copy-product-body .copy-search-bar .copy-search-input.el-input {
    width: 260px;
    flex: 0 0 260px;
}

.copy-product-body .copy-search-bar .copy-search-btn {
    margin-left: 8px;
    color: #409eff;
    border-color: #b3d8ff;
}

.copy-product-body .copy-search-bar .copy-search-btn:hover,
.copy-product-body .copy-search-bar .copy-search-btn:focus {
    color: #fff;
    background: #409eff;
    border-color: #409eff;
}

.copy-product-body .copy-items {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
}

.copy-product-body .copy-item {
    display: flex;
    align-items: center;
    padding: 10px 0;
    border-bottom: 1px solid #f2f3f5;
}

.copy-product-body .copy-item-img {
    width: 60px;
    height: 60px;
    border-radius: 4px;
    flex-shrink: 0;
    margin-right: 12px;
    background: #f5f7fa;
}

.copy-product-body .copy-item-img .thumb-empty {
    width: 60px;
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    color: #c0c4cc;
}

.copy-product-body .copy-item-info {
    flex: 1;
    min-width: 0;
    padding-right: 12px;
}

.copy-product-body .copy-item-name {
    font-size: 14px;
    color: #303133;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.copy-product-body .copy-item-sub {
    font-size: 12px;
    color: #909399;
    margin: 4px 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.copy-product-body .copy-item-price {
    font-size: 14px;
    color: #ff6600;
    font-weight: 600;
}

.copy-product-body .copy-btn.el-button {
    color: #409eff;
    border-color: #b3d8ff;
    background: #fff;
    border-radius: 4px;
    padding: 7px 18px;
}

.copy-product-body .copy-btn.el-button:hover,
.copy-product-body .copy-btn.el-button:focus {
    color: #fff;
    background: #409eff;
    border-color: #409eff;
}

.copy-product-body .copy-empty {
    text-align: center;
    color: #909399;
    font-size: 13px;
    padding: 80px 0;
}

.copy-product-body .copy-pagination {
    text-align: right;
    padding-top: 10px;
}
</style>

  