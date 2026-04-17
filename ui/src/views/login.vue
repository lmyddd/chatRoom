<template>
  <div class="login">
    <div class="loginBox">
      <i class="iconfont icon-wanshengjie-heimao2"></i>
      <h2>login</h2>
      <form @submit.prevent="isLogin">
        <div class="item">
          <input type="text" required v-model="data">
          <label for="">userName / email</label>
        </div>
        <div class="item">
          <input type="password" required v-model="passWord">
          <label for="">passWord</label>
        </div>
        <div class="b-box">
          <button type="submit" class="btn">submit</button>
          <button type="button" class="btn" @click="register">register</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router';
import { ref } from 'vue';
import { ElMessage } from 'element-plus';
import { login } from '@/api/login';
import { useAuthStore } from '@/stores/Auth' 
import { connectSocketWithToken, socket } from '@/socket';

const router = useRouter()
const authStore = useAuthStore()

// 跳转到注册页面
const register = () => {
  router.push('/register')
}

const data = ref("")// 用户输入的登录信息
const passWord = ref("")// 用户输入的登录密码

// 登录函数
const isLogin = async() => {
  // 验证输入是否完整，如果登录信息或密码为空，则显示错误消息，否则调用登录函数进行登录
  if(data.value =='' || passWord.value == ''){
    ElMessage.error('请将登录信息填写完整！')
  }else {
    const info = await login(data.value, passWord.value)
    const status = info.status
    // 账号密码填写正确，登录成功，显示成功消息，并将用户信息存储在本地存储中，然后调用认证存储的登录方法，并跳转到主页；
    if (status == 200){
      ElMessage.success('登录成功！')
      localStorage.setItem('user',JSON.stringify(info.back))
      authStore.login()
      if (!socket.connected) {
        connectSocketWithToken()
      }
      router.push('/home')
      //如果账号密码填写错误，显示错误消息
    } else if (status == 400) {
      ElMessage.error('登录密码有误！')
    }
  }
}

</script>

<style scoped lang="scss">
input,
button {
  background: transparent;
  border: 0;
  outline: none;
}

.login {
  height: 100vh;
  width: 100vw;
  background: linear-gradient(rgb(151, 157, 167), #404656);
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 16px;
  color: #03e9f4;
}

.loginBox {
  width: 400px;
  height: 364px;
  background-color: rgb(39, 42, 55);
  margin: 100px auto;
  border-radius: 10px;
  box-shadow: 0 15px 25px 0 rgba(0, 0, 0, .6);
  padding: 40px;
  box-sizing: border-box;
}

h2 {
  text-align: center;
  color: white;
  margin-bottom: 30px;
  font-family: 'Courier New', Courier, monospace;
}

.item {
  height: 45px;
  border-bottom: 1px solid #fff;
  margin-bottom: 40px;
  position: relative;
}

.item input {
  width: 100%;
  height: 100%;
  color: #fff;
  padding-top: 20px;
  box-sizing: border-box;
}

.item input:focus+label,
.item input:valid+label {
  top: 0px;
  font-size: 0px;
}

.item label {
  color: #fff;
  position: absolute;
  left: 0;
  top: 12px;
  transition: all 0.5s linear;
}

.btn {
  padding: 10px 20px;
  margin-top: 30px;
  color: #fff;
  // position: relative;
  overflow: hidden;
  text-transform: uppercase;
  letter-spacing: 2px;
  left: 35%;
}

.btn:hover {
  border-radius: 5px;
  color: #fff;
  background: rgb(29, 144, 245);
  box-shadow: 0 0 5px 0 rgb(29, 144, 245),
    0 0 25px 0 rgb(29, 144, 245),
    0 0 50px 0 rgb(29, 144, 245),
    0 0 100px 0 rgb(29, 144, 245);
  transition: all 1s linear;
}

.b-box {
  display: flex;
  justify-content: space-around;
}

.icon-wanshengjie-heimao2,
.top-text {
  color: #fff;
  font-size: 30px;
  position: absolute;
  top: 26.8%;
  left: 40%;
}
</style>
