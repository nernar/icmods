<script setup lang="ts">
import { Toggle, ThemeSelector, PreviewSelectButton } from '@icmods/ui'
import { useTheming } from '@/store/state'
import { get, set } from '@/helpers/settings'
import { setFullscreen } from '@/helpers/utils'
import { watch, ref } from 'vue'

const themeStore = useTheming()

const settings = ref(await get())
if (settings.value.default_page === 'Library') {
  settings.value.default_page = 'Modpacks'
}
if (!settings.value.ui_scale) {
  settings.value.ui_scale = 'normal'
}
if (settings.value.festive_decorations === undefined) {
  settings.value.festive_decorations = true
}
if (settings.value.fullscreen === undefined) {
  settings.value.fullscreen = false
}

const navPositionOptions = [
  { value: false, label: 'Top' },
  { value: true, label: 'Bottom' },
] as const

const uiScaleOptions = [
  { value: 'small', label: 'Smaller' },
  { value: 'normal', label: 'Default' },
  { value: 'large', label: 'Larger' },
] as const

watch(settings, async () => await set(settings.value), { deep: true })
</script>
<template>
  <h2 class="m-0 text-lg font-extrabold text-contrast">Color theme</h2>
  <p class="m-0 mt-1">Select your preferred color theme for Inner Core Mod Browser.</p>

  <ThemeSelector
    :update-color-theme="
      theme => {
        themeStore.setThemeState(theme)
        settings.theme = theme
      }
    "
    :current-theme="settings.theme"
    :theme-options="themeStore.themeOptions"
    system-theme-color="system"
  />

  <div class="mt-5">
    <h2 class="m-0 text-lg font-extrabold text-contrast">Navigation bar</h2>
    <p class="m-0 mt-1">Choose whether navigation stays on top or moves to the bottom.</p>
    <div class="preview-options mt-3">
      <PreviewSelectButton
        v-for="option in navPositionOptions"
        :key="String(option.value)"
        :checked="Boolean(settings.bottom_navigation) === option.value"
        @select="
          () => {
            settings.bottom_navigation = option.value
            themeStore.bottomNavigation = option.value
          }
        "
      >
        <template #preview>
          <div class="layout-nav-preview" :class="{ 'is-bottom': option.value }">
            <div class="nav-top-bar" />
            <div class="nav-side-bar" />
            <div class="nav-body">
              <div class="nav-card" />
              <div class="nav-card" />
            </div>
          </div>
        </template>
        {{ option.label }}
      </PreviewSelectButton>
    </div>
  </div>

  <div class="mt-5">
    <h2 class="m-0 text-lg font-extrabold text-contrast">UI scale</h2>
    <p class="m-0 mt-1">Adjust interface size (75%, 100%, or 125%).</p>
    <div class="preview-options preview-options--three mt-3">
      <PreviewSelectButton
        v-for="option in uiScaleOptions"
        :key="option.value"
        :checked="(settings.ui_scale || 'normal') === option.value"
        @select="
          () => {
            settings.ui_scale = option.value
            themeStore.setUiScale(option.value)
          }
        "
      >
        <template #preview>
          <div class="layout-scale-preview" :class="`scale-${option.value}`">
            <div class="scale-row" />
            <div class="scale-row short" />
            <div class="scale-row" />
          </div>
        </template>
        {{ option.label }}
      </PreviewSelectButton>
    </div>
  </div>

  <div class="mt-5 flex items-center justify-between gap-4">
    <div>
      <h2 class="m-0 text-lg font-extrabold text-contrast">Fullscreen mode</h2>
      <p class="m-0 mt-1">Hide the system status bar and navigation bar.</p>
    </div>
    <Toggle
      id="fullscreen-mode"
      :model-value="settings.fullscreen"
      :checked="settings.fullscreen"
      @update:model-value="
        (e) => {
          settings.fullscreen = e
          themeStore.fullscreen = e
          setFullscreen(e)
        }
      "
    />
  </div>

  <div class="mt-4 flex items-center justify-between gap-4">
    <div>
      <h2 class="m-0 text-lg font-extrabold text-contrast">Festive decorations</h2>
      <p class="m-0 mt-1">Show light falling snowflake dots in the background.</p>
    </div>
    <Toggle
      id="festive-decorations"
      :model-value="settings.festive_decorations"
      :checked="settings.festive_decorations"
      @update:model-value="
        (e) => {
          settings.festive_decorations = e
          themeStore.festiveDecorations = e
        }
      "
    />
  </div>

  <div class="mt-4 flex items-center justify-between gap-4">
    <div>
      <h2 class="m-0 text-lg font-extrabold text-contrast">Advanced rendering</h2>
      <p class="m-0 mt-1">
        Enables advanced rendering such as blur effects that may cause performance issues without
        hardware-accelerated rendering.
      </p>
    </div>

    <Toggle
      id="advanced-rendering"
      :model-value="themeStore.advancedRendering"
      :checked="themeStore.advancedRendering"
      @update:model-value="
        (e) => {
          themeStore.advancedRendering = e
          settings.advanced_rendering = themeStore.advancedRendering
        }
      "
    />
  </div>

  <div class="mt-4 flex items-center justify-between gap-4">
    <div>
      <h2 class="m-0 text-lg font-extrabold text-contrast">Toggle sidebar</h2>
      <p class="m-0 mt-1">Enables the ability to toggle the sidebar.</p>
    </div>
    <Toggle
      id="toggle-sidebar"
      :model-value="settings.toggle_sidebar"
      :checked="settings.toggle_sidebar"
      @update:model-value="
        (e) => {
          settings.toggle_sidebar = e
          themeStore.toggleSidebar = settings.toggle_sidebar
        }
      "
    />
  </div>
