<script setup lang="ts">
import { Toggle, ThemeSelector, PreviewSelectButton } from '@icmods/ui'
import { useTheming } from '@/store/state'
import { get, set } from '@/helpers/settings'
import { setFullscreen } from '@/helpers/utils'
import { watch, ref } from 'vue'
import { useVIntl, defineMessages } from '@vintl/vintl'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  colorThemeTitle: {
    id: 'settings.appearance.color-theme.title',
    defaultMessage: 'Color theme',
  },
  colorThemeDescription: {
    id: 'settings.appearance.color-theme.description',
    defaultMessage: 'Select your preferred color theme for Inner Core Mod Browser.',
  },
  navBarTitle: {
    id: 'settings.appearance.nav-bar.title',
    defaultMessage: 'Navigation bar',
  },
  navBarDescription: {
    id: 'settings.appearance.nav-bar.description',
    defaultMessage: 'Choose whether navigation stays on top or moves to the bottom.',
  },
  navBarTop: {
    id: 'settings.appearance.nav-bar.top',
    defaultMessage: 'Top',
  },
  navBarBottom: {
    id: 'settings.appearance.nav-bar.bottom',
    defaultMessage: 'Bottom',
  },
  uiScaleTitle: {
    id: 'settings.appearance.ui-scale.title',
    defaultMessage: 'UI scale',
  },
  uiScaleDescription: {
    id: 'settings.appearance.ui-scale.description',
    defaultMessage: 'Adjust interface size (75%, 100%, or 125%).',
  },
  uiScaleSmall: {
    id: 'settings.appearance.ui-scale.small',
    defaultMessage: 'Smaller',
  },
  uiScaleNormal: {
    id: 'settings.appearance.ui-scale.normal',
    defaultMessage: 'Default',
  },
  uiScaleLarge: {
    id: 'settings.appearance.ui-scale.large',
    defaultMessage: 'Larger',
  },
  fullscreenTitle: {
    id: 'settings.appearance.fullscreen.title',
    defaultMessage: 'Fullscreen mode',
  },
  fullscreenDescription: {
    id: 'settings.appearance.fullscreen.description',
    defaultMessage: 'Hide the system status bar and navigation bar.',
  },
  festiveTitle: {
    id: 'settings.appearance.festive.title',
    defaultMessage: 'Festive decorations',
  },
  festiveDescription: {
    id: 'settings.appearance.festive.description',
    defaultMessage: 'Show light falling snowflake dots in the background.',
  },
  advancedRenderingTitle: {
    id: 'settings.appearance.advanced-rendering.title',
    defaultMessage: 'Advanced rendering',
  },
  advancedRenderingDescription: {
    id: 'settings.appearance.advanced-rendering.description',
    defaultMessage:
      'Enables advanced rendering such as blur effects that may cause performance issues without hardware-accelerated rendering.',
  },
  toggleSidebarTitle: {
    id: 'settings.appearance.toggle-sidebar.title',
    defaultMessage: 'Toggle sidebar',
  },
  toggleSidebarDescription: {
    id: 'settings.appearance.toggle-sidebar.description',
    defaultMessage: 'Enables the ability to toggle the sidebar.',
  },
})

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
  { value: false, message: messages.navBarTop },
  { value: true, message: messages.navBarBottom },
] as const

const uiScaleOptions = [
  { value: 'small', message: messages.uiScaleSmall },
  { value: 'normal', message: messages.uiScaleNormal },
  { value: 'large', message: messages.uiScaleLarge },
] as const

watch(settings, async () => await set(settings.value), { deep: true })
</script>
<template>
  <h2 class="m-0 text-lg font-extrabold text-contrast">
    {{ formatMessage(messages.colorThemeTitle) }}
  </h2>
  <p class="m-0 mt-1">{{ formatMessage(messages.colorThemeDescription) }}</p>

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
    <h2 class="m-0 text-lg font-extrabold text-contrast">
      {{ formatMessage(messages.navBarTitle) }}
    </h2>
    <p class="m-0 mt-1">{{ formatMessage(messages.navBarDescription) }}</p>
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
        {{ formatMessage(option.message) }}
      </PreviewSelectButton>
    </div>
  </div>

  <div class="mt-5">
    <h2 class="m-0 text-lg font-extrabold text-contrast">
      {{ formatMessage(messages.uiScaleTitle) }}
    </h2>
    <p class="m-0 mt-1">{{ formatMessage(messages.uiScaleDescription) }}</p>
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
        {{ formatMessage(option.message) }}
      </PreviewSelectButton>
    </div>
  </div>

  <div class="mt-5 flex items-center justify-between gap-4">
    <div>
      <h2 class="m-0 text-lg font-extrabold text-contrast">
        {{ formatMessage(messages.fullscreenTitle) }}
      </h2>
      <p class="m-0 mt-1">{{ formatMessage(messages.fullscreenDescription) }}</p>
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
      <h2 class="m-0 text-lg font-extrabold text-contrast">
        {{ formatMessage(messages.festiveTitle) }}
      </h2>
      <p class="m-0 mt-1">{{ formatMessage(messages.festiveDescription) }}</p>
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
      <h2 class="m-0 text-lg font-extrabold text-contrast">
        {{ formatMessage(messages.advancedRenderingTitle) }}
      </h2>
      <p class="m-0 mt-1">
        {{ formatMessage(messages.advancedRenderingDescription) }}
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
      <h2 class="m-0 text-lg font-extrabold text-contrast">
        {{ formatMessage(messages.toggleSidebarTitle) }}
      </h2>
      <p class="m-0 mt-1">{{ formatMessage(messages.toggleSidebarDescription) }}</p>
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
