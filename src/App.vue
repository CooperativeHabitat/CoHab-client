<template>
  <div id="app" class="d-flex flex-column vh-100">
    <Header />
    <div id="toast-container" class="toast-container position-fixed bottom-0 end-0 p-3"></div>
    <router-view v-slot="{ Component }">
      <keep-alive exclude="HomeView">
        <component :is="Component" />
      </keep-alive>
    </router-view>
  </div>
</template>

<script setup lang="ts"></script>