</template>

<style scoped lang="scss">
.preview-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
  gap: var(--gap-lg);

  :deep(.preview-radio) .preview {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1.25rem;
  }

  :deep(.preview-radio.selected) .nav-top-bar,
  :deep(.preview-radio.selected) .nav-side-bar,
  :deep(.preview-radio.selected) .scale-row {
    border-color: var(--color-brand);
    background-color: var(--color-brand-highlight);
  }
}

.layout-nav-preview {
  position: relative;
  width: 7rem;
  height: 4.5rem;
  border-radius: 0.5rem;
  background-color: var(--color-raised-bg);
  border: 1px solid var(--color-divider);
  padding: 0.3rem;
  display: grid;
  grid-template:
    'top top' 0.65rem
    'side body' 1fr / 0.95rem 1fr;
  gap: 0.25rem;

  &.is-bottom {
    grid-template:
      'body side' 1fr
      'top top' 0.65rem / 1fr 0.95rem;
  }

  .nav-top-bar {
    grid-area: top;
    border-radius: 0.2rem;
    background-color: var(--color-button-bg);
    border: 1.5px solid transparent;
  }

  .nav-side-bar {
    grid-area: side;
    border-radius: 0.2rem;
    background-color: var(--color-button-bg);
    border: 1.5px solid transparent;
  }

  .nav-body {
    grid-area: body;
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    justify-content: center;
  }

  .nav-card {
    flex: 1;
    border-radius: 0.2rem;
    background-color: var(--color-button-bg);
    opacity: 0.55;
  }
}

.layout-scale-preview {
  width: 7rem;
  height: 4.5rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.3rem;

  .scale-row {
    border-radius: 0.4rem;
    background-color: var(--color-raised-bg);
    border: 2px solid transparent;
    width: 100%;

    &.short {
      width: 72%;
    }
  }

  &.scale-small .scale-row {
    height: 0.65rem;
  }

  &.scale-normal .scale-row {
    height: 0.95rem;
  }

  &.scale-large {
    gap: 0.35rem;

    .scale-row {
      height: 1.25rem;
    }
  }
}
</style>
