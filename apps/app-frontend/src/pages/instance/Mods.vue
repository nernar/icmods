<template>
  <template v-if="projects?.length > 0">
    <div class="flex items-center gap-2 mb-4">
      <div class="iconified-input flex-grow">
        <SearchIcon />
        <input
          v-model="searchFilter"
          type="text"
          :placeholder="formatMessage(messages.searchModsPlaceholder, { count: filteredProjects.length })"
          class="text-input search-input"
          autocomplete="off"
        />
        <Button class="r-btn" @click="() => (searchFilter = '')">
          <XIcon />
        </Button>
      </div>
      <AddContentButton :instance="instance" />
    </div>
    <div
      v-if="filterOptions.length > 0 || Math.ceil(search.length / 20) > 1"
      class="flex items-center justify-between gap-2 pb-4"
    >
      <div v-if="filterOptions.length > 0" class="flex flex-wrap gap-1 items-center">
        <FilterIcon class="text-secondary h-5 w-5 mr-1" />
        <button
          v-for="filter in filterOptions"
          :key="filter.id"
          :class="`px-2 py-1 rounded-md font-semibold leading-none border-none cursor-pointer active:scale-[0.97] duration-100 transition-all ${selectedFilters.includes(filter.id) ? 'bg-brand-highlight text-brand' : 'bg-bg-raised text-secondary'}`"
          @click="toggleFilter(filter.id)"
        >
          {{ filter.formattedName }}
        </button>
      </div>
      <Pagination
        v-if="search.length > 0"
        class="ml-auto"
        :page="currentPage"
        :count="Math.ceil(search.length / 20)"
        :link-function="(page) => `?page=${page}`"
        @switch-page="(page) => (currentPage = page)"
      />
    </div>

    <ContentListPanel
      v-model="selectedFiles"
      :locked="isPackLocked"
      :items="
        search.map((x) => {
          const item: ContentItem<any> = {
            path: x.path,
            disabled: x.disabled,
            filename: x.file_name,
            icon: x.icon,
            title: x.name,
            description: x.description || undefined,
            data: x,
          }

          if (x.version) {
            item.version = x.version
            item.versionId = x.version
          }

          if (x.id) {
            item.project = {
              id: x.id,
              link: { path: `/project/${x.id}`, query: { i: props.instance.path } },
              linkProps: {},
            }
          }

          if (x.author) {
            item.creator = {
              name: x.author,
              type: 'user',
              id: x.author,
              link: 'https://inner-core.org/user/' + x.author,
              linkProps: { target: '_blank' },
            }
          }

          return item
        })
      "
      :sort-column="sortColumn"
      :sort-ascending="ascending"
      :update-sort="sortProjects"
      :current-page="currentPage"
    >
      <template v-if="selectedProjects.length > 0" #headers>
        <div class="flex gap-2">
          <ButtonStyled
            v-if="!isPackLocked && selectedProjects.some((m) => m.outdated)"
            color="brand"
            color-fill="text"
            hover-color-fill="text"
          >
            <button @click="updateSelected()"><DownloadIcon /> {{ formatMessage(messages.update) }}</button>
          </ButtonStyled>
          <ButtonStyled>
            <OverflowMenu
              :options="[
                {
                  id: 'share-names',
                  action: () => shareNames(),
                },
                {
                  id: 'share-urls',
                  action: () => shareUrls(),
                },
                {
                  id: 'share-markdown',
                  action: () => shareMarkdown(),
                },
              ]"
            >
              <ShareIcon /> {{ formatMessage(messages.share) }} <DropdownIcon />
              <template #share-names> <TextInputIcon /> {{ formatMessage(messages.shareNames) }} </template>
              <template #share-urls> <LinkIcon /> {{ formatMessage(messages.shareUrls) }} </template>
              <template #share-markdown> <CodeIcon /> {{ formatMessage(messages.shareMarkdown) }} </template>
            </OverflowMenu>
          </ButtonStyled>
          <ButtonStyled v-if="selectedProjects.some((m) => m.disabled)">
            <button @click="enableAll()"><CheckCircleIcon /> {{ formatMessage(messages.enable) }}</button>
          </ButtonStyled>
          <ButtonStyled v-if="selectedProjects.some((m) => !m.disabled)">
            <button @click="disableAll()"><SlashIcon /> {{ formatMessage(messages.disable) }}</button>
          </ButtonStyled>
          <ButtonStyled color="red">
            <button @click="deleteSelected()"><TrashIcon /> {{ formatMessage(messages.remove) }}</button>
          </ButtonStyled>
        </div>
      </template>
      <template #header-actions>
        <ButtonStyled type="transparent" color-fill="text" hover-color-fill="text">
          <button :disabled="refreshingProjects" class="w-max" @click="refreshProjects">
            <UpdatedIcon />
            {{ formatMessage(messages.refresh) }}
          </button>
        </ButtonStyled>
        <ButtonStyled
          v-if="!isPackLocked && projects.some((m) => (m as any).outdated)"
          type="transparent"
          color="brand"
          color-fill="text"
          hover-color-fill="text"
          @click="updateAll"
        >
          <button class="w-max"><DownloadIcon /> {{ formatMessage(messages.updateAll) }}</button>
        </ButtonStyled>
        <ButtonStyled
          v-if="canUpdatePack"
          type="transparent"
          color="brand"
          color-fill="text"
          hover-color-fill="text"
        >
          <button class="w-max" :disabled="installing" @click="modpackVersionModal.show()">
            <DownloadIcon /> {{ formatMessage(messages.updatePack) }}
          </button>
        </ButtonStyled>
      </template>
      <template #actions="{ item }">
        <ButtonStyled
          v-if="!isPackLocked && (item.data as any).outdated"
          type="transparent"
          color="brand"
          circular
        >
          <button
            v-tooltip="formatMessage(messages.update)"
            :disabled="(item.data as any).updating"
            @click="updateProject(item.data)"
          >
            <DownloadIcon />
          </button>
        </ButtonStyled>
        <div v-else class="w-[36px]"></div>
        <Toggle
          :id="'mod-' + (item.data.id || item.path) + '-toggle'"
          class="!mx-2"
          :model-value="!item.data.disabled"
          :checked="!item.data.disabled"
          @update:model-value="toggleDisableMod(item.data)"
        />
        <ButtonStyled type="transparent" circular>
          <button
            v-tooltip="item.data.has_config ? formatMessage(messages.configure) : formatMessage(messages.noSettingsAvailable)"
            :disabled="!item.data.has_config"
            @click="openProjectConfig(item)"
          >
            <SettingsIcon />
          </button>
        </ButtonStyled>
        <ButtonStyled type="transparent" circular>
          <button v-tooltip="formatMessage(messages.remove)" @click="removeMod(item)">
            <TrashIcon />
          </button>
        </ButtonStyled>

        <ButtonStyled type="transparent" circular>
          <OverflowMenu
            :options="[
              {
                id: 'show-file',
                action: () => highlightModInProfile(instance.path, item.path),
              },
              {
                id: 'copy-link',
                shown: item.data !== undefined && item.data.slug !== undefined,
                action: () => copyModLink(item),
              },
            ]"
            direction="left"
          >
            <MoreVerticalIcon />
            <template #show-file> <FolderOpenIcon /> {{ formatMessage(messages.openFolder) }} </template>
            <template #copy-link> <ClipboardCopyIcon /> {{ formatMessage(messages.copyLink) }} </template>
          </OverflowMenu>
        </ButtonStyled>
      </template>
    </ContentListPanel>
    <div class="flex justify-end mt-4">
      <Pagination
        v-if="search.length > 0"
        :page="currentPage"
        :count="Math.ceil(search.length / 20)"
        :link-function="(page) => `?page=${page}`"
        @switch-page="(page) => (currentPage = page)"
      />
    </div>
  </template>
  <div v-else-if="refreshingProjects || loadingProjects" class="w-full flex flex-col items-center justify-center mt-6 py-12">
    <AnimatedLogo />
  </div>
  <MascotMessage v-else mood="clueless" :message="formatMessage(messages.empty)">
    <AddContentButton :instance="instance" />
  </MascotMessage>
  <ShareModalWrapper
    ref="shareModal"
    :share-title="formatMessage(messages.shareTitle)"
    :share-text="formatMessage(messages.shareText)"
    :open-in-new-tab="false"
  />
  <ExportModal v-if="projects.length > 0" ref="exportModal" :instance="instance" />
  <ConfirmModalWrapper
    ref="removeConfirmModal"
    :title="removeConfirmTitle"
    :description="removeConfirmDescription"
    :has-to-type="false"
    :proceed-label="formatMessage(messages.remove)"
    @proceed="confirmRemove"
  />
  <ModpackVersionModal
    v-if="instance.linked_data"
    ref="modpackVersionModal"
    :instance="instance"
    :versions="props.versions"
  />
