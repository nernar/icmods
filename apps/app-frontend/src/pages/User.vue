<template>
  <div class="flex flex-col gap-4 p-6">
    <div v-if="loading" class="flex items-center justify-center py-12">
      <AnimatedLogo />
    </div>
    <MascotMessage
      v-else-if="loadError || !user"
      :mood="loadError ? 'exhausted' : 'clueless'"
      :message="formatMessage(loadError ? messages.loadFailed : messages.notFound)"
    >
      <ButtonStyled v-if="loadError">
        <button class="!h-10 !px-4" @click="loadUser()">
          <UpdatedIcon />
          {{ formatMessage(messages.retry) }}
        </button>
      </ButtonStyled>
    </MascotMessage>
    <template v-else>
      <ContentPageHeader>
        <template #icon>
          <Avatar :src="user.avatar_url" :alt="user.username" size="96px" circle />
        </template>
        <template #title>
          {{ user.username }}
        </template>
        <template v-if="user.role === 'moderator' || user.role === 'admin'" #title-suffix>
          <Badge :type="user.role" />
        </template>
        <template #summary>
          {{
            user.bio
              ? user.bio
              : projects.length === 0
                ? formatMessage(messages.defaultUserBio)
                : formatMessage(messages.defaultCreatorBio)
          }}
        </template>
        <template #stats>
          <div class="flex items-center gap-2 border-0 border-r border-solid border-divider pr-4 font-semibold">
            <BoxIcon class="h-5 w-5 text-secondary" aria-hidden="true" />
            <span>{{ formatNumber(projects.length) }} {{ formatMessage(messages.projectsWord) }}</span>
          </div>
          <div class="flex items-center gap-2 border-0 border-r border-solid border-divider pr-4 font-semibold">
            <DownloadIcon class="h-5 w-5 text-secondary" aria-hidden="true" />
            <span>{{ formatNumber(totalDownloads) }} {{ formatMessage(messages.downloadsWord) }}</span>
          </div>
          <div
            v-if="user.created"
            v-tooltip="formatDateTooltip(user.created)"
            class="flex items-center gap-2 font-semibold"
          >
            <CalendarIcon class="h-5 w-5 text-secondary" aria-hidden="true" />
            <span>{{ formatMessage(messages.joinedWord) }} {{ formatShortDate(user.created) }}</span>
          </div>
        </template>
        <template #actions>
          <ButtonStyled circular type="transparent">
            <button
              v-tooltip="formatMessage(messages.openInBrowser)"
              :aria-label="formatMessage(messages.openInBrowser)"
              @click="openInBrowser()"
            >
              <ExternalIcon aria-hidden="true" />
            </button>
          </ButtonStyled>
        </template>
      </ContentPageHeader>

      <div
        v-if="collections.length > 0"
        class="card-shadow flex w-fit items-center gap-1 rounded-2xl bg-bg-raised p-1 text-sm font-bold"
      >
        <button
          class="cursor-pointer rounded-xl border-0 px-4 py-2 transition-colors"
          :class="
            activeTab === 'projects'
              ? 'bg-button-bgSelected text-button-textSelected'
              : 'bg-transparent text-primary hover:bg-button-bg'
          "
          @click="activeTab = 'projects'"
        >
          {{ formatMessage(messages.projectsTab) }} ({{ projects.length }})
        </button>
        <button
          class="cursor-pointer rounded-xl border-0 px-4 py-2 transition-colors"
          :class="
            activeTab === 'collections'
              ? 'bg-button-bgSelected text-button-textSelected'
              : 'bg-transparent text-primary hover:bg-button-bg'
          "
          @click="activeTab = 'collections'"
        >
          {{ formatMessage(messages.collectionsTab) }} ({{ collections.length }})
        </button>
      </div>

      <template v-if="activeTab === 'projects'">
        <div v-if="sortedProjects.length > 0" class="flex flex-col gap-3">
          <SearchCard
            v-for="project in sortedProjects"
            :key="project.id"
            :project="project"
            :categories="getProjectCategories(project)"
          />
        </div>
        <MascotMessage v-else mood="clueless" :message="formatMessage(messages.noProjects)" />
      </template>

      <template v-else>
        <div v-if="collections.length > 0" class="grid grid-cols-1 gap-3 md:grid-cols-2">
          <router-link
            v-for="collection in collections"
            :key="collection.id"
            :to="`/collection/${collection.id}`"
            class="card-shadow flex flex-col gap-3 rounded-xl bg-bg-raised p-4 text-primary no-underline transition-all hover:brightness-90"
          >
            <div class="flex items-center gap-3">
              <Avatar :src="collection.icon_url" :alt="collection.name" size="48px" />
              <div class="min-w-0 flex-1">
                <h2 class="m-0 truncate text-lg font-extrabold text-contrast">
                  {{ collection.name }}
                </h2>
                <div class="flex items-center gap-1 text-sm font-medium text-secondary">
                  <LibraryIcon class="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{{ formatMessage(messages.collectionLabel) }}</span>
                </div>
              </div>
            </div>
            <p v-if="collection.description" class="m-0 line-clamp-2 text-sm text-secondary">
              {{ collection.description }}
            </p>
            <div class="mt-auto flex items-center gap-2 text-sm font-semibold text-secondary">
              <BoxIcon class="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{{ collection.projects?.length || 0 }} {{ formatMessage(messages.projectsWord) }}</span>
            </div>
          </router-link>
        </div>
        <MascotMessage v-else mood="clueless" :message="formatMessage(messages.noCollections)" />
      </template>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { defineMessages, useVIntl } from '@vintl/vintl'
