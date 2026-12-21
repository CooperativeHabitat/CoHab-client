<template>
  <nav class="navbar navbar-expand sticky-top border-bottom bg-body">
    <div class="container flex-nowrap gap-2">
      <a href="/" class="navbar-brand d-flex align-items-center gap-2 text-primary me-0" aria-label="Семейный органайзер">
        <HomeIcon :size="24" />
        <strong class="d-none d-md-inline">Семейный органайзер</strong>
      </a>
      <div v-if="state?.requiresAuth && currentFamily" class="d-flex align-items-center gap-2 overflow-hidden">
        <span class="text-truncate fw-semibold" :title="currentFamily.familyName">{{ currentFamily.familyName }}</span>
        <RouterLink :to="{ name: 'FamilySettingsPage', params: { familyId: currentFamily.id } }"
                    class="btn btn-sm btn-outline-secondary flex-shrink-0"
                    title="Настройки семьи" aria-label="Настройки семьи">
          <SettingsIcon :size="16" />
        </RouterLink>
      </div>
      <ul v-if="state?.requiresAuth" class="navbar-nav ms-auto d-flex align-items-center">
        <li class="nav-item">
          <NotificationDropdown />
        </li>
        <li class="nav-item">
          <ProfileDropdown />
        </li>
      </ul>
    </div>
  </nav>
</template>

<script src="./Header.ts" lang="ts"></script>