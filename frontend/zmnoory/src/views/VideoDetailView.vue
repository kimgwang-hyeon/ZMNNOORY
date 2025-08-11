<template>
  <AppHeader></AppHeader>
  <div v-if="video" class="video-wrapper">
    <div class="main-content">
      <video :src="video.videoUrl"></video>
      <span class="video-title">{{ video.title }}</span>
      <span class="video-desc">{{ video.description }}</span>
      <hr style="width: 800px; height: 1px; margin: 20px 0;">
      <span class="video-title" style="margin: 0 0 15px 0;">댓글</span>
      <div class="comment-plus">
        <img src="@/assets/base_user.png" alt="thumbnail">
        <input type="text" v-model="newComment" placeholder="댓글 작성 ...">
        <button @click="addComment">댓글</button>
      </div>
      <div class="comment-list">
        <CommentCard
          v-for="comment in commentList"
          :comment="comment"
        ></CommentCard>
      </div>
    </div>
    <div class="side-content">
      <RouterLink
        v-for="sidevideo in sideVideos"
        :key="sidevideo.id"
        :to="{ name: 'VideoDetail', params: { id: sidevideo.id } }"
        style="text-decoration: none;"
      >
        <VideoCard :video="sidevideo" />
      </RouterLink>
    </div>
  </div>
  <SiteFooter></SiteFooter>
</template>

<script setup lang="ts">
  import AppHeader from '@/common/components/shared/AppHeader.vue';
  import SiteFooter from '@/common/components/shared/SiteFooter.vue';
  import { type Video } from '@/services/info';
  import { ref, onMounted, computed } from 'vue'
  import { useRoute } from 'vue-router';
  import { useCommentStore } from '@/store/Comments';
  import { useVideoStore } from '@/store/Videos';
  import CommentCard from '@/common/components/shared/CommentCard.vue';
  import VideoCard from '@/common/components/shared/VideoCard.vue';

  const commentStore = useCommentStore()
  const videoStore = useVideoStore()

  const route = useRoute()
  const video = ref<Video | null>(null)
  const sideVideos = ref<Video[] | null>(null)
  const id = ref<number>(0)
  const newComment = ref<string>('')

  onMounted(async () => {
    id.value = Number(route.params.id)

    await commentStore.getCommentList(id.value)
    await videoStore.getVideoDetail(id.value)
    await videoStore.getVideoList()

    video.value = videoStore.video_detail
    sideVideos.value = videoStore.video_list
  })

  const commentList = computed(() => commentStore.comment_list ?? [])

  async function addComment() {
    if (!newComment.value?.trim()) return // 빈 댓글 방지

    commentStore.createComment(id.value, newComment.value)
    newComment.value = '' // 입력창 초기화
  }
</script>

<style scoped>
  .video-wrapper {
    display: flex;
    gap: 60px;
    padding: 40px 0;     /* 좌우 패딩 */
    max-width: 1280px;      /* 전체 컨텐츠 최대 폭 */
    margin: 0 auto;         /* 화면 가운데 */
    box-sizing: border-box;
  }

  .main-content {
    flex: 0 0 800px;
    display: flex;
    flex-direction: column;
  }

  .main-content video {
    width: 800px;
    height: 430px;
  }

  .video-title {
    color: #2E2E2E;
    font-family: Inter;
    font-size: 25px;
    font-style: normal;
    font-weight: 700;
    line-height: normal;
    margin-top: 22px;
  }

  .video-desc {
    color: #2E2E2E;
    font-family: Inter;
    font-size: 15px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
    margin-top: 4px;
  }

  .comment-list {
    display: flex;
    flex-direction: column;
    gap: 25px;
  }

  .comment-plus {
    display: flex;
    flex-direction: row;
    align-items: center;
    margin-bottom: 32px;
    gap: 13px;
  }

  .comment-plus img {
    width: 40px;
    height: 40px;
  }
  
  .comment-plus input {
    width: 642px;
    height: 27px;
    border: none;
    border-bottom: 1px solid #D9D9D9;
    outline: none;
    font-size: 20px;
    font-family: 'Inter', sans-serif;
    font-weight: 400;
    line-height: normal;
  }

  .comment-plus input::placeholder {
    color: #D9D9D9;
    font-family: 'Inter', sans-serif;
    font-size: 20px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
  }

  .comment-plus button {
    width: 70px;
    height: 27px;
    background-color: #F5E7DA;
    border: none;
    border-radius: 15px;
    color: #2E2E2E;
    font-family: Inter;
    font-size: 15px;
    font-style: normal;
    font-weight: 400;
    line-height: normal;
  }

  .side-content {
    flex: 0 0 392px;        /* 카드 폭에 맞춰 고정 */
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
</style>