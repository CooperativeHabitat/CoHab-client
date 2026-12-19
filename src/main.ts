import { createApp } from 'vue'
import App from './App.vue'
import Header from '@/views/header/Header.vue'
import router from '@/router'
import {createPinia} from "pinia";
import { MotionPlugin } from '@vueuse/motion'
import useBackgroundStore from '@/stores/backgroundStore'
import useFamilyStore from '@/stores/familyStore'
import { useNotificationStore } from '@/stores/notificationStore'
import { sessionEnded } from '@/services/session'

const app = createApp(App)
const pinia = createPinia()
app.component('Header', Header)
app.use(pinia)
app.use(router)
app.use(MotionPlugin)
app.mount('#app')

useBackgroundStore(pinia).init()

window.addEventListener(sessionEnded, () => {
  useFamilyStore(pinia).reset()
  const notifications = useNotificationStore(pinia)
  notifications.loadNotifications([])
  notifications.markAllRead()
})
