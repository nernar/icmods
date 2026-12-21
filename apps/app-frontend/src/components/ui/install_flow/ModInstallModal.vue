<script setup>
import {
  DownloadIcon,
  MinusIcon,
  PlusIcon,
  UploadIcon,
  XIcon,
  RightArrowIcon,
  CheckIcon,
} from '@icmods/assets'
import { Avatar, Button, Card } from '@icmods/ui'
import { computed, ref } from 'vue'
import { useVIntl, defineMessages } from '@vintl/vintl'
import {
  add_project_from_version as installMod,
  check_installed,
  get,
  list,
  create,
} from '@/helpers/profile'
import { selectFile } from '@/helpers/intents'
import { installVersionDependencies } from '@/store/install.js'
import { handleError } from '@/store/notifications.js'
import { useRouter } from 'vue-router'
import { getInstanceSlug, pathToUrl } from '@/helpers/utils'
import { trackEvent } from '@/helpers/analytics'
import ModalWrapper from '@/components/ui/modal/ModalWrapper.vue'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  header: {
    id: 'modal.mod-install.header',
    defaultMessage: 'Install project to modpack',
  },
  searchPlaceholder: {
    id: 'modal.mod-install.search-placeholder',
    defaultMessage: 'Search for a modpack',
  },
  noCompatible: {
    id: 'modal.mod-install.no-compatible',
    defaultMessage: 'No compatible modpacks found. Create a new modpack below to install this project.',
  },
  lockedTooltip: {
    id: 'modal.mod-install.locked-tooltip',
    defaultMessage: 'Unpair or unlock a modpack to add mods.',
  },
  installing: {
    id: 'modal.mod-install.installing',
    defaultMessage: 'Installing...',
  },
  installed: {
    id: 'modal.mod-install.installed',
    defaultMessage: 'Installed',
  },
  install: {
    id: 'modal.mod-install.install',
    defaultMessage: 'Install',
  },
  selectIcon: {
    id: 'modal.mod-install.select-icon',
    defaultMessage: 'Select icon',
  },
  removeIcon: {
    id: 'modal.mod-install.remove-icon',
    defaultMessage: 'Remove icon',
  },
  namePlaceholder: {
    id: 'modal.mod-install.name-placeholder',
    defaultMessage: 'Name',
  },
  creating: {
    id: 'modal.mod-install.creating',
    defaultMessage: 'Creating...',
  },
  create: {
    id: 'modal.mod-install.create',
    defaultMessage: 'Create',
  },
  hideNewModpack: {
    id: 'modal.mod-install.hide-new-modpack',
    defaultMessage: 'Hide new modpack',
  },
  createNewModpack: {
    id: 'modal.mod-install.create-new-modpack',
    defaultMessage: 'Create new modpack',
  },
  cancel: {
    id: 'modal.mod-install.cancel',
    defaultMessage: 'Cancel',
  },
  noCompatibleVersion: {
    id: 'modal.mod-install.no-compatible-version',
    defaultMessage: 'No compatible version found',
  },
})

const router = useRouter()

const versions = ref()
const project = ref()

const installModal = ref()
const searchFilter = ref('')

const showCreation = ref(false)
const icon = ref(null)
const name = ref(null)
const display_icon = ref(null)
const loader = ref(null)
const gameVersion = ref(null)
const creatingInstance = ref(false)

const profiles = ref([])

const shownProfiles = computed(() =>
  profiles.value
    .filter((profile) => {
      return profile.name.toLowerCase().includes(searchFilter.value.toLowerCase())
    })
    .filter((profile) => {
      const safeVersions = Array.isArray(versions.value) ? versions.value : []
      const loaders = safeVersions.flatMap((v) => v.loaders ?? [])

      return (
        safeVersions.flatMap((v) => v.game_versions ?? []).includes(profile.game_version) &&
        (project.value?.project_type === 'mod'
          ? loaders.includes(profile.loader) || loaders.includes('minecraft')
          : true)
      )
    }),
)

const onInstall = ref(() => {})

