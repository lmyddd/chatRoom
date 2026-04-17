<template>
  <div class="chatHome">
    <div class="chatLeft">
      <div class="title">
        <h1>喵喵聊天室</h1>
      </div>
      <div class="online-person">
        <span class="onlin-text">用户列表</span>
        <el-dropdown placement="bottom-start" class="onlin-add-wrapper">
          <span class="onlin-add">
            <el-icon>
              <CirclePlusFilled color="rgb(176, 178, 189)" size="100px" />
            </el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="createGroup">发起群聊</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-input v-model="searchData" style="width: 240px; margin-top: 20px;" placeholder="搜索用户"
          :suffix-icon="Search" />
        <div class="person-cards-wrapper">
          <!-- 好友申请 -->
          <div class="apply" :class="{ activeCard1: showApply }" @click="changeList">
            <div class="info">
              <HeadPortrait :imgUrl="applyImg" :num="applyCount"></HeadPortrait>
              <div class="info-detail">
                <div class="name" v-if="!showApply">好友申请</div>
                <div class="detail" v-if="!showApply">来找志同道合的小伙伴吧~</div>
                <div class="name1" v-else>好友申请列表</div>

              </div>
            </div>
          </div>
          <template v-if="showApply">
            <div class="personList" v-for="personInfo in applyList" :key="personInfo._id">
              <PersonCard :personInfo="personInfo" :activeIndex="activeIndex" @click_item=setActiveIndex></PersonCard>
            </div>
          </template>
          <!-- 遍历出好友列表 -->
          <template v-else>
            <div class="personList" v-for="personInfo in userList" :key="personInfo._id || personInfo.id">
              <PersonCard :personInfo="personInfo" :activeIndex="activeIndex" @click_item=setActiveIndex></PersonCard>
            </div>
          </template>
        </div>
      </div>
    </div>
    <div class="chatRight">
      <div v-if="showChatWindow">
        <div class="userWindow">
          <div class="userhead">
            <img :src="resolveAvatarUrl(user.imgUrl)" alt="" v-if="user.imgUrl">
            <div class="userInfo">
              <div class="name">{{ user.name }}</div>
              <div class="email">{{ user.email }}</div>
              <div class="isOnline">在线</div>
            </div>
            <div class="star" v-if="isStar" @click="isStar = !isStar">
              <el-icon color="rgb(255, 255, 255)" size=25>
                <Star />
              </el-icon>
            </div>
            <div class="star" v-if="!isStar" @click="isStar = !isStar">
              <el-icon color="rgb(255, 255, 0)" size=28>
                <StarFilled />
              </el-icon>
            </div>
          </div>
          <div class="userBody">
            <el-descriptions class="margin-top" :column="1" size="large">
              <el-descriptions-item label="个签">{{ user.explain }}</el-descriptions-item>
              <el-descriptions-item label="电话">{{ user.phone || '...' }}</el-descriptions-item>
              <el-descriptions-item label="生日">{{ formattedBirthday }}</el-descriptions-item>
              <el-descriptions-item label="注册时间">
                {{ formattedCreatedAt }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
          <div class="userFooter">
            <div class="btn" v-if="btnClass == -1">
              <el-button type="primary" size="large" @click="addFriend">加好友</el-button>
            </div>
            <div class="doubleBtn" v-if="btnClass == 0">
              <el-button size="large">音视频通话</el-button>
              <el-button type="primary" size="large" @click="goToChat">发信息</el-button>
            </div>
            <div class="doubleBtn" v-if="btnClass == 1">
              <el-button type="info" size="large" @click="refuseFriend">拒绝申请</el-button>
              <el-button type="primary" size="large" @click="acceptFriend">通过申请</el-button>
            </div>
            <div class="btn" v-if="btnClass == 2">
              <el-button type="primary" size="large" @click="addFriend">重新发送</el-button>
            </div>
            <span class="talk">
              For auld lang syne
            </span>
          </div>
        </div>
      </div>
      <div class="showIcon" v-else>
        <el-icon :size="200" color="rgb(117, 120, 137)">
          <Sunrise />
        </el-icon>
      </div>
    </div>
  </div>

  <el-dialog v-model="createGroupDialogVisible" title="发起群聊" width="450px" center @closed="handleCreateGroupDialogClose"
    class="my-el-dialog">
    <el-form label-position="right" label-width="80px">
      <el-form-item label="群头像" label-position="right" class="form-item">
        <div class="avatar-edit-row group-avatar-edit-row">
          <img class="avatar-preview" :src="resolveAvatarUrl(groupForm.imgUrl)" alt="group-avatar" />
          <el-button @click="selectGroupAvatar" :loading="groupAvatarUploading">
            {{ groupAvatarUploading ? '上传中...' : '选择头像' }}
          </el-button>
          <input ref="groupAvatarInputRef" type="file" accept="image/*" class="avatar-input"
            @change="handleGroupAvatarChange" />
        </div>
      </el-form-item>
      <el-form-item label="群聊名称" label-position="right" class="form-item">
        <el-input v-model="groupForm.name" maxlength="20" show-word-limit placeholder="请输入群聊名称" />
      </el-form-item>
      <el-form-item label="群公告">
        <el-input v-model="groupForm.notice" type="textarea" :rows="3" maxlength="100" show-word-limit
          placeholder="请输入群公告（可选）" />
      </el-form-item>
      <el-form-item label="选择好友">
        <div class="group-friend-wrapper">
          <el-skeleton :rows="4" animated v-if="groupFriendLoading" />
          <el-empty v-else-if="!groupFriendOptions.length" description="暂无可选好友" :image-size="80" />
          <el-checkbox-group v-else v-model="groupForm.memberIds" class="group-friend-list">
            <el-checkbox v-for="item in groupFriendOptions" :key="item._id || item.id" :label="item._id || item.id"
              class="group-friend-item">
              {{ item.name }}
            </el-checkbox>
          </el-checkbox-group>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="createGroupDialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="createGroupLoading" @click="submitCreateGroup">创建群聊</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch, computed, onMounted, onUnmounted } from 'vue';
import { Search } from '@element-plus/icons-vue'
import { Star } from '@element-plus/icons-vue';
import { useRouter } from 'vue-router';
import PersonCard from '@/components/PersonCard.vue';
import { userDetail, findFriendState, seachUser } from '@/api/user'
import { applyFriend, deletefriend, showFriend, showFriendInfo, updatefriendstate } from '@/api/friend'
import { ElMessage } from 'element-plus';
import { getApply } from '@/api/index'
import { createGroupChat, uploadGroupAvatar } from '@/api/group'
import HeadPortrait from '@/components/HeadPortrait.vue';
import applyImg from "@/assets/img/apply.png"
import { useAuthStore } from '@/stores/Auth'
import { formatBirthday } from '@/utils/date';
import { resolveAvatarUrl } from '@/utils/avatar';
import { socket } from '@/socket';

let showApply = ref(false) // 控制切换用户列表与好友申请列表

const store = useAuthStore()
const myId = store.id
const router = useRouter()

const applyList = ref([]) // 好友申请列表
const applyCount = ref(0) // 好友申请数量

const refreshApplyData = async (updateList = false) => {
  const list = await getApply(myId)
  applyCount.value = list.length
  if (updateList) {
    applyList.value = list
  }
}

// 切换好友申请列表显示状态，并在切换时获取好友申请列表数据
const changeList = async () => {
  showApply.value = !showApply.value
  if (showApply.value) {
    await refreshApplyData(true)
  }
}

const showChatWindow = ref(false) // 控制右侧用户信息窗口的显示状态


const searchData = ref('')

const userList = ref([]) // 用户列表
const oldUserList = ref([]) // 过滤前的用户列表

// 使用watch来监视搜索词的变化，实时搜索并渲染搜索列表
watch(searchData, async (newValue) => {
  const keyword = newValue.trim()

  if (!keyword) {
    oldUserList.value = []
    userList.value = []
    return
  }

  const result = await seachUser(keyword)
  oldUserList.value = result

  // 通过过滤将自己过滤掉
  userList.value = oldUserList.value.filter((ele) => ele._id !== myId)
}, { immediate: true })

const isStar = ref(true)

const activeIndex = ref('')

const user = ref({ imgUrl: '' })

const formattedBirthday = computed(() => formatBirthday(user.value?.birthday) || '...')
const formattedCreatedAt = computed(() => formatBirthday(user.value?.time) || '...')

const btnClass = ref(-1) // -1表示没有关系，可以添加好友；0表示已经是好友；1表示对方申请了好友；2表示自己申请了好友

const refreshFriendState = async () => {
  if (!activeIndex.value) {
    return
  }

  const { status, result } = await findFriendState(myId, activeIndex.value)
  if (status == 200) {
    switch (result.state) {
      case '0': btnClass.value = 0; break;
      case '1': btnClass.value = 1; break;
      case '2': btnClass.value = 2; break;
      default: btnClass.value = -1
    }
  } else {
    btnClass.value = -1
  }
}

const setActiveIndex = async (index) => {
  // 控制子组件选择样式的变量
  activeIndex.value = index
  try {
    // 获取所选用户的信息 
    user.value = await userDetail(index)
    // 获取与所选用户的好友关系状态
    const { status, result } = await findFriendState(myId, index)
    // 根据好友关系状态设置按钮的显示状态
    if (status == 200) {
      switch (result.state) {
        case '0': btnClass.value = 0; break;
        case '1': btnClass.value = 1; break;
        case '2': btnClass.value = 2; break;
      }
    } else {
      btnClass.value = -1
    }

    showChatWindow.value = true
  } catch (error) {
    console.error("获取用户信息失败:", error);
    showChatWindow.value = false;
  }
}

// 发送好友请求
const addFriend = async () => {
  const result = await applyFriend(myId, user.value._id)
  if (result) {
    ElMessage.success('请求发送成功！')
    btnClass.value = 2
    await refreshApplyData(showApply.value)
  }
}

// 点击发信息按钮，跳转到聊天页面
const goToChat = () => {
  if (!activeIndex.value) return
  router.push({
    name: 'ChatHome',
    query: {
      friendId: activeIndex.value,
    },
  })
}

// 同意好友请求
const acceptFriend = async () => {
  const result = await updatefriendstate(myId, user.value._id)
  if (result) {
    ElMessage.success('操作成功！')
    btnClass.value = 0
    await refreshApplyData(showApply.value)
  }
}

// 拒绝好友请求
const refuseFriend = async () => {
  const result = await deletefriend(myId, user.value._id)
  if (result) {
    ElMessage.success('操作成功！')
    btnClass.value = -1
    await refreshApplyData(showApply.value)
  }
}

const onFriendApplyChanged = async (payload) => {
  const action = String(payload?.action || '')
  const fromUserId = String(payload?.fromUserId || '')
  const toUserId = String(payload?.toUserId || '')
  if (fromUserId !== myId && toUserId !== myId) {
    return
  }

  if (action === 'apply' && toUserId === myId) {
    ElMessage.info('收到新的好友申请')
  }

  if (action === 'accept' && toUserId === myId) {
    ElMessage.success('你的好友申请已通过')
  }

  if (action === 'delete' && toUserId === myId) {
    ElMessage.warning('你的好友申请已被拒绝')
  }

  await refreshApplyData(showApply.value)

  if (activeIndex.value && (activeIndex.value === fromUserId || activeIndex.value === toUserId)) {
    await refreshFriendState()
  }
}

onMounted(() => {
  refreshApplyData(false)
  socket.on('friendApplyChanged', onFriendApplyChanged)
})

onUnmounted(() => {
  socket.off('friendApplyChanged', onFriendApplyChanged)
})

const createGroupDialogVisible = ref(false) // 发起群聊对话框的显示状态
const groupFriendLoading = ref(false) // 加载好友列表的状态
const createGroupLoading = ref(false) // 创建群聊的加载状态
const groupAvatarUploading = ref(false) // 群头像上传的加载状态
const groupFriendOptions = ref([])  // 可选的好友列表，用于创建群聊时选择好友
const groupAvatarInputRef = ref(null)
const groupForm = ref({
  name: '',
  imgUrl: '',
  notice: '',
  memberIds: [],
})

// 处理创建群聊对话框关闭时的清理工作，将表单重置为初始状态
const handleCreateGroupDialogClose = () => {
  groupForm.value = {
    name: '',
    imgUrl: '',
    notice: '',
    memberIds: [],
  }
}

// 选择群头像，触发隐藏的文件输入框
const selectGroupAvatar = () => {
  if (groupAvatarInputRef.value) {
    groupAvatarInputRef.value.click()
  }
}

// 处理群头像文件选择和上传
const handleGroupAvatarChange = async (event) => {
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

  groupAvatarUploading.value = true
  try {
    const fileInfo = await uploadGroupAvatar(myId, file)

    if (!fileInfo?.relativePath) {
      throw new Error('invalid upload response')
    }

    // 将上传成功的头像路径设置到表单中
    groupForm.value.imgUrl = fileInfo.relativePath
    ElMessage.success('头像上传成功')
  } catch (error) {
    console.error('头像上传失败:', error)
    ElMessage.error('头像上传失败，请稍后再试')
  } finally {
    groupAvatarUploading.value = false
    event.target.value = ''
  }
}

// 发起群聊
const createGroup = async () => {
  createGroupDialogVisible.value = true
  if (!groupFriendOptions.value.length) {
    await loadGroupFriendOptions()
  }
}

// 加载好友列表以供选择发起群聊
const loadGroupFriendOptions = async () => {
  groupFriendLoading.value = true
  try {
    const friendList = await showFriend(myId)
    const friendDetails = await Promise.all(friendList.map((item) => showFriendInfo(item.friendId)))
    // 过滤掉获取好友详情失败的项，确保只显示成功获取的好友
    groupFriendOptions.value = friendDetails.filter(Boolean)
  } catch (error) {
    console.error('获取好友列表失败:', error)
    ElMessage.error('获取好友列表失败，请稍后重试')
    groupFriendOptions.value = []
  } finally {
    groupFriendLoading.value = false
  }
}

// 提交创建群聊请求
const submitCreateGroup = async () => {
  const groupName = groupForm.value.name.trim()
  const groupImgUrl = groupForm.value.imgUrl.trim()
  const groupNotice = groupForm.value.notice.trim()
  const selectedMemberIds = [...new Set(groupForm.value.memberIds.map((item) => String(item)))]

  if (!groupName) {
    ElMessage.warning('请输入群聊名称')
    return
  }

  if (!selectedMemberIds.length) {
    ElMessage.warning('请至少选择一位好友')
    return
  }

  const selectedMembers = groupFriendOptions.value
    .filter((item) => selectedMemberIds.includes(String(item._id || item.id)))
    .map((item) => ({
      userId: String(item._id || item.id),
      name: item.name,
      imgUrl: item.imgUrl || '',
    }))

  createGroupLoading.value = true
  try {
    const response = await createGroupChat(
      myId,
      groupName,
      groupImgUrl,
      groupNotice,
      selectedMemberIds,
      selectedMembers,
    )

    if (response?.status === 200) {
      const groupId = String(response?.result?.gid || '')

      // 创建成功后将新群聊添加到待进入的聊天列表中，方便用户立即进入新群聊
      if (groupId) {
        store.setPendingChat({
          _id: groupId,
          id: groupId,
          name: groupName,
          imgUrl: groupImgUrl,
          detail: '群聊',
          explain: groupNotice || '暂无消息',
          unReadNum: 0,
          flag: 1,
          time: new Date().toISOString(),
        })
      }

      ElMessage.success('群聊创建成功')
      createGroupDialogVisible.value = false
      if (groupId) {
        // 直接进入新创建的群聊界面
        await router.push({
          name: 'ChatHome',
          query: {
            groupId,
          },
        })
      }
      return
    }

    ElMessage.error(response?.msg || '群聊创建失败')
  } catch (error) {
    console.error('创建群聊失败:', error)
    ElMessage.error('创建群聊失败，请确认服务端已实现建群接口')
  } finally {
    createGroupLoading.value = false
  }
}

</script>

<style scoped lang="scss">
.chatHome {
  // margin-top: 20px;
  display: flex;

  .chatLeft {
    width: 280px;

    .title {
      color: #fff;
      padding-left: 10px;
    }

    .online-person {
      margin-top: 36px;

      .onlin-text {
        float: left;
        padding-left: 10px;
        color: rgb(176, 178, 189);
      }

      .onlin-add-wrapper {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 60px;
        float: right;
        translate: -27px -2px;
        padding-right: 0;
        margin-bottom: 16px;
        border: 0;
        outline: none;
        box-shadow: none;

        &:hover {
          border: 0;
        }

        &:active {
          border: 0;
          outline: none;
          box-shadow: none;
        }

        &:focus,
        &:focus-visible {
          outline: none;
          box-shadow: none;
        }

        :deep(.el-tooltip__trigger),
        :deep(.el-tooltip__trigger:focus),
        :deep(.el-tooltip__trigger:focus-visible),
        :deep(.el-tooltip__trigger:active) {
          outline: none !important;
          box-shadow: none !important;
          border: 0 !important;
        }
      }

      .onlin-add {
        font-size: 25px;
        display: flex;
        align-items: center;
        justify-content: center;
        float: none;
        padding-right: 0;
        translate: 0;
        line-height: 1;
        cursor: pointer;
      }

      .person-cards-wrapper {
        height: 56vh;
        overflow: hidden;
        overflow-y: scroll;
        box-sizing: border-box;

        &::-webkit-scrollbar {
          width: 0;
          /* Safari,Chrome 隐藏滚动条 */
          height: 0;
          /* Safari,Chrome 隐藏滚动条 */
          display: none;
          /* 移动端、pad 上Safari，Chrome，隐藏滚动条 */
        }
      }
    }
  }

  .chatRight {
    flex: 1;
    padding-right: 30px;

    .showIcon {
      position: absolute;
      top: calc(50% - 150px);
      /*垂直居中 */
      left: calc(50% - 50px);

      /*水平居中 */
      el-icon {
        width: 300px;
        height: 300px;
        font-size: 300px;
        // color: rgb(28, 30, 44);
      }
    }
  }
}

.apply {
  width: 250px;
  height: 80px;
  border-radius: 10px;
  background-color: rgb(50, 54, 68);
  position: relative;
  margin: 25px 0 0;
  cursor: pointer;

  .info {
    // background-color: #fff;
    position: absolute;
    left: 50%;
    top: 50%;
    width: 90%;
    transform: translate(-50%, -50%);
    overflow: hidden;
    display: flex;
    transition: 0.5s;

    .info-detail {
      margin-top: 5px;
      margin-left: 20px;

      .name {
        color: #fff;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        margin-bottom: 5px;
      }

      .name1 {
        color: #2c3e50;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        margin-top: 15px;
      }


      .detail {
        color: #5c6675;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        font-size: 12px;
      }
    }
  }

  &:hover {
    background-color: #1d90f5;
    transition: 0.3s;
    box-shadow: 0px 0px 10px 0px rgba(0, 136, 255);

    // box-shadow:  0 5px 20px rgba(251, 152, 11, .5);
    .info {
      .info-detail {
        .detail {
          color: #fff;
        }
      }
    }
  }
}

.activeCard1 {
  background-color: #ffffff;
  transition: 0.5s;
  // box-shadow: 3px 2px 10px 3px rgba(0, 136, 255);
  border: 2px solid #1d90f5;

  .info {
    .info-detail {
      .detail {
        color: #fff;
      }
    }
  }
}

:deep(.el-input) {
  margin: 37px 0 15px 0;
}

:deep(.el-input__wrapper) {
  background-color: rgb(39, 42, 55);
}

.userWindow {
  width: 100%;
  height: 80vh;
  margin-top: 26px;
  padding: 80px;
  padding-bottom: 10px;
  background-color: rgb(50, 54, 68);
  border-radius: 20px;

  .userhead {
    position: relative;
    height: 20vh;
    display: flex;
    justify-content: start;
    border-bottom: 1px solid #515151;

    img {
      height: 150px;
      width: 150px;
      border-radius: 75px;
    }

    &::before {
      content: '';
      width: 15px;
      height: 15px;
      z-index: 1;
      display: block;
      border-radius: 50%;
      background-color: rgb(144, 225, 80);
      position: absolute;
      left: 180px;
      bottom: 58px;
    }

    .userInfo {
      margin: 45px 0 0 30px;

      .name {
        color: #fff;
        font-size: 22px;
      }

      .email {
        color: #c4c4c4;
        font-size: 16px;
      }

      .isOnline {
        color: #fff;
        margin: 5px 0 0 22px;
      }
    }

    .star {
      position: absolute;
      top: 70px;
      right: 100px;
    }
  }
}

:deep(.el-descriptions__cell) {
  background-color: rgb(50, 54, 68);
  padding: 12px 0;
}

:deep(.el-descriptions__body) {
  background-color: rgb(50, 54, 68);

}

:deep(.el-descriptions__content) {
  color: #fff;
  font-size: 18px;
}

:deep(.el-descriptions__label) {
  color: #fff;
  font-style: 17px;
}

.userBody {
  margin: 30px 0;
  padding-bottom: 30px;
  border-bottom: 1px solid #515151;
}

.userFooter {
  width: 100%;
}

.userFooter .doubleBtn {
  display: flex;
  justify-content: center;
  width: 80%;
  margin: 0 auto;
  padding: 40px 100px;
  font-size: 12px;
}

.userFooter .btn {
  display: flex;
  justify-content: center;
  width: 80%;
  margin: 0 auto;
  padding: 40px 280px;
}

:deep(.el-button) {
  width: 200px !important;
  font-size: 12px !important;
}

.talk {
  position: absolute;
  color: #fff;
  bottom: 48px;
  right: 70px;
  font-style: italic;
  font-family: serif;
}

.group-friend-wrapper {
  max-height: 240px;
  overflow-y: auto;
  border: 1px solid #3b3d4d;
  border-radius: 10px;
  padding: 10px 12px;
  background-color: rgb(39, 42, 55);
}

.group-friend-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.group-friend-item {
  margin-right: 0;
}

.form-item {
  margin: 30px 0 20px 0;
  display: flex;
  align-items: center;

  .el-input {
    margin: 0;
  }
}

.group-avatar-edit-row {
  width: 100%;
}

.avatar-edit-row {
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
</style>

<style lang="scss">
.my-el-dialog {
  --el-dialog-bg-color: rgb(39, 42, 55);
  padding: 16px 30px !important;
}

.my-el-dialog .el-dialog__header {
  padding: 0 !important;
}

.my-el-dialog .el-dialog__title {
  color: #fff !important;
}

.my-el-dialog .el-input__inner {
  background-color: rgb(39, 42, 55) !important;
  color: #fff;
}

.my-el-dialog .el-input__wrapper {
  background-color: rgb(39, 42, 55) !important;
}

.my-el-dialog .el-select {
  background-color: rgb(39, 42, 55) !important;
}

.my-el-dialog .el-select__wrapper {
  background-color: rgb(39, 42, 55) !important;
  color: #fff !important;
}

.my-el-form-item {
  display: flex;
  align-items: center;
}

.el-form-item__label1 {
  translate: 0 13px;
}

.el-form-item__label {
  color: #fff;
  // translate: 0 13px;
}

.el-input__count-inner {
  background-color: rgb(39, 42, 55) !important;
}

.el-textarea__inner {
  background-color: rgb(39, 42, 55) !important;
  color: #fff;
}

.el-input__count {
  background-color: rgb(39, 42, 55) !important;
}

.el-checkbox__label {
  color: #fff;
}
</style>