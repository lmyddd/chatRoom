<template>
  <div class="video-call-container" :class="{ collapsed: !shouldDisplay }">
    <video ref="remoteVideo" class="remote-video" autoplay playsinline :class="{ hidden: !isVideoMode }"></video>

    <video ref="localVideo" class="local-video" autoplay playsinline muted :class="{ hidden: !isVideoMode }"></video>

    <div v-if="!isVideoMode" class="audio-placeholder">
      <div class="audio-title">语音通话中</div>
      <div class="audio-subtitle">{{ statusText }}</div>
    </div>

    <div class="status-pill">{{ statusText }}</div>

    <div class="incoming-panel" v-if="isRinging">
      <p>收到 {{ incomingModeText }} 通话请求</p>
      <div class="incoming-actions">
        <button class="control-btn accept-btn" @click="acceptCall">接听</button>
        <button class="control-btn reject-btn" @click="rejectCall('rejected')">拒绝</button>
      </div>
    </div>

    <div class="controls">
      <template v-if="isIdle">
        <button @click="initiateCall('audio')" class="control-btn start-call">语音</button>
        <button @click="initiateCall('video')" class="control-btn start-call">视频</button>
      </template>

      <template v-else>
        <button @click="toggleMic" class="control-btn" :disabled="!localStream">
          <font-awesome-icon :icon="micIcon" />
        </button>
        <button @click="toggleCamera" class="control-btn" :disabled="!localStream || !isVideoMode">
          <font-awesome-icon :icon="cameraIcon" />
        </button>
        <button @click="hangup" class="control-btn end-call" :class="{ 'cancel-call': isDialing }">
          <img src="../assets/img/phone.png" alt="">
        </button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, computed, watch } from 'vue'
import { useAuthStore } from '@/stores/Auth';
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import {
  faMicrophone,
  faMicrophoneSlash,
  faVideo,
  faVideoSlash
} from '@fortawesome/free-solid-svg-icons'
import { socket } from '@/socket';
import { ElMessage } from 'element-plus';


const remoteVideo = ref(null) // 远程媒体流

const store = useAuthStore()

const props = defineProps({
  targetId: {
    type: String,
    default: ''
  },
  initialMode: {
    type: String,
    default: 'video'
  },
  autoStartSignal: {
    type: Number,
    default: 0
  },
  hideWhenIdle: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['idle'])

const myId = computed(() => String(store.id || ''))
const currentCall = ref('')
const callMode = ref(props.initialMode === 'audio' ? 'audio' : 'video') // 通话模式
const callStatus = ref('idle') // idle | calling | ringing | connecting | connected | ending // 通话状态

const callTimeout = ref(null)
const closeDelayTimeout = ref(null)

const peerConnection = ref(null)
const pendingCandidates = ref([])

// 麦克风和摄像头状态
const isMicMuted = ref(false)
const isCameraOff = ref(false)
const micIcon = computed(() => isMicMuted.value ? faMicrophoneSlash : faMicrophone)
const cameraIcon = computed(() => isCameraOff.value ? faVideoSlash : faVideo)

const isVideoMode = computed(() => callMode.value === 'video')
const isIdle = computed(() => callStatus.value === 'idle')
const isDialing = computed(() => callStatus.value === 'calling')
const isRinging = computed(() => callStatus.value === 'ringing') // 是否有来电
const endingText = ref('')
const shouldDisplay = computed(() => {
  if (!props.hideWhenIdle) return true
  return callStatus.value !== 'idle'
})

// 来电提示文本
const incomingModeText = computed(() => (callMode.value === 'audio' ? '语音' : '视频'))
// 通话状态文本
const statusText = computed(() => {
  if (callStatus.value === 'calling') return `正在呼叫${incomingModeText.value}`
  if (callStatus.value === 'ringing') return `来电：${incomingModeText.value}`
  if (callStatus.value === 'connecting') return '正在建立连接'
  if (callStatus.value === 'connected') return `${incomingModeText.value}通话中`
  if (callStatus.value === 'ending') return endingText.value || '通话已结束'
  return '未通话'
})

const clearCallTimeout = () => {
  if (callTimeout.value) {
    clearTimeout(callTimeout.value)
    callTimeout.value = null
  }
}

const clearCloseDelayTimeout = () => {
  if (closeDelayTimeout.value) {
    clearTimeout(closeDelayTimeout.value)
    closeDelayTimeout.value = null
  }
}

const closeAfterNotice = (text = '通话已结束', delay = 2500) => {
  clearCallTimeout()
  clearCloseDelayTimeout()
  endingText.value = text
  callStatus.value = 'ending'
  closeDelayTimeout.value = setTimeout(() => {
    cleanupCallState()
  }, delay)
}


const localStream = ref(null)
const localVideo = ref(null) // 本地媒体流
const initLocalStream = async (mode = 'video') => {
  const needVideo = mode === 'video'

  // 如果已经有媒体流了，先停止
  if (localStream.value) {
    localStream.value.getTracks().forEach((track) => track.stop())
    localStream.value = null
  }

  try {
    localStream.value = await navigator.mediaDevices.getUserMedia({
      video: needVideo,
      audio: true
    });

    if (localVideo.value) {
      localVideo.value.srcObject = localStream.value;
    }

    isMicMuted.value = false
    isCameraOff.value = !needVideo
  } catch (error) {
    ElMessage.error(needVideo ? '无法访问摄像头和麦克风，请检查权限设置' : '无法访问麦克风，请检查权限设置');
    console.error('获取媒体设备失败:', error);
    throw error
  }
};

// 创建RTCPeerConnection并添加媒体流
const configuration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
  ]
};
const createPeerConnection = () => {
  if (!localStream.value) {
    throw new Error('本地媒体流未初始化')
  }

  if (peerConnection.value) {
    peerConnection.value.close();
  }

  peerConnection.value = new RTCPeerConnection(configuration);

  localStream.value.getTracks().forEach(track => {
    peerConnection.value.addTrack(track, localStream.value);
  });

  // 监听ICE候选事件，收集候选并发送给对方
  peerConnection.value.onicecandidate = ({ candidate }) => {
    if (candidate && currentCall.value) {
      socket.emit('ice-candidate', {
        toId: currentCall.value,
        candidate: candidate.toJSON()
      });
    }
  };

  // 监听远程媒体流
  peerConnection.value.ontrack = (event) => {
    if (remoteVideo.value) {
      remoteVideo.value.srcObject = event.streams[0];
    }
  };

  // 监听连接状态变化，connected 置状态，failed/disconnected/closed 清理。
  peerConnection.value.onconnectionstatechange = () => {
    const state = peerConnection.value?.connectionState
    if (state === 'connected') {
      callStatus.value = 'connected'
    }
    if (state === 'failed' || state === 'disconnected' || state === 'closed') {
      cleanupCallState()
    }
  };
};

