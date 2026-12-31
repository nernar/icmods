<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, shallowRef, watch, watchEffect } from 'vue'
import type { Ref } from 'vue'
import { SearchIcon, XIcon, ClipboardCopyIcon, GlobeIcon, ExternalIcon, SortAscendingIcon, UpdatedIcon, FilterIcon } from '@icmods/assets'
import type { Category, GameVersion, Platform, ProjectType, SortType, Tags } from '@icmods/ui'
import {
  AnimatedLogo,
  SearchFilterControl,
  SearchSidebarFilter,
  Button,
  ButtonStyled,
  Checkbox,
  DropdownSelect,
  MascotMessage,
  Pagination,
  ViewModeToggle,
  useSearch,
} from '@icmods/ui'
import { handleError, useTheming } from '@/store/state'
import { useBreadcrumbs } from '@/store/breadcrumbs'
import { get_categories, get_game_versions, get_loaders } from '@/helpers/tags'
import type { LocationQuery } from 'vue-router'
import { useRoute, useRouter } from 'vue-router'
import SearchCard from '@/components/ui/SearchCard.vue'

import { get as getInstance, get_projects as getInstanceProjects, list as listInstances } from '@/helpers/profile.js'
import { get_search_results } from '@/helpers/cache.js'
import { profile_listener } from '@/helpers/events.js'
import NavTabs from '@/components/ui/NavTabs.vue'
import type Instance from '@/components/ui/Instance.vue'
import InstanceIndicator from '@/components/ui/InstanceIndicator.vue'
import { defineMessages, useVIntl } from '@vintl/vintl'
import ContextMenu from '@/components/ui/ContextMenu.vue'
import { openUrl } from '@/helpers/intents'
import { getInstanceSlug, getGameVersion } from '@/helpers/utils.js'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  gameVersionProvidedByInstance: {
    id: 'search.filter.locked.instance-game-version.title',
    defaultMessage: 'Game version is provided by the modpack',
  },
  modLoaderProvidedByInstance: {
    id: 'search.filter.locked.instance-loader.title',
    defaultMessage: 'Loader is provided by the modpack',
  },
  providedByInstance: {
    id: 'search.filter.locked.instance',
    defaultMessage: 'Provided by the modpack',
  },
  syncFilterButton: {
    id: 'search.filter.locked.instance.sync',
    defaultMessage: 'Sync with modpack',
  },
  discoverMods: {
    id: 'app.nav.discover-mods',
    defaultMessage: 'Discover mods',
  },
  modsTab: {
    id: 'browse.tab.mods',
    defaultMessage: 'Mods',
  },
  hideInstalledModpacks: {
    id: 'browse.filter.hide-installed-modpacks',
    defaultMessage: 'Hide installed modpacks',
  },
  hideInstalledContent: {
    id: 'browse.filter.hide-installed-content',
    defaultMessage: 'Hide installed content',
  },
  installContentTitle: {
    id: 'browse.install-content-title',
    defaultMessage: 'Install content to modpack',
  },
  instanceLockedMessage: {
    id: 'browse.instance-locked.message',
    defaultMessage: 'This modpack is locked. Unlink it in settings to install additional mods.',
  },
  backToModpack: {
    id: 'browse.instance-locked.back',
    defaultMessage: 'Back to modpack',
  },
  searchMods: {
    id: 'browse.search.mods.placeholder',
    defaultMessage: 'Search mods...',
  },
  searchModpacks: {
    id: 'browse.search.modpacks.placeholder',
    defaultMessage: 'Search modpacks...',
  },
  sortBy: {
    id: 'browse.sort-by',
    defaultMessage: 'Sort by',
  },
  filters: {
    id: 'app.sidebar.filters',
    defaultMessage: 'Filters',
  },
  offlineMessage: {
    id: 'browse.offline',
    defaultMessage: 'You are currently offline. Connect to the internet to browse Inner Core Mods!',
  },
  loadFailedMessage: {
    id: 'browse.load-failed',
    defaultMessage: 'Failed to load search results.',
  },
  retry: {
    id: 'common.retry',
    defaultMessage: 'Retry',
  },
  openInBrowser: {
    id: 'common.open-in-browser',
    defaultMessage: 'Open in browser',
  },
  copyLink: {
    id: 'common.copy-link',
    defaultMessage: 'Copy link',
  },
  blockedSearch: {
    id: 'browse.search.blocked',
    defaultMessage: 'NO.',
  },
})

const themeStore = useTheming()
const router = useRouter()
const route = useRoute()

