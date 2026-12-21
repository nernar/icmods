<script setup lang="ts">
import {
  ReportIcon,
  IcmodsIcon,
  ShieldIcon,
  SettingsIcon,
  GaugeIcon,
  LanguagesIcon,
  PaintBrushIcon,
} from '@icmods/assets'
import { TabbedModal } from '@icmods/ui'
import { computed, ref } from 'vue'
import { useVIntl, defineMessage } from '@vintl/vintl'
import AppearanceSettings from '@/components/ui/settings/AppearanceSettings.vue'
import LanguageSettings from '@/components/ui/settings/LanguageSettings.vue'
import ResourceManagementSettings from '@/components/ui/settings/ResourceManagementSettings.vue'
import PrivacySettings from '@/components/ui/settings/PrivacySettings.vue'
import { getOs, getOsVersion, getVersion } from '@/helpers/utils'
import { useTheming } from '@/store/state'
import FeatureFlagSettings from '@/components/ui/settings/FeatureFlagSettings.vue'
import ModalWrapper from '@/components/ui/modal/ModalWrapper.vue'
import { get, set } from '@/helpers/settings'

const themeStore = useTheming()

const { formatMessage } = useVIntl()

const devModeCounter = ref(0)

const settingsTitle = defineMessage({
  id: 'instance.settings.title',
  defaultMessage: 'Settings',
})

const developerModeEnabled = defineMessage({
  id: 'app.settings.developer-mode-enabled',
  defaultMessage: 'Developer mode enabled.',
})

const tabs = [
  {
    name: defineMessage({
      id: 'app.settings.tabs.appearance',
      defaultMessage: 'Appearance',
    }),
    icon: PaintBrushIcon,
    content: AppearanceSettings,
  },
  {
    name: defineMessage({
      id: 'app.settings.tabs.language',
      defaultMessage: 'Language',
    }),
    icon: LanguagesIcon,
    content: LanguageSettings,
  },
  {
    name: defineMessage({
      id: 'app.settings.tabs.privacy',
      defaultMessage: 'Privacy',
    }),
    icon: ShieldIcon,
    content: PrivacySettings,
  },
  {
    name: defineMessage({
      id: 'app.settings.tabs.performance',
      defaultMessage: 'Performance',
    }),
    icon: GaugeIcon,
    content: ResourceManagementSettings,
  },
  {
    name: defineMessage({
      id: 'app.settings.tabs.feature-flags',
      defaultMessage: 'Feature flags',
    }),
    icon: ReportIcon,
    content: FeatureFlagSettings,
    developerOnly: true,
  },
]

const modal = ref()

function show() {
  modal.value.show()
}

const isOpen = computed(() => modal.value?.isOpen)

defineExpose({ show, isOpen })

const version = await getVersion()
const osPlatform = await getOs()
const osVersion = await getOsVersion()

async function devModeCount() {
  devModeCounter.value++
  if (devModeCounter.value > 5) {
    themeStore.devMode = !themeStore.devMode
    const current = await get()
    current.developer_mode = !!themeStore.devMode
    await set(current)
    devModeCounter.value = 0

    if (!themeStore.devMode && tabs[modal.value.selectedTab]?.developerOnly) {
      modal.value.setTab(0)
    }
  }
}
</script>
<template>
  <ModalWrapper ref="modal">
    <template #title>
      <span class="flex items-center gap-2 text-lg font-extrabold text-contrast">
        <SettingsIcon /> {{ formatMessage(settingsTitle) }}
      </span>
    </template>

    <TabbedModal :tabs="tabs.filter((t) => !t.developerOnly || themeStore.devMode)">
      <template #footer>
        <div class="mt-auto text-secondary text-sm">
          <p v-if="themeStore.devMode" class="text-brand font-semibold m-0 mb-2">
            {{ formatMessage(developerModeEnabled) }}
          </p>
          <div class="flex items-center gap-3">
            <button
              class="p-0 m-0 bg-transparent border-none cursor-pointer button-animation"
              :class="{ 'text-brand': themeStore.devMode, 'text-secondary': !themeStore.devMode }"
              @click="devModeCount"
            >
              <IcmodsIcon class="w-6 h-6" />
            </button>
            <div>
              <p class="m-0">icmods {{ version }}</p>
              <p class="m-0">
                <span v-if="osPlatform === 'macos'">MacOS</span>
                <span v-else class="capitalize">{{ osPlatform }}</span>
                {{ osVersion }}
              </p>
            </div>
          </div>
        </div>
      </template>
    </TabbedModal>
  </ModalWrapper>
</template>
