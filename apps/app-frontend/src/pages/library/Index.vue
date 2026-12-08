<script setup>
import { onUnmounted, ref, shallowRef } from 'vue'
import { list } from '@/helpers/profile.js'
import { useRoute } from 'vue-router'
import { useBreadcrumbs } from '@/store/breadcrumbs.js'
import { profile_listener } from '@/helpers/events.js'
import { handleError } from '@/store/notifications.js'
import { selectFile } from '@/helpers/intents'
import { create_profile_and_install_from_file } from '@/helpers/pack.js'
import { trackEvent } from '@/helpers/analytics'
import { AnimatedLogo, Button, ButtonStyled, OverflowMenu } from '@icmods/ui'
import { DropdownIcon, FolderOpenIcon, PlusIcon } from '@icmods/assets'
import InstanceCreationModal from '@/components/ui/InstanceCreationModal.vue'
import MascotMessage from '@/components/ui/MascotMessage.vue'
import NavTabs from '@/components/ui/NavTabs.vue'

const route = useRoute()
const breadcrumbs = useBreadcrumbs()

breadcrumbs.setRootContext({ name: 'Modpacks', link: '/library' })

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
    <h1 class="m-0 text-2xl hidden">Modpacks</h1>
    <div class="flex items-center justify-between flex-wrap gap-3">
      <NavTabs
        :links="[
          { label: 'Installed', href: '/library' },
          { label: 'Downloaded', href: '/library/downloaded' },
          { label: 'Custom', href: '/library/custom' },
          // { label: 'Archived', href: '/library/archived' },
          { label: 'Discovery', href: '/library/discovery' },
          { label: 'Shared with me', href: '/library/shared', shown: false },
          { label: 'Saved', href: '/library/saved', shown: false },
        ]"
      />
      <div class="joined-buttons ml-auto">
        <ButtonStyled>
          <button @click="$refs.installationModal.show()">
            <PlusIcon />
            Create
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
              <span class="no-wrap"> Add from file </span>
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
    <MascotMessage v-else mood="clueless" message="No modpacks found">
      <Button color="primary" @click="$refs.installationModal.show()">
        <PlusIcon />
        Create new modpack
      </Button>
    </MascotMessage>

    <InstanceCreationModal ref="installationModal" />
  </div>
</template>