const props = defineProps<{
  forcedProjectType?: ProjectType
  embedded?: boolean
}>()

const projectTypes = computed(() => {
  return [(props.forcedProjectType ?? route.params.projectType ?? 'mod') as ProjectType]
})
const isModpackBrowse = computed(() => projectTypes.value.length === 1 && projectTypes.value[0] === 'modpack')

const categories = ref<Category[]>([])
const loaders = ref<Platform[]>([])
const availableGameVersions = ref<GameVersion[]>([])

const tags: Ref<Tags> = computed(() => ({
  gameVersions: availableGameVersions.value as GameVersion[],
  loaders: loaders.value as Platform[],
  categories: categories.value as Category[],
}))

type Instance = {
  game_version: string
  loader: string
  path: string
  install_stage: string
  icon_path?: string
  name: string
}

type InstanceProject = {
  metadata: {
    project_id: string
  }
}

const instance: Ref<Instance | null> = ref(null)
const instanceProjects: Ref<InstanceProject[] | null> = ref(null)
const instanceHideInstalled = ref(true)
const newlyInstalled = ref([])

const PERSISTENT_QUERY_PARAMS = ['i', 'ai']

watch(route, () => {
  if (!mounted) return
  updateInstanceContext()
})

async function updateInstanceContext() {
  if (route.query.i) {
    ;[instance.value, instanceProjects.value] = await Promise.all([
      getInstance(route.query.i).catch(handleError),
      getInstanceProjects(route.query.i).catch(handleError),
    ])
    newlyInstalled.value = []
    if (route.query.ai === undefined && !props.embedded) {
      instanceHideInstalled.value = true
    }
  }

  if (route.query.ai !== undefined && !isModpackBrowse.value) {
    instanceHideInstalled.value = route.query.ai === 'true'
  }

  if (instance.value && instance.value.path !== route.query.i && route.path.startsWith('/browse')) {
    instance.value = null
    instanceHideInstalled.value = true
  }
}

const instanceFilters = computed(() => {
  const filters = []

  if (instance.value) {
    const platform = instance.value.loader

    const supportedModLoaders = ['innercore', 'coreengine']

    if (platform && projectTypes.value.includes('mod') && supportedModLoaders.includes(platform)) {
      filters.push({
        type: 'mod_loader',
        option: platform,
      })
    }

    if (instanceHideInstalled.value && instanceProjects.value) {
      const installedMods = Object.values(instanceProjects.value)
        .filter((x) => x.metadata)
        .map((x) => x.metadata.project_id)

      installedMods.push(...newlyInstalled.value)

      installedMods
        ?.map((x) => ({
          type: 'project_id',
          option: `project_id:${x}`,
          negative: true,
        }))
        .forEach((x) => filters.push(x))
    }
  } else if (instanceHideInstalled.value && isModpackBrowse.value) {
    const excludedPackIds = new Set<string>(installedPackIds.value)
    for (const id of newlyInstalled.value) {
      excludedPackIds.add(id)
    }
    for (const id of excludedPackIds) {
      filters.push({
        type: 'project_id',
        option: `project_id:${id}`,
        negative: true,
      })
    }
  }

  return filters
})

const launcherVersion = ref<string | null>(null)

const {
  // Selections
  query,
  currentSortType,
  currentFilters,
  toggledGroups,
  currentPage,
  overriddenProvidedFilterTypes,

  // Lists
  filters,
  sortTypes,

  // Computed
  requestParams,
  outdatedFilterState,

  // Functions
  createPageParams,
} = useSearch(projectTypes, tags, instanceFilters, {
  hideGameVersionFilter: true,
  targetVersion: launcherVersion,
})

const offline = ref(!navigator.onLine)
window.addEventListener('offline', () => {
  offline.value = true
})
window.addEventListener('online', () => {
  offline.value = false
})

const breadcrumbs = useBreadcrumbs()
const loading = ref(true)

const projectType = ref(props.forcedProjectType ?? (route.params.projectType as ProjectType) ?? 'mod')
const lastBrowseQuery = ref<LocationQuery>(route.query)
watchEffect(() => {
  if (!props.embedded) {
    breadcrumbs.setContext({
      name: formatMessage(messages.discoverMods),
      link: `/browse/${projectType.value}`,
      query: lastBrowseQuery.value,
    })
  }
})

watch(projectType, () => {
  loading.value = true
})

type SearchResult = {
  project_id: string
}

type SearchResults = {
  total_hits: number
  limit: number
  hits: SearchResult[]
}

