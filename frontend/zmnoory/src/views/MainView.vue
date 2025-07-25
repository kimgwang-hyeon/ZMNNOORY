<!-- [FILEPATH] src/views/MainView.vue -->
<template>
  <SearchView
    :filters="['난이도', '가격']"
    :first_options="['쉬움', '중간', '어려움']"
    :second_options="['강아지', '고양이', '테스트']"
    :isRange="false"
    ></SearchView>
</template>

<script setup>
  import BaseButton from '@/common/components/BaseButton.vue'
  import BaseInput from '@/common/components/BaseInput.vue'
  import CheckInput from '@/common/components/CheckInput.vue'
  import Dropdown from '@/common/components/Dropdown.vue'
  import SearchView from '@/common/components/SearchView.vue'
  import RangeDropDown from '@/common/components/RangeDropdown.vue'

  const test = function () {
    console.log('된다')
  }

  const diff = ['쉬움', '중간', '어려움', '매우 어려움']
</script>

<style scoped>

</style>