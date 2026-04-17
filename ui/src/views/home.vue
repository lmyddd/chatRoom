<template>
  <div class="home">
    <el-container height="100%">
      <el-aside width="100px">
        <Nav :imgUrl="imgUrl"></Nav>
      </el-aside>
      <el-main>
        <router-view></router-view>
      </el-main>
    </el-container>
  </div>
</template>

<script setup>
import { RouterView } from 'vue-router'
import { computed, onMounted, ref } from 'vue';
import Nav from '@/components/Nav.vue';  
import { connectSocketWithToken } from '@/socket';
import { useAuthStore } from '@/stores/Auth';
import { resolveAvatarUrl } from '@/utils/avatar';

const uid = ref('') 
const comingCall = ref(true)
const user = useAuthStore();
const imgUrl = computed(() => resolveAvatarUrl(user.imgUrl))

onMounted(() => {
  const userinfo = user;
  uid.value = userinfo?.id ?? '';

  connectSocketWithToken();
});

</script>

<style scoped>
.home {
  width: 90vw;
  height: 90vh;
  background-color: rgb(39, 42, 55);
  border-radius: 15px;
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
}

.incoming-call {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 100;
  color: white;
  font-size: 24px;
}

.call-actions {
  display: flex;
  gap: 30px;
  margin-top: 30px;
}

.accept-btn,
.reject-btn {
  padding: 12px 30px;
  border-radius: 30px;
  border: none;
  font-size: 18px;
  cursor: pointer;
  transition: transform 0.2s;
}

.accept-btn {
  background: #4CAF50;
  color: white;
}

.reject-btn {
  background: #f44336;
  color: white;
}

.accept-btn:hover,
.reject-btn:hover {
  transform: scale(1.05);
}
</style>