</template>
<script setup lang="ts">
defineOptions({ inheritAttrs: false })
import {
  CheckCircleIcon,
  ClipboardCopyIcon,
  CodeIcon,
  DownloadIcon,
  DropdownIcon,
  FolderOpenIcon,
  FilterIcon,
  LinkIcon,
  MoreVerticalIcon,
  SearchIcon,
  SettingsIcon,
  ShareIcon,
  SlashIcon,
  TrashIcon,
  UpdatedIcon,
  XIcon,
} from '@icmods/assets'
import {
  AnimatedLogo,
  Button,
  ButtonStyled,
  ContentListPanel,
  OverflowMenu,
  Pagination,
  Toggle,
} from '@icmods/ui'

import type { ComputedRef } from 'vue'
import { computed, onUnmounted, ref, watch, onMounted } from 'vue'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { useRouter } from 'vue-router'
import {
  add_project_from_path,
  get_projects,
  remove_project,
  toggle_disable_project,
  update_all,
  update_project,
} from '@/helpers/profile.js'
import { handleError, useNotifications } from '@/store/notifications.js'
import { trackEvent } from '@/helpers/analytics'
import { highlightModInProfile } from '@/helpers/intents'
import { TextInputIcon } from '@/assets/icons'
import ExportModal from '@/components/ui/ExportModal.vue'
import ModpackVersionModal from '@/components/ui/ModpackVersionModal.vue'
import AddContentButton from '@/components/ui/AddContentButton.vue'
import { profile_listener, drag_and_drop_listener } from '@/helpers/events'
import ShareModalWrapper from '@/components/ui/modal/ShareModalWrapper.vue'
import ConfirmModalWrapper from '@/components/ui/modal/ConfirmModalWrapper.vue'
import MascotMessage from '@/components/ui/MascotMessage.vue'
import { getInstanceSlug } from '@/helpers/utils.js'
import dayjs from 'dayjs'

