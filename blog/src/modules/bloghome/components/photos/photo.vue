<template>
  <div class="album-page-wrapper">
    <Navbar :transparent="isFirstScreen" />

    <!-- 全局返回按钮  -->
    <transition name="fade">
      <button v-if="currentAlbum" class="fixed-back-btn" @click="returnToShelf">
        <span>返回</span>
      </button>
    </transition>

    <!--  视口切换区  -->
    <div class="view-container">

      <!-- 相册书架 -->
      <AlbumShelf v-if="!currentAlbum" :albums="albumsData" @select-album="handleSelectAlbum" />

      <!-- 3D 翻页书本 -->
      <BookScene v-else :sheets="sheets" :cover="currentAlbum.cover" @open-photo="handleOpenPhoto" />

    </div>

    <!--  照片详情独立弹窗  -->
    <PhotoLightbox v-if="selectedPhoto" :photo="selectedPhoto" @close="selectedPhoto = null" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Navbar from '@/modules/bloghome/components/load.vue'

import AlbumShelf from './AlbumShelf.vue'
import BookScene from './BookScene.vue'
import PhotoLightbox from './PhotoLightbox.vue'

//  手动构建相册数据 
const albumsData = [
  {
    id: 'custom',
    title: '动漫',
    cover: '/album/photo_covers/help.webp',
    photos: [
      { title: '鹿丸', url: '/album/动漫/沉思.webp' },
      { title: '这算圆梦吧', url: '/album/动漫/圆梦.webp' },
      { title: '佐助与鼬', url: '/album/动漫/佐助与鼬.webp' },
      { title: '黑色五叶草-战斗番', url: '/album/动漫/黑色五叶草.webp' },
      { title: '进击的巨人', url: '/album/动漫/进击的巨人.webp' },
      { title: '燃到起鸡皮疙瘩', url: '/album/动漫/超燃.webp' },
      { title: '每个人的参考系是不同的', url: '/album//动漫/长生.webp' },
      { title: '所谓坚持', url: '/album//动漫/练习.webp' },
      { title: '来自深渊-黄金乡', url: '/album/动漫/来自深渊.webp' },
      { title: 'RE0', url: '/album/动漫/eye.webp' },
      { title: '慢节奏的异世界番', url: '/album/动漫/video.webp' },
      { title: '相反的你和我', url: '/album/动漫/pair.webp' },
      { title: '中二病也要谈恋爱', url: '/album/动漫/阿玛天纳斯.webp' },
      { title: '通往夏天的隧道', url: '/album/动漫/向日葵.webp' },
      { title: '好久不见', url: '/album/动漫/蕾姆.webp' },
      { title: '再战！', url: '/album//动漫/再战.webp' },
      { title: '别沉浸在幸福中啊混蛋', url: '/album//动漫/欺骗.webp' },
      { title: '第二季 • 终', url: '/album//动漫/史莱姆.webp' },
      { title: '四百年的孤独', url: '/album//动漫/蝎子.webp' },
      { title: '这谁不怕', url: '/album//动漫/巨人.webp' },
      { title: '来战来战', url: '/album//动漫/来战.webp' },
      { title: '你的人生不会呐喊吗？', url: '/album//动漫/呐喊.mp4', cover: '/album/动漫/呐喊.webp' },
      { title: 'EVA初号机', url: '/album//动漫/gaoda.webp'},
      { title: '在想些什么呢？', url: '/album//动漫/床.webp'},
    ]
  },
  {
    id: 'persons',
    title: '人物',
    cover: '/album/photo_covers/videos.webp',
    photos: [
      { title: '研学', url: '/album/人物/研学.webp' },
      // { title: '高中同学们', url: '/album/人物/classmates.webp' },
      { title: '耍起耍起', url: '/album/人物/耍起.webp' },
      { title: '冬天', url: '/album/人物/朋友.webp' },
      // { title: '在旧宿舍的最后一晚', url: '/album/人物/dji.webp' },
      // { title: '过去', url: '/album/人物/student.webp' },
      // { title: '无题', url: '/album/人物/adult.webp' },
      { title: '三人成行', url: '/album/人物/三人成行.mp4', cover: '/album/人物/三人成行封面.webp' },
      // { title: '三人成行 • 附', url: '/album/人物/三人成行2.mp4', cover: '/album/人物/三人成行2封面.webp' },
      { title: '聚餐', url: '/album/人物/dinner.webp' },
      // { title: '理完头发后', url: '/album/人物/理头.mp4', cover: '/album/人物/理头.webp' },
      { title: '深度思考', url: '/album/人物/me.mp4', cover: '/album/人物/me.webp' },
      // { title: '我的拳头想喝血了', url: '/album/人物/hurt.mp4', cover: '/album/人物/hurt.webp' },
      { title: '战技: 油头遮掩、挡风', url: '/album/人物/map.mp4', cover: '/album/人物/map.webp' },
      { title: '一年的变化', url: '/album/人物/一年.mp4', cover: '/album/人物/一年.webp' },
      { title: '高斯泼溅', url: '/messages/24/gaosi.mp4', cover: '/album/人物/gaosi.webp' },
    ]
  },
  {
    id: 'views',
    title: '风景',
    cover: '/album/photo_covers/view.webp',
    photos: [
      { title: '高考结束的小区门口', url: '/album/风景/高考结束的小区门口.webp' },
      { title: '期末周的图书馆', url: '/album/风景/library.webp' },
      { title: '乡村', url: '/album/风景/home.webp' },
      { title: '风起云涌', url: '/album/风景/十字路口.webp' },
      { title: '少见的星空', url: '/album/风景/星空.webp' },
      { title: '清晨的破晓', url: '/album/风景/破晓.webp' },
      { title: '这构图蛮舒服', url: '/album/风景/经典构图.webp' },
      { title: 'NO SEVICE', url: '/album/风景/mountain.webp' },
      { title: '这我真心觉得特别好看', url: '/album/风景/真心好看.webp' },
      { title: '这云神似Deepseek', url: '/album/风景/云.webp' },
      { title: '上海二次元商场', url: '/album/风景/上海.mp4', cover: '/album/风景/上海封面.webp' },
      { title: '孤独的一颗树', url: '/album/风景/孤独的树.mp4', cover: '/album/风景/孤独的树封面.webp' },
      { title: '拍到彩虹了', url: '/album/风景/彩虹.webp' },
      { title: '低曝光 + 冷暖对比具备的美感', url: '/album/风景/冷暖对比.webp' },
      { title: '逆水行舟', url: '/album/风景/水中船.mp4', cover: '/album/风景/水中船.webp' },
      { title: '随手删', url: '/album/风景/夕阳.webp' },
      { title: '动态的生命感', url: '/album/风景/sea1.mp4', cover: '/album/风景/sea1.webp' },
      { title: '蠕动的水母', url: '/album/风景/sea2.mp4', cover: '/album/风景/sea2.webp' },
      { title: '你瞅我干啥', url: '/album/风景/sea3.mp4', cover: '/album/风景/sea3.webp' },
      { title: '区', url: '/album/风景/sea5.mp4', cover: '/album/风景/sea5.webp' },
      { title: '这是蜜罐吗', url: '/album/风景/sea6.mp4', cover: '/album/风景/sea6.webp' },
      { title: '可惜角度不太好', url: '/album/风景/sea7.mp4', cover: '/album/风景/sea7.webp' },
      { title: '这三个柱子好有喜感', url: '/album/风景/sea8.mp4', cover: '/album/风景/sea8.webp' },
      { title: '方舟里面老难抓捕了', url: '/album/风景/sea4.mp4', cover: '/album/风景/sea4.webp' },
      { title: '想拍一群金鱼', url: '/album/风景/sea9.mp4', cover: '/album/风景/sea9.webp' },
    ]
  },
  {
    id: 'holiday',
    title: '大学',
    cover: '/album/photo_covers/friend.webp',
    photos: [
      { title: '用达芬奇搭的第一个fusion', url: '/album/暑假/fusion.webp' },
      { title: '不是说7月这几天要硬抗台风吗', url: '/album/暑假/tree.webp' },
      { title: '极其奢侈的一顿晚餐', url: '/album/暑假/晚餐.webp' },
      { title: '一直吃到现在的羊肉面', url: '/album/暑假/初中吃到现在的羊肉面.webp' },
      { title: '崭新之日', url: '/album/暑假/failure man.webp' },
      { title: '细长的足节虫', url: '/album/暑假/足节虫.webp' },
      { title: '蜻蜓特写', url: '/album/暑假/蜻蜓.webp' },
      { title: '上海教堂旁的图书馆', url: '/album/暑假/图书馆.webp' },
      { title: '徐家汇篮球场', url: '/album/暑假/篮球.webp' },
      { title: '辛劳了一年的风扇', url: '/album/暑假/风扇.webp' },
      { title: '好久不打', url: '/album/暑假/好久不打.webp' },
      { title: '似乎吃腻烤肉了', url: '/album/暑假/似乎吃腻烤肉了.webp' },
      { title: '奥得赛', url: '/album/暑假/渺小的人.webp' },
      { title: '诺兰的恶趣味', url: '/album/暑假/闪死我了.mp4', cover: '/album/暑假/闪死我了.webp' },
      { title: '《我不难过》', url: '/album/暑假/离别.webp' },
      { title: '武汉这天气有点糙', url: '/album/暑假/霉.webp' },
      { title: '前辈的劝告', url: '/album/暑假/前辈的劝告.webp' },
      { title: '傲慢之罪', url: '/album/暑假/傲慢之罪.webp' },
      { title: '劲大', url: '/album/暑假/眼药水.webp' },
      { title: '好圆的月亮', url: '/album/暑假/中秋节.webp' },
      { title: '给了', url: '/album/暑假/上课.webp' },
      { title: '打符号时还是会卡', url: '/album/暑假/练习.webp' },
      { title: '脸皮,你自由了', url: '/album/暑假/实习.webp' },
      { title: '我的拳头想喝血了', url: '/album/暑假/手.webp' },
      { title: '我说真的', url: '/album/暑假/亲眼.webp' },
      { title: '出奇的好用', url: '/album/暑假/护肤.webp' },
      { title: '一年半了', url: '/album/暑假/love.webp' },
      { title: '有史以来最复杂的fusion搭建', url: '/album/暑假/复杂fusion.webp' },
      { title: '电源适配器坏了', url: '/album/暑假/保修.webp' },
      { title: '8号线', url: '/album/暑假/地铁.webp' },
      { title: '大学城商圈', url: '/album/暑假/街道口.webp' },
      { title: '情怀', url: '/album/暑假/手办.webp' },
      { title: '买水果', url: '/album/暑假/水果.webp' },
      { title: '强制步行', url: '/album/暑假/走路.mp4', cover: '/album/暑假/走路.webp' },
      { title: '终于到达这里了', url: '/album/暑假/下雪天.mp4', cover: '/album/暑假/下雪天.webp' },
      { title: '雪人', url: '/album/暑假/雪人.mp4', cover: '/album/暑假/雪人.webp' },
      { title: '良好的风扇曲线', url: '/album/暑假/曲线.webp' },
      { title: '冬至吃饺子', url: '/album/暑假/冬至.webp' },
      { title: '好图', url: '/album/暑假/爱情.webp' },
    ]
  },
  {
    id: 'game',
    title: '游戏',
    cover: '/album/photo_covers/game.webp',
    photos: [
      { title: '第一款steam游戏', url: '/album/游戏/steam.webp' },
       { title: '飞行宠', url: '/album/游戏/steam1.webp' },
      { title: '通关了', url: '/album/游戏/浮光.webp' },
      { title: '心意相通', url: '/album/游戏/崴特.webp' },
      { title: '可以可以', url: '/album/游戏/牵手.webp' },
      { title: '还有这种内容?', url: '/album/游戏/镇长.webp' },
      { title: '又心动了', url: '/album/游戏/紫发.webp' },
      { title: '饥荒属这角色最强', url: '/album/游戏/饥荒.webp' },
      { title: '画风好美', url: '/album/游戏/王国.webp' },
      { title: '弹反一切', url: '/album/游戏/时钟.webp' },
      { title: '竞技场太难打了', url: '/album/游戏/竞技.webp' },
      { title: '为何会是这个结局', url: '/album/游戏/师傅.webp' },
      { title: '哎呦我壶哥', url: '/album/游戏/壶哥.webp' },
      { title: '败了', url: '/album/游戏/战败.webp' },
      { title: '淡游...有点想退游', url: '/album/游戏/火影.mp4', cover: '/album/游戏/火影.webp' },
      { title: '还是个元气骑士的手子', url: '/album/游戏/元气骑士.webp' },
      { title: '时隔三个月后继续', url: '/album/游戏/重温.webp' },
      { title: '我飞升了', url: '/album/游戏/飞升.webp' },
      { title: '镰刀龙--魔女教团', url: '/album/游戏/镰刀龙.webp' },
      { title: '霸王龙--七大原初恶魔及其附属', url: '/album/游戏/霸王龙.webp' },
      { title: '爱交配的大地懒小队', url: '/album/游戏/大地懒.webp' },
      { title: '好难打啊', url: '/album/游戏/丝之歌.webp' },
      { title: '瓦库你会不会玩啊', url: '/album/游戏/瓦库.webp' },
      { title: '童年通关完全', url: '/album/游戏/保卫.webp' },
      { title: '再打个全成就', url: '/album/游戏/全成就.webp' },
      { title: '装备词条:腱鞘炎免疫', url: '/album/游戏/升级.mp4', cover: '/album/游戏/升级.webp' },
      { title: '会当凌绝顶', url: '/album/游戏/climb.mp4', cover: '/album/游戏/climb.webp' },
      { title: '美', url: '/album/游戏/cairn.webp' },
      { title: '又倒下了', url: '/album/游戏/one.webp' },
      { title: '离火常明', url: '/album/游戏/离火常明.webp' },
      { title: '真美的设计', url: '/album/游戏/双影.mp4', cover: '/album/游戏/双影.webp' },
      { title: '意味着什么呢？', url: '/album/游戏/climb_end.webp' },
      { title: '精英小队的斩首行动', url: '/album/游戏/斩首.webp' },
      { title: 'Attack!', url: '/album/游戏/attack.mp4', cover: '/album/游戏/attack.webp' },
      { title: '为了统一', url: '/album/游戏/帝国.webp' },
      { title: '骑马与播种2', url: '/album/游戏/霸主.webp' },
    ]
  }
]

