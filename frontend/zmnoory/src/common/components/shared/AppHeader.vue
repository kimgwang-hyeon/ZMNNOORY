<!-- [FILEPATH] src/common/components/shared/AppHeader.vue -->
<template>
  <div class="header-wrapper">
    <header class="app-header">
      <div class="header-left">
        <!-- 모바일 햄버거 메뉴 버튼 -->
        <button class="mobile-menu-button" @click="showMobileMenu = !showMobileMenu">
          <span class="hamburger-line"></span>
          <span class="hamburger-line"></span>
          <span class="hamburger-line"></span>
        </button>

        <!-- 데스크톱 로고 -->
        <router-link to="/" class="logo-link desktop-logo">
          <img src="@/assets/logo.png" alt="즈믄누리 로고" class="logo" />
        </router-link>

        <!-- 데스크톱 네비게이션 -->
        <nav class="navigation desktop-nav">
          <router-link to="/games" class="nav-item">게임</router-link>
          <router-link to="/videos" class="nav-item">영상</router-link>
          <router-link to="/store" class="nav-item">상점</router-link>
          <router-link to="/data-request" class="nav-item">데이터 요청</router-link>
        </nav>
      </div>
      
      <!-- 모바일 로고를 중앙에 배치 -->
      <div class="header-center">
        <router-link to="/" class="logo-link mobile-logo">
          <img src="@/assets/logo.png" alt="즈믄누리 로고" class="logo" />
        </router-link>
      </div>
      
      <div class="user-menu">
        <button class="search-button" @click="showSearch = !showSearch">
          <img src="@/assets/search-icon.png" alt="검색" />
        </button>

        <router-link v-if="!loggedIn" to="/login" class="login-button">
          로그인
        </router-link>

        <div v-else class="logged-in-menu">
          <button class="login-button" @click="handleLogout">
            로그아웃
          </button>
          <router-link to="/mypage">
            <img :src="userProfileImage" alt="마이페이지" class="profile-picture" />
          </router-link>
        </div>

        <div v-if="showSearch" class="search-dropdown">
          <input
            v-model="searchQuery"
            type="text"
            placeholder="검색어 입력"
            @keyup.enter="onSearch"
          />
          <button @click="onSearch">
            <img src="@/assets/search-icon.png" alt="검색" />
          </button>
        </div>
      </div>
    </header>
    
    <!-- 모바일 메뉴 드롭다운 -->
    <div v-if="showMobileMenu" class="mobile-menu-dropdown">
      <nav class="mobile-navigation">
        <router-link to="/games" class="mobile-nav-item" @click="showMobileMenu = false">게임</router-link>
        <router-link to="/videos" class="mobile-nav-item" @click="showMobileMenu = false">영상</router-link>
        <router-link to="/store" class="mobile-nav-item" @click="showMobileMenu = false">상점</router-link>
        <router-link to="/data-request" class="mobile-nav-item" @click="showMobileMenu = false">데이터 요청</router-link>
      </nav>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAccountStore } from '@/store/Accounts'
import testProfileImage from '@/assets/test_profile.png';


const showSearch = ref(false)
const showMobileMenu = ref(false)
const searchQuery = ref('')
const router = useRouter()

/* ── 로그인 상태 가져오기 ────────────────────────── */
const accountStore = useAccountStore()
const loggedIn     = computed(() => accountStore.isLoggedIn)
const userProfileImage = computed(() => {
  // 스토어의 userInfo를 사용. userInfo 객체 안의 프로필 이미지 속성명 무엇? 나중에 정해지면 주석해제
  // return accountStore.userInfo?.profileImage 

  return testProfileImage;

})


function handleLogout () {
  accountStore.logout()        // 스토어에 정의해 둔 logout()
}


function onSearch() {
  const q = searchQuery.value.trim()
  if (!q) return
  router.push({ path: '/games', query: { q } })
  showSearch.value = false
}
</script>

