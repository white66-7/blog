<template>
  <Teleport to="body">
    <div v-if="src" class="lightbox-overlay" @click="$emit('close')">
      <img :src="src" class="lightbox-image" />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
defineProps<{ src: string }>()
defineEmits<{ close: [] }>()
</script>

<style scoped>
.lightbox-overlay {
  position: fixed;
  z-index: 999;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 1em;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
}

.lightbox-image {
  max-width: 90vw;
  max-height: 90vh;
  object-fit: contain;
  border-radius: 8px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
}
</style>
