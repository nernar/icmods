<template>
  <div v-if="loadingInstance && !instance" class="flex items-center justify-center py-12">
    <AnimatedLogo />
  </div>
  <template v-else-if="instance">
    <div v-if="!isProjectRoute" class="p-6 pr-2 pb-0">
    <ExportModal ref="exportModal" :instance="instance" />
    <InstanceSettingsModal ref="settingsModal" :instance="instance" :offline="offline" />
    <ContentPageHeader>
      <template #icon>
        <Avatar :src="icon" :alt="instance.name" size="96px" :tint-by="instance.path" />
      </template>
      <template #title>
        {{ instance.name }}
      </template>
      <template v-if="instance.author" #title-suffix>
        <span class="text-secondary">by {{ instance.author }}</span>
      </template>
      <template #summary v-if="instanceDescription">
        {{ instanceDescription }}
      </template>
      <!-- <template #stats>
        <div class="flex items-center gap-2 font-semibold">
          <TimerIcon class="h-6 w-6 text-secondary" />
          <template v-if="timePlayed > 0">
            {{ timePlayedHumanized }}
          </template>
          <template v-else> Never played </template>
        </div>
      </template> -->
      <template #actions>
        <div class="flex gap-2">
          <ButtonStyled
            v-if="instance.install_stage?.includes('installing')"
            color="brand"
            size="large"
          >
            <button disabled>Installing...</button>
          </ButtonStyled>
          <ButtonStyled
            v-else-if="instance.install_stage !== 'installed'"
            color="brand"
            size="large"
          >
            <button @click="repairInstance()">
              <DownloadIcon />
              Repair
            </button>
          </ButtonStyled>
          <ButtonStyled v-else-if="playing === true" color="red" size="large">
            <button @click="stopInstance('InstancePage')">
              <StopCircleIcon />
              Stop
            </button>
          </ButtonStyled>
          <ButtonStyled
            v-else-if="playing === false && loading === false"
            color="brand"
            size="large"
          >
            <button @click="startInstance('InstancePage')">
              <PlayIcon />
              Play
            </button>
          </ButtonStyled>
          <ButtonStyled
            v-else-if="loading === true && playing === false"
            color="brand"
            size="large"
          >
            <button disabled>Loading...</button>
          </ButtonStyled>
          <ButtonStyled size="large" circular>
            <button v-tooltip="'Modpack settings'" @click="settingsModal.show()">
              <SettingsIcon />
            </button>
          </ButtonStyled>
          <ButtonStyled size="large" type="transparent" circular>
            <OverflowMenu
              :options="[
                {
                  id: 'open-folder',
                  action: () => showProfileInFolder(instance.path),
                },
                {
                  id: 'export-mrpack',
                  action: () => $refs.exportModal.show(),
                },
                {
                  id: 'copy-path',
                  action: async () => {
                    const fullPath = await get_full_path(instance.path)
                    await navigator.clipboard.writeText(fullPath)
                  },
                },
              ]"
            >
              <MoreVerticalIcon />
              <template #share-instance> <UserPlusIcon /> Share modpack </template>
              <template #host-a-server> <ServerIcon /> Create a server </template>
              <template #open-folder> <FolderOpenIcon /> Open folder </template>
              <template #export-mrpack> <PackageIcon /> Export modpack </template>
              <template #copy-path> <ClipboardCopyIcon /> Copy path </template>
            </OverflowMenu>
          </ButtonStyled>
        </div>
      </template>
    </ContentPageHeader>
  </div>
  <div v-if="!isProjectRoute && tabs.filter((x) => x.shown !== false).length > 1" class="px-6 pt-4">
    <NavTabs :links="tabs" />
  </div>
  <div class="p-6 pt-4">
    <RouterView v-slot="{ Component }" :key="instance.path">
      <template v-if="Component">
        <Suspense
          :key="instance.path"
          @pending="loadingBar.startLoading()"
          @resolve="loadingBar.stopLoading()"
        >
          <component
            :is="Component"
            :instance="instance"
            :projects="projects"
            :loading-projects="loadingProjects"
            :set-projects="(newProjects) => (projects = newProjects)"
            :refresh-projects="initProjects"
            :options="options"
            :offline="offline"
            :playing="playing"
            :versions="icmodsVersions"
            :installed="instance.install_stage !== 'installed'"
          ></component>
          <template #fallback>
            <LoadingIndicator />
          </template>
        </Suspense>
      </template>
    </RouterView>
  </div>
  <ContextMenu ref="options" @option-clicked="handleOptionsClick">
    <template #play> <PlayIcon /> Play </template>
    <template #stop> <StopCircleIcon /> Stop </template>
    <template #add_content> <PlusIcon /> Add content </template>
    <template #edit> <EditIcon /> Edit </template>
    <template #copy_path> <ClipboardCopyIcon /> Copy path </template>
    <template #open_folder> <ClipboardCopyIcon /> Open folder </template>
    <template #copy_link> <ClipboardCopyIcon /> Copy link </template>
    <template #open_link> <ClipboardCopyIcon /> Open in browser <ExternalIcon /> </template>
    <template #copy_names><EditIcon />Copy names</template>
    <template #copy_slugs><HashIcon />Copy slugs</template>
    <template #copy_links><GlobeIcon />Copy links</template>
    <template #toggle><EditIcon />Toggle selected</template>
    <template #disable><XIcon />Disable selected</template>
    <template #enable><CheckCircleIcon />Enable selected</template>
    <template #hide_show><EyeIcon />Show/Hide unselected</template>
    <template #update_all
      ><UpdatedIcon />Update {{ selected.length > 0 ? 'selected' : 'all' }}</template
    >
    <template #filter_update><UpdatedIcon />Select Updatable</template>
  </ContextMenu>
  </template>
  <MascotMessage v-else mood="clueless" message="Modpack not found.">
    <Button color="primary" @click="router.push('/library')">Back to Modpacks</Button>
  </MascotMessage>
