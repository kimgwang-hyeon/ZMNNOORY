<!-- [FILEPATH] src/views/StoreView.vue -->
<template>
	<AppHeader />
	<div class="store-page">
		<main class="container">
			<div v-if="user" class="store-header">
				<div class="store-header-title">
					<h1>{{ user.nickname }}님,</h1>
					<span>어서오세요</span>
				</div>
				<div class="store-header-point">
					<h1>{{ user.point }}</h1>
					<img src="@/assets/money.svg" alt="money" />
				</div>
			</div>

			<hr v-if="user" style="border: none; border-top: 1px solid #a0a0a0; margin: 18px 0;" />

			<div class="search-wrapper">
				<SearchView
					:filters="['카테고리', '가격']"
					:first_options="['음식', '음료', '문화', '디저트', '기타']"
					:second_options="['최소 가격', '최대 가격']"
					:is-range="true"
					@search="loadProducts"
				></SearchView>
			</div>

			<section class="grid">
				<ProductCard v-for="product in filteredProducts" :key="product.id" :product="product" />
			</section>

			<button v-if="isAdmin" class="product-create" @click="showModal = true">상품 추가하기</button>
			<div v-if="showModal" class="modal-overlay" @click.self="showModal = false">
				<ProductModal @close="showModal = false" @refresh="handleProductAdded" />
			</div>

			<!-- 상품 목록이 끝났을 때 표시할 섹션 -->
			<section class="coming-soon-section">
				<div class="coming-soon-content">
					<div class="coming-soon-image">
						<img src="@/assets/SendingHeart.png" alt="Coming Soon" />
					</div>
					<div class="coming-soon-text">
						<h3>상품을 계속해서 추가중입니다.</h3>
						<p>다음상품을 기대해주세요!</p>
					</div>
				</div>
			</section>
		</main>
	</div>
	<SiteFooter></SiteFooter>
</template>

