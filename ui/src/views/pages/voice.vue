<template>
  <el-input v-model="input" style="width: 240px" placeholder="Please input" />
  <el-button type="primary" @click="deepSeek">deepseek</el-button>
</template>

<script setup>
import { callDeepSeek } from '@/api/deepseek';
import { ref } from 'vue'

const input = ref('')

const deepSeek = async () => {
  const res = await callDeepSeek(input.value)
  console.log(res)
}

</script>

<style>

</style>