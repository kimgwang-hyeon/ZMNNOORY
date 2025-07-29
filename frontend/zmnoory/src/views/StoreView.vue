<template>
    <MainLayout>
        <div class="store-view">
            <div class="store-view-header">
                <div class="store-view-header-title">
                    <h1 class="store-view-header-title">OOO님,</h1>
                    <span>어서오세요</span>
                </div>
                <div class="store-view-header-point">
                    <h1>10000</h1>
                    <img src="@/assets/money.svg" alt="m oney" />
                </div>
            </div>
        </div>
    <hr style="border: none; border-top: 1px solid #a0a0a0; margin: 18px 0;" />
    <div class="store-view-content">
        <div class="store-view-content-search">
            <SearchView :filters="['난이도', '데이터']" :first_options="['쉬움', '보통', '어려움']" :second_options="['영상', '문제']" :isRange="false" />
        </div>

        <div class="store-view-content-header">
            <ProductCard v-for="product in productList" :product="product" />
        </div>
    </div>
    </MainLayout>
</template>
<script setup lang="ts">
    import MainLayout from '@/layouts/MainLayout.vue'
    import money from '@/assets/money.svg'
    import SearchView from '@/common/components/shared/SearchView.vue'
    import ProductCard from '@/common/components/shared/ProductCard.vue'
    import { ref } from 'vue'

    // Unsplash의 음식 랜덤 이미지를 사용하여 썸네일을 변경
    const foodImages = [
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=400&q=80", // 치킨
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 피자
        "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=400&q=80", // 커피
        "https://images.unsplash.com/photo-1502741338009-cac2772e18bc?auto=format&fit=crop&w=400&q=80", // 샌드위치
        "https://images.unsplash.com/photo-1464306076886-debca5e8a6b0?auto=format&fit=crop&w=400&q=80", // 팝콘
        "https://images.unsplash.com/photo-1505250469679-203ad9ced0cb?auto=format&fit=crop&w=400&q=80", // 케이크
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 햄버거
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=400&q=80", // 아이스크림
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=400&q=80", // 도넛
        "https://images.unsplash.com/photo-1464306076886-debca5e8a6b0?auto=format&fit=crop&w=400&q=80", // 초콜릿
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=400&q=80", // 떡볶이
        "https://images.unsplash.com/photo-1502741338009-cac2772e18bc?auto=format&fit=crop&w=400&q=80", // 샌드위치
        "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=400&q=80", // 스무디
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 콜라
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 사이다
        "https://images.unsplash.com/photo-1502741338009-cac2772e18bc?auto=format&fit=crop&w=400&q=80", // 과자
        "https://images.unsplash.com/photo-1502741338009-cac2772e18bc?auto=format&fit=crop&w=400&q=80", // 도시락
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 치킨버거
        "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=400&q=80", // 핫도그
        "https://images.unsplash.com/photo-1464306076886-debca5e8a6b0?auto=format&fit=crop&w=400&q=80", // 마카롱
        "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=400&q=80", // 딸기라떼
        "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=400&q=80", // 카페라떼
        "https://images.unsplash.com/photo-1505250469679-203ad9ced0cb?auto=format&fit=crop&w=400&q=80", // 치즈볼
        "https://images.unsplash.com/photo-1502741338009-cac2772e18bc?auto=format&fit=crop&w=400&q=80", // 감자튀김
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 초코우유
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 딸기우유
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 바나나우유
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 치킨텐더
        "https://images.unsplash.com/photo-1505250469679-203ad9ced0cb?auto=format&fit=crop&w=400&q=80", // 에그타르트
        "https://images.unsplash.com/photo-1505250469679-203ad9ced0cb?auto=format&fit=crop&w=400&q=80", // 쿠키세트
        "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=400&q=80", // 아이스티
        "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=400&q=80", // 핫초코
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 치즈피자
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 불고기버거
        "https://images.unsplash.com/photo-1505250469679-203ad9ced0cb?auto=format&fit=crop&w=400&q=80", // 콘치즈
        "https://images.unsplash.com/photo-1464306076886-debca5e8a6b0?auto=format&fit=crop&w=400&q=80", // 팝콘
        "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=400&q=80", // 아메리카노
        "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=400&q=80", // 카푸치노
        "https://images.unsplash.com/photo-1519864600265-abb23847ef2c?auto=format&fit=crop&w=400&q=80", // 치킨너겟
        "https://images.unsplash.com/photo-1505250469679-203ad9ced0cb?auto=format&fit=crop&w=400&q=80", // 딸기케이크
    ];

    function getFoodImage(idx: number) {
        // 음식 이미지 배열에서 순환하여 이미지를 가져옴
        return foodImages[idx % foodImages.length];
    }

    const productList = ref([
        {
            id: 1,
            title: '치킨 상품권',
            category: '음식',
            price: 10000,
            thumbnail: getFoodImage(0)
        },
        {
            id: 2,
            title: '피자 상품권',
            category: '음식',
            price: 12000,
            thumbnail: getFoodImage(1)
        },
        {
            id: 3,
            title: '카페 아메리카노',
            category: '음료',
            price: 4000,
            thumbnail: getFoodImage(2)
        },
        {
            id: 4,
            title: '편의점 상품권',
            category: '기타',
            price: 5000,
            thumbnail: getFoodImage(3)
        },
        {
            id: 5,
            title: '영화 관람권',
            category: '문화',
            price: 9000,
            thumbnail: getFoodImage(4)
        },
        {
            id: 6,
            title: '치즈케이크',
            category: '디저트',
            price: 6500,
            thumbnail: getFoodImage(5)
        },
        {
            id: 7,
            title: '햄버거 세트',
            category: '음식',
            price: 8000,
            thumbnail: getFoodImage(6)
        },
        {
            id: 8,
            title: '아이스크림',
            category: '디저트',
            price: 3000,
            thumbnail: getFoodImage(7)
        },
        {
            id: 9,
            title: '도넛 세트',
            category: '디저트',
            price: 5500,
            thumbnail: getFoodImage(8)
        },
        {
            id: 10,
            title: '초콜릿',
            category: '디저트',
            price: 2500,
            thumbnail: getFoodImage(9)
        },
        {
            id: 11,
            title: '떡볶이',
            category: '음식',
            price: 6000,
            thumbnail: getFoodImage(10)
        },
        {
            id: 12,
            title: '샌드위치',
            category: '음식',
            price: 5500,
            thumbnail: getFoodImage(11)
        },
        {
            id: 13,
            title: '스무디',
            category: '음료',
            price: 5000,
            thumbnail: getFoodImage(12)
        },
        {
            id: 14,
            title: '콜라',
            category: '음료',
            price: 2000,
            thumbnail: getFoodImage(13)
        },
        {
            id: 15,
            title: '사이다',
            category: '음료',
            price: 2000,
            thumbnail: getFoodImage(14)
        },
        {
            id: 16,
            title: '과자 세트',
            category: '기타',
            price: 3500,
            thumbnail: getFoodImage(15)
        },
        {
            id: 17,
            title: '편의점 도시락',
            category: '음식',
            price: 5000,
            thumbnail: getFoodImage(16)
        },
        {
            id: 18,
            title: '치킨버거',
            category: '음식',
            price: 7000,
            thumbnail: getFoodImage(17)
        },
        {
            id: 19,
            title: '핫도그',
            category: '음식',
            price: 3500,
            thumbnail: getFoodImage(18)
        },
        {
            id: 20,
            title: '마카롱',
            category: '디저트',
            price: 4000,
            thumbnail: getFoodImage(19)
        },
        {
            id: 21,
            title: '딸기라떼',
            category: '음료',
            price: 4500,
            thumbnail: getFoodImage(20)
        },
        {
            id: 22,
            title: '카페라떼',
            category: '음료',
            price: 4500,
            thumbnail: getFoodImage(21)
        },
        {
            id: 23,
            title: '치즈볼',
            category: '디저트',
            price: 3500,
            thumbnail: getFoodImage(22)
        },
        {
            id: 24,
            title: '감자튀김',
            category: '음식',
            price: 3000,
            thumbnail: getFoodImage(23)
        },
        {
            id: 25,
            title: '초코우유',
            category: '음료',
            price: 2000,
            thumbnail: getFoodImage(24)
        },
        {
            id: 26,
            title: '딸기우유',
            category: '음료',
            price: 2000,
            thumbnail: getFoodImage(25)
        },
        {
            id: 27,
            title: '바나나우유',
            category: '음료',
            price: 2000,
            thumbnail: getFoodImage(26)
        },
        {
            id: 28,
            title: '치킨텐더',
            category: '음식',
            price: 6000,
            thumbnail: getFoodImage(27)
        },
        {
            id: 29,
            title: '에그타르트',
            category: '디저트',
            price: 3500,
            thumbnail: getFoodImage(28)
        },
        {
            id: 30,
            title: '쿠키세트',
            category: '디저트',
            price: 4000,
            thumbnail: getFoodImage(29)
        },
        {
            id: 31,
            title: '아이스티',
            category: '음료',
            price: 3000,
            thumbnail: getFoodImage(30)
        },
        {
            id: 32,
            title: '핫초코',
            category: '음료',
            price: 3500,
            thumbnail: getFoodImage(31)
        },
        {
            id: 33,
            title: '치즈피자',
            category: '음식',
            price: 11000,
            thumbnail: getFoodImage(32)
        },
        {
            id: 34,
            title: '불고기버거',
            category: '음식',
            price: 7500,
            thumbnail: getFoodImage(33)
        },
        {
            id: 35,
            title: '콘치즈',
            category: '음식',
            price: 5000,
            thumbnail: getFoodImage(34)
        },
        {
            id: 36,
            title: '팝콘',
            category: '디저트',
            price: 3000,
            thumbnail: getFoodImage(35)
        },
        {
            id: 37,
            title: '아메리카노',
            category: '음료',
            price: 3500,
            thumbnail: getFoodImage(36)
        },
        {
            id: 38,
            title: '카푸치노',
            category: '음료',
            price: 4000,
            thumbnail: getFoodImage(37)
        },
        {
            id: 39,
            title: '치킨너겟',
            category: '음식',
            price: 5000,
            thumbnail: getFoodImage(38)
        },
        {
            id: 40,
            title: '딸기케이크',
            category: '디저트',
            price: 7000,
            thumbnail: getFoodImage(39)
        }
    ])
</script>
<style scoped>
.store-view-header {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
}
.store-view-header-title {
    /* font-size: 24px; */
    display: flex;
    flex-direction: row;
    align-items: baseline;
    font-weight: bold;
}
.store-view-header-point {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 10px;
}
.store-view-content {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    width: 100%;
}
.store-view-content-header {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    /* gap: 40px; */
    row-gap: 40px;
    column-gap: 42px;
    width: 100%;
}
.store-view-content-search {
    margin-bottom: 66px;
}
</style>