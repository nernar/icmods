<script setup>
import { onUnmounted, ref, shallowRef, watchEffect, markRaw } from 'vue'
import { list } from '@/helpers/profile.js'
import { useRoute } from 'vue-router'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { useBreadcrumbs } from '@/store/breadcrumbs.js'
import { profile_listener } from '@/helpers/events.js'
import { handleError } from '@/store/notifications.js'
import { selectFile } from '@/helpers/intents'
import { create_profile_and_install_from_file } from '@/helpers/pack.js'
import { trackEvent } from '@/helpers/analytics'
import { AnimatedLogo, Button, ButtonStyled, MascotMessage, OverflowMenu } from '@icmods/ui'
import { BookmarkIcon, CheckCircleIcon, CompassIcon, DownloadIcon, DropdownIcon, FolderOpenIcon, PlusIcon, UsersIcon, WrenchIcon } from '@icmods/assets'
import InstanceCreationModal from '@/components/ui/InstanceCreationModal.vue'

import NavTabs from '@/components/ui/NavTabs.vue'

const { formatMessage } = useVIntl()
const messages = defineMessages({
  modpacks: {
    id: 'app.nav.modpacks',
    defaultMessage: 'Modpacks',
  },
  installed: {
    id: 'library.tab.installed',
    defaultMessage: 'Installed',
  },
  downloaded: {
    id: 'library.tab.downloaded',
    defaultMessage: 'Downloaded',
  },
  custom: {
    id: 'library.tab.custom',
    defaultMessage: 'Custom',
  },
  discovery: {
    id: 'library.tab.discovery',
    defaultMessage: 'Discovery',
  },
  shared: {
    id: 'library.tab.shared',
    defaultMessage: 'Shared with me',
  },
  saved: {
    id: 'library.tab.saved',
    defaultMessage: 'Saved',
  },
  create: {
    id: 'library.create',
    defaultMessage: 'Create',
  },
  addFromFile: {
    id: 'library.add-from-file',
    defaultMessage: 'Add from file',
  },
  empty: {
    id: 'library.empty',
    defaultMessage: 'No modpacks found',
  },
  createNew: {
    id: 'library.create-new',
    defaultMessage: 'Create new modpack',
  },
})

const route = useRoute()
const breadcrumbs = useBreadcrumbs()

watchEffect(() => {
  breadcrumbs.setRootContext({ name: formatMessage(messages.modpacks), link: '/library' })
})

const instances = shallowRef([])
const loadingInstances = ref(true)
let mounted = true

async function refreshInstances() {
  try {
    const result = await list()
    if (!mounted) return
    instances.value = Array.isArray(result) ? result : []
  } catch (err) {
    handleError(err)
  } finally {
    if (mounted) {
      loadingInstances.value = false
    }
  }
}

async function importFromFile() {
  try {
    const selected = await selectFile(false, ['mrpack', 'zip'])
    if (!selected) return
    const filePath = typeof selected === 'object' ? selected.path ?? selected : selected
    if (!filePath) return
    await create_profile_and_install_from_file(filePath)
    trackEvent('InstanceCreate', {
      source: 'CreationModalFileOpen',
    })
  } catch (err) {
    handleError(err)
  }
}

refreshInstances()

const unlistenProfile = profile_listener(() => {
  if (!mounted) return
  refreshInstances()
})
onUnmounted(() => {
  mounted = false
  Promise.resolve(unlistenProfile).then((unlisten) => unlisten?.()).catch(() => {})
})
</script>

<template>
  <div class="p-6 flex flex-col gap-3">
    <h1 class="m-0 text-2xl hidden">{{ formatMessage(messages.modpacks) }}</h1>
    <div class="flex items-center justify-between flex-wrap gap-3">
      <NavTabs
        :links="[
          { label: formatMessage(messages.installed), href: '/library', icon: markRaw(CheckCircleIcon) },
          { label: formatMessage(messages.downloaded), href: '/library/downloaded', icon: markRaw(DownloadIcon) },
          { label: formatMessage(messages.custom), href: '/library/custom', icon: markRaw(WrenchIcon) },
          // { label: 'Archived', href: '/library/archived' },
          { label: formatMessage(messages.discovery), href: '/library/discovery', icon: markRaw(CompassIcon) },
          { label: formatMessage(messages.shared), href: '/library/shared', icon: markRaw(UsersIcon), shown: false },
          { label: formatMessage(messages.saved), href: '/library/saved', icon: markRaw(BookmarkIcon), shown: false },
        ]"
      />
      <div class="joined-buttons ml-auto">
        <ButtonStyled>
          <button @click="$refs.installationModal.show()">
            <PlusIcon />
            {{ formatMessage(messages.create) }}
          </button>
        </ButtonStyled>
        <ButtonStyled>
          <OverflowMenu
            :options="[
              {
                id: 'from_file',
                action: importFromFile,
              },
            ]"
            direction="left"
          >
            <DropdownIcon />
            <template #from_file>
              <FolderOpenIcon />
              <span class="no-wrap"> {{ formatMessage(messages.addFromFile) }} </span>
            </template>
          </OverflowMenu>
        </ButtonStyled>
      </div>
    </div>
    <div
      v-if="loadingInstances && instances.length === 0 && route.name !== 'Discovery'"
      class="flex items-center justify-center py-12"
    >
      <AnimatedLogo />
    </div>
    <template
      v-else-if="
        (instances.length > 0 || route.name === 'Discovery') && route.matched[0]?.name === 'Modpacks'
      "
    >
      <Suspense>
        <RouterView :instances="instances" />
      </Suspense>
    </template>
    <MascotMessage v-else mood="clueless" :message="formatMessage(messages.empty)">
      <Button color="primary" @click="$refs.installationModal.show()">
        <PlusIcon />
        {{ formatMessage(messages.createNew) }}
      </Button>
    </MascotMessage>

    <InstanceCreationModal ref="installationModal" />
  </div>
</template>