const props = defineProps({
  instance: {
    type: Object,
    default() {
      return {}
    },
  },
  options: {
    type: Object,
    default() {
      return {}
    },
  },
  offline: {
    type: Boolean,
    default() {
      return false
    },
  },
  playing: Boolean,
  installed: Boolean,
  projects: { type: Array, required: true },
  loadingProjects: { type: Boolean, default: false },
  versions: { type: Array, required: true },
  setProjects: { type: Function, required: true },
  refreshProjects: { type: Function, required: true },
})

const vintl = useVIntl()
const { formatMessage } = vintl

const messages = defineMessages({
  updatesAvailableFilter: {
    id: 'instance.filter.updates-available',
    defaultMessage: 'Updates available',
  },
  enabledFilter: {
    id: 'instance.filter.enabled',
    defaultMessage: 'Enabled',
  },
  disabledFilter: {
    id: 'instance.filter.disabled',
    defaultMessage: 'Disabled',
  },
  searchModsPlaceholder: {
    id: 'instance.mods.search.placeholder',
    defaultMessage: 'Search {count, plural, one {# mod} other {# mods}}...',
  },
  update: {
    id: 'instance.mods.action.update',
    defaultMessage: 'Update',
  },
  share: {
    id: 'common.share',
    defaultMessage: 'Share',
  },
  shareNames: {
    id: 'instance.mods.share.names',
    defaultMessage: 'Project names',
  },
  shareUrls: {
    id: 'instance.mods.share.links',
    defaultMessage: 'Project links',
  },
  shareMarkdown: {
    id: 'instance.mods.share.markdown',
    defaultMessage: 'Markdown links',
  },
  enable: {
    id: 'instance.mods.action.enable',
    defaultMessage: 'Enable',
  },
  disable: {
    id: 'instance.mods.action.disable',
    defaultMessage: 'Disable',
  },
  remove: {
    id: 'instance.mods.action.remove',
    defaultMessage: 'Remove',
  },
  refresh: {
    id: 'common.refresh',
    defaultMessage: 'Refresh',
  },
  updateAll: {
    id: 'instance.action.update-all',
    defaultMessage: 'Update all',
  },
  updatePack: {
    id: 'instance.mods.action.update-pack',
    defaultMessage: 'Update pack',
  },
  configure: {
    id: 'instance.mods.action.configure',
    defaultMessage: 'Configure',
  },
  noSettingsAvailable: {
    id: 'instance.mods.no-settings',
    defaultMessage: 'No settings available',
  },
  openFolder: {
    id: 'common.open-folder',
    defaultMessage: 'Open folder',
  },
  copyLink: {
    id: 'common.copy-link',
    defaultMessage: 'Copy link',
  },
  empty: {
    id: 'instance.mods.empty',
    defaultMessage: "You haven't added any content to this modpack yet.",
  },
  shareTitle: {
    id: 'instance.mods.share.title',
    defaultMessage: 'Sharing modpack content',
  },
  shareText: {
    id: 'instance.mods.share.text',
    defaultMessage: "Check out the projects I'm using in my modpack!",
  },
  removeConfirmBulkTitle: {
    id: 'instance.mods.remove.bulk.title',
    defaultMessage: 'Remove {count} selected projects?',
  },
  removeConfirmSingleTitle: {
    id: 'instance.mods.remove.single.title',
    defaultMessage: 'Remove {name}?',
  },
  removeConfirmDefaultName: {
    id: 'instance.mods.remove.default-name',
    defaultMessage: 'this project',
  },
  removeConfirmBulkDescription: {
    id: 'instance.mods.remove.bulk.description',
    defaultMessage: 'Selected projects and their mod files will be removed from this modpack.',
  },
  removeConfirmSingleDescription: {
    id: 'instance.mods.remove.single.description',
    defaultMessage: 'This project will be removed from this modpack. Its configuration files will remain unless manually deleted.',
  },
  projectsUpdatedTitle: {
    id: 'instance.mods.notif.updated-many.title',
    defaultMessage: 'Projects updated',
  },
  projectsUpdatedText: {
    id: 'instance.mods.notif.updated-many.text',
    defaultMessage: 'Updated {count, plural, one {# project} other {# projects}} in {instance}.',
  },
  projectUpdatedTitle: {
    id: 'instance.mods.notif.updated-one.title',
    defaultMessage: 'Project updated',
  },
  projectUpdatedText: {
    id: 'instance.mods.notif.updated-one.text',
    defaultMessage: '{name} has been updated.',
  },
  projectRemovedTitle: {
    id: 'instance.mods.notif.removed-one.title',
    defaultMessage: 'Project removed',
  },
  projectRemovedText: {
    id: 'instance.mods.notif.removed-one.text',
    defaultMessage: '{name} has been removed from {instance}.',
  },
  projectsRemovedTitle: {
    id: 'instance.mods.notif.removed-many.title',
    defaultMessage: 'Projects removed',
  },
  projectsRemovedText: {
    id: 'instance.mods.notif.removed-many.text',
    defaultMessage: 'Removed {count, plural, one {# project} other {# projects}} from {instance}.',
  },
})

