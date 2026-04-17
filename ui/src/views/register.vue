<template>
  <div class="login">
    <div class="loginBox">
      <i class="iconfont icon-wanshengjie-heimao2"></i>
      <h2>register</h2>
      <form action="" onsubmit="return false">
        <div class="item">
          <input type="text" required v-model="userName" @blur="isName">
          <label for="">userName</label>
        </div>
        <div class="item">
          <input type="E-mail" required v-model="email" @blur="isEmail">
          <label for="">E-mail</label>
        </div>
        <div class="item">
          <input type="password" required v-model="passWord" @blur="isPassWord">
          <label for="">passWord</label>
        </div>
        <div class="b-box">
          <button class="btn" @click="isSubmit">submit</button>
          <button class="btn" @click="login">login</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { matchEmail,matchName,register } from '@/api/register';
const router = useRouter()

const login = () => {
  router.push('/login')
}

// 邮箱验证
let email = ref("")
let validEmail = ref(false) 

//验证邮箱是否有效
const availEmail  = () => {
  const reg = /^([a-zA-Z]|[0-9])(\w|\-)+@[a-zA-Z0-9]+\.([a-zA-Z]{2,4})$/;
  if(email.value !== ""){
    if (!reg.test(email.value)) {
      ElMessage.error('请填写有效的邮箱！')
    }else {
      return true
    }
  }
  return false
}

const isEmail = async () => {
  if(availEmail()) {
    const flag = await matchEmail(email.value)
    if (flag) {
      validEmail.value = true
    } else {
      ElMessage.error('该邮箱已注册过账户！')
    }
  }
}

// 用户名验证
let userName = ref("")
let validName = ref(false)

const isName = async() => {
 if(userName.value !== '') {
   const flag = await matchName(userName.value)
   if (flag) {
     validName.value = true
   } else {
     ElMessage.error('该用户名被占用！')
   }
 }
}

//密码验证
let passWord = ref("")
let validPsw = ref(false)

const isPassWord = () => {
  if (passWord.value !== ""){
    if(passWord.value.length < 6 ) {
      ElMessage.error('密码长度要大于6！')
    } else {
      validPsw.value = true
    }
  }
}

// 表单提交前的验证
const isSubmit = () => {
  if (!validName.value) {
    ElMessage.error('用户名为无效用户名！')
  }
  if (!validEmail.value) {
    ElMessage.error('邮箱为无效邮箱！')
  }
  if (!validPsw.value) {
    ElMessage.error('密码为无效密码！')
  }
  if (validName.value && validEmail.value && validPsw.value) {
    if (register(userName.value,email.value,passWord.value)){
      ElMessage.success('注册成功！')
      router.push('/login')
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
  width: 450px;
  height: 450px;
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
  top: 22.3%;
  left: 40%;
}
</style>