defineExpose({
  show: async (projectVal, versionsVal, callback) => {
    project.value = projectVal
    versions.value = versionsVal
    searchFilter.value = ''

    showCreation.value = false
    name.value = null
    icon.value = null
    display_icon.value = null
    gameVersion.value = null
    loader.value = null

    onInstall.value = callback ?? (() => {})

    try {
      const profilesVal = (await list().catch(handleError)) ?? []
      for (const profile of profilesVal) {
        profile.installing = false
        profile.installedMod = await check_installed(profile.path, project.value.id).catch(
          handleError,
        )
      }
      profiles.value = profilesVal

      installModal.value.show()

      trackEvent('ProjectInstallStart', { source: 'ProjectInstallModal' })
    } catch (err) {
      handleError(err)
      onInstall.value(null)
    }
  },
})

async function install(instance) {
  instance.installing = true
  const safeVersions = Array.isArray(versions.value) ? versions.value : []
  const version = safeVersions.find((v) => {
    return (
      (v.game_versions ?? []).includes(instance.game_version) &&
      (project.value?.project_type === 'mod'
        ? (v.loaders ?? []).includes(instance.loader) || (v.loaders ?? []).includes('minecraft')
        : true)
    )
  })

  if (!version) {
    instance.installing = false
    handleError(formatMessage(messages.noCompatibleVersion))
    return
  }

  try {
    await installMod(instance.path, version.id)
    await installVersionDependencies(instance, version)

    instance.installedMod = true

    trackEvent('ProjectInstall', {
      loader: instance.loader,
      game_version: instance.game_version,
      id: project.value.id,
      version_id: version.id,
      project_type: project.value.project_type,
      title: project.value.title,
      source: 'ProjectInstallModal',
    })

    onInstall.value(version.id)
  } catch (err) {
    handleError(err)
  } finally {
    instance.installing = false
  }
}

const toggleCreation = () => {
  showCreation.value = !showCreation.value
  name.value = null
  icon.value = null
  display_icon.value = null
  gameVersion.value = null
  loader.value = null

  if (showCreation.value) {
    trackEvent('InstanceCreateStart', { source: 'ProjectInstallModal' })
  }
}

const upload_icon = async () => {
  const res = await selectFile(false, ['png', 'jpeg'])
  if (!res) return
  icon.value = res.path ?? res

  if (!icon.value) return
  display_icon.value = pathToUrl(icon.value)
}

const reset_icon = () => {
  icon.value = null
  display_icon.value = null
}

const createInstance = async () => {
  creatingInstance.value = true

  const loader =
    versions.value[0].loaders[0] !== 'innercore' && versions.value[0].loaders[0] !== 'coreengine'
      ? 'vanilla'
      : versions.value[0].loaders[0]

  const id = await create(
    name.value,
    versions.value[0].game_versions[0],
    loader,
    'latest',
    icon.value,
  ).catch(handleError)

  await installMod(id, versions.value[0].id).catch(handleError)

  await router.push(`/instance/${encodeURIComponent(getInstanceSlug(id))}/`)

  const instance = await get(id, true)
  await installVersionDependencies(instance, versions.value[0])

  trackEvent('InstanceCreate', {
    profile_name: name.value,
    game_version: versions.value[0].game_versions[0],
    loader: loader,
    loader_version: 'latest',
    has_icon: !!icon.value,
    source: 'ProjectInstallModal',
  })

  trackEvent('ProjectInstall', {
    loader: loader,
    game_version: versions.value[0].game_versions[0],
    id: project.value,
    version_id: versions.value[0].id,
    project_type: project.value.project_type,
    title: project.value.title,
    source: 'ProjectInstallModal',
  })

  onInstall.value(versions.value[0].id)

  if (installModal.value) installModal.value.hide()
  creatingInstance.value = false
}
</script>