const isFirstScreen = ref(false)
const currentAlbum = ref(null)
const selectedPhoto = ref(null)

// 将照片转化为双页书本的数据结构
const sheets = computed(() => {
  if (!currentAlbum.value) return []

  const photos = currentAlbum.value.photos
  // 每页放 2 张照片
  const pages = []
  for (let i = 0; i < photos.length; i += 2) {
    pages.push({ type: 'grid-list', items: photos.slice(i, i + 2) })
  }

  // 每 2 页合并为一张纸
  const result = []
  for (let i = 0; i < pages.length; i += 2) {
    result.push({
      front: pages[i],
      back: pages[i + 1] || { type: 'blank' }
    })
  }
  return result
})

const handleSelectAlbum = (album) => {
  currentAlbum.value = album
}

const returnToShelf = () => {
  currentAlbum.value = null
}

const handleOpenPhoto = (photo) => {
  selectedPhoto.value = photo
}
</script>

<style scoped>
.album-page-wrapper {
  position: relative;
  width: 100%;
  min-height: 100vh;
  background-color: #FAF7F2;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='4'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='.12'/%3E%3C/svg%3E");
  overflow: hidden;
}

.album-page-wrapper::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 62vh;
  background: radial-gradient(ellipse at 50% -10%, rgba(255, 244, 224, 0.65), transparent 62%);
  pointer-events: none;
  z-index: 0;
}

.view-container {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
}

.fixed-back-btn {
  position: fixed;
  top: 90px;
  left: 40px;
  width: 120px;
  height: 3em;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #fff;
  border-radius: 4px;
  border: none;
  z-index: 1000;
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
  cursor: pointer;
  transition: all 0.3s;
  font-weight: bold;
  color: #333;
}

.fixed-back-btn svg {
  margin-right: 5px;
  transition: transform 0.3s;
}

.fixed-back-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 15px rgba(0, 0, 0, 0.2);
}

.fixed-back-btn:hover svg {
  transform: translateX(-4px);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>