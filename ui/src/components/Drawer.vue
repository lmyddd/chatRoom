<template>
  <el-drawer :model-value="props.drawer" @update:model-value="emit('update:drawer', $event)" title="群聊详细"
    :show-close="false" modal-class="custom-drawer" body-class="custom-body" header-class="custom-header"
    @close="emit('update:drawer', false)" size="20%">
    <el-input v-model="searchData" style="width: 240px; margin: 20px 0 0 15px; background-color: rgb(39, 42, 55);"
      placeholder="搜索群成员" :suffix-icon="Search" />
    <div class="avatar-block-container">
      <div class="avatar-block" v-for="member in filterMembers" :key="member.userId">
        <el-avatar shape="square" :size="40" :src="member.avatar" />
        <p :title="member.name">
          {{ formatMemberName(member.name) }}
        </p>
      </div>
      <div class="avatar-block-img" v-if="isGOwner">
        <img src="../assets/img/addGroupUser.png" alt="添加成员" @click="dialogVisible = true">
        <p>添加</p>
      </div>
      <div class="avatar-block-img" v-if="isGOwner">
        <img src="../assets/img/deleteGroupUser.png" alt="删除成员" @click="deleteDialogVisible = true">
        <p>移出</p>
      </div>
    </div>
    <div class="groupInfo">
      <p class="info-title">群聊名称</p>
      <p class="info-p">{{ groupInfo.name }}</p>
      <p class="info-title">群聊ID</p>
      <p class="info-p">{{ groupInfo._id }}</p>
      <p class="info-title">创建时间</p>
      <p class="info-p">{{ formatTime }}</p>
      <p class="info-title">群公告</p>
      <p class="info-p">{{ groupInfo.notice }}</p>
    </div>
    <div class="quitBtn">
      <el-button type="danger" @click="handleQuitOrDismiss" v-if="isGOwner" text size="large">解散群聊</el-button>
      <el-button type="danger" @click="handleQuitOrDismiss" v-else text size="large">退出群聊</el-button>
    </div>
    <ManageGroup v-model:dialogVisible="dialogVisible" v-model:deleteDialogVisible="deleteDialogVisible"
      :members="members" :gid="props.gid" @members-updated="refreshGroupData" />
  </el-drawer>
</template>

<script setup>
import ManageGroup from "./ManageGroup..vue";
import { resolveAvatarUrl } from "@/utils/avatar";
import { Search } from "@element-plus/icons-vue";
import { ref, watch, onBeforeUnmount } from "vue";
import { getGroupMembers, getGroupInfo, quitGroup, dismissGroup } from "@/api/group";
import { showFriendInfo } from "@/api/friend";
import { computed } from "vue";
import { formatBirthday } from "@/utils/date";
import { useAuthStore } from "@/stores/Auth";
import { socket } from "@/socket";
import { ElMessage, ElMessageBox } from "element-plus";

const props = defineProps({
  drawer: {
    type: Boolean,
  },
  gid: {
    type: String,
  },
})

const emit = defineEmits(['update:drawer', 'group-removed'])

const members = ref([]);
const groupInfo = ref({});
const formatTime = computed(() => {
  return formatBirthday(groupInfo.value.time);
})


const user = useAuthStore();
const isGOwner = computed(() => {
  return groupInfo.value.userId === user.id;
})

const refreshGroupData = async () => {

  if (!props.gid) {
    members.value = [];
    groupInfo.value = {};
    return;
  }

  try {
    const groupMembersRes = await getGroupMembers(props.gid);
    const info = (await getGroupInfo(props.gid)) || {};
    const groupMembers = Array.isArray(groupMembersRes) ? groupMembersRes : [];

    const enrichedMembers = await Promise.all(
      groupMembers.map(async (member) => {
        try {
          const memberInfo = await showFriendInfo(member.userId);

          return {
            ...member,
            name: memberInfo?.name || member?.name || '',
            avatar: resolveAvatarUrl(memberInfo?.imgUrl || member?.imgUrl || ''),
          };
        } catch {
          return {
            ...member,
            name: member?.name || '',
            avatar: resolveAvatarUrl(member?.imgUrl || ''),
          };
        }
      })
    );

    members.value = enrichedMembers.sort((left, right) => {
      if (left.userId === info.userId) return -1;
      if (right.userId === info.userId) return 1;
      return 0;
    });
    groupInfo.value = info;
  } catch (error) {
    console.error('群聊详情加载失败:', error);
    members.value = [];
    groupInfo.value = {};
  }
}