const router = useRouter()
const notifications = useNotifications()
const removeConfirmModal = ref(null)
const pendingRemoval = ref<{ mode: 'single'; mod: any } | { mode: 'bulk'; items: any[] } | null>(
  null,
)
const removeConfirmTitle = computed(() =>
  pendingRemoval.value?.mode === 'bulk'
    ? formatMessage(messages.removeConfirmBulkTitle, { count: pendingRemoval.value.items.length })
    : formatMessage(messages.removeConfirmSingleTitle, {
        name: pendingRemoval.value?.mod?.name ?? formatMessage(messages.removeConfirmDefaultName),
      }),
)
const removeConfirmDescription = computed(() =>
  pendingRemoval.value?.mode === 'bulk'
    ? formatMessage(messages.removeConfirmBulkDescription)
    : formatMessage(messages.removeConfirmSingleDescription),
)

const isPackLocked = computed(() => {
  return props.instance.linked_data && props.instance.linked_data.locked
})
const canUpdatePack = computed(() => {
  if (!props.instance.linked_data || !props.versions || !props.versions[0]) return false
  return props.instance.linked_data.version_id !== props.versions[0].id
})
const exportModal = ref(null)

const selectedFiles = ref([])
const selectedProjects = computed(() =>
  props.projects.filter((x) => selectedFiles.value.includes(x.file_name)),
)

