<template>
  <div class="chatHome">
    <div class="chatLeft">
      <div class="title">
        <h1>喵喵聊天室</h1>
      </div>
      <div class="online-person">
        <span class="onlin-text">聊天列表</span>
        <div class="person-cards-wrapper">
          <!-- 遍历出聊天列表 -->
          <div class="personList" v-for="personInfo in chatList" :key="personInfo._id" @click="readMsg(personInfo)">
            <PersonCard :personInfo="personInfo" :activeIndex="activeIndex" @click_item=setActiveIndex></PersonCard>
          </div>
        </div>
      </div>
    </div>
    <div class="chatRight">
      <div v-if="showChatWindow">
        <ChatWindow :frinedInfo="chatWindowInfo" :routeGroupId="routeGroupIdForChatWindow" @showWhatMsg='showMessage'
          @group-removed="handleGroupRemoved"></ChatWindow>
      </div>
      <div class="showIcon" v-else>
        <el-icon :size="200" color="rgb(117, 120, 137)">
          <Pouring />
        </el-icon>
      </div>
    </div>
  </div>
</template>

<script setup>
import PersonCard from "@/components/PersonCard.vue";
import ChatWindow from "./chatwindow.vue";
import { getFriend, getGroup, getOneGroupMsg, getOneMsg, unReadMsg, updateGroupMsg, updateMsg } from '@/api/index'
import { useAuthStore } from '@/stores/Auth'
import { socket } from '@/socket'
import { onMounted, ref, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage } from 'element-plus';



let showChatWindow = ref(false)  // 控制聊天窗口的显示
let chatWindowInfo = ref({})  // 当前聊天窗口显示的用户信息
const routeGroupIdForChatWindow = ref('')
const route = useRoute()
const router = useRouter()

const user = useAuthStore()
const chatList = ref([]) // 聊天列表，包含好友信息和最后一条消息的内容

const normalizeId = (id) => String(id ?? '')

// 在聊天列表中更新或插入会话项，toTop参数控制是否将该项置顶
// 会话项存在则合并更新，不存在则新增；
const upsertChatItem = (chatItem, toTop = false) => {
  const targetId = normalizeId(chatItem.id || chatItem._id)
  const targetFlag = Number(chatItem.flag || 0)
  const targetIndex = chatList.value.findIndex((item) => {
    return normalizeId(item.id || item._id) === targetId && Number(item.flag || 0) === targetFlag
  })

  // 规范化会话项数据结构
  const normalizedItem = {
    ...chatItem,
    _id: targetId,
    id: targetId,
    flag: targetFlag,
  }

  if (targetIndex > -1) {
    const mergedItem = {
      ...chatList.value[targetIndex],
      ...normalizedItem,
    }
    chatList.value.splice(targetIndex, 1)
    if (toTop) {
      chatList.value.unshift(mergedItem)
    } else {
      chatList.value.splice(targetIndex, 0, mergedItem)
    }
    return mergedItem
  }

  if (toTop) {
    chatList.value.unshift(normalizedItem)
  } else {
    chatList.value.push(normalizedItem)
  }

  return normalizedItem
}

// 根据用户发的最新消息，更新聊天列表中对应项的最后一条消息内容并置顶
const showMessage = ({ id, msg, time }) => {
  const currentFlag = Number(chatWindowInfo.value?.flag ?? 0)
  updateChatItem(id, () => ({ explain: msg, time }), currentFlag)
  sortChatList(id, currentFlag)
}

const isCurrentChat = (targetId, flag) => {
  return normalizeId(activeIndex.value) === normalizeId(targetId)
    && Number(chatWindowInfo.value?.flag ?? -1) === Number(flag)
}

const handlePrivateMsg = (newMsg) => {
  const senderId = normalizeId(newMsg.fromId)
  const isCurrentOpenChat = isCurrentChat(senderId, 0)

  updateChatItem(senderId, (item) => ({
    explain: judgeMsg(newMsg),
    unReadNum: isCurrentOpenChat ? 0 : (item.unReadNum || 0) + 1,
    time: newMsg.time,
  }), 0)

  sortChatList(senderId, 0)

  if (isCurrentOpenChat) {
    chatWindowInfo.value = {
      ...chatWindowInfo.value,
      unReadNum: 0,
    }
  }
}

const handleGroupMsg = (newMsg, fromId, groupId) => {
  const targetGroupId = normalizeId(groupId)
  const isCurrentOpenChat = isCurrentChat(targetGroupId, 1)

  updateChatItem(targetGroupId, (item) => ({
    explain: judgeMsg(newMsg),
    unReadNum: isCurrentOpenChat ? 0 : (item.unReadNum || 0) + 1,
    time: newMsg.time,
  }), 1)

  sortChatList(targetGroupId, 1)

  if (isCurrentOpenChat) {
    chatWindowInfo.value = {
      ...chatWindowInfo.value,
      unReadNum: 0,
    }
  }
}

