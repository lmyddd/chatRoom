<template>
  <div class="chat-window">
    <div class="top">
      <div class="head-pic">
        <HeadPortrait :imgUrl="headUrl"></HeadPortrait>
      </div>
      <div class="info-detail">
        <div class="name">{{ frinedInfo.name }}</div>
        <div class="detail">{{ frinedInfo.detail }}</div>
      </div>
      <div class="other-fun">
        <el-icon @click="searchVisible = !searchVisible" class="newIcon searchIcon" :size="25"
          color="rgb(117, 120, 137)">
          <Search />
        </el-icon>
        <el-icon v-if="isPrivateChat" class="newIcon" @click="video" :size="30" color="rgb(117, 120, 137)">
          <VideoCamera />
        </el-icon>
        <el-icon v-if="isPrivateChat" class="newIcon" :size="27" color="rgb(117, 120, 137)" @click="telephone">
          <Phone />
        </el-icon>
        <label class="newIcon" for="docFile">
          <el-icon :size="27" color="rgb(117, 120, 137)">
            <Files />
          </el-icon>
        </label>
        <label class="newIcon" for="imgFile">
          <el-icon :size="27" color="rgb(117, 120, 137)">
            <Picture />
          </el-icon>
        </label>
        <el-icon v-if="!isPrivateChat" class="newIcon lastNewIcon" :size="27" color="rgb(117, 120, 137)"
          @click="drawer = true">
          <More />
        </el-icon>
        <input type="file" name="file" id="imgFile" @change="sendImg" accept="image/*" multiple />
        <input type="file" name="docFile" id="docFile" @change="sendFile" accept="application/*,text/*" />
      </div>
    </div>
    <!-- 聊天框 -->
    <div class="botoom">
      <div class="search-toolbar" v-if="searchVisible">
        <el-input v-model="searchKeyword" class="search-keyword" placeholder="关键词检索" clearable
          @keyup.enter="handleSearch" />
        <el-date-picker v-model="searchRange" type="datetimerange" value-format="YYYY-MM-DD HH:mm:ss"
          range-separator="至" start-placeholder="开始时间" end-placeholder="结束时间" />
        <el-button type="primary" :loading="searchLoading" @click="handleSearch">检索</el-button>
        <el-button @click="resetSearch" :disabled="!isSearching">重置</el-button>
      </div>
      <div class="search-meta" v-if="isSearching">
        共找到 {{ chatList.length }} 条记录
      </div>
      <div class="chat-content" ref="chatContent">
        <div class="chat-wrapper" v-for="(item, index) in chatList" :class="{ 'is-ai': isAiMessage(item) }"
          :key="item.id || item._id || `${item.fromId}-${item.time}-${index}`">
          <div class="chat-friend" v-if="!isMyMessage(item)" :class="{ 'chat-ai': isAiMessage(item) }">
            <div class="chat-text" v-if="item.types == '0'" :class="{ 'ai-text': isAiMessage(item) }"
              v-html="renderTextMessage(item.message)"></div>
            <div class="chat-img" v-if="item.types == '1'">
              <img :src="item.message" alt="表情" v-if="item.extend?.imgType == 1" style="width: 100px; height: 100px" />
              <el-image style="height: 200px; object-fit: cover" :src="item.message" :preview-src-list="[item.message]"
                lazy v-else> <!-- 启用懒加载 -->
              </el-image>
            </div>
            <div class="chat-img" v-if="item.types == '2'">
              <div class="word-file">
                <FileCard :fileType="item.extend?.fileType" :fileName="item.extend?.serverFilename"
                  :fileSize="formatFileSize(item.extend?.fileSize || 0)" :fileUrl="item.message"></FileCard>
              </div>
            </div>
            <div class="info-time">
              <img :src="isAiMessage(item) ? AI_BOT_AVATAR : resolveItemAvatar(item.imgUrl, headUrl)" alt="" />
              <span>{{ isAiMessage(item) ? AI_BOT_NAME : item.name }}</span>
              <span>{{ item.time }}</span>
            </div>
          </div>

          <div class="chat-me" v-else>
            <div class="chat-text" v-if="item.types == '0'" v-html="renderTextMessage(item.message)"></div>
            <div class="chat-img" v-if="item.types == '1'">
              <img :src="item.message" alt="表情" v-if="item.extend?.imgType == 1" style="width: 100px; height: 100px" />
              <el-image style="height: 200px; object-fit: cover" :src="item.message" :preview-src-list="[item.message]"
                lazy v-else> <!-- 启用懒加载 -->
              </el-image>
            </div>
            <div class="chat-img" v-if="item.types == '2'">
              <div class="word-file">
                <FileCard :fileType="item.extend?.fileType" :fileName="item.extend?.serverFilename"
                  :fileSize="formatFileSize(item.extend?.fileSize || 0)" :fileUrl="item.message"></FileCard>
              </div>
            </div>
            <div class="info-time">
              <span>{{ item.name }}</span>
              <span>{{ item.time }}</span>
              <img :src="myImgUrl" alt="" />
            </div>
          </div>
        </div>
      </div>


      <div class="chatInputs">
        <div class="emoji boxinput" @click="clickEmoji">
          <img src="@/assets/img/emoji/smiling-face.png" alt="" />
        </div>
        <div class="emoji-content">
          <Emoji v-show="showEmoji" @closeEmoji="clickEmoji" @sendEmoji="sendEmoji"></Emoji>
        </div>
        <input class="inputs" v-model="inputMsg" @keyup.enter="sendText" />
        <div class="send boxinput" @click="sendText">
          <img src="@/assets/img/emoji/rocket.png" alt="" />
        </div>
      </div>
    </div>
  </div>

  <Drawer v-model:drawer="drawer" :gid="gid" @group-removed="handleGroupRemoved"></Drawer>

