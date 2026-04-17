<template>
  <div class="chatHome">
    <div class="chatLeft">
      <div class="title">
        <h1>喵喵聊天室</h1>
      </div>
      <div class="online-person">
        <span class="onlin-text">好友列表</span>
        <el-dropdown placement="bottom-start" class="onlin-add-wrapper">
          <span class="onlin-add">
            <el-icon>
              <CirclePlusFilled color="rgb(176, 178, 189)" size="100px" />
            </el-icon>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="searchGroup">查找群聊</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-input v-model="searchData" style="width: 240px" placeholder="搜索好友" :suffix-icon="Search" />
        <div class="person-cards-wrapper">
          <!-- 遍历出好友列表 -->
          <div class="personList" v-for="personInfo in filterFriend" :key="personInfo._id">
            <PersonCard :personInfo="personInfo" :activeIndex="activeIndex" @click_item=setActiveIndex></PersonCard>
          </div>
        </div>
      </div>
    </div>
    <div class="chatRight">
      <div v-if="showChatWindow">
        <div class="userWindow">
          <div class="userhead">
            <img :src="resolveAvatarUrl(user.imgUrl)" alt="">
            <div class="userInfo">
              <div class="name">{{ user.name }}</div>
              <div class="email">{{ user.email }}</div>
              <div class="isOnline">在线</div>
            </div>
            <div class="star" v-if="isStar" @click="isStar = !isStar">
              <el-icon color="rgb(255, 255, 255)" size=30>
                <Star />
              </el-icon>
            </div>
            <div class="star" v-if="!isStar" @click="isStar = !isStar">
              <el-icon color="rgb(255, 255, 0)" size=30>
                <StarFilled />
              </el-icon>
            </div>
          </div>
          <div class="userBody">
            <el-descriptions class="margin-top" :column="1" size="large">
              <el-descriptions-item label="个签">
                <span class="signature-text" :title="user.explain || '...'">{{ user.explain || '...' }}</span>
              </el-descriptions-item>
              <el-descriptions-item label="电话">{{ user.phone || '...' }}</el-descriptions-item>
              <el-descriptions-item label="生日">{{ formatMyBirthday }}</el-descriptions-item>
              <el-descriptions-item label="注册时间">
                {{ formatTime }}
              </el-descriptions-item>
            </el-descriptions>
          </div>
          <div class="userFooter">
            <div class="btn">
              <el-button size="large">音视频通话</el-button>
              <el-button type="primary" size="large" @click="goToChat">发信息</el-button>
            </div>
            <span class="talk">
              Should auld acquaintance be forgot
            </span>
          </div>
        </div>
      </div>
      <div class="showIcon" v-else>
        <el-icon :size="220" color="rgb(117, 120, 137)">
          <Sunny />
        </el-icon>
      </div>
    </div>
  </div>

  <el-dialog v-model="searchGroupDialogVisible" title="查找群聊" width="320px" center
    class="my-el-dialog">
    <el-input v-model="searchGroupData" style="width: 240px; margin: 30px 0 0 15px; " placeholder="搜索群聊"
      :suffix-icon="Search" />
    <div class="searchResult">
      <el-empty description="请输入群聊搜索关键词" v-if="serchGroupResult.length === 0 && !searchGroupData" />
      <el-empty description="没有找到匹配的群聊" v-if="serchGroupResult.length === 0 && searchGroupData" />
      <div class="groupList" v-else>
        <div class="groupItem" v-for="group in serchGroupResult" :key="group.gid">
          <img :src="resolveAvatarUrl(group.imgUrl)" alt="群头像" class="groupItem-avatar">
          <div class="groupItem-Info">
            <div class="groupItem-Name">{{ group.name }}</div>
            <div class="groupItem-Notice">{{ group.notice.length>5 ? group.notice.substring(0, 5) + '...' : group.notice || '暂无群简介' }}</div>
          </div>
           <el-button type="primary" plain  style="width: 60px !important; float: right; translate: 0 8px;" @click="joinGroup(group.gid)">进入</el-button>
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { Search } from '@element-plus/icons-vue'
import { Star } from '@element-plus/icons-vue';
import { userDetail } from '@/api/user'
import { showFriend, showFriendInfo } from '@/api/friend'
import { onMounted } from 'vue';
import { useAuthStore } from '@/stores/Auth';
import PersonCard from '@/components/PersonCard.vue'
import { formatBirthday } from '@/utils/date';
import { resolveAvatarUrl } from '@/utils/avatar';
import { getGroup } from '@/api/index';

