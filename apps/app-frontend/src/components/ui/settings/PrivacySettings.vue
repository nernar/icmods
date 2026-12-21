<script setup lang="ts">
import { ref, watch } from 'vue'
import { get, set } from '@/helpers/settings'
import { Toggle } from '@icmods/ui'
import { useVIntl, defineMessages } from '@vintl/vintl'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  telemetryTitle: {
    id: 'settings.privacy.telemetry.title',
    defaultMessage: 'Telemetry',
  },
  telemetryDescription: {
    id: 'settings.privacy.telemetry.description',
    defaultMessage:
      'Inner Core Mods collects anonymized analytics and usage data to improve our user experience and customize your experience. By disabling this option, you opt out and your data will no longer be collected.',
  },
})

const settings = ref(await get())

watch(settings, async () => await set(settings.value), { deep: true })
</script>

<template>
  <!-- <div class="flex items-center justify-between gap-4">
    <div>
      <h2 class="m-0 text-lg font-extrabold text-contrast">Personalized ads</h2>
      <p class="m-0 text-sm">
        Inner Core Mods ad provider, Aditude, shows ads based on your preferences. By disabling this
        option, you opt out and ads will no longer be shown based on your interests.
      </p>
    </div>
    <Toggle
      id="personalized-ads"
      :model-value="settings.personalized_ads"
      :checked="settings.personalized_ads"
      @update:model-value="
        (e) => {
          settings.personalized_ads = e
        }
      "
    />
  </div> -->

  <div class="flex items-center justify-between gap-4">
    <div>
      <h2 class="m-0 text-lg font-extrabold text-contrast">
        {{ formatMessage(messages.telemetryTitle) }}
      </h2>
      <p class="m-0 text-sm">
        {{ formatMessage(messages.telemetryDescription) }}
      </p>
    </div>
    <Toggle
      id="opt-out-analytics"
      :model-value="settings.telemetry"
      :checked="settings.telemetry"
      @update:model-value="
        (e) => {
          settings.telemetry = e
        }
      "
    />
  </div>
</template>