const selectionMap = ref(new Map())

watch(
  () => props.projects,
  (newProjects) => {
    const newSelectionMap = new Map()
    for (const project of newProjects) {
      newSelectionMap.set(
        project.path,
        selectionMap.value.get(project.path) ??
          selectionMap.value.get(project.path.slice(0, -9)) ??
          selectionMap.value.get(project.path + '.disabled') ??
          false,
      )
    }
    selectionMap.value = newSelectionMap
  },
  { immediate: true },
)

onMounted(async () => {
  if (props.projects.length === 0 && !props.loadingProjects) {
    refreshingProjects.value = true
    await props.refreshProjects()
    refreshingProjects.value = false
  }
})

const modpackVersionModal = ref(null)
const installing = computed(() => props.instance.install_stage !== 'installed')

type FilterOption = {
  id: string
  formattedName: string
}

const filterOptions: ComputedRef<FilterOption[]> = computed(() => {
  const options: FilterOption[] = []

  const hasEnabled = props.projects.some((m) => !m.disabled)
  const hasDisabled = props.projects.some((m) => m.disabled)





  ;(hasDisabled && hasEnabled ? ['enabled'] : []).forEach((id) => {
    options.push({
      id,
      formattedName: formatMessage(messages.enabledFilter),
    })
  })

  if (!isPackLocked.value && props.projects.some((m) => m.outdated)) {
    options.push({
      id: 'updates',
      formattedName: formatMessage(messages.updatesAvailableFilter),
    })
  }

  if (props.projects.some((m) => m.disabled)) {
    options.push({
      id: 'disabled',
      formattedName: formatMessage(messages.disabledFilter),
    })
  }

  return options
})

const selectedFilters = ref([])
const filteredProjects = computed(() => {
  const updatesFilter = selectedFilters.value.includes('updates')
  const enabledFilter = selectedFilters.value.includes('enabled')
  const disabledFilter = selectedFilters.value.includes('disabled')

  const filterMatches = (project) => (
    (!enabledFilter && !disabledFilter) || (enabledFilter && !project.disabled) || (disabledFilter && project.disabled)
  )

  return props.projects.filter((project) => {
    return (

      (!updatesFilter || project.outdated) &&
      filterMatches(project)
    )
  })
})

watch(filterOptions, () => {
  for (let i = 0; i < selectedFilters.value.length; i++) {
    const option = selectedFilters.value[i]
    if (!filterOptions.value.some((x) => x.id === option)) {
      selectedFilters.value.splice(i, 1)
    }
  }
})

function toggleFilter(id: string) {
  if (id === 'enabled' && !selectedFilters.value.includes('enabled')) {
    selectedFilters.value = selectedFilters.value.filter((x) => x !== 'disabled')
  } else if (id === 'disabled' && !selectedFilters.value.includes('disabled')) {
    selectedFilters.value = selectedFilters.value.filter((x) => x !== 'enabled')
  }
  toggleArray(selectedFilters.value, id)
}

function toggleArray(array, value) {
  if (array.includes(value)) {
    array.splice(array.indexOf(value), 1)
  } else {
    array.push(value)
  }
}

const searchFilter = ref('')
const selectAll = ref(false)
const shareModal = ref(null)
const ascending = ref(true)
const sortColumn = ref('Name')
const currentPage = ref(1)

const selected = computed(() =>
  Array.from(selectionMap.value)
    .filter((args) => {
      return args[1]
    })
    .map((args) => {
      return props.projects.find((x) => x.path === args[0])
    }),
)

const functionValues = computed(() =>
  selectedProjects.value.length > 0 ? selectedProjects.value : Array.from(props.projects.values()),
)

const search = computed(() => {
  const filtered = filteredProjects.value.filter((mod) => {
    return (
      mod.name.toLowerCase().includes(searchFilter.value.toLowerCase()) ||
      mod.file_name.toLowerCase().includes(searchFilter.value.toLowerCase())
    )
  })

  return updateSort(filtered, sortColumn.value, ascending.value)
})