watch(() => [props.gid, props.drawer], async ([gid, drawer]) => {
  if (!gid || !drawer) {
    return;
  }
  await refreshGroupData();
}, { immediate: true })

const handleGroupMemberChanged = async (payload = {}) => {
  const payloadGroupId = String(payload.groupId || '')
  if (!payloadGroupId || payloadGroupId !== String(props.gid || '')) {
    return
  }

  // 抽屉打开时收到成员变更事件，主动刷新成员列表。
  if (props.drawer) {
    await refreshGroupData()
  }
}

const handleGroupDismissed = (payload = {}) => {
  const payloadGroupId = typeof payload === 'object'
    ? String(payload.groupId || '')
    : String(payload || '')

  if (!payloadGroupId || payloadGroupId !== String(props.gid || '')) {
    return
  }

  // 当前查看的群被解散，直接关闭抽屉以避免展示失效数据。
  emit('update:drawer', false)
}

socket.on('groupMemberChanged', handleGroupMemberChanged)
socket.on('groupDismissed', handleGroupDismissed)

onBeforeUnmount(() => {
  socket.off('groupMemberChanged', handleGroupMemberChanged)
  socket.off('groupDismissed', handleGroupDismissed)
})

const searchData = ref('');
const filterMembers = computed(() => {
  const keyword = searchData.value.trim();

  if (!keyword) {
    return members.value;
  }

  return members.value.filter(item => item.name?.includes(keyword));
})


// 群成员名字处理
const formatMemberName = (name) => {
  if (!name) return '';
  return name.length > 5 ? `${name.slice(0, 5)}...` : name;
};

const dialogVisible = ref(false); // 添加群成员页面
const deleteDialogVisible = ref(false); // 删除群成员页面

// 退出或解散群聊
const handleQuitOrDismiss = async () => {
  if (!props.gid) {
    ElMessage.warning('群聊信息异常，请稍后重试')
    return
  }

  const actionText = isGOwner.value ? '解散群聊' : '退出群聊'
  const confirmText = isGOwner.value
    ? '解散后将删除群聊和历史消息，且不可恢复，是否继续？'
    : '退出后将不再接收该群消息，是否继续？'

  try {
    await ElMessageBox.confirm(confirmText, actionText, {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }

  try {
    const response = isGOwner.value
      ? await dismissGroup(String(user.id), String(props.gid))
      : await quitGroup(String(user.id), String(props.gid))

    if (response?.status !== 200) {
      ElMessage.error(response?.msg || `${actionText}失败`)
      return
    }

    // 前端仅处理本地 UI 收尾；实时广播由后端统一触发，避免重复通知。
    ElMessage.success(response?.msg || `${actionText}成功`)
    emit('group-removed', {
      gid: String(props.gid),
      action: isGOwner.value ? 'dismiss' : 'quit',
    })
    emit('update:drawer', false)
  } catch (error) {
    console.error(`${actionText}失败:`, error)
    ElMessage.error(`${actionText}失败，请稍后重试`)
  }
}


</script>


<style lang="scss">
.custom-drawer {
  border-radius: 16px;
}

.custom-header {
  background-color: rgb(39, 42, 55);
  margin: 0;
  padding: 20px 0 20px 20px;
  color: #fff;
  border-bottom: 2px solid rgb(56, 60, 75);
}

.el-drawer__title {
  font-size: 20px !important;
}

.custom-body {
  background-color: rgb(39, 42, 55);
}

.el-input__wrapper {
  background-color: rgb(39, 42, 55);
}

.avatar-block-container {
  margin-top: 35px;
  padding-left: 21px;
  overflow: hidden;
  border-bottom: 2px solid rgb(56, 60, 75);
}

.avatar-block {
  float: left;
  margin: 5px 21px 10px 0;
  flex-direction: column;
  justify-content: center;
  color: #ffffffbb;
  font-size: 10px;
}

.avatar-block p {
  display: flex;
  justify-content: center;
}

.avatar-block-img {
  float: left;
  margin: 5px 21px 10px 0;
  flex-direction: column;
  justify-content: center;
  color: #ffffffbb;
  font-size: 10px;
}

.avatar-block-img img {
  height: 40px;
  width: 40px;
  cursor: pointer;
}

.avatar-block-img p {
  display: flex;
  justify-content: center;
}

.info-title {
  margin: 20px 0 0 15px;
  color: #ffffff54;
}

.info-p {
  margin: 5px 0 0 15px;
  color: #fff;
}

.groupInfo {
  border-bottom: 2px solid rgb(56, 60, 75);
  padding-bottom: 20px;
}

.quitBtn {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}
</style>