const router = useRouter()

const isStar = ref(true)

const userId = useAuthStore().id

const friend = ref([])
const friendDetails = ref([])

onMounted(async () => {
  await getFriendList()
  await getGroupList()
})

const getFriendList = async () => {
  friend.value = await showFriend(userId)

  friendDetails.value = await Promise.all(
    friend.value.map(async (item) => {
      const info = await showFriendInfo(item.friendId);
      return info; // 返回详细信息
    })
  );

  friendDetails.value.forEach((item) => {
    item.unReadNum = 0
  })

  // 搜索框为空时，好友列表输出全部好友
  filterFriend.value = friendDetails.value
}

const activeIndex = ref('')
const showChatWindow = ref(false)

const user = ref({}) // 当前选中好友的详细信息
const formatTime = ref('') // 格式化后的注册时间
const formatMyBirthday = ref('') // 格式化后的生日

// 点击好友卡片时，获取该好友的详细信息并显示在右侧聊天窗口
const setActiveIndex = async (index) => {
  activeIndex.value = index
  user.value = await userDetail(index)
  formatTime.value = formatBirthday(user.value.time)
  formatMyBirthday.value = formatBirthday(user.value.birthday)
  showChatWindow.value = true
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

const searchData = ref('')
//搜索后的好友列表
const filterFriend = ref([])

//使用watch监听搜索框内容，实现模糊搜索
watch(searchData, () => {
  filterFriend.value = friendDetails.value.filter(item => {
    return item.name.includes(searchData.value)
  })
  console.log(filterFriend.value);

}, { immediate: true })

const groupList = ref([])
const searchGroupDialogVisible = ref(false)
const searchGroupData = ref('')

const getGroupList = async () => {
  groupList.value = await getGroup(userId)
}

const serchGroupResult = computed(()=> {
  const keyword = searchGroupData.value.trim();
  if (!keyword) {
    return groupList.value;
  }
  return groupList.value.filter(item => item.name?.includes(keyword));
})

// 查找群聊
const searchGroup = () => {
  searchGroupDialogVisible.value = true
}

const joinGroup = (gid) => {
  if(!gid) return
  router.push({
    name: 'ChatHome',
    query: {
      groupId: gid,
    },
  })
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
        // padding-left: 10px;
        height: 65vh;
        // margin-top: 20px;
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

    // .applyImg{
    //   background-color: #fff;
    //   border-radius: 50%;
    //   height: 50px;
    //   width: 50px;
    // }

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
  color: #c4c4c4;
  font-style: 17px;
}

.userBody {
  margin: 30px 0;
  padding-bottom: 30px;
  border-bottom: 1px solid #515151;
}

.signature-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  vertical-align: bottom;
}

.userFooter .btn {
  position: flex;
  justify-content: center;
  width: 80%;
  margin: 0 auto;
  padding: 40px 100px;
}

:deep(.el-button) {
  width: 200px !important;
}

.talk {
  position: absolute;
  color: #fff;
  bottom: 48px;
  right: 70px;
  font-style: italic;
  font-family: serif;
}

.searchResult{
  margin-top: 25px;
  .groupList {
      overflow: hidden;
      .groupItem {
        color: #fff;
        overflow: hidden;
        margin: 10px 0 20px 0;
        padding: 10px 0 15px 0;
        border-bottom: 1px solid #515151;
        .groupItem-avatar {
          float: left;
          margin-right: 20px;
          width: 55px;
          height: 55px;
          border-radius: 50%;
        }
  
        .groupItem-Info {
          float: left;
          translate: 0 6px;
          .groupItem-Notice {
            color: #bcbcbc;
            font-size: 12px;
          }
        }
      }
    }
}


</style>