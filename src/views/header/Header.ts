import {getLoginState} from "@/services/loginStateResolver.ts";
import { useRouter } from 'vue-router'
import { ref } from 'vue'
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

        function toggleTheme() {
            isLight.value = !isLight.value
            const theme = isLight.value ? 'light' : 'dark'
            document.documentElement.dataset.bsTheme = theme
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