</template>
<script setup>
import { AnimatedLogo, Avatar, Button, ButtonStyled, ContentPageHeader, LoadingIndicator, OverflowMenu } from '@icmods/ui'
import MascotMessage from '@/components/ui/MascotMessage.vue'
import {
  CheckCircleIcon,
  ClipboardCopyIcon,
  DownloadIcon,
  EditIcon,
  ExternalIcon,
  EyeIcon,
  FolderOpenIcon,
  GlobeIcon,
  HashIcon,
  MoreVerticalIcon,
  PackageIcon,
  PlayIcon,
  PlusIcon,
  ServerIcon,
  SettingsIcon,
  StopCircleIcon,
  TimerIcon,
  UpdatedIcon,
  UserPlusIcon,
  XIcon,
} from '@icmods/assets'
import { finish_install, get, get_full_path, kill, run, get_projects } from '@/helpers/profile'
import { get_by_profile_path } from '@/helpers/process'
import { process_listener, profile_listener } from '@/helpers/events'
import { useRoute, useRouter } from 'vue-router'
import { computed, onUnmounted, ref, watch } from 'vue'
import { handleError, useBreadcrumbs, useLoading } from '@/store/state'
import { getInstanceSlug, pathToUrl } from '@/helpers/utils.js'
import { showProfileInFolder } from '@/helpers/intents'
import ContextMenu from '@/components/ui/ContextMenu.vue'
import NavTabs from '@/components/ui/NavTabs.vue'
import { trackEvent } from '@/helpers/analytics'
import { handleSevereError } from '@/store/error.js'
import {
  get_project,
  get_version_many,
  get_team_many,
  get_organization_many,
  get_project_many,
} from '@/helpers/cache.js'
import dayjs from 'dayjs'
import duration from 'dayjs/plugin/duration'
import relativeTime from 'dayjs/plugin/relativeTime'
import ExportModal from '@/components/ui/ExportModal.vue'
import InstanceSettingsModal from '@/components/ui/modal/InstanceSettingsModal.vue'

const props = defineProps(['id'])

dayjs.extend(duration)
dayjs.extend(relativeTime)

const route = useRoute()
const router = useRouter()

const isProjectRoute = computed(() => route.matched.some((r) => r.name === 'InstanceProject'))

const breadcrumbs = useBreadcrumbs()

const offline = ref(!navigator.onLine)
window.addEventListener('offline', () => {
  offline.value = true
})
window.addEventListener('online', () => {
  offline.value = false
})

const instance = ref()
const icmodsVersions = ref([])
const playing = ref(false)
const loading = ref(false)
const loadingInstance = ref(true)

let mounted = true
let fetchSeq = 0
let activeInitProjectsPromise = null

const projects = ref([])
const loadingProjects = ref(true)

const cleanDescription = (value) => {
  const trimmed = typeof value === 'string' ? value.trim() : ''
  return trimmed && trimmed !== '<description>' ? trimmed : null
}

const instanceDescription = computed(() => cleanDescription(instance.value?.description))