</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from "vue";
import Drawer from "@/components/drawer.vue";
import HeadPortrait from "@/components/HeadPortrait.vue";
import Emoji from "@/components/Emoji.vue";
import FileCard from "@/components/FileCard.vue";
import { ElMessage } from "element-plus";

import { getMsg, getGroupMsg, searchMsg, searchGroupMsg, uploadImg } from '@/api/chat'
import { useAuthStore } from "@/stores/Auth";
import { resolveAvatarUrl } from "@/utils/avatar";
import { API_BASE_URL } from "@/utils/request";
import { socket } from '@/socket'
import emitter from "@/utils/mitt";
import AI_BOT_AVATAR from '@/assets/img/AI_BOT_AVATAR.png'

// 获取用户信息
let store = useAuthStore()

// 获取好友信息
const props = defineProps({
  frinedInfo: {
    type: Object,
    default: {}
  },
  routeGroupId: {
    type: String,
    default: ''
  }
});

const searchVisible = ref(false) // 搜索工具栏显示状态

let chatList = ref([]); // 当前聊天的消息列表
let allChatList = ref([]); // 当前会话完整消息列表
let myId = store.id  // 用户id
const isPrivateChat = computed(() => Number(props.frinedInfo.flag || 0) === 0)
const hasSentGroupGreeting = ref(false)
const AI_BOT_ID = 'ai-bot'
const AI_BOT_NAME = 'AI 助手'
const AI_TRIGGER_TEXT = '@AI助手'
const searchKeyword = ref('')
const searchRange = ref([])
const searchLoading = ref(false)
const isSearching = ref(false)