const handleGroupDismissed = (groupId) => {
  // 兼容旧格式(字符串)与新格式(对象载荷)的解散事件。
  const targetGroupId = typeof groupId === 'object'
    ? normalizeId(groupId.groupId)
    : normalizeId(groupId)
  if (!targetGroupId) return
  handleGroupRemoved({ gid: targetGroupId, action: 'dismiss' })
}

const createGroupChatItemFromEvent = (payload) => {
  // 把 socket 事件载荷映射为聊天列表统一结构，避免散落的字段适配。
  const gid = normalizeId(payload.groupId)
  if (!gid) return null

  return {
    _id: gid,
    id: gid,
    name: payload.groupName || '群聊',
    imgUrl: payload.groupImgUrl || '',
    detail: '群聊',
    explain: payload.groupNotice || '暂无消息',
    unReadNum: 0,
    flag: 1,
    time: new Date().toISOString(),
  }
}

const handleGroupCreated = (payload = {}) => {
  const currentUid = normalizeId(user.id)
  const memberIds = Array.isArray(payload.memberIds) ? payload.memberIds.map(normalizeId) : []
  // 只处理“自己是成员”的建群事件，避免无关弹窗/列表变更。
  if (!currentUid || !memberIds.includes(currentUid)) {
    return
  }

  const chatItem = createGroupChatItemFromEvent(payload)
  if (!chatItem) return

  upsertChatItem(chatItem, true)
  ElMessage.success(`你已加入群聊：${chatItem.name}`)
}

const handleGroupMemberChanged = (payload = {}) => {
  const currentUid = normalizeId(user.id)
  const targetUserId = normalizeId(payload.targetUserId)
  const operatorId = normalizeId(payload.operatorId)
  const groupId = normalizeId(payload.groupId)
  const action = String(payload.action || '')

  if (!groupId || !action) return

  // 自己被拉群：实时补会话并置顶。
  if (action === 'join' && targetUserId === currentUid) {
    const chatItem = createGroupChatItemFromEvent(payload)
    if (chatItem) {
      upsertChatItem(chatItem, true)
    }
  }

  // 自己被移出或主动退群：实时移除会话并关闭当前群窗口。
  if ((action === 'remove' || action === 'quit') && targetUserId === currentUid) {
    handleGroupRemoved({ gid: groupId, action })
    if (action === 'remove') {
      ElMessage.warning('您已被移除群聊')
    }
    return
  }

  // 操作者本人不再显示“有成员加入/移出”类系统提示，避免与操作成功提示重复。
  if (operatorId && operatorId === currentUid) {
    return
  }

  // 非“自己入群”场景下展示群成员变更提示。
  if (payload.notice && (action !== 'join' || targetUserId !== currentUid)) {
    ElMessage.info(payload.notice)
  }
}

// 建立全局消息监听，收到新消息时更新聊天列表
const receiveGlobalMsg = () => {
  socket.on('msg', handlePrivateMsg)
  socket.on('groupMsg', handleGroupMsg)
  socket.on('groupDismissed', handleGroupDismissed)
  socket.on('groupCreated', handleGroupCreated)
  socket.on('groupMemberChanged', handleGroupMemberChanged)
}

// 更新聊天列表中的会话数据
const updateChatItem = (targetId, patcher, flag = null) => {
  const id = normalizeId(targetId)
  chatList.value = chatList.value.map((item) => {
    if (flag !== null && Number(item.flag) !== Number(flag)) return item
    if (normalizeId(item.id) !== id) return item
    return { ...item, ...patcher(item) }
  })
}

// 初始化聊天列表后，根据最后一条消息的时间对列表进行排序
const sortByLastTime = () => {
  chatList.value.sort((a, b) => {
    const timeA = new Date(a.time || a.lastTime || 0).getTime()
    const timeB = new Date(b.time || b.lastTime || 0).getTime()
    return timeB - timeA
  })
}

// 初始化聊天列表，获取好友和群聊信息
const initChatList = async () => {
  console.log(user.id);

  const [friendRawList, groupRawList] = await Promise.all([
    getFriend(user.id),
    getGroup(user.id),
  ])

  const friendList = friendRawList.map((item) => ({
    ...item,
    _id: item.id,
    id: item.id,
    flag: 0,
    unReadNum: 0,
  }))

  let groupList = []
  if (groupRawList) {
    groupList = groupRawList.map((item) => ({
      ...item,
      _id: item.gid,
      id: item.gid,
      detail: '群聊',
      flag: 1,
      unReadNum: Number(item.tip || 0),
    }))
  }

  chatList.value = [...friendList, ...groupList]

  // 处理待新创建的群聊，将其添加到聊天列表中并置顶
  const pendingChat = user.consumePendingChat()
  if (pendingChat) {
    upsertChatItem(pendingChat, true)
  }

  // 批量获取每个会话的最后一条消息
  await Promise.all(
    chatList.value.map(async (item) => {
      if (item.flag === 0) {
        const msg = await getOneMsg(user.id, item.id)
        if (msg) {
          item.explain = judgeMsg(msg)
          item.time = msg.time
        }
        item.unReadNum = await unReadMsg(item.id, user.id)
        return
      }

      const groupMsg = await getOneGroupMsg(item.id)
      if (groupMsg) {
        item.explain = judgeMsg(groupMsg)
        item.time = groupMsg.time
      }
    })
  )

  sortByLastTime()
}