const initProjects = (cacheBehaviour) => {
  if (!instance.value) {
    loadingProjects.value = false
    return Promise.resolve()
  }
  if (activeInitProjectsPromise && cacheBehaviour !== 'bypass') {
    return activeInitProjectsPromise
  }

  loadingProjects.value = true

  const targetPath = instance.value.path
  const runInit = async () => {
    const newProjects = []
    const profileProjects = (await get_projects(targetPath, cacheBehaviour).catch(handleError)) ?? {}
    if (!mounted || instance.value?.path !== targetPath) return

    const fetchProjects = []
    const fetchVersions = []
    for (const value of Object.values(profileProjects)) {
      if (value?.metadata) {
        if (value.metadata.project_id) fetchProjects.push(value.metadata.project_id)
        if (value.metadata.version_id) fetchVersions.push(value.metadata.version_id)
      }
    }
    const [rawProjects, rawVersions] = await Promise.all([
      fetchProjects.length > 0 ? get_project_many(fetchProjects).catch(() => []) : [],
      fetchVersions.length > 0 ? get_version_many(fetchVersions).catch(() => []) : [],
    ])
    const icmodsProjects = (Array.isArray(rawProjects) ? rawProjects : []).filter(Boolean)
    const icmodsVersionsList = (Array.isArray(rawVersions) ? rawVersions : []).filter(Boolean)

    const teamIds = [...new Set(icmodsProjects.map((x) => x.team).filter(Boolean))]
    const orgIds = [...new Set(icmodsProjects.map((x) => x.organization).filter(Boolean))]
    const [rawTeams, rawOrganizations] = await Promise.all([
      teamIds.length > 0 ? get_team_many(teamIds).catch(() => []) : [],
      orgIds.length > 0 ? get_organization_many(orgIds).catch(() => []) : [],
    ])
    const icmodsTeams = (Array.isArray(rawTeams) ? rawTeams : []).filter(Boolean)
    const icmodsOrganizations = (Array.isArray(rawOrganizations) ? rawOrganizations : []).filter(Boolean)

    for (const [path, file] of Object.entries(profileProjects)) {
      if (!file) continue
      const fileName = String(file.file_name ?? path)
      if (file.metadata) {
        const project = icmodsProjects.find((x) => file.metadata.project_id === x.id)
        const version = icmodsVersionsList.find((x) => file.metadata.version_id === x.id)
        if (project && version) {
          const org = project.organization
            ? icmodsOrganizations.find((x) => x.id === project.organization)
            : null
          const team = icmodsTeams.find((x) => x?.[0]?.team_id === project.team)
          let owner
          if (org) {
            owner = org.name
          } else if (team) {
            owner = team.find((x) => x.is_owner)?.user?.username ?? null
          } else {
            owner = null
          }
          newProjects.push({
            path,
            name: project.title,
            slug: project.slug,
            description: project.description,
            author: owner,
            version: version.version_number,
            file_name: fileName,
            icon: project.icon_url,
            disabled: fileName.endsWith('.disabled'),
            updateVersion: file.update_version_id,
            updated: dayjs(version.date_published),
            has_config: Boolean(file.has_config),
            outdated: !!file.update_version_id,
            project_type: project.project_type,
            id: project.id,
            data: project,
          })
          continue
        }
        newProjects.push({
          path,
          name: project?.title ?? fileName.replace('.disabled', ''),
          slug: project?.slug,
          description: project?.description ?? cleanDescription(file.description),
          author: file.project_author || '',
          version: version?.version_number ?? file.project_version ?? null,
          file_name: fileName,
          icon: project?.icon_url ?? file.project_icon ?? null,
          disabled: fileName.endsWith('.disabled'),
          updateVersion: file.update_version_id,
          updated: version ? dayjs(version.date_published) : dayjs(0),
          outdated: !!file.update_version_id,
          has_config: Boolean(file.has_config),
          project_type: project?.project_type ?? (file.project_type === 'shaderpack' ? 'shader' : file.project_type),
          id: file.metadata.project_id,
          data: project ?? null,
        })
        continue
      }
      newProjects.push({
        path,
        name: fileName.replace('.disabled', ''),
        description: cleanDescription(file.description),
        author: file.project_author || '',
        version: file.project_version || null,
        file_name: fileName,
        icon: file.project_icon || null,
        disabled: fileName.endsWith('.disabled'),
        outdated: false,
        has_config: Boolean(file.has_config),
        updated: dayjs(0),
        project_type: file.project_type === 'shaderpack' ? 'shader' : file.project_type,
      })
    }
    if (!mounted || instance.value?.path !== targetPath) return
    projects.value = newProjects
  }

  const promise = runInit().finally(() => {
    if (activeInitProjectsPromise === promise) {
      activeInitProjectsPromise = null
      loadingProjects.value = false
    }
  })
  activeInitProjectsPromise = promise
  return promise
}