// 处理在PeerConnection未就绪前收到的ICE候选
const flushPendingCandidates = async () => {
  if (!peerConnection.value || !pendingCandidates.value.length) return
  const list = [...pendingCandidates.value]
  pendingCandidates.value = []

  for (const candidate of list) {
    try {
      await peerConnection.value.addIceCandidate(new RTCIceCandidate(candidate))
    } catch (error) {
      console.error('添加缓存ICE候选失败:', error)
    }
  }
}

// 清理通话状态和资源
const cleanupCallState = () => {
  const previousStatus = callStatus.value
  clearCallTimeout()
  clearCloseDelayTimeout()
  callStatus.value = 'idle'
  endingText.value = ''
  currentCall.value = ''
  pendingCandidates.value = []

  if (peerConnection.value) {
    peerConnection.value.close()
    peerConnection.value = null
  }

  if (remoteVideo.value) {
    remoteVideo.value.srcObject = null
  }

  if (localStream.value) {
    localStream.value.getTracks().forEach((track) => track.stop())
    localStream.value = null
  }

  if (localVideo.value) {
    localVideo.value.srcObject = null
  }

  isMicMuted.value = false
  isCameraOff.value = callMode.value === 'audio'

  if (previousStatus !== 'idle') {
    emit('idle')
  }
}

// 发起通话
const initiateCall = async (mode = 'video') => {
  if (!props.targetId) {
    ElMessage.warning('请选择通话对象')
    return
  }

  if (callStatus.value !== 'idle') {
    ElMessage.info('当前已有通话，请先结束')
    return
  }

  callMode.value = mode === 'audio' ? 'audio' : 'video'
  callStatus.value = 'calling'
  currentCall.value = String(props.targetId)

  try {
    await initLocalStream(callMode.value)
  } catch (_error) {
    cleanupCallState()
    return
  }

  socket.emit('initiate-call', {
    toId: currentCall.value,
    callType: callMode.value,
  });

  clearCallTimeout()
  callTimeout.value = setTimeout(() => {
    if (callStatus.value === 'calling') {
      socket.emit('cancel-call', { toId: currentCall.value })
      ElMessage.warning('对方暂时未接听')
      cleanupCallState()
    }
  }, 30000)
}