const results: Ref<SearchResults | null> = shallowRef(null)
const loadError = ref(false)
const installedPackIds = ref<Set<string>>(new Set())
const isInstanceLocked = computed(() => Boolean(instance.value?.linked_data?.locked))
const isBlockedSearchQuery = computed(() =>
  Boolean(query.value?.trim().toLowerCase().includes('chevron scutes')),
)

let mounted = true
let activeSearchSeq = 0

async function refreshInstalledPacks() {
  try {
    const packs = await listInstances()
    if (!mounted) return
    const ids = new Set<string>()
    for (const pack of packs ?? []) {
      if (pack?.linked_data?.project_id) {
        ids.add(pack.linked_data.project_id)
      }
    }
    const changed =
      ids.size !== installedPackIds.value.size ||
      [...ids].some((id) => !installedPackIds.value.has(id))
    if (changed) {
      installedPackIds.value = ids
    }
  } catch (err) {
    handleError(err)
  }
}

const unlistenProfilesPromise = profile_listener(() => {
  if (!mounted) return
  refreshInstalledPacks()
})

watch(
  () => currentFilters.value.length > 0,
  (active) => {
    themeStore.hasActiveFilters = active
  },
  { immediate: true },
)

onUnmounted(() => {
  mounted = false
  themeStore.hasActiveFilters = false
  Promise.resolve(unlistenProfilesPromise).then((unlisten) => unlisten?.()).catch(() => {})
})

function isBrowseActive() {
  if (!mounted) return false
  if (props.embedded) return route.name === 'Discovery'
  return route.path.startsWith('/browse')
}
const pageCount = computed(() =>
  results.value ? Math.ceil(results.value.total_hits / results.value.limit) : 1,
)

watch(requestParams, () => {
  if (!isBrowseActive()) return
  if (!props.forcedProjectType && !route.params.projectType) return
  refreshSearch()
})

async function refreshSearch() {
  if (!isBrowseActive()) return
  if (isInstanceLocked.value || isBlockedSearchQuery.value) {
    loading.value = false
    return
  }
  const searchSeq = ++activeSearchSeq
  loading.value = true
  loadError.value = false
  let rawResults = null
  try {
    rawResults = await get_search_results(requestParams.value)
  } catch (err) {
    handleError(err)
  }

  if (!mounted || searchSeq !== activeSearchSeq || !isBrowseActive()) return
  if (!rawResults || !rawResults.result) {
    loadError.value = true
    rawResults = {
      result: {
        hits: [],
        total_hits: 0,
        limit: 1,
      },
    }
  }
  if (instance.value) {
    for (const val of rawResults.result.hits) {
      val.installed =
        newlyInstalled.value.includes(val.project_id) ||
        Object.values(instanceProjects.value ?? {}).some(
          (x) => x.metadata && x.metadata.project_id === val.project_id,
        )
    }
  }
  results.value = rawResults.result

  const persistentParams: LocationQuery = {}

  for (const [key, value] of Object.entries(route.query)) {
    if (PERSISTENT_QUERY_PARAMS.includes(key)) {
      persistentParams[key] = value
    }
  }

  if (instance.value && projectType.value !== 'modpack') {
    persistentParams.ai = instanceHideInstalled.value ? 'true' : 'false'
  } else {
    delete persistentParams.ai
  }

  const params = {
    ...persistentParams,
    ...createPageParams(),
  }

  if (!props.embedded) {
    lastBrowseQuery.value = params
  }
  const queryChanged =
    Object.keys(params).length !== Object.keys(route.query).length ||
    Object.entries(params).some(([key, value]) => String(route.query[key] ?? '') !== String(value))
  if (queryChanged && isBrowseActive()) {
    await router.replace({ path: route.path, query: params }).catch(() => {})
  }
  loading.value = false
}

async function setPage(newPageNumber: number) {
  currentPage.value = newPageNumber

  await onSearchChangeToTop()
}

const searchWrapper: Ref<HTMLElement | null> = ref(null)