<template>
  <ModalWrapper ref="installModal" :header="formatMessage(messages.header)" :on-hide="onInstall">
    <div class="modal-body">
      <input
        v-model="searchFilter"
        autocomplete="off"
        type="text"
        class="search"
        :placeholder="formatMessage(messages.searchPlaceholder)"
      />
      <div class="profiles" :class="{ 'hide-creation': !showCreation }">
        <div v-if="shownProfiles.length === 0" class="p-3 text-secondary text-sm">
          {{ formatMessage(messages.noCompatible) }}
        </div>
        <div v-for="profile in shownProfiles" :key="profile.name" class="option">
          <router-link
            class="btn btn-transparent profile-button"
            :to="`/instance/${encodeURIComponent(getInstanceSlug(profile.path))}`"
            @click="installModal.hide()"
          >
            <Avatar
              :src="profile.icon_path ? pathToUrl(profile.icon_path) : null"
              class="profile-image"
            />
            {{ profile.name }}
          </router-link>
          <div
            v-tooltip="
              profile.linked_data?.locked && !profile.installedMod
                ? formatMessage(messages.lockedTooltip)
                : ''
            "
          >
            <Button
              :disabled="profile.installedMod || profile.installing"
              @click="install(profile)"
            >
              <DownloadIcon v-if="!profile.installedMod && !profile.installing" />
              <CheckIcon v-else-if="profile.installedMod" />
              {{
                profile.installing
                  ? formatMessage(messages.installing)
                  : profile.installedMod
                    ? formatMessage(messages.installed)
                    : formatMessage(messages.install)
              }}
            </Button>
          </div>
        </div>
      </div>
      <Card v-if="showCreation" class="creation-card">
        <div class="creation-container">
          <div class="creation-icon">
            <Avatar size="md" class="icon" :src="display_icon" />
            <div class="creation-icon__description">
              <Button @click="upload_icon()">
                <UploadIcon />
                <span class="no-wrap"> {{ formatMessage(messages.selectIcon) }} </span>
              </Button>
              <Button :disabled="!display_icon" @click="reset_icon()">
                <XIcon />
                <span class="no-wrap"> {{ formatMessage(messages.removeIcon) }} </span>
              </Button>
            </div>
          </div>
          <div class="creation-settings">
            <input
              v-model="name"
              autocomplete="off"
              type="text"
              :placeholder="formatMessage(messages.namePlaceholder)"
              class="creation-input"
            />
            <Button
              v-tooltip="
                creatingInstance ? formatMessage(messages.creating) : formatMessage(messages.create)
              "
              icon-only
              color="primary"
              :disabled="creatingInstance === true || !name"
              @click="createInstance()"
            >
              <RightArrowIcon />
            </Button>
          </div>
        </div>
      </Card>
      <div class="input-group push-right">
        <Button :color="showCreation ? '' : 'primary'" @click="toggleCreation()">
          <MinusIcon v-if="showCreation" />
          <PlusIcon v-else />
          {{
            showCreation
              ? formatMessage(messages.hideNewModpack)
              : formatMessage(messages.createNewModpack)
          }}
        </Button>
        <Button @click="installModal.hide()">{{ formatMessage(messages.cancel) }}</Button>
      </div>
    </div>
  </ModalWrapper>
</template>

<style scoped lang="scss">
.creation-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin: 0;
  background-color: var(--color-bg);
}

.creation-container {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.creation-icon {
  display: flex;
  flex-direction: row;
  gap: 1rem;
  align-items: center;

  .creation-icon__description {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
}

.creation-input {
  flex: 1;
  min-width: 0;
}

.no-wrap {
  white-space: nowrap;
}

.creation-settings {
  width: 100%;
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.5rem;
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 350px;
}

.profiles {
  max-height: 12rem;
  overflow-y: auto;

  &.hide-creation {
    max-height: 21rem;
  }
}

.option {
  width: calc(100%);
  background: var(--color-raised-bg);
  color: var(--color-base);
  box-shadow: none;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;

  img {
    margin-right: 0.5rem;
  }

  .profile-button {
    align-content: start;
    padding: 0.5rem;
    text-align: left;
  }
}

.profile-image {
  --size: 2rem !important;
}
</style>
