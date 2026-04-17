<template>
  <div class="nav">
    <div class="nav-menu-wrapper">
      <ul class="menu-list">
        <li @click="changeCurrent(1)" :class="{ activeNav: current == 1 }">
          <div class="block"></div>
          <el-icon :size='30' :color="current == 1 ? currentColor : nomalColor">
            <ChatDotSquare />
          </el-icon>
        </li>
        <li @click="changeCurrent(2)" :class="{ activeNav: current == 2 }">
          <div class="block"></div>
          <el-icon :size='30' :color="current == 2 ? currentColor : nomalColor">
            <User />
          </el-icon>
        </li>
        <li @click="changeCurrent(3)" :class="{ activeNav: current == 3 }">
          <div class="block"></div>
          <el-icon :size='30' :color="current == 3 ? currentColor : nomalColor">
            <CirclePlus />
          </el-icon>
        </li>
        <li @click="changeCurrent(4)" :class="{ activeNav: current == 4 }">
          <div class="block"></div>
          <el-icon :size='30' :color="current == 4 ? currentColor : nomalColor">
            <Setting />
          </el-icon>
        </li>
        <li @click="changeCurrent(5)" :class="{ activeNav: current == 5 }">
          <div class="block"></div>
          <el-icon :size='30' :color="current == 5 ? currentColor : nomalColor">
            <PhoneFilled class="aaa" />
          </el-icon>
        </li>
      </ul>
    </div>
    <div class="own-pic">
      <HeadPortrait :imgUrl="displayAvatar"  @click="editDiglog">
      </HeadPortrait>
    </div>
  </div>
  <!-- 展示用户详细信息的diglog -->
  <UserDialog :imgUrl="displayAvatar" v-model:dialogVisible="dialogVisible" @edit_info="editInfo"></UserDialog>

  <!-- 编辑资料的dialog -->
  <div class="tranInfo">
    <el-dialog v-model="dialogFormVisible" title="编辑资料" width="490" center class="el-dialog">
      <el-form :model="form" label-width="auto" style="max-width: 400px">
        <el-form-item label="头像" style="padding-top: 50px; margin-bottom: 10px;">
          <div class="avatar-edit-row">
            <img class="avatar-preview" :src="resolveAvatarUrl(form.imgUrl || user.imgUrl)" alt="avatar" />
            <el-button @click="selectAvatar" :loading="avatarUploading">{{ avatarUploading ? '上传中...' : '选择头像' }}</el-button>
            <input ref="avatarInputRef" type="file" accept="image/*" class="avatar-input" @change="handleAvatarChange" />
          </div>
        </el-form-item>
        <el-form-item label="昵称">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="个签">
          <el-input v-model="form.explain" />
        </el-form-item>
        <el-form-item label="性别">
          <el-select v-model="form.sex" placeholder="please select your sex">
            <el-option label="男" value="man" />
            <el-option label="女" value="women" />
          </el-select>
        </el-form-item>
        <el-form-item label="电话">
          <el-input v-model="form.phone" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" />
        </el-form-item>
        <div class="demo-date-picker">
          <div class="block">
            <span class="demonstration">生日</span>
            <el-date-picker v-model="form.birthday" type="date" placeholder="Pick a date"
              :default-value="new Date(2010, 9, 1)" />
          </div>
        </div>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogFormVisible = false">取消</el-button>
          <el-button type="primary" @click="handleConfirm">
            确定
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>

</template>

