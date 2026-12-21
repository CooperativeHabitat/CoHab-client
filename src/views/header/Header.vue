<template>
  <header class="navbar navbar-expand sticky-top border-bottom bg-body py-1">
    <div class="header-layout px-2 px-md-3">
      <RouterLink :to="{ name: 'Home' }" class="header-brand navbar-brand d-flex align-items-center gap-2 text-primary m-0 py-0">
        <HouseHeartIcon :size="24" class="flex-shrink-0" aria-hidden="true" />
        <strong>Семейный органайзер</strong>
      </RouterLink>

      <nav v-if="state?.requiresAuth && familyStore.familiesLoaded"
           class="header-families d-flex flex-nowrap overflow-x-auto gap-2 py-1" aria-label="Семьи">
        <div v-for="family in familyStore.families" :key="family.id"
             class="btn-group btn-group-sm flex-shrink-0" role="group" :aria-label="family.familyName">
          <button type="button" class="btn text-nowrap"
                  :class="familyStore.activeFamilyTab === family.id ? 'btn-primary' : 'btn-outline-secondary'"
                  :aria-pressed="familyStore.activeFamilyTab === family.id"
                  @click="selectFamily(family.id)">
            {{ family.familyName }} ({{ family.memberCount }})
          </button>
          <RouterLink v-if="familyStore.activeFamilyTab === family.id"
                      :to="{ name: 'FamilySettingsPage', params: { familyId: family.id } }"
                      class="btn btn-primary border-start d-inline-flex align-items-center"
                      aria-label="Настройки семьи" title="Настройки семьи">
            <SettingsIcon :size="16" />
          </RouterLink>
        </div>
        <button type="button" class="btn btn-sm btn-outline-secondary flex-shrink-0"
                :aria-pressed="!familyStore.activeFamilyTab" aria-label="Создать семью или вступить"
                title="Создать семью или вступить" @click="selectFamily()">
          <PlusIcon :size="16" />
        </button>
      </nav>

      <ul class="header-actions navbar-nav flex-row align-items-center">
        <li class="nav-item">
          <button type="button" class="btn nav-link d-flex align-items-center"
                  :aria-label="isLight ? 'Включить тёмную тему' : 'Включить светлую тему'"
                  :title="isLight ? 'Включить тёмную тему' : 'Включить светлую тему'"
                  @click="toggleTheme">
            <MoonIcon v-if="isLight" :size="20" aria-hidden="true" />
            <SunIcon v-else :size="20" aria-hidden="true" />
          </button>
        </li>
        <li v-if="state?.requiresAuth" class="nav-item">
          <NotificationDropdown />
        </li>
        <li v-if="state?.requiresAuth" class="nav-item">
          <ProfileDropdown />
        </li>
      </ul>
    </div>
  </header>
</template>

<script src="./Header.ts" lang="ts"></script>

<style scoped>
.header-layout {
  display: grid;
  width: 100%;
  grid-template-areas: "brand actions" "families families";
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: .75rem;
}

.header-brand {
  grid-area: brand;
  min-width: 0;
  justify-self: start;
  max-width: 100%;
}

.header-families {
  grid-area: families;
  min-width: 0;
}

.header-actions {
  grid-area: actions;
  justify-self: end;
}

@media (max-width: 767.98px) {
  .header-brand {
    font-size: clamp(.875rem, 4vw, 1.125rem);
    line-height: 1.2;
    white-space: normal;
  }
}

@media (min-width: 768px) {
  .header-layout {
    grid-template-areas: "brand families actions";
    grid-template-columns: auto minmax(0, 1fr) auto;
  }
}
</style>
