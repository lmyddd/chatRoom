import { createRouter, createWebHistory } from 'vue-router'
import ChatHome from '@/views/pages/chatHome/index.vue'
import Setting from '@/views/pages/setting.vue'
import User from '@/views/pages/user.vue'
import Add from '@/views/pages/add.vue'
import Voice from '@/views/pages/voice.vue'
import Home from '@/views/home.vue'
import Login from '@/views/login.vue'
import Register from '@/views/register.vue'
import { useAuthStore } from '@/stores/Auth' 
import { ElMessage } from 'element-plus'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // 聊天室首页
    {
      path: "/Home",
      name: "Home",
      component: Home,
      children: [
        { 
          path: "/", 
          redirect: "/ChatHome" 
        },
        {
          path: "/ChatHome",
          name: "ChatHome",
          component: ChatHome,
        },
        {
          path: "/Setting",
          name: "Setting",
          component: Setting,
        },
        {
          path: "/User",
          name: "User",
          component: User,
        },
        {
          path: "/add",
          name: "Add",
          component: Add,
        },
        {
          path: "/Voice",
          name: "Voice",
          component: Voice,
        },
      ],
    },
    // 登录页
    {
      path: "/Login",
      name: "Login",
      component: Login,
    },
    // 注册页
    {
      path: "/Register",
      name: "Register",
      component: Register,
    },
    {
      path: "/",
      redirect: "/ChatHome", // 默认重定向到聊天首页
    },
  ],
});

// 导航守卫，检查用户是否已登录，如果未认证则重定向到登录页
router.beforeEach((to, from, next) => {
  const authStore = useAuthStore(); 

  if (
    to.path !== "/login" &&
    to.path !== "/register" &&
    !authStore.isAuthenticated
  ) {
    ElMessage.warning("请先完成登录！");
    next("/login"); // 跳转到登录页
  } else {
    next();
  }
});

export default router