// 开始通话
const startCall = async () => {
  if (!currentCall.value) return
  if (!localStream.value) {
    await initLocalStream(callMode.value)
  }

  createPeerConnection();
  callStatus.value = 'connecting'

  try {
    const offer = await peerConnection.value.createOffer();
    await peerConnection.value.setLocalDescription(offer);
    socket.emit('offer', {
      toId: currentCall.value,
      offer,
    });
  } catch (error) {
    ElMessage.error('发起通话失败')
    console.error('创建Offer失败:', error);
    cleanupCallState()
  }
}

// 接听来电
const acceptCall = async () => {
  if (callStatus.value !== 'ringing' || !currentCall.value) return

  try {
    await initLocalStream(callMode.value)
    callStatus.value = 'connecting'
    socket.emit('accept-call', { toId: currentCall.value })
  } catch (_error) {
    cleanupCallState()
  }
}

// 拒绝来电
const rejectCall = (reason = 'rejected') => {
  if (!currentCall.value) return
  socket.emit('reject-call', { toId: currentCall.value, reason })
  closeAfterNotice('已拒绝通话')
}

// 挂断通话
const hangup = () => {
  if (!currentCall.value) {
    cleanupCallState()
    return
  }

  if (callStatus.value === 'calling') {
    socket.emit('cancel-call', { toId: currentCall.value })
  } else {
    socket.emit('end-call', { toId: currentCall.value })
  }

  closeAfterNotice('已挂断通话')
}

function toggleMic() {
  if (!localStream.value) return
  isMicMuted.value = !isMicMuted.value
  localStream.value.getAudioTracks().forEach(track => {
    track.enabled = !isMicMuted.value
  })
}

function toggleCamera() {
  if (!localStream.value || !isVideoMode.value) return

  const tracks = localStream.value.getVideoTracks()
  if (!tracks.length) {
    ElMessage.info('当前是语音模式，未启用摄像头')
    return
  }

  isCameraOff.value = !isCameraOff.value
  tracks.forEach(track => {
    track.enabled = !isCameraOff.value
  })
}

// 处理收到的通话请求
const onInitiateCall = ({ fromId, callType }) => {
  const from = String(fromId || '')
  if (!from || from === myId.value) return

  if (callStatus.value !== 'idle') {
    socket.emit('reject-call', { toId: from, reason: 'busy' })
    return
  }

  callMode.value = callType === 'audio' ? 'audio' : 'video'
  currentCall.value = from
  callStatus.value = 'ringing'
}

// 处理对方接听通话
const onCallAccepted = async ({ fromId }) => {
  if (callStatus.value !== 'calling') return
  if (String(fromId || '') !== currentCall.value) return

  clearCallTimeout()
  await startCall()
}

const onOffer = async ({ fromId, offer }) => {
  if (!offer) return
  const from = String(fromId || '')
  if (!from) return

  if (!currentCall.value) {
    currentCall.value = from
  }

  if (from !== currentCall.value) return

  try {
    if (!localStream.value) {
      await initLocalStream(callMode.value)
    }

    createPeerConnection();
    await peerConnection.value.setRemoteDescription(new RTCSessionDescription(offer));
    await flushPendingCandidates()

    const answer = await peerConnection.value.createAnswer();
    await peerConnection.value.setLocalDescription(answer);

    socket.emit('answer', {
      toId: from,
      answer,
    });

    callStatus.value = 'connected'
  } catch (error) {
    ElMessage.error('接听通话失败')
    console.error('处理Offer失败:', error);
    cleanupCallState()
  }
}

const onAnswer = async ({ fromId, answer }) => {
  const from = String(fromId || '')
  if (!peerConnection.value || from !== currentCall.value || !answer) return;

  try {
    await peerConnection.value.setRemoteDescription(new RTCSessionDescription(answer));
    await flushPendingCandidates()
    callStatus.value = 'connected'
  } catch (error) {
    console.error('设置Answer失败:', error)
    cleanupCallState()
  }
}

