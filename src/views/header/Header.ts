import {getLoginState} from "@/services/loginStateResolver.ts";
import { useRouter } from 'vue-router'
import { onMounted, onUnmounted, ref } from 'vue'
import { HouseHeartIcon, MoonIcon, PlusIcon, SettingsIcon, SunIcon } from 'lucide-vue-next'
import NotificationDropdown from './NotificationDropdown.vue'
import ProfileDropdown from './ProfileDropdown.vue'
import useFamilyStore from '@/stores/familyStore'

export default {
    name: 'Header',
    components: {
        HouseHeartIcon,
        MoonIcon,
        PlusIcon,
        SettingsIcon,
        SunIcon,
        NotificationDropdown,
        ProfileDropdown
    },

    setup() {
        const {loginState} = getLoginState();
        const familyStore = useFamilyStore()
        const router = useRouter()
        const isLight = ref(document.documentElement.dataset.bsTheme === 'light')
        const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
        let changedManually = false

        function applyTheme(theme: 'light' | 'dark') {
            isLight.value = theme === 'light'
            document.documentElement.dataset.bsTheme = theme
        }

        function followSystemTheme(event: MediaQueryListEvent) {
            if (changedManually) return
            try {
                const saved = localStorage.getItem('cohab-theme')
                if (saved === 'light' || saved === 'dark') return
            } catch {
                // Follow the system theme if browser storage is unavailable.
            }
            applyTheme(event.matches ? 'dark' : 'light')
        }

        onMounted(() => systemTheme.addEventListener('change', followSystemTheme))
        onUnmounted(() => systemTheme.removeEventListener('change', followSystemTheme))

        function toggleTheme() {
            changedManually = true
            const theme = isLight.value ? 'dark' : 'light'
            applyTheme(theme)
            try {
                localStorage.setItem('cohab-theme', theme)
            } catch {
                // Keep the theme active for the current page.
            }
        }

        function selectFamily(familyId?: string) {
            familyStore.activeFamilyTab = familyId
            void router.push({ name: 'Home' })
        }

        return{
            state: loginState,
            familyStore,
            isLight,
            toggleTheme,
            selectFamily,
        }
    }
}
