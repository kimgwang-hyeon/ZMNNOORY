<!-- [FILEPATH] src/views/VideoListView.vue -->
<template>
    <AppHeader />
    <div class="videos-page">
        <main class="container">
            <GameFilterBar
                v-model:keyword="filters.keyword"
                v-model:difficulty="filters.difficulty"
                v-model:reward="filters.reward"
                @search="loadVideos"
            />
            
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
</template>

<script setup lang="ts">
    import AppHeader from '@common/components/shared/AppHeader.vue'
    import GameFilterBar from '@/modules/games/components/GameFilterBar.vue'
    import VideoCard from '@/common/components/shared/VideoCard.vue'
    import { ref, computed, onMounted } from 'vue'
    // import { dummyVideoList } from '@/services/info'
    import { RouterLink } from 'vue-router'
    import { useVideoStore } from '@/store/Videos'
    import type { Video } from '@/services/info'

    const videoStore = useVideoStore()
    const videos = ref<Video[] | null>(null)
    const filters = ref({
        keyword: '',
        difficulty: null as string | null,
        reward: null as string | null
    })

    async function loadVideos() {
        // 실제 API 호출로 대체 가능
        videos.value = videoStore.video_list
    }

    const filteredVideos = computed(() => {
        if (!videos.value) return []
        return videos.value.filter(v => {
            const k = filters.value.keyword.toLowerCase()
            const matchKeyword =
                !k || v.title.toLowerCase().includes(k) || v.gameTitle.toLowerCase().includes(k)

            // 비디오에는 difficulty와 reward 속성이 없으므로 항상 true 반환
            const matchDiff = true
            const matchReward = true

            return matchKeyword && matchDiff && matchReward
        })
    })

    onMounted(async () => {
        await videoStore.getVideoList()
        loadVideos()
    })
</script>

<style scoped>
.videos-page {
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

.grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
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