<script setup lang="ts">
	import AppHeader from '@common/components/shared/AppHeader.vue'
	import ProductCard from '@/common/components/shared/ProductCard.vue'
	import { ref, computed, onMounted } from 'vue'
	import type { MyMember } from '@/services/info'
	import SearchView from '@/common/components/shared/SearchView.vue'
	import ProductModal from '@/common/modals/ProductModal.vue'
	import { useAccountStore } from '@/store/Accounts'
	import { useProductStore } from '@/store/Products'
	import SiteFooter from '@/common/components/shared/SiteFooter.vue'

	const showModal = ref<boolean>(false)
  const isAdmin = ref<boolean>(false)

	const accountStore = useAccountStore()
	const productStore = useProductStore()

	const user = ref<MyMember | null>(null)
	const products = computed(() => productStore.product_list)

	// const products = ref<Product[]>([
	// 	{
	// 		id: 1,
	// 		title: '치킨 상품권',
	// 		category: '음식',
	// 		price: 10000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=1',
	// 	},
	// 	{
	// 		id: 2,
	// 		title: '피자 상품권',
	// 		category: '음식',
	// 		price: 12000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=2',
	// 	},
	// 	{
	// 		id: 3,
	// 		title: '카페 아메리카노',
	// 		category: '음료',
	// 		price: 4000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=3',
	// 	},
	// 	{
	// 		id: 4,
	// 		title: '편의점 상품권',
	// 		category: '기타',
	// 		price: 5000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=4',
	// 	},
	// 	{
	// 		id: 5,
	// 		title: '영화 관람권',
	// 		category: '문화',
	// 		price: 9000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=5',
	// 	},
	// 	{
	// 		id: 6,
	// 		title: '치즈케이크',
	// 		category: '디저트',
	// 		price: 6500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=6',
	// 	},
	// 	{
	// 		id: 7,
	// 		title: '햄버거 세트',
	// 		category: '음식',
	// 		price: 8000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=7',
	// 	},
	// 	{
	// 		id: 8,
	// 		title: '아이스크림',
	// 		category: '디저트',
	// 		price: 3000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=8',
	// 	},
	// 	{
	// 		id: 9,
	// 		title: '도넛 세트',
	// 		category: '디저트',
	// 		price: 5500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=9',
	// 	},
	// 	{
	// 		id: 10,
	// 		title: '초콜릿',
	// 		category: '디저트',
	// 		price: 2500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=10',
	// 	},
	// 	{
	// 		id: 11,
	// 		title: '떡볶이',
	// 		category: '음식',
	// 		price: 6000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=11',
	// 	},
	// 	{
	// 		id: 12,
	// 		title: '샌드위치',
	// 		category: '음식',
	// 		price: 5500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=12',
	// 	},
	// 	{
	// 		id: 13,
	// 		title: '스무디',
	// 		category: '음료',
	// 		price: 5000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=13',
	// 	},
	// 	{
	// 		id: 14,
	// 		title: '콜라',
	// 		category: '음료',
	// 		price: 2000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=14',
	// 	},
	// 	{
	// 		id: 15,
	// 		title: '사이다',
	// 		category: '음료',
	// 		price: 2000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=15',
	// 	},
	// 	{
	// 		id: 16,
	// 		title: '과자 세트',
	// 		category: '기타',
	// 		price: 3500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=16',
	// 	},
	// 	{
	// 		id: 17,
	// 		title: '편의점 도시락',
	// 		category: '음식',
	// 		price: 5000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=17',
	// 	},
	// 	{
	// 		id: 18,
	// 		title: '치킨버거',
	// 		category: '음식',
	// 		price: 7000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=18',
	// 	},
	// 	{
	// 		id: 19,
	// 		title: '핫도그',
	// 		category: '음식',
	// 		price: 3500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=19',
	// 	},
	// 	{
	// 		id: 20,
	// 		title: '마카롱',
	// 		category: '디저트',
	// 		price: 4000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=20',
	// 	},
	// 	{
	// 		id: 21,
	// 		title: '딸기라떼',
	// 		category: '음료',
	// 		price: 4500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=21',
	// 	},
	// 	{
	// 		id: 22,
	// 		title: '카페라떼',
	// 		category: '음료',
	// 		price: 4500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=22',
	// 	},
	// 	{
	// 		id: 23,
	// 		title: '치즈볼',
	// 		category: '디저트',
	// 		price: 3500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=23',
	// 	},
	// 	{
	// 		id: 24,
	// 		title: '감자튀김',
	// 		category: '음식',
	// 		price: 3000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=24',
	// 	},
	// 	{
	// 		id: 25,
	// 		title: '초코우유',
	// 		category: '음료',
	// 		price: 2000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=25',
	// 	},
	// 	{
	// 		id: 26,
	// 		title: '딸기우유',
	// 		category: '음료',
	// 		price: 2000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=26',
	// 	},
	// 	{
	// 		id: 27,
	// 		title: '바나나우유',
	// 		category: '음료',
	// 		price: 2000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=27',
	// 	},
	// 	{
	// 		id: 28,
	// 		title: '치킨텐더',
	// 		category: '음식',
	// 		price: 6000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=28',
	// 	},
	// 	{
	// 		id: 29,
	// 		title: '에그타르트',
	// 		category: '디저트',
	// 		price: 3500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=29',
	// 	},
	// 	{
	// 		id: 30,
	// 		title: '쿠키세트',
	// 		category: '디저트',
	// 		price: 4000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=30',
	// 	},
	// 	{
	// 		id: 31,
	// 		title: '아이스티',
	// 		category: '음료',
	// 		price: 3000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=31',
	// 	},
	// 	{
	// 		id: 32,
	// 		title: '핫초코',
	// 		category: '음료',
	// 		price: 3500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=32',
	// 	},
	// 	{
	// 		id: 33,
	// 		title: '치즈피자',
	// 		category: '음식',
	// 		price: 11000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=33',
	// 	},
	// 	{
	// 		id: 34,
	// 		title: '불고기버거',
	// 		category: '음식',
	// 		price: 7500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=34',
	// 	},
	// 	{
	// 		id: 35,
	// 		title: '콘치즈',
	// 		category: '음식',
	// 		price: 5000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=35',
	// 	},
	// 	{
	// 		id: 36,
	// 		title: '팝콘',
	// 		category: '디저트',
	// 		price: 3000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=36',
	// 	},
	// 	{
	// 		id: 37,
	// 		title: '아메리카노',
	// 		category: '음료',
	// 		price: 3500,
	// 		thumbnail: 'https://picsum.photos/200/300?random=37',
	// 	},
	// 	{
	// 		id: 38,
	// 		title: '카푸치노',
	// 		category: '음료',
	// 		price: 4000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=38',
	// 	},
	// 	{
	// 		id: 39,
	// 		title: '치킨너겟',
	// 		category: '음식',
	// 		price: 5000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=39',
	// 	},
	// 	{
	// 		id: 40,
	// 		title: '딸기케이크',
	// 		category: '디저트',
	// 		price: 7000,
	// 		thumbnail: 'https://picsum.photos/200/300?random=40',
	// 	}
	// ])

	const filters = ref({
		keyword: '',
		category: null as string | null,
		minPrice: 0,
		maxPrice: 10000,
	})

	async function loadProducts(payload: {
		keyword: string
		first: string
		second: string
		min: number
		max: number
	}) {
		filters.value.keyword = payload.keyword
		filters.value.category = payload.first || null
		filters.value.minPrice = payload.min
		filters.value.maxPrice = payload.max
	}


	const filteredProducts = computed(() => {
		if (!products.value) return []

		const keyword = filters.value.keyword.toLowerCase()
		const category = filters.value.category
		const min = filters.value.minPrice
		const max = filters.value.maxPrice

		return products.value.filter(p => {
			const matchKeyword =
				!keyword ||
				p.title.toLowerCase().includes(keyword) ||
				p.category.toLowerCase().includes(keyword)

			const matchCategory = !category || p.category === category
			const matchPrice = p.price >= min && p.price <= max

			return matchKeyword && matchCategory && matchPrice
		})
	})
	
	const handleProductAdded = async () => {
		await productStore.getProductList()
		showModal.value = false
	}

	onMounted(async() => {
		await accountStore.getMyDetail()
		await productStore.getProductList()

		user.value = accountStore.member_me

		if (accountStore.member_me?.role === 'ADMIN') {
      isAdmin.value = true
    }

		loadProducts
	})
