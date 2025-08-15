<!-- [FILEPATH] src/views/VideoListView.vue -->
<template>
    <div class="page-wrapper">
        <div class="page-content">
            <div class="main-content-wrapper">
                <AppHeader />
            </div>
            <div class="videos-page">
        <main class="container">
            <SimpleSearch style="margin-bottom: 58px;" @search="onSearch"></SimpleSearch>
            
            <section class="grid">
                <RouterLink
                    v-for="video in filteredVideos"
                    :key="video.id"
                    :to="{ name: 'VideoDetail', params: { id: video.id } }"
                    style="text-decoration: none;"
                >
                    <VideoCard :video="video" />
                </RouterLink>
            </section>


            <!-- 비디오 목록이 끝났을 때 표시할 섹션 -->
            <section v-if="filteredVideos.length > 0" class="coming-soon-section">
                <div class="coming-soon-content">
                    <div class="coming-soon-image">
                        <img src="@/assets/SendingHeart.png" alt="Coming Soon" />
                    </div>
                    <div class="coming-soon-text">
                        <h3>영상을 계속해서 추가중입니다.</h3>
                        <p>다음영상을 기대해주세요!</p>
                    </div>
                </div>
            </section>
            </main>
            </div>
        </div>
        <SiteFooter></SiteFooter>
    </div>
</template>

<script setup lang="ts">
    import AppHeader from '@common/components/shared/AppHeader.vue'
    import SiteFooter from '@/common/components/shared/SiteFooter.vue'
    import VideoCard from '@/common/components/shared/VideoCard.vue'
    import { ref, computed, onMounted } from 'vue'
    import { RouterLink } from 'vue-router'
    import { useVideoStore } from '@/store/Videos'
    import type { Video } from '@/services/info'
    import SimpleSearch from '@/common/components/shared/SimpleSearch.vue'

    const videoStore = useVideoStore()
    const videos = ref<Video[]>([])          // null 대신 빈 배열로 시작
    const keyword = ref('')                  // 검색어 상태

    onMounted(async () => {
    await videoStore.getVideoList()
    videos.value = videoStore.video_list ?? []
    })

    function onSearch(payload: { keyword: string }) {
    keyword.value = payload.keyword ?? ''
    }

    // 핵심: 키워드로 필터링
    const filteredVideos = computed<Video[]>(() => {
    const q = keyword.value.trim().toLowerCase()
    if (!q) return videos.value

    return videos.value.filter(v => {
        const title = (v.title ?? '').toLowerCase()
        const desc = (v.description ?? '').toLowerCase()
        const nick = (v.memberNickname ?? '').toLowerCase()
        return title.includes(q) || desc.includes(q) || nick.includes(q)
    })
    })
</script>

<style scoped>
.main-content-wrapper {
    max-width: 1440px;
    margin: 0 auto;
    width: 100%;
    padding: 0 20px;
    box-sizing: border-box;
}
    .videos-page {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
    }

    .container {
        width: 100%;
        max-width: 1440px;
        margin: 0 auto;
        padding: 30px 20px 80px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        align-items: center;
    }

    .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 36px 32px;
        justify-items: center;
        margin-bottom: 60px;
        align-self: stretch;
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
        opacity: 0.5; /* 50% 옅게 표시 */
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
</style>