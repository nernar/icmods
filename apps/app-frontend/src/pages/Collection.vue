<template>
  <div class="flex flex-col gap-4 p-6">
    <div v-if="loading" class="flex items-center justify-center py-12">
      <AnimatedLogo />
    </div>
    <MascotMessage
      v-else-if="loadError || !collection"
      :mood="loadError ? 'exhausted' : 'clueless'"
      :message="formatMessage(loadError ? messages.loadFailed : messages.notFound)"
    >
      <ButtonStyled v-if="loadError">
        <button class="!h-10 !px-4" @click="loadCollection()">
          <UpdatedIcon />
          {{ formatMessage(messages.retry) }}
        </button>
      </ButtonStyled>
    </MascotMessage>
    <template v-else>
      <ContentPageHeader>
        <template #icon>
          <Avatar :src="collection.icon_url" :alt="collection.name" size="96px" />
        </template>
        <template #title>
          {{ collection.name }}
        </template>
        <template #title-suffix>
          <div class="ml-1 flex items-center gap-1.5 text-sm font-semibold text-secondary">
            <LibraryIcon class="h-4 w-4" aria-hidden="true" />
            <span>{{ formatMessage(messages.collectionLabel) }}</span>
          </div>
        </template>
        <template #summary>
          {{ collection.description }}
        </template>
        <template #stats>
          <div class="flex items-center gap-2 border-0 border-r border-solid border-divider pr-4 font-semibold">
            <BoxIcon class="h-5 w-5 text-secondary" aria-hidden="true" />
            <span>{{ formatNumber(projects.length) }} {{ formatMessage(messages.projectsWord) }}</span>
          </div>
          <div
            v-if="collection.created"
            v-tooltip="formatDateTooltip(collection.created)"
            class="flex items-center gap-2 border-0 border-r border-solid border-divider pr-4 font-semibold"
          >
            <CalendarIcon class="h-5 w-5 text-secondary" aria-hidden="true" />
            <span>{{ formatMessage(messages.createdAt, { date: formatShortDate(collection.created) }) }}</span>
          </div>
          <div
            v-if="collection.updated"
            v-tooltip="formatDateTooltip(collection.updated)"
            class="flex items-center gap-2 font-semibold"
          >
            <UpdatedIcon class="h-5 w-5 text-secondary" aria-hidden="true" />
            <span>{{ formatMessage(messages.updatedAt, { date: formatShortDate(collection.updated) }) }}</span>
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

      <div class="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1fr_18rem]">
        <div class="flex min-w-0 flex-col gap-3">
          <template v-if="sortedProjects.length > 0">
            <SearchCard
              v-for="project in sortedProjects"
              :key="project.id"
              :project="project"
              :categories="getProjectCategories(project)"
            />
          </template>
          <MascotMessage v-else mood="clueless" :message="formatMessage(messages.noProjects)" />
        </div>

        <Card v-if="creator" class="flex flex-col gap-3">
          <h2 class="m-0 text-lg font-extrabold text-contrast">
            {{ formatMessage(messages.curatedBy) }}
          </h2>
          <router-link
            :to="`/user/${creator.username}`"
            class="group flex w-fit items-center gap-2 font-semibold leading-[1.2] text-primary no-underline"
          >
            <Avatar :src="creator.avatar_url" :alt="creator.username" size="32px" circle />
            <div class="flex flex-col">
              <span class="group-hover:underline">{{ creator.username }}</span>
              <span class="text-sm font-medium text-secondary">
                {{ formatMessage(messages.owner) }}
              </span>
            </div>
          </router-link>
        </Card>
      </div>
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
  ExternalIcon,
  LibraryIcon,
  UpdatedIcon,
} from '@icmods/assets'
import {
  AnimatedLogo,
  Avatar,
  ButtonStyled,
  Card,
  ContentPageHeader,
  commonMessages,
} from '@icmods/ui'
import { formatNumber } from '@icmods/utils'
import MascotMessage from '@/components/ui/MascotMessage.vue'
import SearchCard from '@/components/ui/SearchCard.vue'
import { get_collection, get_project_many, get_user } from '@/helpers/cache.js'
import { get_categories } from '@/helpers/tags'
import { openUrl } from '@/helpers/intents'
import { useBreadcrumbs } from '@/store/breadcrumbs'
import { handleError } from '@/store/notifications.js'

const vintl = useVIntl()
const { formatMessage } = vintl
const route = useRoute()
const breadcrumbs = useBreadcrumbs()

const messages = defineMessages({
  collectionLabel: {
    id: 'collection.label.collection',
    defaultMessage: 'Collection',
  },
  curatedBy: {
    id: 'collection.label.curated-by',
    defaultMessage: 'Curated by',
  },
  owner: {
    id: 'collection.label.owner',
    defaultMessage: 'Owner',
  },
  projectsWord: {
    id: 'collection.label.projects-word',
    defaultMessage: 'projects',
  },
  createdAt: {
    id: 'collection.label.created-at',
    defaultMessage: 'Created {date}',
  },
  updatedAt: {
    id: 'collection.label.updated-at',
    defaultMessage: 'Updated {date}',
  },
  noProjects: {
    id: 'collection.label.no-projects',
    defaultMessage: 'This collection has no projects yet.',
  },
  notFound: {
    id: 'collection.error.not-found',
    defaultMessage: 'Collection not found.',
  },
  loadFailed: {
    id: 'collection.load-failed',
    defaultMessage: 'Failed to load collection.',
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

const collection = shallowRef(null)
const creator = shallowRef(null)
const projects = shallowRef([])
const categories = shallowRef([])
const loading = ref(true)
const loadError = ref(false)
let requestId = 0

const sortedProjects = computed(() =>
  projects.value.slice().sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0)),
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
  if (!collection.value?.id) return
  openUrl(`https://inner-core.org/collection/${collection.value.id}`).catch(handleError)
}

async function loadCollection() {
  const id = route.params.id
  if (!id || typeof id !== 'string') {
    collection.value = null
    creator.value = null
    projects.value = []
    loading.value = false
    loadError.value = false
    return
  }

  const currentRequest = ++requestId
  loading.value = true
  loadError.value = false

  try {
    const [colData, cats] = await Promise.all([
      get_collection(id, 'must_revalidate'),
      get_categories().catch(() => []),
    ])
    if (currentRequest !== requestId) return

    categories.value = Array.isArray(cats) ? cats : []
    if (!colData?.id) {
      collection.value = null
      creator.value = null
      projects.value = []
      return
    }

    collection.value = colData
    breadcrumbs.setName('Collection', colData.name)

    const [creatorData, colProjects] = await Promise.all([
      colData.user ? get_user(colData.user).catch(() => null) : Promise.resolve(null),
      Array.isArray(colData.projects) && colData.projects.length > 0
        ? get_project_many(colData.projects, 'must_revalidate').catch(() => [])
        : Promise.resolve([]),
    ])
    if (currentRequest !== requestId) return

    creator.value = creatorData
    projects.value = Array.isArray(colProjects) ? colProjects : []
  } catch {
    if (currentRequest !== requestId) return
    collection.value = null
    creator.value = null
    projects.value = []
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
    if (route.path.startsWith('/collection/')) {
      loadCollection()
    }
  },
  { immediate: true },
)
</script>