import {
  BoxIcon,
  CalendarIcon,
  DownloadIcon,
  ExternalIcon,
  LibraryIcon,
  UpdatedIcon,
} from '@icmods/assets'
import {
  AnimatedLogo,
  Avatar,
  Badge,
  ButtonStyled,
  ContentPageHeader,
  commonMessages,
} from '@icmods/ui'
import { formatNumber } from '@icmods/utils'
import MascotMessage from '@/components/ui/MascotMessage.vue'
import SearchCard from '@/components/ui/SearchCard.vue'
import { get_user, get_user_collections, get_user_projects } from '@/helpers/cache.js'
import { get_categories } from '@/helpers/tags'
import { openUrl } from '@/helpers/intents'
import { useBreadcrumbs } from '@/store/breadcrumbs'
import { handleError } from '@/store/notifications.js'

const vintl = useVIntl()
const { formatMessage } = vintl
const route = useRoute()
const breadcrumbs = useBreadcrumbs()

const messages = defineMessages({
  defaultUserBio: {
    id: 'profile.bio.default-user',
    defaultMessage: 'An Inner Core Mods user',
  },
  defaultCreatorBio: {
    id: 'profile.bio.default-creator',
    defaultMessage: 'An Inner Core Mods creator',
  },
  projectsWord: {
    id: 'profile.stats.projects-word',
    defaultMessage: 'projects',
  },
  downloadsWord: {
    id: 'profile.stats.downloads-word',
    defaultMessage: 'downloads',
  },
  joinedWord: {
    id: 'profile.stats.joined-word',
    defaultMessage: 'Joined',
  },
  projectsTab: {
    id: 'profile.tab.projects',
    defaultMessage: 'Projects',
  },
  collectionsTab: {
    id: 'profile.tab.collections',
    defaultMessage: 'Collections',
  },
  collectionLabel: {
    id: 'profile.label.collection',
    defaultMessage: 'Collection',
  },
  noProjects: {
    id: 'profile.label.no-projects',
    defaultMessage: 'This user has no projects yet.',
  },
  noCollections: {
    id: 'profile.label.no-collections',
    defaultMessage: 'This user has no collections yet.',
  },
  notFound: {
    id: 'profile.error.not-found',
    defaultMessage: 'User not found.',
  },
  loadFailed: {
    id: 'profile.load-failed',
    defaultMessage: 'Failed to load user profile.',
  },
  openInBrowser: {
    id: 'common.open-in-browser',
    defaultMessage: 'Open in browser',
  },
  retry: {
    id: 'common.retry',
    defaultMessage: 'Retry',
  },
})

const user = shallowRef(null)
const projects = shallowRef([])
const collections = shallowRef([])
const categories = shallowRef([])
const activeTab = ref('projects')
const loading = ref(true)
const loadError = ref(false)
let requestId = 0

const sortedProjects = computed(() =>
  projects.value.slice().sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0)),
)

const totalDownloads = computed(() =>
  projects.value.reduce((sum, project) => sum + (project.downloads ?? 0), 0),
)

function getProjectCategories(project) {
  const names = Array.isArray(project.categories) ? project.categories : []
  const projectType = project.project_type ?? 'mod'
  return categories.value.filter(
    (cat) => names.includes(cat.name) && (!cat.project_type || cat.project_type === projectType),
  )
}

function formatDateTooltip(value) {
  const date = new Date(value)
  return formatMessage(commonMessages.dateAtTimeTooltip, { date, time: date })
}

function formatShortDate(value) {
  return new Intl.DateTimeFormat(vintl.locale || 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value))
}

function openInBrowser() {
  if (!user.value?.username) return
  openUrl(`https://inner-core.org/user/${user.value.username}`).catch(handleError)
}

async function loadUser() {
  const id = route.params.id
  if (!id || typeof id !== 'string') {
    user.value = null
    projects.value = []
    collections.value = []
    loading.value = false
    loadError.value = false
    return
  }

  const currentRequest = ++requestId
  loading.value = true
  loadError.value = false
  activeTab.value = 'projects'

  try {
    const [userData, cats] = await Promise.all([
      get_user(id, 'must_revalidate'),
      get_categories().catch(() => []),
    ])
    if (currentRequest !== requestId) return

    categories.value = Array.isArray(cats) ? cats : []
    if (!userData?.id) {
      user.value = null
      projects.value = []
      collections.value = []
      return
    }

    user.value = userData
    breadcrumbs.setName('User', userData.username)

    const [userProjects, userCollections] = await Promise.all([
      get_user_projects(userData.id, 'must_revalidate').catch(() => []),
      get_user_collections(userData.id, 'must_revalidate').catch(() => []),
    ])
    if (currentRequest !== requestId) return

    projects.value = Array.isArray(userProjects) ? userProjects : []
    collections.value = Array.isArray(userCollections) ? userCollections : []
  } catch {
    if (currentRequest !== requestId) return
    user.value = null
    projects.value = []
    collections.value = []
    loadError.value = true
  } finally {
    if (currentRequest === requestId) {
      loading.value = false
    }
  }
}

watch(
  () => route.params.id,
  () => {
    if (route.path.startsWith('/user/')) {
      loadUser()
    }
  },
  { immediate: true },
)
</script>
