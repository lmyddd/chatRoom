<template>
  <div id="app">
    <router-view></router-view>
    
    <div class="global-call-layer">
      <VideoCameraPhone
        :targetId="globalTargetId"
        :initialMode="globalCallMode"
        :autoStartSignal="autoStartSignal"
        :hideWhenIdle="true"
        @idle="onCallIdle"
      ></VideoCameraPhone>
    </div>
  </div>
</template>

<script setup lang="ts">
import { RouterView } from 'vue-router';
import { onMounted, onBeforeUnmount, ref } from 'vue';
import { useAuthStore } from '@/stores/Auth'
import { connectSocketWithToken } from '@/socket';
import VideoCameraPhone from '@/components/VideoCameraPhone.vue';
import emitter from '@/utils/mitt';

const authStore = useAuthStore();
const user = localStorage.getItem('user');
if (user) {
  authStore.login()
  connectSocketWithToken()
}

const globalTargetId = ref('')
const globalCallMode = ref<'audio' | 'video'>('video')
const autoStartSignal = ref(0)

const onGlobalOpenCall = (payload: any) => {
  const targetId = String(payload?.targetId || '')
  if (!targetId) return
  globalTargetId.value = targetId
  globalCallMode.value = payload?.mode === 'audio' ? 'audio' : 'video'
  autoStartSignal.value += 1
}

const onCallIdle = () => {
  globalTargetId.value = ''
}

onMounted(() => {
  emitter.on('open-global-call', onGlobalOpenCall)
})

onBeforeUnmount(() => {
  emitter.off('open-global-call', onGlobalOpenCall)
})

</script>

<style scoped>
@import url(./assets/font/iconfont.css);

.iconfont {
  font-family: "iconfont" !important;
  font-style: normal;
  font-size: 25px;
  vertical-align: middle;
  color: rgb(117, 120, 137);
  transition: .3s;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

* {
  padding: 0;
  margin: 0;
}

#app {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(rgb(151, 157, 167), #404656);
  min-width: 1080px;
  margin: 0;
}

.global-call-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 3000;
}

.global-call-layer :deep(.video-call-container) {
  pointer-events: auto;
}

.icon {
  width: 1em;
  height: 1em;
  vertical-align: -0.15em;
  fill: currentColor;
  overflow: hidden;
}
</style>
