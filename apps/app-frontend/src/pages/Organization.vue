<template>
  <div class="flex flex-col gap-4 p-6">
    <div v-if="loading" class="flex items-center justify-center py-12">
      <AnimatedLogo />
    </div>
    <MascotMessage
      v-else-if="loadError || !organization"
      :mood="loadError ? 'exhausted' : 'clueless'"
      :message="formatMessage(loadError ? messages.loadFailed : messages.notFound)"
    >
      <ButtonStyled v-if="loadError">
        <button class="!h-10 !px-4" @click="loadOrganization()">
          <UpdatedIcon />
          {{ formatMessage(messages.retry) }}
        </button>
      </ButtonStyled>
    </MascotMessage>
    <template v-else>
      <ContentPageHeader>
        <template #icon>
          <Avatar :src="organization.icon_url" :alt="organization.name" size="96px" />
        </template>
        <template #title>
          {{ organization.name }}
        </template>
        <template #title-suffix>
          <div class="ml-1 flex items-center gap-1.5 text-sm font-semibold text-secondary">
            <OrganizationIcon class="h-4 w-4" aria-hidden="true" />
            <span>{{ formatMessage(messages.organizationLabel) }}</span>
          </div>
        </template>
        <template #summary>
          {{ organization.description }}
        </template>
        <template #stats>
          <div class="flex items-center gap-2 border-0 border-r border-solid border-divider pr-4 font-semibold">
            <UsersIcon class="h-5 w-5 text-secondary" aria-hidden="true" />
            <span>{{ formatNumber(acceptedMembers.length) }} {{ formatMessage(messages.membersWord, { count: acceptedMembers.length }) }}</span>
          </div>
          <div class="flex items-center gap-2 border-0 border-r border-solid border-divider pr-4 font-semibold">
            <BoxIcon class="h-5 w-5 text-secondary" aria-hidden="true" />
            <span>{{ formatNumber(projects.length) }} {{ formatMessage(messages.projectsWord, { count: projects.length }) }}</span>
          </div>
          <div class="flex items-center gap-2 font-semibold">
            <DownloadIcon class="h-5 w-5 text-secondary" aria-hidden="true" />
            <span>{{ formatNumber(totalDownloads) }} {{ formatMessage(messages.downloadsWord, { count: totalDownloads }) }}</span>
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
          <NavTabs
            v-if="navLinks.length > 1 || projects.length > 0"
            query="type"
            :links="navLinks"
            :full-width="projects.length > 0"
          >
            <template v-if="projects.length > 0" #actions>
              <ViewModeToggle
                :mode="themeStore.searchDisplayMode.profile"
                size="nav"
                @click="themeStore.toggleSearchDisplayMode('profile')"
              />
            </template>
          </NavTabs>
          <div
            v-if="filteredProjects.length > 0"
            :class="`project-list display-mode--${themeStore.searchDisplayMode.profile}`"
          >
            <SearchCard
              v-for="project in filteredProjects"
              :key="project.id"
              :project="project"
              :categories="getProjectCategories(project)"
            />
          </div>
          <MascotMessage v-else mood="clueless" :message="formatMessage(messages.noProjects)" />
        </div>

        <Card v-if="acceptedMembers.length > 0" class="flex flex-col gap-3">
          <h2 class="m-0 text-lg font-extrabold text-contrast">
            {{ formatMessage(messages.membersTitle) }}
          </h2>
          <div class="flex flex-col gap-2.5">
            <UserChip
              v-for="member in acceptedMembers"
              :key="member.user.id"
              :to="`/user/${encodeURIComponent(member.user.username)}`"
              :src="member.user.avatar_url"
              :alt="member.user.username"
              :name="member.user.username"
              :is-owner="Boolean(member.is_owner)"
              :owner-tooltip="formatMessage(messages.ownerTooltip)"
              :subtitle="
                member.role
                  ? formatRoleLabel(member.role, formatMessage)
                  : formatMessage(messages.memberDefaultRole)
              "
            />
          </div>
        </Card>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, markRaw, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { defineMessages, useVIntl } from '@vintl/vintl'
import {
  BoxIcon,
  DownloadIcon,
  ExternalIcon,
  OrganizationIcon,
  PackageOpenIcon,
  ServerIcon,
  UpdatedIcon,
  UsersIcon,
} from '@icmods/assets'
import {
  AnimatedLogo,
  Avatar,
  ButtonStyled,
  Card,
  ContentPageHeader,
  MascotMessage,
  UserChip,
  ViewModeToggle,
  commonMessages,
  formatRoleLabel,
} from '@icmods/ui'
import { formatNumber } from '@icmods/utils'

import NavTabs from '@/components/ui/NavTabs.vue'
import SearchCard from '@/components/ui/SearchCard.vue'
import {
  get_organization,
  get_organization_members,
  get_organization_projects,
} from '@/helpers/cache.js'
import { get_categories } from '@/helpers/tags'
import { openUrl } from '@/helpers/intents'
import { useBreadcrumbs } from '@/store/breadcrumbs'
import { handleError } from '@/store/notifications.js'
import { useTheming } from '@/store/state'

const { formatMessage } = useVIntl()
const route = useRoute()
const breadcrumbs = useBreadcrumbs()
const themeStore = useTheming()

