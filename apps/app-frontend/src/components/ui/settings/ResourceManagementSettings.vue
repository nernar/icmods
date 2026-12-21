<script setup>
import { Slider } from '@icmods/ui'
import { ref, watch } from 'vue'
import { get, set } from '@/helpers/settings.js'
import { purge_cache_types } from '@/helpers/cache.js'
import { handleError } from '@/store/notifications.js'
import { TrashIcon } from '@icmods/assets'
import ConfirmModalWrapper from '@/components/ui/modal/ConfirmModalWrapper.vue'
import { useVIntl, defineMessages } from '@vintl/vintl'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  purgeCacheConfirmTitle: {
    id: 'settings.resource-management.purge-cache.confirm-title',
    defaultMessage: 'Are you sure you want to purge the cache?',
  },
  purgeCacheConfirmDescription: {
    id: 'settings.resource-management.purge-cache.confirm-description',
    defaultMessage:
      'If you proceed, your entire cache will be purged. This may slow down the app temporarily.',
  },
  purgeCacheButton: {
    id: 'settings.resource-management.purge-cache.button',
    defaultMessage: 'Purge cache',
  },
  appCacheTitle: {
    id: 'settings.resource-management.app-cache.title',
    defaultMessage: 'App cache',
  },
  appCacheDescription: {
    id: 'settings.resource-management.app-cache.description',
    defaultMessage:
      'The Inner Core Mod Browser stores a cache of data to speed up loading. This can be purged to force the app to reload data. This may slow down the app temporarily.',
  },
  maxDownloadsTitle: {
    id: 'settings.resource-management.max-downloads.title',
    defaultMessage: 'Maximum concurrent downloads',
  },
  maxDownloadsDescription: {
    id: 'settings.resource-management.max-downloads.description',
    defaultMessage:
      'The maximum amount of files the launcher can download at the same time. Set this to a lower value if you have a poor internet connection. (app restart required to take effect)',
  },
  maxWritesTitle: {
    id: 'settings.resource-management.max-writes.title',
    defaultMessage: 'Maximum concurrent writes',
  },
  maxWritesDescription: {
    id: 'settings.resource-management.max-writes.description',
    defaultMessage:
      'The maximum amount of files the launcher can write to the disk at once. Set this to a lower value if you are frequently getting I/O errors. (app restart required to take effect)',
  },
})

const settings = ref(await get())

watch(
  settings,
  async () => {
    const setSettings = JSON.parse(JSON.stringify(settings.value))
    await set(setSettings)
  },
  { deep: true },
)

async function purgeCache() {
  await purge_cache_types([
    'project',
    'version',
    'user',
    'team',
    'organization',
    'loader_manifest',
    'minecraft_manifest',
    'categories',
    'report_types',
    'loaders',
    'game_versions',
    'donation_platforms',
    'file_update',
    'search_results',
  ]).catch(handleError)
}
</script>

<template>
  <div>
    <ConfirmModalWrapper
      ref="purgeCacheConfirmModal"
      :title="formatMessage(messages.purgeCacheConfirmTitle)"
      :description="formatMessage(messages.purgeCacheConfirmDescription)"
      :has-to-type="false"
      :proceed-label="formatMessage(messages.purgeCacheButton)"
      :show-ad-on-close="false"
      @proceed="purgeCache"
    />

    <h2 class="m-0 text-lg font-extrabold text-contrast">
      {{ formatMessage(messages.appCacheTitle) }}
    </h2>
    <p class="m-0 mt-1 mb-2 leading-tight text-secondary">
      {{ formatMessage(messages.appCacheDescription) }}
    </p>
  </div>
  <button id="purge-cache" class="btn min-w-max" @click="$refs.purgeCacheConfirmModal.show()">
    <TrashIcon />
    {{ formatMessage(messages.purgeCacheButton) }}
  </button>

  <h2 class="m-0 text-lg font-extrabold text-contrast mt-4">
    {{ formatMessage(messages.maxDownloadsTitle) }}
  </h2>
  <p class="m-0 mt-1 mb-2 leading-tight text-secondary">
    {{ formatMessage(messages.maxDownloadsDescription) }}
  </p>
  <Slider
    id="max-downloads"
    v-model="settings.max_concurrent_downloads"
    :min="1"
    :max="10"
    :step="1"
  />

  <h2 class="mt-4 m-0 text-lg font-extrabold text-contrast">
    {{ formatMessage(messages.maxWritesTitle) }}
  </h2>
  <p class="m-0 mt-1 mb-2 leading-tight text-secondary">
    {{ formatMessage(messages.maxWritesDescription) }}
  </p>
  <Slider id="max-writes" v-model="settings.max_concurrent_writes" :min="1" :max="50" :step="1" />
</template>
