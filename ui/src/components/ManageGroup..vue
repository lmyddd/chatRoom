<template>
  <el-dialog :model-value="props.dialogVisible" @update:model-value="emit('update:dialogVisible', $event)" title="添加群成员"
    width="600" @close="emit('update:dialogVisible', false)" :show-close=false header-class="group-manage-header"
    body-class="group-manage-body" footer-class="group-manage-footer">
    <el-transfer v-model="addValue" :data="addData" :titles="['好友', '添加群成员']" />
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="emit('update:dialogVisible', false)">取消</el-button>
        <el-button type="primary" @click="addMembers">
          确定
        </el-button>
      </div>
    </template>
  </el-dialog>

  <el-dialog :model-value="props.deleteDialogVisible" @update:model-value="emit('update:deleteDialogVisible', $event)"
    title="移出群成员" width="600" @close="emit('update:deleteDialogVisible', false)" :show-close=false
    header-class="group-manage-header" body-class="group-manage-body" footer-class="group-manage-footer">
    <el-transfer v-model="deleteValue" :data="deleteData" :titles="['群成员', '移出群成员']" />
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="emit('update:deleteDialogVisible', false)">取消</el-button>
        <el-button type="primary" @click="deleteMembers">
          确定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { watch, ref } from 'vue';
import { useAuthStore } from '@/stores/Auth';
import { showFriend, showFriendInfo } from '@/api/friend';
import { addGroupMembers, deleteGroupMembers } from '@/api/group';
import { ElMessage } from 'element-plus';

const user = useAuthStore();
const userId = user.id;

const props = defineProps({
  dialogVisible: {
    type: Boolean,
  },
  deleteDialogVisible: {
    type: Boolean,
  },
  members: {
    type: Array,
  },
  gid: {
    type: String,
  },
});

const addData = ref([]);
const addValue = ref([]);
watch(() => props.dialogVisible, async (newVal) => {
  if (newVal == true) {
    const memberIds = new Set((props.members || []).map((member) => member.userId))
    const friendList = await showFriend(userId)
    const friendDetails = await Promise.all(friendList.map((item) => showFriendInfo(item.friendId)))
    addData.value = friendDetails.map((friend) => ({
      key: friend._id,
      label: friend.name,
      disabled: memberIds.has(friend._id)
    }))
  }
})

const addMembers = async () => {
  const resultList = await Promise.all(addValue.value.map((memberId) => addGroupMembers(memberId, props.gid, userId)))
  // 逐项检查状态码，避免 Promise 数组本身为真而误判全部成功。
  const allSuccess = resultList.every((item) => Number(item?.status) === 200)
  if (allSuccess && addValue.value.length > 0) {
    ElMessage.success('添加成功')
  } else if (!allSuccess) {
    ElMessage.warning('部分成员添加失败，请稍后重试')
  }
  addValue.value = []
  emit('members-updated')
  emit('update:dialogVisible', false);
}

const deleteData = ref([]);
const deleteValue = ref([]);
watch(() => props.deleteDialogVisible, async (newVal) => {
  if (newVal == true) {
    deleteData.value = props.members.filter((member) => member.userId !== userId).map((member) => ({
      key: member.userId,
      label: member.name,
      disabled: false
    }))
  }
})

const deleteMembers = async () => {
  const resultList = await Promise.all(deleteValue.value.map((memberId) => deleteGroupMembers(memberId, props.gid, userId)))
  // 与添加逻辑保持一致：部分失败时给出明确提示。
  const allSuccess = resultList.every((item) => Number(item?.status) === 200)
  if (allSuccess && deleteValue.value.length > 0) {
    ElMessage.success('移出成功')
  } else if (!allSuccess) {
    ElMessage.warning('部分成员移出失败，请稍后重试')
  }
  deleteValue.value = []
  emit('members-updated')
  emit('update:deleteDialogVisible', false);
}

const emit = defineEmits(['update:dialogVisible', 'update:deleteDialogVisible', 'members-updated'])
</script>

<style lang="scss">
.el-dialog {
  background-color: rgb(39, 42, 55);
  color: #fff;
  padding: 18px;
}

.group-manage-header {
  background-color: rgb(39, 42, 55);
  color: #fff !important;

  .el-dialog__title {
    color: #fff !important;
  }
}

.group-manage-body {
  background-color: rgb(39, 42, 55);
}

.group-manage-footer {
  background-color: rgb(39, 42, 55);
}

.el-transfer-panel {
  background-color: rgb(39, 42, 55);
  color: #fff;
}
</style>