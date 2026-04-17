<template>
    <div :class="showDot ? 'head-portrait green' : 'head-portrait'">
        <img :src="imgUrl" alt="图片">
        <span class="num-badge" v-if="showNum">{{ displayNum }}</span>
    </div>
</template>

<script setup>
import defaultImg from '../assets/img/head_portrait.jpg'
import { computed } from 'vue';
import { defineProps } from 'vue';

const props = defineProps({
    imgUrl: {
        type: String,
        default: defaultImg
    },
    num: {
        type: Number,
        default: 0,
    },
    hasUnread: {
        type: Boolean,
        default: false,
    }
})

const showNum = computed(() => Number(props.num) > 0)
const showDot = computed(() => !showNum.value && props.hasUnread)
const displayNum = computed(() => {
    const count = Number(props.num) || 0
    return count > 99 ? '99+' : String(count)
})
</script>

<style lang="scss" scoped>
.head-portrait {
    width: 60px;
    height: 60px;
    border-radius: 50%;
    // border: 2px solid rgb(137,140,151);
    border: 2px solid rgb(255, 255, 255);
    position: relative;

    img {
        width: 50px;
        height: 50px;
        border-radius: 50%;
        box-sizing: border-box;
        position: absolute;
        left: 50%;
        top: 50%;
        transform: translate(-50%, -50%);
        vertical-align: middle;
        background-color: #fff;
    }
}

.green::before {
    content: '';
    width: 15px;
    height: 15px;
    z-index: 1;
    display: block;
    border-radius: 50%;
    background-color: rgb(144, 225, 80);
    position: absolute;
    right: 0;
}

.num-badge {
    width: 18px;
    height: 18px;
    line-height: 18px;
    padding: 0 6px;
    border-radius: 12px;
    background: #f56c6c;
    color: #fff;
    font-size: 12px;
    text-align: center;
    position: absolute;
    right: -6px;
    top: -2px;
    z-index: 2;
}
</style>