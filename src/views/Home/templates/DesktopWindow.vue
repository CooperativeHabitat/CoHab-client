<template>
  <section ref="panel" class="desktop-window" :style="panelStyle" :aria-label="title"
           @pointerdown="$emit('activate')" @focusin="$emit('activate')">
    <button type="button" class="window-title" :aria-label="'Переместить окно «' + title + '» стрелками'"
            @pointerdown="start($event, 'move')" @pointermove="move" @lostpointercapture="finish"
            @keydown="handleKey($event, 'move')">
      {{ title }}
    </button>
    <div class="window-content"><slot /></div>
    <button type="button" class="window-resize" :aria-label="'Изменить размер окна «' + title + '» стрелками'"
            @pointerdown="start($event, 'resize')" @pointermove="move" @lostpointercapture="finish"
            @keydown="handleKey($event, 'resize')" />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

type Bounds = [x: number, y: number, width: number, height: number]
type Mode = 'move' | 'resize'

const props = defineProps<{
  windowId: string
  title: string
  initialBounds: Bounds
  active: boolean
}>()
defineEmits<{ activate: [] }>()

const panel = ref<HTMLElement>()
const workspace = ref({ width: 0, height: 0 })
const storageKey = 'cohab-window-' + props.windowId
const layout = ref<Bounds>(props.initialBounds)
let observer: ResizeObserver | undefined
let gesture: { pointerId: number; mode: Mode; x: number; y: number; bounds: Bounds } | undefined

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function contain([x, y, width, height]: Bounds): Bounds {
  const size = workspace.value
  const w = clamp(width, Math.min(260, size.width), size.width)
  const h = clamp(height, Math.min(180, size.height), size.height)
  return [clamp(x, 0, size.width - w), clamp(y, 0, size.height - h), w, h]
}

const bounds = computed(() => {
  const { width, height } = workspace.value
  const [x, y, w, h] = layout.value
  return contain([x * width, y * height, w * width, h * height])
})

const panelStyle = computed(() => {
  const [left, top, width, height] = bounds.value
  return { left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px', zIndex: props.active ? 2 : 1 }
})

function update(starting: Bounds, dx: number, dy: number, mode: Mode) {
  const { width, height } = workspace.value
  if (!width || !height) return
  const [x, y, w, h] = starting
  const next = mode === 'move'
    ? contain([x + dx, y + dy, w, h])
    : contain([x, y, Math.min(w + dx, width - x), Math.min(h + dy, height - y)])
  layout.value = [next[0] / width, next[1] / height, next[2] / width, next[3] / height]
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(layout.value))
  } catch {
    // The layout remains available in memory when browser storage is disabled.
  }
}

function start(event: PointerEvent, mode: Mode) {
  if (event.button !== 0 || !event.isPrimary) return
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
  gesture = { pointerId: event.pointerId, mode, x: event.clientX, y: event.clientY, bounds: bounds.value }
}

function move(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.pointerId) return
  update(gesture.bounds, event.clientX - gesture.x, event.clientY - gesture.y, gesture.mode)
}

function finish(event: PointerEvent) {
  if (gesture?.pointerId !== event.pointerId) return
  gesture = undefined
  save()
}

function handleKey(event: KeyboardEvent, mode: Mode) {
  const step = event.shiftKey ? 40 : 10
  const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
  const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
  if (!dx && !dy) return
  event.preventDefault()
  update(bounds.value, dx, dy, mode)
  save()
}

onMounted(() => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (Array.isArray(saved) && saved.length === 4 && saved.every(item => Number.isFinite(item))) {
      layout.value = saved as Bounds
    }
  } catch {
    // Use the initial positions when a saved layout cannot be read.
  }
  const parent = panel.value?.parentElement
  if (!parent) return
  observer = new ResizeObserver(() => {
    workspace.value = { width: parent.clientWidth, height: parent.clientHeight }
  })
  observer.observe(parent)
})
onUnmounted(() => observer?.disconnect())
</script>

<style scoped>
.desktop-window {
  position: absolute;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--bs-border-color);
  border-radius: var(--bs-border-radius);
  background: var(--bs-body-bg);
  box-shadow: 0 .25rem .75rem rgba(0, 0, 0, .2);
}

.window-title {
  border: 0;
  border-bottom: 1px solid var(--bs-border-color);
  padding: .3rem .65rem;
  background: var(--bs-tertiary-bg);
  color: var(--bs-body-color);
  text-align: left;
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.window-title:active {
  cursor: grabbing;
}

.window-content {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.window-resize {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 1rem;
  height: 1rem;
  border: 0;
  background: linear-gradient(135deg, transparent 55%, var(--bs-secondary-color) 56% 63%, transparent 64% 73%, var(--bs-secondary-color) 74% 81%, transparent 82%);
  cursor: nwse-resize;
  touch-action: none;
}

@media (max-width: 767.98px) {
  .desktop-window {
    position: static;
    width: 100% !important;
    height: 100% !important;
    box-shadow: none;
  }

  .window-title,
  .window-resize {
    display: none;
  }
}
</style>
