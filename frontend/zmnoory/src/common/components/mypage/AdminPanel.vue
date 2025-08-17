<template>
  <div class="admin-panel">
    <div class="admin-header">
      <h2 class="admin-title">관리자 패널</h2>
      <button class="control-panel-btn" @click="goToControlPanel">
        <span class="btn-icon">📊</span>
        Control Panel
      </button>
    </div>

    <!-- 게임 관리 섹션 -->
    <section class="admin-section">
      <div
        class="section-header"
        @click="isGameSectionExpanded = !isGameSectionExpanded"
      >
        <span class="arrow" :class="{ expanded: isGameSectionExpanded }"
          >▶</span
        >
        <h3 class="section-title">게임 관리</h3>
      </div>
      <div class="divider"></div>
      <div v-if="isGameSectionExpanded" class="section-content">
        <div class="action-buttons">
          <button class="action-btn primary" @click="showGameModal = true">
            게임 등록
          </button>
          <button class="action-btn" @click="loadGames">
            게임 목록 새로고침
          </button>
        </div>
        <div class="games-list">
          <div v-for="game in games" :key="game.id" class="item-card">
            <div class="item-info">
              <h4>{{ game.title }}</h4>
              <p>{{ game.description }}</p>
              <span class="item-meta"
                >포인트: {{ game.point }} | 난이도: {{ game.difficulty }}</span
              >
            </div>
            <div class="item-actions">
              <button class="action-btn small" @click="editGame(game)">
                수정
              </button>
              <button
                class="action-btn small danger"
                @click="deleteGame(game.id)"
              >
                삭제
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 상품 관리 섹션 -->
    <section class="admin-section">
      <div
        class="section-header"
        @click="isProductSectionExpanded = !isProductSectionExpanded"
      >
        <span class="arrow" :class="{ expanded: isProductSectionExpanded }"
          >▶</span
        >
        <h3 class="section-title">상품 관리</h3>
      </div>
      <div class="divider"></div>
      <div v-if="isProductSectionExpanded" class="section-content">
        <div class="action-buttons">
          <button class="action-btn primary" @click="showProductModal = true">
            상품 등록
          </button>
          <button class="action-btn" @click="loadProducts">
            상품 목록 새로고침
          </button>
        </div>
        <div class="products-list">
          <div v-for="product in products" :key="product.id" class="item-card">
            <div class="item-info">
              <img
                :src="product.thumbnail"
                :alt="product.title"
                class="item-thumbnail"
              />
              <div>
                <h4>{{ product.title }}</h4>
                <p>카테고리: {{ product.category }}</p>
                <span class="item-meta">가격: {{ product.price }}원</span>
              </div>
            </div>
            <div class="item-actions">
              <button class="action-btn small" @click="editProduct(product)">
                수정
              </button>
              <button
                class="action-btn small danger"
                @click="deleteProduct(product.id)"
              >
                삭제
              </button>
              <button
                class="action-btn small success"
                @click="createGiftCards()"
              >
                기프티콘 등록
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 기프티콘 관리 섹션 -->
    <section class="admin-section">
      <div
        class="section-header"
        @click="isGiftCardSectionExpanded = !isGiftCardSectionExpanded"
      >
        <span class="arrow" :class="{ expanded: isGiftCardSectionExpanded }"
          >▶</span
        >
        <h3 class="section-title">기프티콘 관리</h3>
      </div>
      <div class="divider"></div>
      <div v-if="isGiftCardSectionExpanded" class="section-content">
        <div class="action-buttons">
          <button
            class="action-btn primary"
            @click="showGiftCardRegisterModal = true"
          >
            기프티콘 등록
          </button>
          <button class="action-btn" @click="loadAllGiftCards">
            전체 기프티콘 조회
          </button>
        </div>
        <div class="giftcards-list">
          <div
            v-for="giftCard in allGiftCards"
            :key="giftCard.id"
            class="item-card"
          >
            <div class="item-info">
              <h4>{{ giftCard.productTitle }}</h4>
              <p>기프티콘 번호: {{ giftCard.giftCardNumber }}</p>
              <span class="item-meta"
                >상태: {{ giftCard.status }} | 만료일:
                {{ formatDate(giftCard.expiryDate) }}</span
              >
            </div>
            <div class="item-actions">
              <select
                v-model="giftCard.status"
                @change="updateGiftCardStatus(giftCard)"
                class="status-select"
              >
                <option value="ASSIGNED">할당됨</option>
                <option value="USED">사용됨</option>
                <option value="EXPIRED">만료됨</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 데이터 요청 관리 섹션 -->
    <section class="admin-section">
      <div
        class="section-header"
        @click="isDataRequestSectionExpanded = !isDataRequestSectionExpanded"
      >
        <span class="arrow" :class="{ expanded: isDataRequestSectionExpanded }"
          >▶</span
        >
        <h3 class="section-title">데이터 요청 관리</h3>
      </div>
      <div class="divider"></div>
      <div v-if="isDataRequestSectionExpanded" class="section-content">
        <div class="action-buttons">
          <button class="action-btn primary" @click="loadAllDataRequests">
            전체 요청 조회
          </button>
          <select
            v-model="selectedStatus"
            @change="filterByStatus"
            class="filter-select"
          >
            <option value="">전체 상태</option>
            <option value="PENDING">대기중</option>
            <option value="REVIEWING">검토중</option>
            <option value="APPROVED">승인됨</option>
            <option value="IN_PROGRESS">진행중</option>
            <option value="COMPLETED">완료</option>
            <option value="REJECTED">거절됨</option>
          </select>
        </div>
        <div class="datarequests-list">
          <div
            v-for="request in allDataRequests"
            :key="request.id"
            class="item-card data-request-card"
          >
            <div class="item-info">
              <h4>{{ request.companyName }}</h4>
              <p>연락처: {{ request.contactInfo }}</p>
              <p class="request-content">{{ request.dataRequirements }}</p>
              <span class="item-meta">
                요청일: {{ formatDate(request.requestDate) }}
                <span v-if="request.processedDate">
                  | 처리일: {{ formatDate(request.processedDate) }}</span
                >
              </span>
            </div>
            <div class="item-actions">
              <select
                v-model="request.status"
                @change="updateDataRequestStatus(request)"
                class="status-select"
              >
                <option value="PENDING">대기중</option>
                <option value="REVIEWING">검토중</option>
                <option value="APPROVED">승인됨</option>
                <option value="IN_PROGRESS">진행중</option>
                <option value="COMPLETED">완료</option>
                <option value="REJECTED">거절됨</option>
              </select>
              <button class="action-btn small" @click="editNotes(request)">
                메모
              </button>
            </div>
            <div v-if="request.adminNotes" class="admin-notes">
              <p><strong>관리자 메모:</strong> {{ request.adminNotes }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 게임 등록/수정 모달 -->
    <GameModal
      v-if="showGameModal"
      :game="selectedGame"
      @close="closeGameModal"
      @success="handleGameSuccess"
    />

    <!-- 상품 등록/수정 모달 -->
    <ProductModal
      v-if="showProductModal"
      :product="selectedProduct"
      @close="closeProductModal"
      @success="handleProductSuccess"
    />

    <!-- 기프티콘 등록 모달 -->
    <GiftCardRegisterModal
      v-if="showGiftCardRegisterModal"
      @close="closeGiftCardRegisterModal"
      @success="handleGiftCardRegisterSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import type {
  Game,
  Product,
  GiftCard,
  DataRequest,
  DataRequestStatus,
} from "@/services/info";
import { useGameStore } from "@/store/Games";
import { useProductStore } from "@/store/Products";
import { useGiftCardStore } from "@/store/GiftCards";
import { useDataRequestStore } from "@/store/DataRequests";
import GameModal from "@/common/modals/GameModal.vue";
import ProductModal from "@/common/modals/ProductModal.vue";
import GiftCardRegisterModal from "@/common/modals/GiftCardRegisterModal.vue";