function updateSort(projects, sort, asc) {
  const sorted = [...projects]
  if (sort === 'Name') {
    sorted.sort((a, b) => a.name.localeCompare(b.name))
  } else if (sort === 'Author') {
    sorted.sort((a, b) => (a.author || '').localeCompare(b.author || ''))
  } else if (sort === 'Updated') {
    sorted.sort((a, b) => dayjs(b.updated).diff(dayjs(a.updated)))
  }
  if (!asc) {
    sorted.reverse()
  }
  return sorted
}

const sortProjects = (filter) => {
  if (sortColumn.value === filter) {
    ascending.value = !ascending.value
  } else {
    sortColumn.value = filter
    ascending.value = true
  }
}

const updateAll = async () => {
  const setProjects = []
  for (const [i, project] of props.projects.entries()) {
    if (project.outdated) {
      project.updating = true
      setProjects.push(i)
    }
  }

  const paths = await update_all(props.instance.path).catch(handleError)
  const safePaths = paths && typeof paths === 'object' ? paths : {}

  const newProjects = [...props.projects]
  for (const [oldVal, newVal] of Object.entries(safePaths)) {
    const index = newProjects.findIndex((x) => x.path === oldVal)
    if (index === -1) continue
    newProjects[index].path = newVal
    newProjects[index].outdated = false

    if (newProjects[index].updateVersion) {
      newProjects[index].version = newProjects[index].updateVersion.version_number
      newProjects[index].updateVersion = null
    }
  }
  for (const project of setProjects) {
    newProjects[project].updating = false
  }
  props.setProjects(newProjects)

  const updatedCount = Object.keys(safePaths).length
  if (updatedCount > 0) {
    notifications.addNotification({
      title: formatMessage(messages.projectsUpdatedTitle),
      text: formatMessage(messages.projectsUpdatedText, {
        count: updatedCount,
        instance: props.instance.name,
      }),
      type: 'success',
    })
  }

  trackEvent('InstanceUpdateAll', {
    loader: props.instance.loader,
    game_version: props.instance.game_version,
    count: setProjects.length,
    selected: selected.value.length > 1,
  })
}

const updateProject = async (mod) => {
  mod.updating = true
  await new Promise((resolve) => setTimeout(resolve, 0))
  const newPath = await update_project(props.instance.path, mod.path).catch(handleError)
  mod.updating = false
  if (!newPath) return

  mod.path = newPath
  mod.outdated = false
  if (mod.updateVersion) {
    mod.version = mod.updateVersion.version_number
    mod.updateVersion = null
  }

  notifications.addNotification({
    title: formatMessage(messages.projectUpdatedTitle),
    text: formatMessage(messages.projectUpdatedText, { name: mod.name }),
    type: 'success',
  })

  trackEvent('InstanceProjectUpdate', {
    loader: props.instance.loader,
    game_version: props.instance.game_version,
    id: mod.id,
    name: mod.name,
    project_type: mod.project_type,
  })
}

const locks = {}

const toggleDisableMod = async (mod) => {
  const lock = locks[mod.file_name]

  while (lock) {
    await new Promise((resolve) => {
      setTimeout((_) => resolve(), 100)
    })
  }

  locks[mod.file_name] = 'lock'

  try {
    mod.path = await toggle_disable_project(props.instance.path, mod.path)
    mod.disabled = !mod.disabled

    trackEvent('InstanceProjectDisable', {
      loader: props.instance.loader,
      game_version: props.instance.game_version,
      id: mod.id,
      name: mod.name,
      project_type: mod.project_type,
      disabled: mod.disabled,
    })
  } catch (err) {
    handleError(err)
  }

  locks[mod.file_name] = null
}

const removeMod = (mod) => {
  pendingRemoval.value = { mode: 'single', mod }
  removeConfirmModal.value?.show()
}

