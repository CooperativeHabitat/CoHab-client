import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface BackgroundPreset {
  id: string
  url: string | null
  thumb: string | null
}

const BACKGROUND_IDS = ['mountains', 'canyon', 'peak', 'waterfall', 'lake', 'coast']

const PRESETS: BackgroundPreset[] = [
  { id: 'default', url: null, thumb: null },
  ...BACKGROUND_IDS.map(id => ({
    id,
    url: `${import.meta.env.BASE_URL}backgrounds/${id}.jpg`,
    thumb: `${import.meta.env.BASE_URL}backgrounds/${id}-thumb.jpg`,
  })),
]

const STORAGE_KEY = 'cohab-background'

const useBackgroundStore = defineStore('background', () => {
  const currentId = ref<string>(localStorage.getItem(STORAGE_KEY) || 'default')
  const presets = PRESETS

  function apply() {
    const preset = presets.find(p => p.id === currentId.value)
    if (preset?.url) {
      document.body.style.backgroundImage = `url(${preset.url})`
    } else {
      document.body.style.backgroundImage = ''
    }
    localStorage.setItem(STORAGE_KEY, currentId.value)
  }

  function setBackground(id: string) {
    currentId.value = id
    apply()
  }

  function init() {
    apply()
  }

  return { currentId, presets, setBackground, init }
})

export default useBackgroundStore