<style scoped>
.header-wrapper {
  position: relative;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  height: 85px;
  padding: 0 28px 0 10px;
  border-bottom: 1px solid #2E2E2E;
  box-sizing: border-box;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 35px;
}

.header-center {
  display: none;
}

.logo {
  width: 250px;
}

.navigation {
  display: flex;
  gap: 25px;
  margin-top: 27.5px;
}

.nav-item {
  text-decoration: none;
  color: #2E2E2E;
  font-size: 20px;
  font-weight: 600;
}

.user-menu {
  position: relative;
  display: flex;
  align-items: center;
  gap: 20px;
}

.login-button {
  width: 93px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid #2E2E2E;
  border-radius: 19px;
  background-color: transparent;
  font-size: 19px;
  font-weight: 600;
  color: #2E2E2E;
  text-decoration: none;
  cursor: pointer;
  text-align: center;
  font-family: Inter;
  font-style: normal;
  line-height: normal;
}

.search-button {
  border: none;
  background: none;
  cursor: pointer;
}

.search-button img {
  width: 22px;
  height: 22px;
}

/* 모바일 햄버거 메뉴 버튼 */
.mobile-menu-button {
  display: none;
  flex-direction: column;
  justify-content: space-between;
  width: 30px;
  height: 24px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
}

.hamburger-line {
  width: 100%;
  height: 3px;
  background-color: #2E2E2E;
  border-radius: 2px;
  transition: all 0.3s ease;
}

/* 모바일 메뉴 드롭다운 */
.mobile-menu-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  background: #FFF;
  border-bottom: 1px solid #2E2E2E;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  z-index: 10;
}

.mobile-navigation {
  display: flex;
  flex-direction: column;
  padding: 20px;
}

.mobile-nav-item {
  text-decoration: none;
  color: #2E2E2E;
  font-size: 18px;
  font-weight: 600;
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}

.mobile-nav-item:last-child {
  border-bottom: none;
}

/* 검색 드롭다운 */
.search-dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 8px;
  display: flex;
  align-items: center;
  background: #FFF;
  border: 1px solid #CCC;
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
  border-radius: 4px;
  padding: 8px;
  gap: 8px;
  z-index: 10;
}

.search-dropdown input {
  border: 1px solid #CCC;
  padding: 6px 8px;
  border-radius: 4px;
  width: 180px;
}

.search-dropdown button {
  background: none;
  border: none;
  cursor: pointer;
}

.search-dropdown button img {
  width: 18px;
  height: 18px;
}

/* 반응형 스타일 */
@media (max-width: 768px) {
  .app-header {
    padding: 0 20px;
    height: 70px;
  }
  
  .header-left {
    gap: 20px;
  }
  
  .desktop-logo {
    display: none;
  }
  
  .header-center {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
  }
  
  .logo {
    width: 180px;
  }
  
  .desktop-nav {
    display: none;
  }
  
  .mobile-menu-button {
    display: flex;
  }
  
  .user-menu {
    gap: 15px;
  }
  
  .login-button {
    width: 80px;
    height: 32px;
    font-size: 16px;
  }
  
  .search-button img {
    width: 20px;
    height: 20px;
  }
}

@media (max-width: 480px) {
  .app-header {
    padding: 0 16px;
    height: 60px;
  }
  
  .header-left {
    gap: 15px;
  }
  
  .logo {
    width: 150px;
  }
  
  .user-menu {
    gap: 12px;
  }
  
  .login-button {
    width: 70px;
    height: 28px;
    font-size: 14px;
  }
  
  .search-button img {
    width: 18px;
    height: 18px;
  }
  
  .mobile-menu-dropdown {
    padding: 0;
  }
  
  .mobile-navigation {
    padding: 16px;
  }
  
  .mobile-nav-item {
    font-size: 16px;
    padding: 10px 0;
  }
}


.logged-in-menu {
  display: flex;
  align-items: center;
  gap: 18px; 
}

.profile-picture {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  object-fit: cover;
  display: block;
  cursor: pointer;
}
</style>
