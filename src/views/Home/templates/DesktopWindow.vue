<template>
  <section class="desktop-window window-shell" :style="panelStyle" :aria-label="title"
           @pointerdown="$emit('activate')" @focusin="$emit('activate')">
    <button type="button" class="window-title" :aria-label="'Переместить окно «' + title + '» стрелками'"
            @pointerdown="start($event, 'move')" @pointermove="move" @lostpointercapture="finish"
            @keydown="handleKey($event, 'move')">
      {{ title }}
    </button>
    <div v-if="$slots['mobile-navigation']" class="window-mobile-navigation">
      <slot name="mobile-navigation" />
    </div>
    <div class="window-content"><slot /></div>
    <div v-for="(edge, name) in resizeEdges" :key="name" class="resize-edge" :class="'resize-' + name"
         aria-hidden="true" @pointerdown="start($event, edge)" @pointermove="move"
         @lostpointercapture="finish" />
    <button type="button" class="resize-keyboard visually-hidden-focusable btn btn-sm btn-secondary"
            :aria-label="'Изменить размер окна «' + title + '» стрелками'"
            @keydown="handleKey($event, resizeEdges.se)">
      Изменить размер стрелками
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

type Bounds = [x: number, y: number, width: number, height: number]
type ResizeEdge = { horizontal: -1 | 0 | 1; vertical: -1 | 0 | 1 }
type Mode = 'move' | ResizeEdge

const MIN_WIDTH = 260
const MIN_HEIGHT = 180
const resizeEdges = {
  n: { horizontal: 0, vertical: -1 },
  s: { horizontal: 0, vertical: 1 },
  w: { horizontal: -1, vertical: 0 },
  e: { horizontal: 1, vertical: 0 },
  nw: { horizontal: -1, vertical: -1 },
  ne: { horizontal: 1, vertical: -1 },
  sw: { horizontal: -1, vertical: 1 },
  se: { horizontal: 1, vertical: 1 },
} satisfies Record<string, ResizeEdge>

const props = defineProps<{
  windowId: string
  title: string
  initialBounds: Bounds
  active: boolean
}>()
defineEmits<{ activate: [] }>()

const workspace = ref({ top: 0, width: 0, height: 0 })
const storageKey = 'cohab-window-' + props.windowId
const layout = ref<Bounds>(props.initialBounds)
let observer: ResizeObserver | undefined
let gesture: { pointerId: number; mode: Mode; x: number; y: number } | undefined

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

function contain([x, y, w, h]: Bounds): Bounds {
  const { width, height } = workspace.value
  const boundedWidth = clamp(w, Math.min(MIN_WIDTH, width), width)
  const boundedHeight = clamp(h, Math.min(MIN_HEIGHT, height), height)
  return [clamp(x, 0, width - boundedWidth), clamp(y, 0, height - boundedHeight), boundedWidth, boundedHeight]
}

const bounds = computed((): Bounds => {
  const { width, height } = workspace.value
  const [x, y, w, h] = layout.value
  return contain([x * width, y * height, w * width, h * height])
})

const panelStyle = computed(() => {
  const [left, top, width, height] = bounds.value
  return {
    left: left + 'px',
    top: workspace.value.top + top + 'px',
    width: width + 'px',
    height: height + 'px',
    zIndex: props.active ? 2 : 1,
  }
})

function resize([x, y, w, h]: Bounds, dx: number, dy: number, edge: ResizeEdge): Bounds {
  const { width, height } = workspace.value
  const minWidth = Math.min(MIN_WIDTH, width)
  const minHeight = Math.min(MIN_HEIGHT, height)
  const left = edge.horizontal === -1 ? clamp(x + dx, 0, x + w - minWidth) : x
  const right = edge.horizontal === 1 ? clamp(x + w + dx, x + minWidth, width) : x + w
  const top = edge.vertical === -1 ? clamp(y + dy, 0, y + h - minHeight) : y
  const bottom = edge.vertical === 1 ? clamp(y + h + dy, y + minHeight, height) : y + h
  return [left, top, right - left, bottom - top]
}

