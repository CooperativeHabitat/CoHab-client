import {computed, ref} from 'vue';
import {useRouter} from 'vue-router';
import {authService} from '@/services/authService';
import {ProblemDetail, ValidationError} from "@/error/types/serverErrorResponses";
import ValidationErrorComponent from "@/error/templates/ValidationErrorComponent.vue";
import GoogleSignIn from "@/views/auth/GoogleSignIn.vue";
import AuthErrorComponent from "@/error/templates/AuthErrorComponent.vue";

export default {
    name: 'Registration',
    components: {AuthErrorComponent, GoogleSignIn, ValidationErrorComponent},
    setup: function () {
        const router = useRouter();
        const username = ref<string>('');
        const password = ref<string>('');
        const firstname = ref<string>('');
        const lastname = ref<string>('');
        const birthDate = ref<string>('');
        const loading = ref<boolean>(false);
        const googleBusy = ref(false);
        const errorState= ref<{ validationError?: ValidationError | null }> ({
            validationError: null,
        });

        const hasErrors = computed(() => {

            return errorState.value.validationError !== null;
        })

        const handleRegistration = async (): Promise<void> => {
            if (loading.value || googleBusy.value) return;
            loading.value = true;
            errorState.value.validationError = null;

            try {
                await authService.register({
                    username: username.value,
                    password: password.value,
                    firstname: firstname.value,
                    lastname: lastname.value,
                    birthDate: birthDate.value
                });
                await router.replace({ name: 'Home' });

            } catch (err: unknown) {
                if (err instanceof ProblemDetail) {
                    errorState.value.validationError = new ValidationError(err);
                }

            } finally {
                loading.value = false;
            }
        };

        return {
            username,
            password,
            firstname,
            lastname,
            birthDate,
            loading,
            googleBusy,
            errorState,
            hasErrors,
            handleRegistration,
        };
    },
};