// 从路由参数打开指定的聊天窗口，打开后清除路由参数避免重复打开
const clearChatQuery = async () => {
  const nextQuery = { ...route.query }
  delete nextQuery.friendId
  delete nextQuery.groupId
  await router.replace({ query: nextQuery })
}

// 根据路由参数打开聊天窗口
const openFromRoute = async () => {
  const routeFriendId = route.query.friendId
  const routeGroupId = route.query.groupId

  if (typeof routeGroupId === 'string' && routeGroupId) {
    const targetGroup = chatList.value.find(
      (item) => normalizeId(item.id) === normalizeId(routeGroupId) && Number(item.flag) === 1
    )
    if (targetGroup) {
      await readMsg(targetGroup, routeGroupId)
    }
    await clearChatQuery()
    return
  }

  if (typeof routeFriendId !== 'string' || !routeFriendId) return

  const target = chatList.value.find(
    (item) => normalizeId(item.id) === normalizeId(routeFriendId) && Number(item.flag) === 0
  )
  if (target) await readMsg(target)
  await clearChatQuery()
}

onMounted(async () => {
  receiveGlobalMsg()
  await initChatList()
  await openFromRoute()
})

// 判断最新信息的类型
const judgeMsg = (msg) => {
  if (!msg) return ''

  let whatMsg = ''
  if (msg.types == '0') {
    whatMsg = msg.message
  } else if (msg.types == '1') {
    if (Number(msg.extend?.imgType) === 0) {
      whatMsg = '[图片]'
    } else {
      whatMsg = '[动画表情]'
    }
  } else {
    whatMsg = '[文件]'
  }
  return whatMsg
}

const activeIndex = ref('') // 当前选中好友的id

// 点击好友卡片时，高亮显示
const setActiveIndex = async (index) => {
  activeIndex.value = index
}

// 点击好友卡片时，获取该好友的详细信息并显示在右侧聊天窗口
const readMsg = async (info, routeGroupId = '') => {
  const currentId = normalizeId(info._id || info.id)
  activeIndex.value = currentId
  routeGroupIdForChatWindow.value = routeGroupId
  if (Number(info.flag) === 0) {
    await updateMsg(currentId, user.id)
  } else {
    await updateGroupMsg(user.id, currentId)
  }

  updateChatItem(currentId, () => ({
    unReadNum: 0,
  }), Number(info.flag))

  showChatWindow.value = true
  chatWindowInfo.value = {
    ...info,
    _id: currentId,
    id: currentId,
    unReadNum: 0,
    flag: Number(info.flag || 0)
  }
}

const handleGroupRemoved = ({ gid }) => {
  const targetGid = normalizeId(gid)
  if (!targetGid) return

  chatList.value = chatList.value.filter((item) => {
    return !(Number(item.flag) === 1 && normalizeId(item.id) === targetGid)
  })

  if (Number(chatWindowInfo.value?.flag || 0) === 1 && normalizeId(chatWindowInfo.value?.id) === targetGid) {
    showChatWindow.value = false
    chatWindowInfo.value = {}
    activeIndex.value = ''
    routeGroupIdForChatWindow.value = ''
  }
}

// 根据最新消息的会话id，将该会话项移动到聊天列表顶部
const sortChatList = (updatedId, flag = null) => {
  const targetId = normalizeId(updatedId)
  const index = chatList.value.findIndex(item => {
    if (flag !== null && Number(item.flag) !== Number(flag)) return false
    return normalizeId(item.id) === targetId
  });
  if (index > -1) {
    const [updatedItem] = chatList.value.splice(index, 1);
    chatList.value.unshift(updatedItem);
  }
};

onBeforeUnmount(() => {
  socket.off('msg', handlePrivateMsg);
  socket.off('groupMsg', handleGroupMsg);
  socket.off('groupDismissed', handleGroupDismissed);
  socket.off('groupCreated', handleGroupCreated);
  socket.off('groupMemberChanged', handleGroupMemberChanged);
});
</script>

<style lang="scss" scoped>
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
      margin-top: 100px;

      .onlin-text {
        padding-left: 10px;
        color: rgb(176, 178, 189);
      }

      .person-cards-wrapper {
        padding-left: 10px;
        padding-bottom: 20px;
        height: 58vh;
        margin-top: 20px;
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
  margin: 25px 0;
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

.activeCard {
  background-color: #1d90f5;
  transition: 0.3s;
  box-shadow: 3px 2px 10px 0px rgba(0, 136, 255);

  .info {
    .info-detail {
      .detail {
        color: #fff;
      }
    }
  }
}
</style>