</script>

<style scoped>
	.store-page {
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.container {
		width: 100%;
		max-width: 1280px;
		margin: 0 auto;
		padding: 30px 40px 80px;
		box-sizing: border-box;
	}

	.store-header {
		display: flex;
		flex-direction: row;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 20px;
	}

	.store-header-title {
		display: flex;
		flex-direction: row;
		align-items: baseline;
		font-weight: bold;
	}

	.store-header-point {
		display: flex;
		flex-direction: row;
		align-items: center;
		gap: 10px;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 36px 32px;
		justify-items: center;
		margin-bottom: 60px;
	}

	/* 반응형 브레이크포인트 */
	@media (max-width: 1200px) {
		.grid {
			grid-template-columns: repeat(3, 1fr);
			gap: 24px 20px;
		}
	}

	@media (max-width: 900px) {
		.grid {
			grid-template-columns: repeat(2, 1fr);
			gap: 20px 16px;
		}

		.container {
			padding: 20px 20px 60px;
		}
	}

	@media (max-width: 600px) {
		.grid {
			grid-template-columns: 1fr;
			gap: 16px;
		}

		.container {
			padding: 16px 16px 40px;
		}

		.store-header {
			flex-direction: column;
			gap: 16px;
			align-items: flex-start;
		}

		.coming-soon-image img {
			width: 180px;
			height: 180px;
		}

		.coming-soon-text h3 {
			font-size: 16px;
		}

		.coming-soon-text p {
			font-size: 12px;
		}
	}

	/* Coming Soon 섹션 스타일 */
	.coming-soon-section {
		display: flex;
		justify-content: center;
		align-items: center;
		padding: 40px 0;
		opacity: 0.5;
		/* 50% 옅게 표시 */
	}

	.coming-soon-content {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: 20px;
	}

	.coming-soon-image img {
		width: 240px;
		height: 240px;
		object-fit: contain;
	}

	.coming-soon-text h3 {
		font-size: 18px;
		font-weight: 600;
		color: #666;
		margin: 0;
	}

	.coming-soon-text p {
		font-size: 14px;
		color: #999;
		margin: 8px 0 0 0;
	}

	.search-wrapper {
		width: fit-content;
		margin: 60px auto;
	}

	.product-create {
    color: #2e2e2e;
    text-align: center;
    font-family: Inter;
    font-size: 15px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    border: 1px solid #2e2e2e;
    background-color: #FBF5F0;
    width: 130px;
    height: 40px;
    border-radius: 20px;
    margin: 30px 0 0 1150px;
    cursor: pointer;
  }

  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.5); /* 어두운 배경 */
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000; /* 충분히 위에 표시 */
  }
</style>