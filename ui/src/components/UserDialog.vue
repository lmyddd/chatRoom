<template>
  <div class="dialog" v-if="props.dialogVisible">
    <div class="top">
      <HeadPortrait :imgUrl="props.imgUrl"></HeadPortrait>
      <div class="main_info">
        <div class="first">
          <div class="username">{{ userInfo.name }}</div>
          <img src="../assets/img/man.png" alt="" v-if="userInfo.sex === 'man'">
          <img src="../assets/img/women.png" alt="" v-else>
        </div>
        <div class="email">{{ userInfo.email }}</div>
      </div>
    </div>
    <div class="form">
      <ul>
        <li>生日： <span>{{ formattedBirthday || '无' }}</span></li>
        <li>电话： <span>{{ userInfo.phone?.trim?.() ? userInfo.phone : '无' }}</span></li>
        <li>签名： <p class="signature-text" :title="userInfo.explain || '无'">{{ userInfo.explain }}</p>
        </li>
        <li>状态： <span>在线</span></li>
      </ul>
    </div>
    <div class="btn">
      <el-button @click="editInfo">编辑资料</el-button>
      <el-button type="primary" @click="logout">登出</el-button>
    </div>
  </div>
</template>

<script setup>
import HeadPortrait from './HeadPortrait.vue';
import { userDetail } from '@/api/user';
import { useAuthStore } from '@/stores/Auth'
import { socket } from '@/socket';
import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { formatBirthday } from '@/utils/date';

const props = defineProps({ imgUrl: String, dialogVisible: Boolean })

const emit = defineEmits(['edit_info', 'update:dialogVisible'])
const router = useRouter()

const editInfo = () => {
  emit('edit_info')
  emit('update:dialogVisible', !props.dialogVisible)
}

const user = useAuthStore()
const userInfo = ref({
  name: '',
  explain: '',
  email: '',
  phone: '',
  birthday: '',
  sex: ''
})

const getUserInfo = async () => {
  userInfo.value = await userDetail(user.id)
}

const logout = async () => {
  user.logout()
  if (socket.connected) {
    socket.disconnect()
  }
  emit('update:dialogVisible', false)
  ElMessage.success('已退出登录')
  await router.replace('/login')
}

const formattedBirthday = computed(() => formatBirthday(userInfo.value.birthday))

onMounted(() => {
  getUserInfo()
})

watch(
  () => props.dialogVisible,
  (visible) => {
    if (visible) {
      getUserInfo()
    }
  }
)


</script>

<style scoped>
.dialog {
  position: absolute;
  top: 415px;
  left: 95px;
  height: 350px;
  width: 300px;
  background-color: #404656;
  border-radius: 10px;
  z-index: 99;
  color: #c4c4c4;
  box-shadow: rgba(149, 157, 165, 0.2) 0px 8px 16px;
}

.top {
  width: 300px;
  height: 90px;
  padding: 25px 20px;
  display: flex;
  justify-content: flex-start;
}

.main_info {
  float: right;
  margin: 4px 0 0 28px;
}

.main_info img {
  height: 12px;
  width: 12px;
  margin: 6px 0 0 5px;
}

.first {
  color: #fff;
  font-size: 18px;
  display: flex;
  justify-content: start;
}

.email {
  font-size: 14px;
}

.form {
  width: 300px;
  height: 180px;
  padding: 15px 0 0 30px;
}

.form li {
  margin: 12px 0;
  font-size: 14px;
}

.form li p {
  display: inline-block;
  max-width: 200px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: #fff;
}

.form li .signature-text {
  vertical-align: bottom;
}

.form li span {
  color: #fff;
}

.btn {
  padding: 12px 0 0 30px;
}

.btn button {
  margin-right: 5px;
  width: 113px;
  font-size: 12px;
}
</style>