<script setup>
import UserDialog from './UserDialog.vue';
import HeadPortrait from './HeadPortrait.vue';
import { ElMessage } from 'element-plus'
import { User, Setting, PhoneFilled, VideoCamera, ChatDotSquare } from '@element-plus/icons-vue'
import { computed, reactive, ref, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { uploadUserAvatar, userDetail } from '@/api/user';
import { useAuthStore } from '@/stores/Auth';
import { updateUserInfo } from '@/api/user';
import { formatBirthday } from '@/utils/date';
import { resolveAvatarUrl } from '@/utils/avatar';

const props = defineProps({ imgUrl: String })

const user = useAuthStore()
const displayAvatar = computed(() => resolveAvatarUrl(user.imgUrl || props.imgUrl))

const currentColor = "rgb(29, 144, 245)"
const nomalColor = "rgb(117, 120, 137)"
let current = ref(1)

const router = useRouter()
const route = useRoute()

// 根据路由更新当前选中项
const updateCurrentByRoute = (path) => {
  if (path === '/ChatHome') {
    current.value = 1
  } else if (path === '/User') {
    current.value = 2
  } else if (path === '/add') {
    current.value = 3
  } else if (path === '/Setting') {
    current.value = 4
  } else if (path === '/Voice') {
    current.value = 5
  }
}

// 监视路由变化，更新当前选中项
watch(
  () => route.path,
  (path) => {
    updateCurrentByRoute(path)
  },
  { immediate: true }
)

function changeCurrent(index) {
  switch (index) {
    case 1:
      router.push('/ChatHome')
      current.value = 1
      break;
    case 2:
      router.push('/User')
      current.value = 2
      break;
    case 3:
      router.push('/add')
      current.value = 3
      break;
    case 4:
      router.push('/Setting')
      ElMessage('该功能还没有开发哦，敬请期待一下吧~🥳')
      current.value = 4
      break;
    case 5:
      router.push('/Voice')
      ElMessage('该功能还没有开发哦，敬请期待一下吧~🥳')
      current.value = 5
      break;
    default:
      this.$router.push({
        name: "ChatHome",
      });
  }
}
const dialogVisible = ref(false)
const dialogFormVisible = ref(false)

// 编辑资料表单数据
const form = reactive({
  name: '',
  explain: '',
  sex: '',
  phone: '',
  email: '',
  birthday: '',
  imgUrl: ''
})

const avatarInputRef = ref(null)
const avatarUploading = ref(false)

// 填充编辑资料表单数据
const fillForm = (userInfo = {}) => {
  form.name = userInfo.name || ''
  form.explain = userInfo.explain || ''
  form.sex = userInfo.sex || ''
  form.phone = userInfo.phone || userInfo.iphone || ''
  form.email = userInfo.email || ''
  form.birthday = formatBirthday(userInfo.birthday)
  form.imgUrl = userInfo.imgUrl || ''
}

const selectAvatar = () => {
  if (avatarInputRef.value) {
    avatarInputRef.value.click()
  }
}

const handleAvatarChange = async (event) => {
  const file = event.target?.files?.[0]
  if (!file) {
    return
  }

  if (!file.type.startsWith('image/')) {
    ElMessage.error('请选择图片文件')
    event.target.value = ''
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    ElMessage.error('头像大小不能超过5MB')
    event.target.value = ''
    return
  }

  avatarUploading.value = true
  try {
    const fileInfo = await uploadUserAvatar(user.id, file)
    form.imgUrl = fileInfo.relativePath
    ElMessage.success('头像上传成功')
  } catch (error) {
    console.error('头像上传失败:', error)
    ElMessage.error('头像上传失败，请稍后再试')
  } finally {
    avatarUploading.value = false
    event.target.value = ''
  }
}

const getUserInfo = async () => {
  const userInfo = await userDetail(user.id)
  fillForm(userInfo)
}
 
const editInfo = async () => {
  await getUserInfo()
  dialogFormVisible.value = true
}

// 处理编辑资料表单提交
const handleConfirm = async () => {
  const formData = {
    id: user.id,
    name: form.name?.trim?.() || '',
    explain: form.explain?.trim?.() || '',
    sex: form.sex,
    phone: form.phone?.trim?.() || '',
    email: form.email?.trim?.() || '',
    birthday: formatBirthday(form.birthday),
    imgUrl: form.imgUrl || user.imgUrl || ''
  }

  const success = await updateUserInfo(formData)

  if(success){
    user.updateProfile({
      name: formData.name,
      imgUrl: formData.imgUrl
    })
    ElMessage.success('信息编辑成功')
  } else {
    ElMessage.error('信息编辑失败，请稍后再试')
  }

  dialogFormVisible.value = false
}

const editDiglog = () => {
  dialogVisible.value = !dialogVisible.value

  
}




</script>

<style lang="scss" scoped>
.nav {
  width: 100%;
  height: 90vh;
  position: relative;
  border-radius: 20px 0 0 20px;

  .nav-menu-wrapper {
    position: absolute;
    top: 40%;
    transform: translate(0, -50%);

    .menu-list {
      margin-left: 10px;

      li {
        margin: 40px 0 0 30px;
        list-style: none;
        cursor: pointer;
        position: relative;

        .block {
          background-color: rgb(29, 144, 245);
          position: absolute;
          left: -40px;
          width: 6px;
          height: 30px;
          transition: 0.5s;
          border-top-right-radius: 4px;
          border-bottom-right-radius: 4px;
          opacity: 0;
        }

        el-icon {
          line-height: 30px;
        }

        &:hover {
          :deep(el-icon),
          :deep(el-icon) svg,
          :deep(svg),
          :deep(el-icon) path,
          :deep(svg) path {
            color: rgb(29, 144, 245) !important;
            fill: rgb(29, 144, 245) !important;
          }

          .block {
            opacity: 1;
          }
        }
      }
    }
  }

  .own-pic {
    position: absolute;
    bottom: 10%;
    margin-left: 25px;
  }
}

.activeNav {
  .block {
    opacity: 1 !important;
  }
}

.avatar-edit-row {
  translate: 0 -15px;
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
}

.avatar-preview {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  object-fit: cover;
  border: 1px solid #5c6675;
}

.avatar-input {
  display: none;
}

:deep(.el-dialog) {
  background-color: rgb(39, 42, 55) !important;
  padding: 16px 50px !important;
}

:deep(.el-dialog__header) {
  padding: 0 !important;

}

:deep(.el-dialog__title) {
  color: #fff !important;
}

:deep(.el-input__inner) {
  background-color: rgb(39, 42, 55) !important;
  color: #fff;
}

:deep(.el-input__wrapper) {
  background-color: rgb(39, 42, 55) !important;
}

:deep(.el-select) {
  background-color: rgb(39, 42, 55) !important;
}

:deep(.el-select__wrapper) {
  background-color: rgb(39, 42, 55) !important;
  color: #fff !important;
}

:deep(.el-form-item__label) {
  color: #fff;
}

.demonstration {
  padding-right: 12px;
  line-height: 32px;
  color: #fff;
}

:deep(.el-date-editor) {
  width: 350px;
}

:deep(.el-select__placeholder) {
  color: #fff;
}
</style>