const createLocalMsgId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`

const normalizeMsgWithId = (msg, index = 0) => ({
  ...msg,
  id: msg.id || msg._id || `${msg.fromId || 'unknown'}-${msg.time || Date.now()}-${index}`,
})

const isAiMessage = (item) => Boolean(item?.extend?.isAi) || String(item?.fromId || '') === AI_BOT_ID
const isMyMessage = (item) => !isAiMessage(item) && String(item?.fromId || '') === String(myId)

const isBotTriggered = (text = '') => text.includes(AI_TRIGGER_TEXT)

const extractBotQuestion = (text = '') => text.split(AI_TRIGGER_TEXT).join('').trim()

// 在消息列表中查找正在流式回复的 AI 消息对象
const findStreamingAiMsg = (streamId) => chatList.value.find(
  (item) => item?.extend?.isAi && item?.extend?.streamId === streamId,
)

const createAiTextMsg = (message) => ({
  id: createLocalMsgId(),
  fromId: AI_BOT_ID,
  toId: props.frinedInfo.id,
  types: '0',
  message,
  time: new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }),
  name: AI_BOT_NAME,
  imgUrl: AI_BOT_AVATAR,
  extend: {
    isAi: true,
  }
})

const triggerAiReply = async (text) => {
  if (isPrivateChat.value) return
  if (!isBotTriggered(text)) return

  const question = extractBotQuestion(text)
  socket.emit('aiGroupStream', {
    groupId: String(props.frinedInfo.id || ''),
    question: question || '你好',
  })
}

const resolveItemAvatar = (imgUrl, fallback) => {
  if (imgUrl) {
    return resolveAvatarUrl(imgUrl)
  }
  return fallback
}

const escapeHtml = (value = '') => String(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;')

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const getTimeString = (value) => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

const normalizeChatList = (list = []) => (list || []).map((item, index) => {
  const normalized = normalizeMsgWithId(item, index)
  return {
    ...normalized,
    time: getTimeString(normalized.time),
  }
})

const renderTextMessage = (message) => {
  const safeText = escapeHtml(String(message || ''))
  const keyword = String(searchKeyword.value || '').trim()
  if (!isSearching.value || !keyword) {
    return safeText
  }

  const regex = new RegExp(`(${escapeRegex(keyword)})`, 'ig')
  return safeText.replace(regex, '<mark class="chat-highlight">$1</mark>')
}

const resetSearch = () => {
  isSearching.value = false
  searchKeyword.value = ''
  searchRange.value = []
  chatList.value = [...allChatList.value]
  scrollToBottom(false)
}

const handleSearch = async () => {
  if (!props.frinedInfo.id) {
    return
  }
  const keyword = String(searchKeyword.value || '').trim()
  const [startTime = '', endTime = ''] = Array.isArray(searchRange.value) ? searchRange.value : []
  if (!keyword && !startTime && !endTime) {
    ElMessage.info('请输入关键词或选择时间范围')
    return
  }

  searchLoading.value = true
  try {
    const response = props.frinedInfo.flag == 0
      ? await searchMsg(myId, props.frinedInfo.id, keyword, startTime, endTime, 0, 200)
      : await searchGroupMsg(myId, props.frinedInfo.id, keyword, startTime, endTime, 0, 200)

    const result = normalizeChatList(response?.result || [])
    chatList.value = result
    isSearching.value = true
    scrollToBottom(false)
  } catch (error) {
    ElMessage.error('检索失败，请稍后重试')
  } finally {
    searchLoading.value = false
  }
}

const trySendGroupFirstMsg = () => {
  if (hasSentGroupGreeting.value) {
    console.log('已经发送过群欢迎语了，不再发送')
    return
  }

  if (Number(props.frinedInfo.flag || 0) !== 1) {
    console.log('当前不是群聊，不发送群欢迎语')
    return
  }

  const routeGroupId = props.routeGroupId

  if (!routeGroupId) {
    console.log('路由中没有 groupId 参数，不发送群欢迎语')
    return
  }

  if (String(routeGroupId) !== String(props.frinedInfo.id)) {
    console.log('路由中的 groupId 与当前聊天的群 ID 不匹配，不发送群欢迎语')
    return
  }

  // 只有群聊历史为空时，才自动发送首次欢迎语，避免重复进入页面反复发送。
  if (chatList.value.length > 0) {
    console.log('当前群聊已有历史消息，不自动发送群欢迎语')
    return
  }

  hasSentGroupGreeting.value = true

  const newMsg = {
    id: createLocalMsgId(),
    fromId: myId,
    toId: routeGroupId,
    types: "0",
    message: "大家好，欢迎来到群聊！",
    time: new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }),
    name: store.name,
    imgUrl: store.imgUrl
  };

  // 添加到本地消息列表
  sendMsg(newMsg);
  sendSocket(newMsg);
}

const gid = ref('');

//当点击的好友改变时，根据用户与好友的id获取对应的信息列表，渲染不同的聊天页面
watch([() => props.frinedInfo.id, () => props.frinedInfo.flag], async () => {
  if (!props.frinedInfo.id) {
    chatList.value = [];
    allChatList.value = [];
    return;
  }

  const msgList = props.frinedInfo.flag == 0
    ? await getMsg(myId, props.frinedInfo.id)
    : await getGroupMsg(myId, props.frinedInfo.id);

  if (props.frinedInfo.flag == 1) {
    gid.value = props.frinedInfo.id
  }

  const normalizedList = normalizeChatList(msgList || [])
  allChatList.value = normalizedList
  chatList.value = [...normalizedList]
  isSearching.value = false
  searchKeyword.value = ''
  searchRange.value = []

  // 立即跳到底部, 不要滚动动画
  scrollToBottom(false);

  // 历史消息加载完成后再发送建群欢迎语，避免被异步覆盖
  trySendGroupFirstMsg()
}, { immediate: true });


const myImgUrl = computed(() => resolveAvatarUrl(store.imgUrl))
//好友头像
const headUrl = computed(() =>
  resolveAvatarUrl(props.frinedInfo.imgUrl)
)

onMounted(() => {
  receiveSocket()
})

onBeforeUnmount(() => {
  socket.off('msg', handlePrivateMsg)
  socket.off('groupMsg', handleGroupMsg)
  socket.off('aiStreamStart', handleAiStreamStart)
  socket.off('aiStreamDelta', handleAiStreamDelta)
  socket.off('aiStreamEnd', handleAiStreamEnd)
  socket.off('aiStreamError', handleAiStreamError)
})

let inputMsg = ref("");
let showEmoji = ref(false);

// 发送信息
function sendMsg(msgList) {
  const normalizedMsg = normalizeChatList([msgList])[0]
  allChatList.value.push(normalizedMsg)
  if (!isSearching.value) {
    chatList.value.push(normalizedMsg)
  }
  scrollToBottom(true); // 平滑滚动到最新消息
}

//---------发送文本信息--------------
const sendText = async () => {
  if (!inputMsg.value.trim()) {
    ElMessage.warning("消息不能为空");
    return;
  }

  if (isSearching.value) {
    resetSearch()
  }

  const rawText = inputMsg.value.trim()

  // 构造新消息对象
  const newMsg = {
    fromId: myId,
    toId: props.frinedInfo.id,
    types: "0",
    message: rawText,
    time: new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false // 使用24小时制
    }),
    name: store.name,
    imgUrl: store.imgUrl
  };

  // 添加到本地消息列表
  sendMsg(newMsg);
  sendSocket(newMsg)

  // 清空输入框
  inputMsg.value = "";
  showEmoji.value = false;

  await triggerAiReply(rawText)
};
//---------发送文本信息--------------

//---------发送表情--------------
const sendEmoji = (item) => {
  if (isSearching.value) {
    resetSearch()
  }

  const newMsg = {
    fromId: myId,
    toId: props.frinedInfo.id,
    types: "1",
    message: item,
    time: new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false // 使用24小时制
    }),
    name: store.name,
    imgUrl: store.imgUrl,
    extend: {
      imgType: 1,
    }
  };
  sendMsg(newMsg);
  sendSocket(newMsg);
  clickEmoji();
}
//---------发送表情--------------

//---------发送图片--------------
const baseURL = `${API_BASE_URL}/`
const sendImg = async (e) => {
  if (isSearching.value) {
    resetSearch()
  }

  const files = e.target.files;
  if (!files || files.length === 0) return;

  // 上传所有文件并等待完成
  const uploadResults = await Promise.all(
    Array.from(files).map(async (file) => {
      // 1. 上传到服务器
      // 将文件按日期存储
      const dayNow = new Date().toLocaleDateString().replaceAll('/', '.')
      const res = await uploadImg(dayNow + '/img', file);

      // 从服务器响应中获取文件名（假设响应结构为 res.data.files[0].filename）
      const serverFilename = res.files[0].filename;

      // 构造可直接访问的图片 URL（根据实际服务器配置调整路径）
      const imageUrl = res.files[0].url || baseURL + res.files[0].relativePath;

      return {
        message: imageUrl,    // 使用服务器 URL
        filename: serverFilename
      };
    })
  );

  // 创建消息对象
  uploadResults.forEach(result => {
    const newMsg = {
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 11), // 时间戳 + 随机字符串
      fromId: myId,
      toId: props.frinedInfo.id,
      types: "1",
      message: result.message, // 这里已经是服务器 URL
      time: new Date().toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }),
      name: store.name,
      imgUrl: store.imgUrl,
      extend: {
        imgType: 0,
        serverFilename: result.filename // 保存服务器返回的文件名
      }
    };

    sendMsg(newMsg);
    sendSocket(newMsg);
  });
}
//---------发送图片--------------

//---------发送文件--------------
const sendFile = async (e) => {
  if (isSearching.value) {
    resetSearch()
  }

  const files = e.target.files;
  console.log(files);

  if (!files || files.length === 0) return;

  // 上传所有文件并等待完成
  const uploadResults = await Promise.all(
    Array.from(files).map(async (file) => {
      // 1. 上传到服务器
      // 将文件按日期存储
      const dayNow = new Date().toLocaleDateString().replaceAll('/', '.')
      const res = await uploadImg(dayNow + '/file', file);

      const serverFilename = files[0].name;

      // 构造可直接访问的图片 URL
      const fileUrl = res.files[0].url || baseURL + res.files[0].relativePath;

      const fileName = file.name;
      const ext = fileName.split('.').pop().toLowerCase();
      let fileType = 0;
      if (['doc', 'docx'].includes(ext)) {
        fileType = 1;
      } else if (['xls', 'xlsx'].includes(ext)) {
        fileType = 2;
      } else if (['ppt', 'pptx'].includes(ext)) {
        fileType = 3;
      } else if (ext === 'pdf') {
        fileType = 4;
      } else if (['zip', 'rar', '7z'].includes(ext)) {
        fileType = 5;
      } else if (ext === 'txt') {
        fileType = 6;
      }

      return {
        message: fileUrl,
        filename: serverFilename,
        fileType: fileType,
        fileSize: res.files[0].size
      };
    })
  );

  // 创建消息对象
  uploadResults.forEach(result => {

    const newMsg = {
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 11), // 时间戳 + 随机字符串
      fromId: myId,
      toId: props.frinedInfo.id,
      types: "2",
      message: result.message, // 这里已经是服务器 URL
      time: new Date().toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }),
      name: store.name,
      imgUrl: store.imgUrl,
      extend: {
        fileType: result.fileType,
        serverFilename: result.filename, // 保存服务器返回的文件名
        fileSize: result.fileSize
      }
    };

    console.log(newMsg.message);

    sendMsg(newMsg);
    sendSocket(newMsg);
  });
}
//---------发送文件--------------

const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

const previewList = computed(() => {
  return chatList.value
    .filter(item => item.types === '1') // 只保留图片类型
    .map(item => item.message)          // 提取图片地址
})

// 查找当前图片在预览数组中的位置
const findPreviewIndex = (currentIndex) => {
  return chatList.value
    .slice(0, currentIndex) // 截取当前项之前的数组
    .filter(item => item.types === '1') // 只保留图片项
    .length // 结果即为当前图片在预览数组中的索引
}

function sendSocket(msg) {
  scrollToBottom(true);
  // 添加强制滚动
  if (props.frinedInfo.flag == 0) {
    // 一对一消息 
    socket.emit('msg', msg, props.frinedInfo.id)
    judgeMsg(msg)
  } else {
    // 群消息
    socket.emit('groupMsg', msg, props.frinedInfo.id)
    judgeMsg(msg)
  }
}



const receiveSocket = async () => {
  socket.on('msg', handlePrivateMsg)
  socket.on('groupMsg', handleGroupMsg)
  socket.on('aiStreamStart', handleAiStreamStart)
  socket.on('aiStreamDelta', handleAiStreamDelta)
  socket.on('aiStreamEnd', handleAiStreamEnd)
  socket.on('aiStreamError', handleAiStreamError)
}

// AI 流式回复开始时，创建一个新的 AI 消息对象并添加到消息列表中
const handleAiStreamStart = ({ streamId, groupId }) => {
  if (String(groupId || '') !== String(props.frinedInfo.id || '')) return

  const aiMsg = createAiTextMsg('')
  aiMsg.extend = {
    ...aiMsg.extend,
    streamId,
    streaming: true,
  }
  sendMsg(aiMsg)
}

// AI 流式回复过程中，每当收到新的文本增量时，找到对应的 AI 消息对象并更新其内容
const handleAiStreamDelta = ({ streamId, groupId, delta }) => {
  if (String(groupId || '') !== String(props.frinedInfo.id || '')) return
  if (!delta) return

  const target = findStreamingAiMsg(streamId)
  if (!target) return

  target.message = `${target.message || ''}${delta}`
  scrollToBottom(true)
}

const handleAiStreamEnd = ({ streamId, groupId, message }) => {
  if (String(groupId || '') !== String(props.frinedInfo.id || '')) return

  const target = findStreamingAiMsg(streamId)
  if (!target) return

  target.message = message || target.message || '我暂时没有生成有效回复，请稍后再试。'
  target.extend = {
    ...target.extend,
    streaming: false,
  }
  judgeMsg(target)
}

const handleAiStreamError = ({ streamId, groupId, message }) => {
  if (String(groupId || '') !== String(props.frinedInfo.id || '')) return

  if (streamId) {
    const target = findStreamingAiMsg(streamId)
    if (target) {
      target.message = message || '抱歉，我现在有点忙，请稍后再问我。'
      target.extend = {
        ...target.extend,
        streaming: false,
      }
      judgeMsg(target)
      return
    }
  }

  const errorReply = createAiTextMsg(message || '抱歉，我现在有点忙，请稍后再问我。')
  sendMsg(errorReply)
  judgeMsg(errorReply)
}

const handlePrivateMsg = (msg, fromId) => {
  if (props.frinedInfo.flag != 0) return
  if (String(fromId) == String(props.frinedInfo.id)) {
    sendMsg(msg)
    judgeMsg(msg)
  }
}

const handleGroupMsg = (msg, fromId, groupId) => {
  if (props.frinedInfo.flag == 0) return
  if (String(groupId) == String(props.frinedInfo.id)) {
    sendMsg(msg)
    judgeMsg(msg)
  }
}

//判断发送或收到的信息是什么类型的，并将其传给父组件
const judgeMsg = (msg) => {
  if (!msg) return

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

  const targetId = props.frinedInfo.flag == 0
    ? (msg.fromId === myId ? msg.toId : msg.fromId)
    : props.frinedInfo.id

  emit('showWhatMsg', {
    id: targetId,
    msg: whatMsg,
    time: msg.time,
  });
}

//关闭表情标签框
const clickEmoji = () => {
  showEmoji.value = !showEmoji.value;
}

const emit = defineEmits(['personCardSort', 'showWhatMsg', 'group-removed']);

const handleGroupRemoved = (payload) => {
  drawer.value = false
  emit('group-removed', payload)
}


// 发送语音
const callMode = ref('video')

const telephone = () => {
  if (!isPrivateChat.value) {
    ElMessage.info('群聊暂不支持音视频通话')
    return
  }
  callMode.value = 'audio'
  emitter.emit('open-global-call', {
    targetId: String(props.frinedInfo.id || ''),
    mode: callMode.value,
  })
}


const chatContent = ref(null);

// 聊天框滚动
const scrollToBottom = (smooth = true) => {
  nextTick(() => {
    if (chatContent.value) {
      // 在消息列表更新后调用 scrollToBottom 来平滑滚动到底部
      if (smooth) {
        chatContent.value.scrollTo({
          top: chatContent.value.scrollHeight,
          behavior: 'smooth'
        });
        // 进入聊天框时，聊天记录较多，直接跳到底部，不要滚动动画
      } else {
        chatContent.value.scrollTop = chatContent.value.scrollHeight;
      }
    }
  });
};

const video = () => {
  if (!isPrivateChat.value) {
    ElMessage.info('群聊暂不支持音视频通话')
    return
  }
  callMode.value = 'video'
  emitter.emit('open-global-call', {
    targetId: String(props.frinedInfo.id || ''),
    mode: callMode.value,
  })
}

const drawer = ref(false)

</script>

<style lang="scss" scoped>
.chat-window {
  width: 100%;
  height: 100%;
  margin-left: 20px;
  position: relative;

  .top {
    margin-bottom: 50px;
    width: 100%;
    height: 60px;
    margin-top: 10px;
    margin-bottom: 40px;

    // &::after {
    //   content: "";
    //   display: block;
    //   clear: both;
    // }

    .head-pic {
      float: left;
    }

    .info-detail {
      float: left;
      margin: 5px 20px 0;

      .name {
        font-size: 20px;
        font-weight: 600;
        color: #fff;
      }

      .detail {
        color: #9e9e9e;
        font-size: 12px;
        margin-top: 2px;
      }
    }

    .other-fun {
      margin-top: 20px;
      float: right;

      span {
        margin-left: 30px;
        cursor: pointer;
      }

      // .icon-tupian {

      // }
      input {
        display: none;
      }
    }
  }

  .botoom {
    width: 100%;
    height: 70vh;
    background-color: rgb(50, 54, 68);
    border-radius: 20px;
    padding: 20px;
    box-sizing: border-box;
    position: relative;

    .search-toolbar {
      // background-color: #fff;
      display: flex;
      gap: 10px;
      padding: 10px 10px 10px;
      align-items: center;
      // border-bottom: #9e9e9e 1px solid;
      // border-right: #9e9e9e 1px solid;
      // border-left: #9e9e9e 1px solid;
      // border: #9e9e9e 1px solid;


      .search-keyword {
        width: 220px;
      }
    }

    .search-meta {
      margin: 0 20px;
      color: rgb(150, 158, 180);
      font-size: 12px;
    }

    .chat-content {
      width: 100%;
      height: 85%;
      overflow-y: scroll;
      padding: 20px;
      box-sizing: border-box;

      &::-webkit-scrollbar {
        width: 0;
        /* Safari,Chrome 隐藏滚动条 */
        height: 0;
        /* Safari,Chrome 隐藏滚动条 */
        display: none;
        /* 移动端、pad 上Safari，Chrome，隐藏滚动条 */
      }

      :deep(mark.chat-highlight) {
        background: rgb(255, 210, 69);
        color: rgb(45, 45, 45);
        border-radius: 4px;
        padding: 0 2px;
      }

      .chat-wrapper {
        position: relative;
        word-break: break-all;

        .chat-friend {
          width: 100%;
          float: left;
          margin-bottom: 20px;
          display: flex;
          flex-direction: column;
          justify-content: flex-start;
          align-items: flex-start;

          .chat-text {
            max-width: 90%;
            padding: 20px;
            border-radius: 20px 20px 20px 5px;
            background-color: rgb(56, 60, 75);
            color: #fff;

            &:hover {
              background-color: rgb(39, 42, 55);
            }

            &.ai-text {
              background: linear-gradient(135deg, rgb(23, 138, 248), rgb(45, 197, 177));
            }

            &.ai-text:hover {
              background: linear-gradient(135deg, rgb(17, 119, 214), rgb(34, 171, 153));
            }
          }

          .chat-img {
            img {
              width: 100px;
              height: 100px;
            }
          }

          .info-time {
            margin: 10px 0;
            color: #fff;
            font-size: 14px;

            img {
              width: 30px;
              height: 30px;
              border-radius: 50%;
              vertical-align: middle;
              margin-right: 10px;
            }

            span:last-child {
              color: rgb(101, 104, 115);
              margin-left: 10px;
              vertical-align: middle;
            }
          }
        }

        .chat-me {
          width: 100%;
          float: right;
          margin-bottom: 20px;
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          align-items: flex-end;

          .chat-text {
            float: right;
            max-width: 90%;
            padding: 20px;
            border-radius: 20px 20px 5px 20px;
            background-color: rgb(29, 144, 245);
            color: #fff;

            &:hover {
              background-color: rgb(26, 129, 219);
            }
          }

          .chat-img {
            img {
              max-width: 300px;
              max-height: 200px;
              border-radius: 10px;
            }
          }

          .info-time {
            margin: 10px 0;
            color: #fff;
            font-size: 14px;
            display: flex;
            justify-content: flex-end;

            img {
              width: 30px;
              height: 30px;
              border-radius: 50%;
              vertical-align: middle;
              margin-left: 10px;
            }

            span {
              line-height: 30px;
            }

            span:first-child {
              color: rgb(101, 104, 115);
              margin-right: 10px;
              vertical-align: middle;
            }
          }
        }
      }
    }

    .chatInputs {
      width: 90%;
      position: absolute;
      bottom: 0;
      margin: 3%;
      display: flex;

      .boxinput {
        width: 50px;
        height: 50px;
        background-color: rgb(66, 70, 86);
        border-radius: 15px;
        border: 1px solid rgb(80, 85, 103);
        position: relative;
        cursor: pointer;

        img {
          width: 30px;
          height: 30px;
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
        }
      }

      .emoji {
        transition: 0.3s;

        &:hover {
          background-color: rgb(46, 49, 61);
          border: 1px solid rgb(71, 73, 82);
        }
      }

      .inputs {
        width: 90%;
        height: 50px;
        background-color: rgb(66, 70, 86);
        border-radius: 15px;
        border: 2px solid rgb(34, 135, 225);
        padding: 10px;
        box-sizing: border-box;
        transition: 0.2s;
        font-size: 16px;
        color: #fff;
        font-weight: 100;
        margin: 0 20px;

        &:focus {
          outline: none;
        }
      }

      .send {
        background-color: rgb(29, 144, 245);
        border: 0;
        transition: 0.3s;
        box-shadow: 0px 0px 5px 0px rgba(0, 136, 255);

        &:hover {
          box-shadow: 0px 0px 10px 0px rgba(0, 136, 255);
        }
      }
    }
  }
}

.newIcon {
  margin-right: 30px;
  cursor: pointer;
  vertical-align: top;
}

.lastNewIcon {
  margin: 0 30px 0 0;
}

.phone {
  position: fixed;
  top: 0;
  left: 0;
  height: 90vh;
  width: 90vw;
  overflow: hidden;
  background-color: rgba(0, 0, 0, 0.5);
  border-radius: 15px;
}

.searchIcon {
  padding-top: 6px;
}
</style>