const onIceCandidate = async (candidate) => {
  if (!candidate) return

  if (
    peerConnection.value
    && peerConnection.value.remoteDescription
    && peerConnection.value.remoteDescription.type
  ) {
    try {
      await peerConnection.value.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (error) {
      console.error('添加ICE候选失败:', error);
    }
    return
  }

  pendingCandidates.value.push(candidate)
}

const onRejectCall = ({ reason }) => {
  if (reason === 'busy') {
    ElMessage.warning('对方正在通话中')
    closeAfterNotice('对方忙线中')
  } else {
    ElMessage.info('对方已拒绝通话')
    closeAfterNotice('对方已拒绝通话')
  }
}

const onCallCanceled = () => {
  ElMessage.info('对方已取消通话')
  closeAfterNotice('对方已取消通话')
}

// 对方无法接听（离线/忙线）
const onCallUnavailable = ({ reason }) => {
  if (reason === 'offline') {
    ElMessage.warning('对方当前不在线')
    closeAfterNotice('对方不在线')
  } else {
    ElMessage.warning('对方正在忙线中')
    closeAfterNotice('对方忙线中')
  }
}

const onEndCall = ({ reason }) => {
  if (reason === 'disconnect') {
    ElMessage.warning('对方已离线，通话结束')
    closeAfterNotice('对方已离线，通话结束')
    return
  }
  closeAfterNotice('对方已挂断通话')
}

onMounted(() => {
  socket.on('initiate-call', onInitiateCall)
  socket.on('call-accepted', onCallAccepted)
  socket.on('offer', onOffer)
  socket.on('answer', onAnswer)
  socket.on('ice-candidate', onIceCandidate)
  socket.on('reject-call', onRejectCall)
  socket.on('call-canceled', onCallCanceled)
  socket.on('call-unavailable', onCallUnavailable)
  socket.on('end-call', onEndCall)
});

watch(
  () => props.autoStartSignal,
  async () => {
    if (!props.targetId) return
    await initiateCall(props.initialMode)
  }
)

onBeforeUnmount(() => {
  if (callStatus.value !== 'idle' && currentCall.value) {
    if (callStatus.value === 'calling') {
      socket.emit('cancel-call', { toId: currentCall.value })
    } else {
      socket.emit('end-call', { toId: currentCall.value })
    }
  }

  socket.off('initiate-call', onInitiateCall)
  socket.off('call-accepted', onCallAccepted)
  socket.off('offer', onOffer)
  socket.off('answer', onAnswer)
  socket.off('ice-candidate', onIceCandidate)
  socket.off('reject-call', onRejectCall)
  socket.off('call-canceled', onCallCanceled)
  socket.off('call-unavailable', onCallUnavailable)
  socket.off('end-call', onEndCall)

  cleanupCallState()
});
</script>

<style scoped>
.video-call-container {
  position: relative;
  left: 25vw;
  top: 15vh;
  width: 45vw;
  height: 55vh;
  background: #000;
  border-radius: 8px;
  overflow: hidden;
}

.video-call-container.collapsed {
  display: none;
}

.remote-video {
  width: 100%;
  height: 100%;
  object-fit: contain;
  overflow: hidden;
  background: #090909;
}

.local-video {
  position: absolute;
  bottom: 20px;
  right: 20px;
  width: 200px;
  height: 150px;
  border: 2px solid #fff;
  border-radius: 8px;
  object-fit: cover;
}

.hidden {
  display: none;
}

.audio-placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: #fff;
  background: radial-gradient(circle at center, #1f2937 0%, #030712 70%);
}

.audio-title {
  font-size: 28px;
  font-weight: 700;
}

.audio-subtitle {
  margin-top: 12px;
  color: #d1d5db;
}

.status-pill {
  position: absolute;
  top: 16px;
  left: 16px;
  color: #fff;
  background: rgba(0, 0, 0, 0.45);
  padding: 8px 12px;
  border-radius: 999px;
  font-size: 12px;
  z-index: 3;
}

.incoming-panel {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 4;
  width: 320px;
  max-width: calc(100% - 32px);
  padding: 18px;
  border-radius: 14px;
  background: rgba(17, 24, 39, 0.85);
  color: #fff;
  text-align: center;
}

.incoming-actions {
  margin-top: 14px;
  display: flex;
  gap: 12px;
  justify-content: center;
}

.controls {
  position: absolute;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 20px;
  padding: 15px;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 30px;
}

.control-btn {
  min-width: 50px;
  height: 50px;
  border-radius: 50%;
  border: none;
  background: #fff;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
}

.control-btn:hover {
  transform: scale(1.1);
}

.control-btn.end-call {
  background: #ff4d4d;
  color: white;
}

.control-btn.cancel-call {
  background: #f59e0b;
  color: #fff;
}

.control-btn.start-call {
  background: #67C23A;
  color: white;
  width: auto;
  border-radius: 24px;
  padding: 0 18px;
}

.accept-btn {
  background: rgb(103, 194, 58);
  color: #fff;
  width: auto;
  height: 30px;
  border-radius: 10px;
  padding: 0 16px;
}

.reject-btn {
  background: rgb(245, 108, 108);
  color: #fff;
  width: auto;
  height: 30px;
  border-radius: 10px;
  padding: 0 16px;
}

.control-btn img {
  width: 25px;
  height: 25px;
}

.control-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 900px) {
  .video-call-container {
    left: 5vw;
    top: 8vh;
    width: 90vw;
    height: 72vh;
  }

  .local-video {
    width: 120px;
    height: 90px;
  }
}
</style>