async function fetchInstance() {
  const seq = ++fetchSeq
  loadingInstance.value = true
  loadingProjects.value = true
  projects.value = []
  icmodsVersions.value = []
  activeInitProjectsPromise = null

  let fetched = null
  try {
    fetched = await get(route.params.id)
  } catch (err) {
    handleError(err)
  }
  if (!mounted || seq !== fetchSeq) return

  instance.value = fetched ?? null
  loadingInstance.value = false
  if (!instance.value) {
    playing.value = false
    loadingProjects.value = false
    return
  }

  breadcrumbs.setName(
    'Instance',
    instance.value.name.length > 40
      ? instance.value.name.substring(0, 40) + '...'
      : instance.value.name,
  )

  breadcrumbs.setContext({
    name: instance.value.name,
    link: route.path,
    query: route.query,
  })

  if (instance.value?.linked_data?.project_id) {
    const cacheBehaviour = offline.value ? undefined : 'must_revalidate'
    get_project(instance.value.linked_data.project_id, cacheBehaviour)
      .catch((err) => {
        if (!offline.value) handleError(err)
      })
      .then((project) => {
        if (!mounted || seq !== fetchSeq) return
        if (project && project.versions) {
          get_version_many(project.versions, cacheBehaviour)
            .catch((err) => {
              if (!offline.value) handleError(err)
            })
            .then((versions) => {
              if (!mounted || seq !== fetchSeq) return
              const safeVersions = Array.isArray(versions) ? versions : []
              icmodsVersions.value = [...safeVersions].sort(
                (a, b) => dayjs(b.date_published) - dayjs(a.date_published),
              )
            })
        }
      })
  }

  const targetPath = instance.value.path
  const [, runningProcesses] = await Promise.all([
    initProjects(),
    get_by_profile_path(targetPath).catch(() => []),
  ])
  if (!mounted || seq !== fetchSeq) return

  playing.value = (runningProcesses ?? []).length > 0
}

fetchInstance()

watch(
  () => route.params.id,
  () => {
    if (route.params.id && route.matched.some((r) => r.name === 'Instance')) {
      fetchInstance()
    }
  },
)

const instanceSlug = computed(() =>
  encodeURIComponent(getInstanceSlug(instance.value?.path ?? route.params.id)),
)

const tabs = computed(() => [
  {
    label: 'Content',
    href: `/instance/${instanceSlug.value}`,
  },
  {
    label: 'Logs',
    href: `/instance/${instanceSlug.value}/logs`,
    shown: false,
  },
])

const loadingBar = useLoading()

const options = ref(null)

const startInstance = async (context) => {
  loading.value = true
  try {
    await run(instance.value.path)
    playing.value = true
  } catch (err) {
    handleSevereError(err, { profilePath: instance.value.path })
  }
  loading.value = false

  trackEvent('InstanceStart', {
    loader: instance.value.loader,
    game_version: instance.value.game_version,
    source: context,
  })
}

const stopInstance = async (context) => {
  playing.value = false
  await kill(instance.value.path).catch(handleError)

  trackEvent('InstanceStop', {
    loader: instance.value.loader,
    game_version: instance.value.game_version,
    source: context,
  })
}

const repairInstance = async () => {
  await finish_install(instance.value)
}

const handleOptionsClick = async (args) => {
  switch (args.option) {
    case 'play':
      await startInstance('InstancePageContextMenu')
      break
    case 'stop':
      await stopInstance('InstancePageContextMenu')
      break
    case 'add_content':
      await router.push({
        path: '/browse/mod',
        query: { i: instance.value.path },
      })
      break
    case 'edit':
      settingsModal.value.show()
      break
    case 'open_folder':
      await showProfileInFolder(instance.value.path)
      break
    case 'copy_path': {
      const fullPath = await get_full_path(instance.value.path)
      await navigator.clipboard.writeText(fullPath)
      break
    }
  }
}

function matchesCurrentInstance(profilePathId) {
  if (!profilePathId) return false
  return (
    profilePathId === instance.value?.path ||
    profilePathId === route.params.id ||
    getInstanceSlug(profilePathId) === getInstanceSlug(route.params.id)
  )
}

const unlistenProfiles = profile_listener(async (event) => {
  if (matchesCurrentInstance(event.profile_path_id)) {
    if (event.event === 'removed') {
      await router.push({
        path: '/',
      })
      return
    }
    instance.value = await get(instance.value?.path ?? route.params.id).catch(handleError)
  }
})