function update(starting: Bounds, dx: number, dy: number, mode: Mode) {
  const { width, height } = workspace.value
  if (!width || !height) return
  const [x, y, w, h] = starting
  const next = mode === 'move'
    ? contain([x + dx, y + dy, w, h])
    : resize(starting, dx, dy, mode)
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
  gesture = { pointerId: event.pointerId, mode, x: event.clientX, y: event.clientY }
}

function move(event: PointerEvent) {
  if (!gesture || event.pointerId !== gesture.pointerId) return
  update(bounds.value, event.clientX - gesture.x, event.clientY - gesture.y, gesture.mode)
  gesture.x = event.clientX
  gesture.y = event.clientY
}

function finish(event: PointerEvent) {
  if (gesture?.pointerId !== event.pointerId) return
  gesture = undefined
  save()
}

function handleKey(event: KeyboardEvent, mode: Mode) {
  if (event.key === 'Escape') {
    layout.value = props.initialBounds
    save()
    return
  }
  const step = event.shiftKey ? 40 : 10
  const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
  const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
  if (!dx && !dy) return
  event.preventDefault()
  update(bounds.value, dx, dy, mode)
  save()
}

function measureWorkspace() {
  const headerBottom = document.querySelector<HTMLElement>('.app-shell > header')?.getBoundingClientRect().bottom ?? 0
  const { clientWidth, clientHeight } = document.documentElement
  const top = clamp(headerBottom, 0, clientHeight)
  workspace.value = { top, width: clientWidth, height: clientHeight - top }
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
  measureWorkspace()
  const header = document.querySelector('.app-shell > header')
  if (header) {
    observer = new ResizeObserver(measureWorkspace)
    observer.observe(header)
  }
  window.addEventListener('scroll', measureWorkspace)
  window.addEventListener('resize', measureWorkspace)
})
onUnmounted(() => {
  observer?.disconnect()
  window.removeEventListener('scroll', measureWorkspace)
  window.removeEventListener('resize', measureWorkspace)
})
</script>

<style scoped>
.desktop-window {
  position: fixed;
  display: flex;
  flex-direction: column;
  border: 1px solid var(--bs-border-color);
  background: var(--bs-body-bg);
  box-shadow: 0 .25rem .75rem rgba(0, 0, 0, .2);
}

.window-title {
  border: 0;
  border-bottom: 1px solid var(--bs-border-color);
  padding: .375rem 1rem;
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

.window-mobile-navigation {
  display: none;
}

.window-content {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: .25rem;
}

.resize-edge {
  position: absolute;
  z-index: 31;
  touch-action: none;
}

.resize-n,
.resize-s {
  left: 1.5rem;
  right: 1.5rem;
  height: .45rem;
  cursor: ns-resize;
}

.resize-e,
.resize-w {
  top: 1.5rem;
  bottom: 1.5rem;
  width: .45rem;
  cursor: ew-resize;
}

.resize-nw,
.resize-ne,
.resize-sw,
.resize-se {
  width: 1.5rem;
  height: 1.5rem;
}

.resize-nw,
.resize-se {
  cursor: nwse-resize;
}

.resize-ne,
.resize-sw {
  cursor: nesw-resize;
}

.resize-n,
.resize-nw,
.resize-ne {
  top: 0;
}

.resize-s,
.resize-sw,
.resize-se {
  bottom: 0;
}

.resize-w,
.resize-nw,
.resize-sw {
  left: 0;
}

.resize-e,
.resize-ne,
.resize-se {
  right: 0;
}

.resize-keyboard {
  position: absolute;
  top: .25rem;
  right: 1rem;
  z-index: 32;
}

@media (max-width: 767.98px) {
  .desktop-window {
    position: static;
    width: auto !important;
    height: auto !important;
    min-width: 0;
    min-height: 0;
    box-shadow: none;
  }

  .window-mobile-navigation {
    display: block;
    flex: 0 0 auto;
    padding: .375rem .5rem .125rem;
  }

  .window-title,
  .resize-edge,
  .resize-keyboard {
    display: none;
  }
}
</style>