async function onSearchChangeToTop() {
  await nextTick()

  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function clearSearch() {
  query.value = ''
}

watch(
  () => route.params.projectType,
  async (newType) => {
    // Check if the newType is not the same as the current value
    if (!newType || newType === projectType.value) return

    projectType.value = newType

    currentSortType.value = { ...sortTypes.value[0] }
    query.value = ''
  },
)

const selectableProjectTypes = computed(() => {
  let mods = false,
    modpacks = false

  if (instance.value) {
    mods = true
  } else {
    mods = true
    modpacks = true
  }

  const params: LocationQuery = {}

  if (route.query.i) {
    params.i = route.query.i
  }
  if (route.query.ai) {
    params.ai = route.query.ai
  }

  const links = [
    // { label: 'Modpacks', href: `/browse/modpack`, shown: modpacks },
    { label: formatMessage(messages.modsTab), href: `/browse/mod`, shown: mods },
    // { label: 'Servers', href: `/browse/server`, shown: mods && modpacks },
  ]

  if (params) {
    return links.map((link) => {
      return {
        ...link,
        href: {
          path: link.href,
          query: params,
        },
      }
    })
  }

  return links
})

const options = ref(null)
const handleRightClick = (event, result) => {
  options.value.showMenu(event, result, [
    {
      name: 'open_link',
    },
    {
      name: 'copy_link',
    },
  ])
}
const handleOptionsClick = (args) => {
  switch (args.option) {
    case 'open_link':
      openUrl(`https://inner-core.org/${args.item.project_type}/${args.item.slug}`).catch(
        handleError,
      )
      break
    case 'copy_link':
      navigator.clipboard.writeText(
        `https://inner-core.org/${args.item.project_type}/${args.item.slug}`,
      )
      break
  }
}

Promise.all([
  get_categories().catch(handleError),
  get_loaders().catch(handleError),
  get_game_versions().catch(handleError),
  getGameVersion().catch(() => null),
  updateInstanceContext(),
  refreshInstalledPacks(),
]).then(([cats, lds, gvs, gv]) => {
  if (!mounted) return
  categories.value = (cats as Category[]) ?? []
  loaders.value = (lds as Platform[]) ?? []
  availableGameVersions.value = (gvs as GameVersion[]) ?? []
  if (gv) {
    launcherVersion.value = gv
  }
  refreshSearch()
})
</script>

<template>
  <Teleport v-if="filters && !isInstanceLocked" to="#sidebar-teleport-target">
    <div
      v-if="instance || isModpackBrowse"
      class="border-0 border-b-[1px] p-4 last:border-b-0 border-[--brand-gradient-border] border-solid"
    >
      <Checkbox
        v-model="instanceHideInstalled"
        :label="isModpackBrowse ? formatMessage(messages.hideInstalledModpacks) : formatMessage(messages.hideInstalledContent)"
        class="filter-checkbox"
        @update:model-value="onSearchChangeToTop()"
        @click.prevent.stop
      />
    </div>
    <SearchSidebarFilter
      v-for="filter in filters.filter((f) => f.display !== 'none')"
      :key="`filter-${filter.id}`"
      v-model:selected-filters="currentFilters"
      v-model:toggled-groups="toggledGroups"
      v-model:overridden-provided-filter-types="overriddenProvidedFilterTypes"
      :provided-filters="instanceFilters"
      :filter-type="filter"
      class="border-0 border-b-[1px] [&:first-child>button]:pt-4 last:border-b-0 border-[--brand-gradient-border] border-solid"
      button-class="button-animation flex flex-col gap-1 px-4 py-3 w-full bg-transparent cursor-pointer border-none hover:bg-button-bg"
      content-class="mb-3"
      inner-panel-class="ml-2 mr-3"
      :open-by-default="
        filter.id.startsWith('category') ||
        filter.id === 'environment' ||
        filter.id === 'misc'
      "
    >
      <template #header>
        <h3 class="text-base m-0">{{ filter.formatted_name }}</h3>
      </template>
      <template #locked-game_version>
        {{ formatMessage(messages.gameVersionProvidedByInstance) }}
      </template>
      <template #locked-mod_loader>
        {{ formatMessage(messages.modLoaderProvidedByInstance) }}
      </template>
      <template #sync-button> {{ formatMessage(messages.syncFilterButton) }} </template>
    </SearchSidebarFilter>
  </Teleport>
  <div ref="searchWrapper" class="flex flex-col gap-3" :class="{ 'p-6': !embedded }">
    <template v-if="instance">
      <InstanceIndicator :instance="instance" />
      <h1 v-if="!isInstanceLocked" class="m-0 mb-1 text-xl">{{ formatMessage(messages.installContentTitle) }}</h1>
    </template>
    <MascotMessage
      v-if="isInstanceLocked && instance"
      mood="stern"
      :message="formatMessage(messages.instanceLockedMessage)"
    >
      <Button
        color="primary"
        @click="router.push(`/instance/${encodeURIComponent(getInstanceSlug(instance.path))}`)"
      >
        {{ formatMessage(messages.backToModpack) }}
      </Button>
    </MascotMessage>
    <template v-else>
    <NavTabs v-if="!embedded && selectableProjectTypes.filter((x) => x.shown).length > 1" :links="selectableProjectTypes" />
    <div class="iconified-input">
      <SearchIcon aria-hidden="true" class="text-lg" />
      <input
        v-model="query"
        class="h-12 card-shadow"
        autocomplete="off"
        spellcheck="false"
        type="text"
        :placeholder="projectType === 'modpack' ? formatMessage(messages.searchModpacks) : formatMessage(messages.searchMods)"
      />
      <Button v-if="query" class="r-btn" @click="() => clearSearch()">
        <XIcon />
      </Button>
    </div>
    <div class="flex gap-2">
      <DropdownSelect
        v-slot="{ selected }"
        v-model="currentSortType"
        :name="formatMessage(messages.sortBy)"
        :options="sortTypes as any"
        :display-name="(option: SortType | undefined) => option?.display"
      >
        <SortAscendingIcon class="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
        <span class="font-semibold text-secondary">{{ selected }}</span>
      </DropdownSelect>
      <ButtonStyled v-if="themeStore.isNarrowScreen || themeStore.toggleSidebar">
        <button class="!h-[40px] !px-4" @click="themeStore.sidebarOpen = !themeStore.sidebarOpen">
          <FilterIcon class="w-4 h-4 shrink-0" aria-hidden="true" />
          {{ formatMessage(messages.filters) }}
        </button>
      </ButtonStyled>
      <ViewModeToggle
        :mode="themeStore.searchDisplayMode.browse"
        @click="themeStore.toggleSearchDisplayMode('browse')"
      />
      <Pagination :page="currentPage" :count="pageCount" class="ml-auto" @switch-page="setPage" />
    </div>
    <SearchFilterControl
      v-model:selected-filters="currentFilters"
      :filters="filters.filter((f) => f.display !== 'none')"
      :provided-filters="instanceFilters"
      :overridden-provided-filter-types="overriddenProvidedFilterTypes"
      :provided-message="messages.providedByInstance"
    />
    <div class="search">
      <section v-if="isBlockedSearchQuery" class="py-4">
        <MascotMessage mood="stern" :message="formatMessage(messages.blockedSearch)" />
      </section>
      <section v-else-if="loading" class="flex items-center justify-center py-12">
        <AnimatedLogo />
      </section>
      <section v-else-if="loadError || (offline && (results?.total_hits ?? 0) === 0)" class="py-4">
        <MascotMessage
          mood="exhausted"
          :message="
            offline
              ? formatMessage(messages.offlineMessage)
              : formatMessage(messages.loadFailedMessage)
          "
        >
          <ButtonStyled>
            <button class="!h-10 !px-4" @click="refreshSearch()">
              <UpdatedIcon />
              {{ formatMessage(messages.retry) }}
            </button>
          </ButtonStyled>
        </MascotMessage>

      </section>
      <section
        v-else
        :class="`project-list display-mode--${themeStore.searchDisplayMode.browse} instance-results`"
        role="list"
      >
        <SearchCard
          v-for="result in results?.hits ?? []"
          :key="result?.project_id"
          :project="result"
          :outdated="Boolean(result.outdated) && outdatedFilterState === 'all'"
          :instance="instance"
          :categories="
            categories.filter(
              (cat) =>
                result?.display_categories.includes(cat.name) && cat.project_type === projectType,
            )
          "
          :installed="
            result.installed ||
            newlyInstalled.includes(result.project_id) ||
            (projectType === 'modpack' && installedPackIds.has(result.project_id))
          "
          @install="
            (id) => {
              newlyInstalled.push(id)
            }
          "
          @contextmenu.prevent.stop="(event) => handleRightClick(event, result)"
        />
        <ContextMenu ref="options" @option-clicked="handleOptionsClick">
          <template #open_link> <GlobeIcon /> {{ formatMessage(messages.openInBrowser) }} <ExternalIcon /> </template>
          <template #copy_link> <ClipboardCopyIcon /> {{ formatMessage(messages.copyLink) }} </template>
        </ContextMenu>
      </section>
      <div v-if="!isBlockedSearchQuery && !loading && !loadError && (results?.hits?.length ?? 0) > 0" class="flex justify-end">
        <pagination
          :page="currentPage"
          :count="pageCount"
          class="pagination-after"
          @switch-page="setPage"
        />
      </div>
    </div>
    </template>
  </div>
</template>