const unlistenProcesses = process_listener((e) => {
  if (e.event === 'finished' && matchesCurrentInstance(e.profile_path_id)) {
    playing.value = false
  }
})

const icon = computed(() => (instance.value?.icon_path ? pathToUrl(instance.value.icon_path) : null))

const settingsModal = ref()

const timePlayed = computed(() => {
  return (instance.value?.recent_time_played ?? 0) + (instance.value?.submitted_time_played ?? 0)
})

const timePlayedHumanized = computed(() => {
  const duration = dayjs.duration(timePlayed.value, 'seconds')
  const hours = Math.floor(duration.asHours())
  if (hours >= 1) {
    return hours + ' hour' + (hours > 1 ? 's' : '')
  }

  const minutes = Math.floor(duration.asMinutes())
  if (minutes >= 1) {
    return minutes + ' minute' + (minutes > 1 ? 's' : '')
  }

  const seconds = Math.floor(duration.asSeconds())
  return seconds + ' second' + (seconds > 1 ? 's' : '')
})

onUnmounted(() => {
  mounted = false
  Promise.resolve(unlistenProcesses).then((unlisten) => unlisten?.()).catch(() => {})
  Promise.resolve(unlistenProfiles).then((unlisten) => unlisten?.()).catch(() => {})
})
</script>

<style scoped lang="scss">
.instance-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

Button {
  width: 100%;
}

.button-group {
  display: flex;
  flex-direction: row;
  gap: 0.5rem;
}

.side-cards {
  position: fixed;
  width: 300px;
  display: flex;
  flex-direction: column;

  min-height: calc(100vh - 3.25rem);
  max-height: calc(100vh - 3.25rem);
  overflow-y: auto;
  -ms-overflow-style: none;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    width: 0;
    background: transparent;
  }

  .card {
    min-height: unset;
    margin-bottom: 0;
  }
}

.instance-nav {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  padding: 1rem;
  gap: 0.5rem;
  background: var(--color-raised-bg);
  height: 100%;
}

.name {
  font-size: 1.25rem;
  color: var(--color-contrast);
  overflow: hidden;
  text-overflow: ellipsis;
}

.metadata {
  text-transform: capitalize;
}

.instance-container {
  display: flex;
  flex-direction: row;
  overflow: auto;
  gap: 1rem;
  min-height: 100%;
  padding: 1rem;
}

.instance-info {
  display: flex;
  flex-direction: column;
  width: 100%;
}

.badge {
  display: flex;
  align-items: center;
  font-weight: bold;
  width: fit-content;
  color: var(--color-orange);
}

.pages-list {
  display: flex;
  flex-direction: column;
  gap: var(--gap-xs);

  .btn {
    font-size: 100%;
    font-weight: 400;
    background: inherit;
    transition: all ease-in-out 0.1s;
    width: 100%;
    color: var(--color-primary);
    box-shadow: none;

    &.router-link-exact-active {
      box-shadow: var(--shadow-inset-lg);
      background: var(--color-button-bg);
      color: var(--color-contrast);
    }

    &:hover {
      background-color: var(--color-button-bg);
      color: var(--color-contrast);
      box-shadow: var(--shadow-inset-lg);
      text-decoration: none;
    }

    svg {
      width: 1.3rem;
      height: 1.3rem;
    }
  }
}

.instance-nav {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  justify-content: left;
  padding: 1rem;
  gap: 0.5rem;
  height: min-content;
  width: 100%;
}

.instance-button {
  width: fit-content;
}

.actions {
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  gap: 0.5rem;
}

.content {
  margin: 0 1rem 0.5rem 20rem;
  width: calc(100% - 20rem);
  display: flex;
  flex-direction: column;
  overflow: auto;
}

.stats {
  grid-area: stats;
  display: flex;
  flex-direction: column;
  flex-wrap: wrap;
  gap: var(--gap-md);

  .stat {
    display: flex;
    flex-direction: row;
    align-items: center;
    width: fit-content;
    gap: var(--gap-xs);
    --stat-strong-size: 1.25rem;

    strong {
      font-size: var(--stat-strong-size);
    }

    p {
      margin: 0;
    }

    svg {
      height: var(--stat-strong-size);
      width: var(--stat-strong-size);
    }
  }

  .date {
    margin-top: auto;
  }

  @media screen and (max-width: 750px) {
    flex-direction: row;
    column-gap: var(--gap-md);
    margin-top: var(--gap-xs);
  }

  @media screen and (max-width: 600px) {
    margin-top: 0;

    .stat-label {
      display: none;
    }
  }
}
</style>