const confirmRemove = async () => {
  const pending = pendingRemoval.value
  pendingRemoval.value = null
  if (!pending) return

  if (pending.mode === 'single') {
    const mod = pending.mod
    try {
      await remove_project(props.instance.path, mod.path)
      props.setProjects(props.projects.filter((x) => mod.path !== x.path))
      notifications.addNotification({
        title: formatMessage(messages.projectRemovedTitle),
        text: formatMessage(messages.projectRemovedText, {
          name: mod.name,
          instance: props.instance.name,
        }),
        type: 'success',
      })
      trackEvent('InstanceProjectRemove', {
        loader: props.instance.loader,
        game_version: props.instance.game_version,
        id: mod.id,
        name: mod.name,
        project_type: mod.project_type,
      })
    } catch (err) {
      handleError(err)
    }
    return
  }

  const deletedPaths = new Set()
  for (const project of pending.items) {
    try {
      await remove_project(props.instance.path, project.path)
      deletedPaths.add(project.path)
    } catch (err) {
      handleError(err)
    }
  }
  if (deletedPaths.size > 0) {
    props.setProjects(props.projects.filter((x) => !deletedPaths.has(x.path)))
    selectedFiles.value = []
    for (const path of deletedPaths) {
      selectionMap.value.set(path, false)
    }
    notifications.addNotification({
      title: formatMessage(messages.projectsRemovedTitle),
      text: formatMessage(messages.projectsRemovedText, {
        count: deletedPaths.size,
        instance: props.instance.name,
      }),
      type: 'success',
    })
  }
}

const copyModLink = async (mod) => {
  await navigator.clipboard.writeText(
    `https://inner-core.org/${mod.data.project_type}/${mod.data.slug}`,
  )
}

const openProjectConfig = (item) => {
  router.push({
    name: 'ProjectConfig',
    params: {
      id: getInstanceSlug(props.instance.path),
      projectPath: item.path,
    },
  })
}

const deleteSelected = () => {
  if (functionValues.value.length === 0) return
  pendingRemoval.value = { mode: 'bulk', items: [...functionValues.value] }
  removeConfirmModal.value?.show()
}

const shareNames = async () => {
  await shareModal.value.show(functionValues.value.map((x) => x.name).join('\n'))
}

const shareUrls = async () => {
  await shareModal.value.show(
    functionValues.value
      .filter((x) => x.slug)
      .map((x) => `https://inner-core.org/${x.project_type}/${x.slug}`)
      .join('\n'),
  )
}

const shareMarkdown = async () => {
  await shareModal.value.show(
    functionValues.value
      .map((x) => {
        if (x.slug) {
          return `[${x.name}](https://inner-core.org/${x.project_type}/${x.slug})`
        }
        return x.name
      })
      .join('\n'),
  )
}

const updateSelected = async () => {
  const promises = []
  for (const project of functionValues.value) {
    if (project.outdated) promises.push(updateProject(project))
  }
  await Promise.all(promises).catch(handleError)
}

const enableAll = async () => {
  const promises = []
  for (const project of functionValues.value) {
    if (project.disabled) {
      promises.push(toggleDisableMod(project))
    }
  }
  await Promise.all(promises).catch(handleError)
}

const disableAll = async () => {
  const promises = []
  for (const project of functionValues.value) {
    if (!project.disabled) {
      promises.push(toggleDisableMod(project))
    }
  }
  await Promise.all(promises).catch(handleError)
}

watch(selectAll, () => {
  for (const [key, value] of Array.from(selectionMap.value)) {
    if (value !== selectAll.value) {
      selectionMap.value.set(key, selectAll.value)
    }
  }
})

const refreshingProjects = ref(false)
async function refreshProjects() {
  refreshingProjects.value = true
  await props.refreshProjects('bypass')
  refreshingProjects.value = false
}

const unlisten = drag_and_drop_listener(async (event) => {
  if (event.type !== 'drop') return

  for (const file of event.paths) {
    if (file.endsWith('.mrpack')) continue
    await add_project_from_path(props.instance.path, file).catch(handleError)
  }
  await props.refreshProjects()
})

const unlistenProfiles = profile_listener(async (event) => {
  if (
    (event.profile_path_id === props.instance.path ||
      getInstanceSlug(event.profile_path_id) === getInstanceSlug(props.instance.path)) &&
    event.event === 'synced' &&
    props.instance.install_stage !== 'pack_installing'
  ) {
    await props.refreshProjects()
  }
})

onUnmounted(() => {
  unlisten()
  unlistenProfiles()
})
</script>

<style scoped lang="scss">
.text-input {
  width: 100%;
}

.manage {
  display: flex;
  gap: 0.5rem;
}

.table {
  margin-block-start: 0;
  border-radius: var(--radius-lg);
  border: 2px solid var(--color-bg);
}

.table-row {
  grid-template-columns: min-content 2fr 1fr 13.25rem;

  &.show-options {
    grid-template-columns: min-content auto;

    .options {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: var(--gap-md);
    }
  }
}

