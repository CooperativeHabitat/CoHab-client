<template>
  <div v-if="sections.length" class="window-switcher mobile-window-tabs" role="group" aria-label="Разделы семьи">
    <button v-for="section in sections" :key="section.id" type="button" class="btn window-tab"
            :aria-pressed="selected === section.id" @click="selected = section.id">
      {{ section.label }}
    </button>
  </div>
</template>

<script setup lang="ts">
import type { MobileTab } from '../Home'

defineProps<{ sections: readonly { id: MobileTab; label: string }[] }>()
const selected = defineModel<MobileTab>('selected', { required: true })
</script>

<style scoped>
.mobile-window-tabs {
  display: flex;
  width: 100%;
  gap: .25rem;
}

.mobile-window-tabs .window-tab {
  flex: 1 1 0;
  min-height: 36px;
  padding: .15rem .5rem;
  font-size: .875rem;
}
</style>
