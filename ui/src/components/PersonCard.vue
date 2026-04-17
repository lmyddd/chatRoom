<template>
  <div class="person-card" :class="{ activeCard: props.personInfo._id == props.activeIndex }" @click="handleActive">
    <div class="info">
      <HeadPortrait :imgUrl="headUrl" :num="unReadNum" :hasUnread="hasUnread"></HeadPortrait>
      <div class="info-detail">
        <div class="name">{{ props.personInfo.name }}</div>
        <div class="detail">{{ shortExplain }}</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import HeadPortrait from "./HeadPortrait.vue";
import { defineProps } from "vue";
import { resolveAvatarUrl } from "@/utils/avatar";

//父组件将被选中的聊天窗口的序号及其个人信息传过来
const props = defineProps({
  personInfo: {
    default: {}
  },
  activeIndex: {
    type: String,
    default: ''
  },

});

const headUrl = computed(() => resolveAvatarUrl(props.personInfo?.imgUrl))
const unReadNum = computed(() => Number(props.personInfo?.unReadNum || 0))
const hasUnread = computed(() => unReadNum.value > 0)
const shortExplain = computed(() => {
  const text = String(props.personInfo?.explain || '')
  return text.length > 10 ? `${text.slice(0, 10)}...` : text
})

const emit = defineEmits(['click_item']);

const handleActive = () => {
  emit('click_item', props.personInfo._id)
}

</script>

<style lang="scss" scoped>
.person-card {
  width: 250px;
  height: 80px;
  border-radius: 10px;
  background-color: rgb(50, 54, 68);
  position: relative;
  margin: 25px 0;
  cursor: pointer;

  .info {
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