const router = useRouter();
const gameStore = useGameStore();
const productStore = useProductStore();
const giftCardStore = useGiftCardStore();
const dataRequestStore = useDataRequestStore();

// Control Panel 이동 함수
const goToControlPanel = () => {
  router.push("/control-panel");
};

// UI 상태
const isGameSectionExpanded = ref(false);
const isProductSectionExpanded = ref(false);
const isGiftCardSectionExpanded = ref(false);
const isDataRequestSectionExpanded = ref(false);

// 모달 상태
const showGameModal = ref(false);
const showProductModal = ref(false);
const showGiftCardRegisterModal = ref(false);
const selectedGame = ref<Game | null>(null);
const selectedProduct = ref<Product | null>(null);

// 데이터
const games = ref<Game[]>([]);
const products = ref<Product[]>([]);
const allGiftCards = ref<GiftCard[]>([]);
const allDataRequests = ref<DataRequest[]>([]);
const selectedStatus = ref<DataRequestStatus | "">("");

onMounted(() => {
  loadGames();
  loadProducts();
});

// 게임 관련 함수
const loadGames = async () => {
  try {
    const isLocalDev = window.location.hostname === "localhost";
    games.value = await gameStore.getAllGames(isLocalDev); // 로컬 개발환경에서만 로컬 서버 사용
  } catch (error) {
    console.error("게임 목록 로드 실패:", error);
    alert("게임 목록을 불러오는데 실패했습니다.");
  }
};