const messages = defineMessages({
  organizationLabel: {
    id: 'organization.label',
    defaultMessage: 'Organization',
  },
  membersTitle: {
    id: 'organization.members',
    defaultMessage: 'Members',
  },
  membersWord: {
    id: 'organization.stats.members-word',
    defaultMessage: '{count, plural, one {member} other {members}}',
  },
  projectsWord: {
    id: 'organization.stats.projects-word',
    defaultMessage: '{count, plural, one {project} other {projects}}',
  },
  downloadsWord: {
    id: 'organization.stats.downloads-word',
    defaultMessage: '{count, plural, one {download} other {downloads}}',
  },
  memberDefaultRole: {
    id: 'organization.member.default-role',
    defaultMessage: 'Member',
  },
  ownerTooltip: {
    id: 'organization.member.owner-tooltip',
    defaultMessage: 'Organization owner',
  },
  noProjects: {
    id: 'organization.empty.no-projects',
    defaultMessage: 'This organization has no projects yet.',
  },
  notFound: {
    id: 'organization.error.not-found',
    defaultMessage: 'Organization not found.',
  },
  loadFailed: {
    id: 'organization.load-failed',
    defaultMessage: 'Failed to load organization.',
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

const organization = shallowRef(null)
const projects = shallowRef([])
const members = shallowRef([])
const categories = shallowRef([])
const loading = ref(true)
const loadError = ref(false)
let requestId = 0

function normalizeOrgProject(project) {
  return {
    ...project,
    project_id: project.id,
    title: project.title ?? project.name ?? '',
    description: project.description ?? project.summary ?? '',
    project_type: project.project_type ?? project.project_types?.[0] ?? 'mod',
    follows: project.follows ?? project.followers ?? 0,
  }
}

const acceptedMembers = computed(() => {
  const list = members.value.filter((member) => member?.user && (member.accepted === undefined || member.accepted))
  return list.slice().sort((a, b) => {
    if (a.is_owner !== b.is_owner) return a.is_owner ? -1 : 1
    const roleCompare = (a.role ?? '').localeCompare(b.role ?? '')
    if (roleCompare !== 0) return roleCompare
    return a.user.username.localeCompare(b.user.username)
  })
})

const projectTypeMessages = defineMessages({
  mod: { id: 'project-type.mod.plural', defaultMessage: 'Mods' },
  modpack: { id: 'project-type.modpack.plural', defaultMessage: 'Modpacks' },
  server: { id: 'project-type.server.plural', defaultMessage: 'Servers' },
})

const PROJECT_TYPE_ICONS = {
  mod: markRaw(BoxIcon),
  modpack: markRaw(PackageOpenIcon),
  server: markRaw(ServerIcon),
}

const projectTypes = computed(() => {
  const types = new Set()
  for (const project of projects.value) {
    if (project.project_type) types.add(project.project_type)
  }
  return Array.from(types).sort()
})

const navLinks = computed(() => [
  {
    label: formatMessage(commonMessages.allProjectType),
    href: '',
  },
  ...projectTypes.value.map((type) => ({
    label: projectTypeMessages[type] ? formatMessage(projectTypeMessages[type]) : type,
    href: type,
    icon: PROJECT_TYPE_ICONS[type],
  })),
])

const filteredProjects = computed(() => {
  const activeType = typeof route.query.type === 'string' ? route.query.type : ''
  const matched = activeType
    ? projects.value.filter((project) => project.project_type === activeType)
    : projects.value
  return matched.slice().sort((a, b) => (b.downloads ?? 0) - (a.downloads ?? 0))
})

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

function openInBrowser() {
  if (!organization.value?.slug) return
  openUrl(`https://inner-core.org/organization/${organization.value.slug}`).catch(handleError)
}

async function loadOrganization() {
  const id = route.params.id
  if (!id || typeof id !== 'string') {
    organization.value = null
    projects.value = []
    members.value = []
    loading.value = false
    loadError.value = false
    return
  }

  const currentRequest = ++requestId
  loading.value = true
  loadError.value = false

  try {
    const [orgData, cats] = await Promise.all([
      get_organization(id, 'must_revalidate'),
      get_categories().catch(() => []),
    ])
    if (currentRequest !== requestId) return

    categories.value = Array.isArray(cats) ? cats : []
    if (!orgData?.id) {
      organization.value = null
      projects.value = []
      members.value = []
      return
    }

    organization.value = orgData
    breadcrumbs.setName('Organization', orgData.name)

    const [orgProjects, orgMembers] = await Promise.all([
      get_organization_projects(orgData.id, 'must_revalidate').catch(() => []),
      get_organization_members(orgData.id, 'must_revalidate').catch(() => []),
    ])
    if (currentRequest !== requestId) return

    projects.value = Array.isArray(orgProjects) ? orgProjects.map(normalizeOrgProject) : []
    members.value = Array.isArray(orgMembers) ? orgMembers : []
  } catch {
    if (currentRequest !== requestId) return
    organization.value = null
    projects.value = []
    members.value = []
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
    if (route.path.startsWith('/organization/')) {
      loadOrganization()
    }
  },
  { immediate: true },
)
</script>
