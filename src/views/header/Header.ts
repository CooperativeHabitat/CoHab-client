import {getLoginState} from "@/services/loginStateResolver.ts";
import { computed } from 'vue'
import { HomeIcon, SettingsIcon } from 'lucide-vue-next'
import NotificationDropdown from './NotificationDropdown.vue'
import ProfileDropdown from './ProfileDropdown.vue'
import useFamilyStore from '@/stores/familyStore'

export default {
    name: 'Header',
    components: {
        HomeIcon,
        SettingsIcon,
        NotificationDropdown,
        ProfileDropdown
    },

    setup() {
        const {loginState} = getLoginState();
        const familyStore = useFamilyStore()
        const currentFamily = computed(() => {
            const id = familyStore.activeFamilyTab
            return id ? familyStore.families[id] : undefined
        })

        return{
            state: loginState,
            currentFamily,
        }
    }
}