const editGame = (game: Game) => {
  selectedGame.value = game;
  showGameModal.value = true;
};

const deleteGame = async (gameId: number) => {
  if (
    !confirm(
      "정말로 이 게임을 삭제하시겠습니까?\n\n⚠️ 주의: 해당 게임에 참여한 사용자 데이터가 있는 경우 삭제가 불가능할 수 있습니다."
    )
  )
    return;

  try {
    const isLocalDev = window.location.hostname === "localhost";
    await gameStore.deleteGame(gameId, isLocalDev);
    alert("게임이 삭제되었습니다.");
    loadGames();
  } catch (error: any) {
    console.error("게임 삭제 실패:", error);

    // 외래키 제약 조건 오류인 경우 더 자세한 메시지 표시
    if (
      error?.response?.data?.body?.message?.includes("foreign key constraint")
    ) {
      alert(
        "게임 삭제 실패: 해당 게임에 참여한 사용자 데이터가 존재합니다.\n참여 데이터를 먼저 처리한 후 다시 시도해주세요."
      );
    } else {
      alert("게임 삭제에 실패했습니다.");
    }
  }
};

const closeGameModal = () => {
  showGameModal.value = false;
  selectedGame.value = null;
};

const handleGameSuccess = () => {
  closeGameModal();
  loadGames();
};

// 상품 관련 함수
const loadProducts = async () => {
  try {
    const isLocalDev = window.location.hostname === "localhost";
    products.value = await productStore.getProductList(isLocalDev);
  } catch (error) {
    console.error("상품 목록 로드 실패:", error);
    alert("상품 목록을 불러오는데 실패했습니다.");
  }
};

const editProduct = (product: Product) => {
  selectedProduct.value = product;
  showProductModal.value = true;
};

const deleteProduct = async (productId: number) => {
  if (!confirm("정말로 이 상품을 삭제하시겠습니까?")) return;

  try {
    const isLocalDev = window.location.hostname === "localhost";
    await productStore.deleteProduct(productId, isLocalDev);
    alert("상품이 삭제되었습니다.");
    loadProducts();
  } catch (error) {
    console.error("상품 삭제 실패:", error);
    alert("상품 삭제에 실패했습니다.");
  }
};

const createGiftCards = () => {
  showGiftCardRegisterModal.value = true;
};

const closeProductModal = () => {
  showProductModal.value = false;
  selectedProduct.value = null;
};

const handleProductSuccess = () => {
  closeProductModal();
  loadProducts();
};

// 기프티콘 관련 함수
const loadAllGiftCards = async () => {
  try {
    const isLocalDev = window.location.hostname === "localhost";
    allGiftCards.value = await giftCardStore.getAllGiftCards(isLocalDev);
  } catch (error) {
    console.error("기프티콘 목록 로드 실패:", error);
    alert("기프티콘 목록을 불러오는데 실패했습니다.");
  }
};

const updateGiftCardStatus = async (giftCard: GiftCard) => {
  try {
    const isLocalDev = window.location.hostname === "localhost";
    await giftCardStore.updateGiftCardStatus(
      giftCard.id,
      giftCard.status,
      isLocalDev
    );
    alert("기프티콘 상태가 변경되었습니다.");
  } catch (error) {
    console.error("기프티콘 상태 변경 실패:", error);
    alert("기프티콘 상태 변경에 실패했습니다.");
  }
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("ko-KR");
};

const closeGiftCardRegisterModal = () => {
  showGiftCardRegisterModal.value = false;
};

const handleGiftCardRegisterSuccess = () => {
  closeGiftCardRegisterModal();
  loadAllGiftCards();
};

// 데이터 요청 관련 함수
const loadAllDataRequests = async () => {
  try {
    const isLocalDev = window.location.hostname === "localhost";
    allDataRequests.value = await dataRequestStore.getAllDataRequests(
      undefined,
      isLocalDev
    );
  } catch (error) {
    console.error("데이터 요청 목록 로드 실패:", error);
    alert("데이터 요청 목록을 불러오는데 실패했습니다.");
  }
};

const filterByStatus = async () => {
  try {
    const isLocalDev = window.location.hostname === "localhost";
    const status = selectedStatus.value || undefined;
    allDataRequests.value = await dataRequestStore.getAllDataRequests(
      status as DataRequestStatus,
      isLocalDev
    );
  } catch (error) {
    console.error("데이터 요청 필터링 실패:", error);
    alert("데이터 요청 필터링에 실패했습니다.");
  }
};