.static {
  .table-row {
    grid-template-areas: 'manage name version';
    grid-template-columns: 4.25rem 1fr 1fr;
  }

  .name-cell {
    grid-area: name;
  }

  .version {
    grid-area: version;
  }

  .manage {
    justify-content: center;
    grid-area: manage;
  }
}

.table-cell {
  align-items: center;
}

.card-row {
  display: flex;
  align-items: center;
  gap: var(--gap-md);
  justify-content: space-between;
  background-color: var(--color-raised-bg);
}

.mod-card {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: var(--gap-sm);
  justify-content: flex-start;
  margin-bottom: 0.5rem;
  white-space: nowrap;
  align-items: center;

  :deep(.dropdown-row) {
    .btn {
      height: 2.5rem !important;
    }
  }

  :deep(.btn) {
    height: 2.5rem;
  }

  .dropdown-input {
    flex-grow: 1;

    .animated-dropdown {
      width: unset;

      :deep(.selected) {
        border-radius: var(--radius-md) 0 0 var(--radius-md);
      }
    }

    .iconified-input {
      width: 100%;

      input {
        flex-basis: unset;
      }
    }

    :deep(.animated-dropdown) {
      .render-down {
        border-radius: var(--radius-md) 0 0 var(--radius-md) !important;
      }

      .options-wrapper {
        margin-top: 0.25rem;
        width: unset;
        border-radius: var(--radius-md);
      }

      .options {
        border-radius: var(--radius-md);
        border: 1px solid var(--color);
      }
    }
  }
}

.list-card {
  margin-top: 0.5rem;
}

.text-combo {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.name-cell {
  padding-left: 0;

  .btn {
    margin-left: var(--gap-sm);
    min-width: unset;
  }
}

.dropdown {
  width: 7rem !important;
}

.sort {
  padding-left: 0.5rem;
}

.second-row {
  display: flex;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: var(--gap-sm);

  .chips {
    flex-grow: 1;
  }
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: var(--gap-lg);

  .button-group {
    display: flex;
    justify-content: flex-end;
    gap: 0.5rem;
  }

  strong {
    color: var(--color-contrast);
  }
}

.mod-content {
  display: flex;
  align-items: center;
  gap: 1rem;

  .mod-text {
    display: flex;
    flex-direction: column;
  }

  .title {
    color: var(--color-contrast);
    font-weight: bolder;
  }
}

.actions-cell {
  display: flex;
  align-items: center;
  gap: 0.5rem;

  .btn {
    height: unset;
    width: unset;
    padding: 0;

    &.trash {
      color: var(--color-red);
    }

    &.update {
      color: var(--color-green);
    }

    &.share {
      color: var(--color-blue);
    }
  }
}

.more-box {
  display: flex;
  background-color: var(--color-bg);
  padding: var(--gap-lg);

  .options {
    display: flex;
    flex-wrap: wrap;
    flex-direction: row;
    gap: var(--gap-md);
    flex-grow: 1;
  }
}

.btn {
  &.transparent {
    height: unset;
    width: unset;
    padding: 0;
    color: var(--color-base);
    gap: var(--gap-xs);
    white-space: nowrap;

    svg {
      margin-right: 0 !important;
      transition: transform 0.2s ease-in-out;

      &.open {
        transform: rotate(90deg);
      }

      &.down {
        transform: rotate(180deg);
      }
    }
  }
}
.empty-prompt {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--gap-md);
  height: 100%;
  width: 100%;
  margin: auto;

  .empty-icon {
    svg {
      width: 10rem;
      height: 10rem;
      color: var(--color-contrast);
    }
  }

  p,
  h3 {
    margin: 0;
  }
}
</style>

<style lang="scss">
.select-checkbox {
  button.checkbox {
    border: none;
    margin: 0;
  }
}

.search-input {
  min-height: 2.5rem;
  background-color: var(--color-raised-bg);
}

.top-box {
  background-image: radial-gradient(
    50% 100% at 50% 100%,
    var(--color-brand-highlight) 10%,
    #ffffff00 100%
  );
}

.top-box-divider {
  background-image: linear-gradient(90deg, #ffffff00 0%, var(--color-brand) 50%, #ffffff00 100%);
  width: 100%;
  height: 1px;
  opacity: 0.8;
}
</style>
