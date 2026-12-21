<template>
  <main class="flex-grow-1 d-flex p-3 overflow-auto">
    <div class="card window-shell shadow m-auto" style="max-width: 28rem; width: 100%;">
      <div class="card-header text-center">
        <h2 class="mb-0">Регистрация</h2>
      </div>

      <div class="card-body">
        <div v-if="hasErrors" class="alert alert-danger">
          <ValidationErrorComponent :error="errorState.validationError" />
          <AuthErrorComponent :error="errorState.authError" />
        </div>

        <form @submit.prevent="handleRegistration">
          <div class="mb-3">
            <label class="form-label">Имя пользователя</label>
            <input v-model="username" type="text" class="form-control" placeholder="Введите имя пользователя" required />
          </div>

          <div class="mb-3">
            <label class="form-label">Пароль</label>
            <input v-model="password" type="password" class="form-control" placeholder="Введите пароль" required />
          </div>

          <div class="mb-3">
            <label class="form-label">Имя</label>
            <input v-model="firstname" type="text" class="form-control" placeholder="Введите ваше имя" required />
          </div>

          <div class="mb-3">
            <label class="form-label">Фамилия</label>
            <input v-model="lastname" type="text" class="form-control" placeholder="Введите вашу фамилию" required />
          </div>

          <div class="mb-3">
            <label class="form-label">День рождения</label>
            <input v-model="birthDate" type="date" class="form-control" required />
          </div>

          <button type="submit" :disabled="loading || googleBusy" class="btn btn-primary w-100">Создать аккаунт</button>
        </form>
        <GoogleSignIn v-model:busy="googleBusy" :disabled="loading" label="Продолжить через Google"
                      @start="errorState.validationError = null" />
      </div>

      <div class="card-footer text-center">
        <small class="text-muted">Есть аккаунт? <a href="/login">Войти</a></small>
      </div>
    </div>
  </main>
</template>

<script src="./Registration.ts" lang="ts"></script>