const updateDataRequestStatus = async (request: DataRequest) => {
  try {
    const isLocalDev = window.location.hostname === "localhost";
    const result = await dataRequestStore.updateDataRequestStatus(
      request.id,
      request.status,
      isLocalDev
    );
    if (result.success) {
      alert(result.message);
      // 목록 재조회
      loadAllDataRequests();
    } else {
      alert(result.message);
    }
  } catch (error) {
    console.error("데이터 요청 상태 변경 실패:", error);
    alert("상태 변경에 실패했습니다.");
  }
};

const editNotes = async (request: DataRequest) => {
  const newNotes = prompt(
    "관리자 메모를 입력하세요:",
    request.adminNotes || ""
  );
  if (newNotes !== null) {
    try {
      const isLocalDev = window.location.hostname === "localhost";
      const result = await dataRequestStore.updateDataRequestNotes(
        request.id,
        newNotes,
        isLocalDev
      );
      if (result.success) {
        alert(result.message);
        // 목록 재조회
        loadAllDataRequests();
      } else {
        alert(result.message);
      }
    } catch (error) {
      console.error("관리자 메모 저장 실패:", error);
      alert("메모 저장에 실패했습니다.");
    }
  }
};
</script>

<style scoped>
.admin-panel {
  padding: 20px 0;
}

.admin-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding: 0 20px;
}

.admin-title {
  font-size: 24px;
  font-weight: 700;
  color: #2e2e2e;
  margin: 0;
}

.control-panel-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
}

.control-panel-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.btn-icon {
  font-size: 16px;
}

.admin-section {
  margin-bottom: 30px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 15px;
  cursor: pointer;
  padding: 10px 0;
}

.arrow {
  font-size: 16px;
  color: #5a5a5a;
  transition: transform 0.2s;
}

.arrow.expanded {
  transform: rotate(90deg);
}

.section-title {
  font-weight: 700;
  font-size: 18px;
  color: #2e2e2e;
  margin: 0;
}

.divider {
  border-top: 1px solid #a0a0a0;
  margin: 10px 0 20px 0;
}

.section-content {
  padding: 0 30px;
}

.action-buttons {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.action-btn {
  padding: 8px 16px;
  border: 1px solid #a0a0a0;
  background: #fff;
  color: #2e2e2e;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.action-btn:hover {
  background: #f5f5f5;
}

.action-btn.primary {
  background: #f5e7da;
  border-color: #d4b896;
}

.action-btn.small {
  padding: 4px 8px;
  font-size: 12px;
}

.action-btn.danger {
  color: #dc3545;
  border-color: #dc3545;
}

.action-btn.danger:hover {
  background: #dc3545;
  color: white;
}

.action-btn.success {
  color: #28a745;
  border-color: #28a745;
}

.action-btn.success:hover {
  background: #28a745;
  color: white;
}

.item-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border: 1px solid #e0e0e0;
  margin-bottom: 10px;
  background: #fafafa;
}

.item-info {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 15px;
}

.item-info h4 {
  margin: 0 0 5px 0;
  color: #2e2e2e;
  font-size: 16px;
}

.item-info p {
  margin: 0 0 5px 0;
  color: #666;
  font-size: 14px;
}

.item-meta {
  font-size: 12px;
  color: #888;
}

.item-thumbnail {
  width: 50px;
  height: 50px;
  object-fit: cover;
  border-radius: 4px;
}

.item-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.status-select {
  padding: 4px 8px;
  border: 1px solid #a0a0a0;
  font-size: 12px;
}

.games-list,
.products-list,
.giftcards-list,
.datarequests-list {
  max-height: 400px;
  overflow-y: auto;
}

.filter-select {
  padding: 8px 16px;
  border: 1px solid #a0a0a0;
  background: #fff;
  color: #2e2e2e;
  font-size: 14px;
  cursor: pointer;
}

.data-request-card {
  flex-direction: column;
  align-items: stretch;
}

.data-request-card .item-info {
  flex-direction: column;
  align-items: stretch;
  gap: 8px;
  margin-bottom: 12px;
}

.request-content {
  background: #f8f9fa;
  padding: 8px 12px;
  border-radius: 4px;
  border-left: 3px solid #17a2b8;
  font-size: 13px;
  line-height: 1.4;
  max-height: 80px;
  overflow-y: auto;
}

.admin-notes {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #e0e0e0;
}

.admin-notes p {
  margin: 0;
  font-size: 13px;
  color: #666;
  background: #e8f4f8;
  padding: 8px 12px;
  border-radius: 4px;
  border-left: 3px solid #28a745;
}
</style>
