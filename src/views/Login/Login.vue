<template>
  <main class="flex-grow-1 d-flex p-3 overflow-auto">
    <div class="card shadow m-auto" style="max-width: 28rem; width: 100%;">
      <div class="card-header text-center">
        <h2>С возвращением!</h2>
        <p class="text-muted mb-0">Войдите в аккаунт</p>
      </div>

      <div class="card-body">
        <p v-if="error" class="alert alert-danger" role="alert">{{ error }}</p>
        <div v-if="validationError" class="alert alert-danger">
          <ValidationErrorComponent :error="validationError" />
        </div>

        <form @submit.prevent="handleLogin">
          <div class="mb-3">
            <label class="form-label">Имя пользователя</label>
            <input v-model="username" type="text" class="form-control" placeholder="Введите имя пользователя" required />
          </div>

          <div class="mb-3">
            <label class="form-label">Пароль</label>
            <input v-model="password" type="password" class="form-control" placeholder="Введите пароль" required />
          </div>

          <button type="submit" :disabled="loading" class="btn btn-primary w-100">Войти</button>
        </form>
        <button
          type="button"
          class="btn btn-outline-secondary w-100 mt-3"
          :disabled="!googleReady || loading"
          @click="handleGoogleLogin"
        >
          Войти через Google
        </button>
        <p v-if="!googleClientId" class="form-text mb-0">Вход через Google пока не настроен.</p>
        <p v-else-if="googlePreparing" class="form-text mb-0" role="status">Подключение к Google…</p>
        <p v-if="googleError" class="form-text text-danger mb-0" role="alert">{{ googleError }}</p>
        <button
          v-if="googleClientId && googleError && !googleReady && !googlePreparing"
          type="button"
          class="btn btn-link px-0"
          @click="prepareGoogleLogin"
        >
          Повторить подключение
        </button>
      </div>

      <div class="card-footer text-center">
        <small class="text-muted">Нет аккаунта? <a href="/registration">Зарегистрироваться</a></small>
      </div>
    </div>
  </main>
</template>

<script src="./Login.ts" lang="ts"></script>
