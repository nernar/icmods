<template>
  <div>
    <Teleport v-if="data" to="#sidebar-teleport-target">
      <ProjectSidebarCompatibility
        :project="data"
        :tags="{ loaders: allLoaders, gameVersions: allGameVersions }"
        class="project-sidebar-section"
      />
      <ProjectSidebarLinks link-target="_blank" :project="data" class="project-sidebar-section" />
      <ProjectSidebarCreators
        :organization="organization"
        :members="members"
        :org-link="(slug) => `/organization/${slug}`"
        :user-link="(username) => `/user/${username}`"
        class="project-sidebar-section"
      />
      <ProjectSidebarDetails
        :project="data"
        :has-versions="versions.length > 0"
        :link-target="`_blank`"
        class="project-sidebar-section"
      />
    </Teleport>
    <div class="flex flex-col gap-4 p-6">
      <InstanceIndicator v-if="instance" :instance="instance" />
      <template v-if="data">
        <Teleport
          v-if="themeStore.featureFlags.project_background"
          to="#background-teleport-target"
        >
          <ProjectBackgroundGradient :project="data" />
        </Teleport>
        <ProjectHeader :project="data" @contextmenu.prevent.stop="handleRightClick">
          <template #actions>
            <ButtonStyled size="large" color="brand">
              <button
                v-tooltip="isNativeBlocked ? formatMessage(messages.incompatibleArchTooltip) : installed ? formatMessage(messages.alreadyInstalledTooltip) : null"
                :disabled="installed || installing || isNativeBlocked"
                @click="install(null)"
              >
                <DownloadIcon v-if="!installed && !installing" />
                <CheckIcon v-else-if="installed" />
                {{ installing ? formatMessage(messages.installing) : isNativeBlocked ? formatMessage(messages.incompatible) : installed ? formatMessage(messages.installed) : formatMessage(messages.install) }}
              </button>
            </ButtonStyled>
            <ButtonStyled size="large" circular type="transparent">
              <OverflowMenu
                :tooltip="formatMessage(messages.moreOptions)"
                :options="[
                  {
                    id: 'follow',
                    disabled: true,
                    tooltip: formatMessage(messages.comingSoon),
                    action: () => {},
                  },
                  {
                    id: 'save',
                    disabled: true,
                    tooltip: formatMessage(messages.comingSoon),
                    action: () => {},
                  },
                  {
                    id: 'open-in-browser',
                    link: `https://inner-core.org/${data.project_type}/${data.slug}`,
                    external: true,
                  },
                  {
                    divider: true,
                  },
                  {
                    id: 'report',
                    color: 'red',
                    hoverFilled: true,
                    link: `https://inner-core.org/report?item=project&itemID=${data.id}`,
                  },
                ]"
                :aria-label="formatMessage(messages.moreOptions)"
              >
                <MoreVerticalIcon aria-hidden="true" />
                <template #open-in-browser> <ExternalIcon /> {{ formatMessage(messages.openInBrowser) }} </template>
                <template #follow> <HeartIcon /> {{ formatMessage(messages.follow) }} </template>
                <template #save> <BookmarkIcon /> {{ formatMessage(messages.save) }} </template>
                <template #report> <ReportIcon /> {{ formatMessage(messages.report) }} </template>
              </OverflowMenu>
            </ButtonStyled>
          </template>
        </ProjectHeader>
        <div
          v-if="data.status === 'low_quality'"
          class="flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium border border-solid"
          style="
            background: rgba(245, 158, 11, 0.12);
            border-color: var(--color-orange);
            color: var(--color-contrast);
          "
        >
          <span>
            {{ formatMessage(messages.lowQualityWarning) }}
          </span>
        </div>
        <div
          v-if="isNativeBlocked"
          class="flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium border border-solid"
          style="
            background: rgba(239, 68, 68, 0.14);
            border-color: var(--color-red);
            color: var(--color-red);
          "
        >
          <span>
            {{ formatMessage(messages.nativeBlockedWarning, { version: launcherVersion }) }}
          </span>
        </div>
        <div
          v-else-if="isUnsupported"
          class="flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium border border-solid"
          style="
            background: rgba(245, 158, 11, 0.12);
            border-color: var(--color-orange);
            color: var(--color-contrast);
          "
        >
          <span>
            {{ formatMessage(messages.unsupportedWarning, { version: launcherVersion }) }}
          </span>
        </div>
        <NavTabs
          :links="[
            {
              label: formatMessage(messages.descriptionTab),
              href: `/project/${$route.params.id}`,
              icon: markRaw(FileTextIcon),
            },
            {
              label: formatMessage(messages.galleryTab),
              href: `/project/${$route.params.id}/gallery`,
              icon: markRaw(ImageIcon),
              shown: data.gallery.length > 0,
            },
            {
              label: formatMessage(messages.commentsTab),
              href: `/project/${$route.params.id}/comments`,
              icon: markRaw(MessageIcon),
              shown: Boolean(data.comment_thread_id),
            },
            {
              label: formatMessage(messages.versionsTab),
              href: {
                path: `/project/${$route.params.id}/versions`,
                query: { l: instance?.loader, g: instance?.game_version },
              },
              icon: markRaw(VersionIcon),
              subpages: ['version'],
            },
          ]"
        />
        <RouterView
          :project="data"
          :versions="versions"
          :members="members"
          :instance="instance"
          :install="install"
          :installed="installed"
          :installing="installing"
          :installed-version="installedVersion"
        />
      </template>
      <MascotMessage v-else mood="exhausted" :message="formatMessage(messages.loadFailed)">
        <ButtonStyled>
          <button class="!h-10 !px-4" @click="fetchProjectData()">
            <UpdatedIcon />
            {{ formatMessage(messages.retry) }}
          </button>
        </ButtonStyled>
      </MascotMessage>
    </div>
    <ContextMenu ref="options" @option-clicked="handleOptionsClick">
      <template #install> <DownloadIcon /> {{ formatMessage(messages.install) }} </template>
      <template #open_link> <GlobeIcon /> {{ formatMessage(messages.openInBrowser) }} <ExternalIcon /> </template>
      <template #copy_link> <ClipboardCopyIcon /> {{ formatMessage(messages.copyLink) }} </template>
    </ContextMenu>
  </div>
</template>

<script setup>
import {
  BookmarkIcon,
  MoreVerticalIcon,
  DownloadIcon,
  ReportIcon,
  HeartIcon,
  ExternalIcon,
  CheckIcon,
  GlobeIcon,
  ClipboardCopyIcon,
  FileTextIcon,
  ImageIcon,
  MessageIcon,
  UpdatedIcon,
  VersionIcon,
} from '@icmods/assets'
import {
  ProjectHeader,
  ProjectSidebarCompatibility,
  ButtonStyled,
  OverflowMenu,
  ProjectSidebarLinks,
  ProjectSidebarCreators,
  ProjectSidebarDetails,
  MascotMessage,
  ProjectBackgroundGradient,
} from '@icmods/ui'

import { get_categories, get_game_versions, get_loaders } from '@/helpers/tags'
import { get as getInstance, get_projects as getInstanceProjects } from '@/helpers/profile'
import { useRoute } from 'vue-router'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { computed, markRaw, ref, shallowRef, watch } from 'vue'
import { useBreadcrumbs } from '@/store/breadcrumbs'
import { handleError } from '@/store/notifications.js'
import ContextMenu from '@/components/ui/ContextMenu.vue'
import { install as installVersion } from '@/store/install.js'
import { get_project, get_project_organization, get_team, get_version_many } from '@/helpers/cache.js'
import NavTabs from '@/components/ui/NavTabs.vue'
import { useTheming } from '@/store/state.js'
import InstanceIndicator from '@/components/ui/InstanceIndicator.vue'

import { openUrl } from '@/helpers/intents'
import { getGameVersion } from '@/helpers/utils.js'

const { formatMessage } = useVIntl()
const messages = defineMessages({
  incompatibleArchTooltip: {
    id: 'project.install.incompatible-arch',
    defaultMessage: 'Not compatible with your current processor architecture',
  },
  alreadyInstalledTooltip: {
    id: 'project.install.already-installed',
    defaultMessage: 'This project is already installed',
  },
  installing: {
    id: 'project.install.installing',
    defaultMessage: 'Installing...',
  },
  incompatible: {
    id: 'project.install.incompatible',
    defaultMessage: 'Incompatible',
  },
  installed: {
    id: 'project.install.installed',
    defaultMessage: 'Installed',
  },
  install: {
    id: 'project.install.action',
    defaultMessage: 'Install',
  },
  moreOptions: {
    id: 'common.more-options',
    defaultMessage: 'More options',
  },
  comingSoon: {
    id: 'common.coming-soon',
    defaultMessage: 'Coming soon',
  },
  openInBrowser: {
    id: 'common.open-in-browser',
    defaultMessage: 'Open in browser',
  },
  follow: {
    id: 'project.action.follow',
    defaultMessage: 'Follow',
  },
  save: {
    id: 'project.action.save',
    defaultMessage: 'Save',
  },
  report: {
    id: 'project.action.report',
    defaultMessage: 'Report',
  },
  copyLink: {
    id: 'common.copy-link',
    defaultMessage: 'Copy link',
  },
  lowQualityWarning: {
    id: 'project.warning.low-quality',
    defaultMessage: 'This project is marked as low quality and is accessible by direct link only.',
  },
  nativeBlockedWarning: {
    id: 'project.warning.native-blocked',
    defaultMessage: 'This mod contains native libraries and is not designed for your current pack architecture ({version}).',
  },
  unsupportedWarning: {
    id: 'project.warning.unsupported',
    defaultMessage: 'This mod has not been updated for {version} in a long time and may work incorrectly.',
  },
  descriptionTab: {
    id: 'project.tab.description',
    defaultMessage: 'Description',
  },
  versionsTab: {
    id: 'project.tab.versions',
    defaultMessage: 'Versions',
  },
  galleryTab: {
    id: 'project.tab.gallery',
    defaultMessage: 'Gallery',
  },
  commentsTab: {
    id: 'project.tab.comments',
    defaultMessage: 'Comments',
  },
  loadFailed: {
    id: 'project.load-failed',
    defaultMessage: 'Failed to load project data.',
  },
  retry: {
    id: 'common.retry',
    defaultMessage: 'Retry',
  },
})

const route = useRoute()
const breadcrumbs = useBreadcrumbs()
const themeStore = useTheming()

const installing = ref(false)
const data = shallowRef(null)
const versions = shallowRef([])
const members = shallowRef([])
const organization = shallowRef(null)
const categories = shallowRef([])
const instance = ref(null)
const instanceProjects = ref(null)

const installed = ref(false)
const installedVersion = ref(null)
const launcherVersion = ref(await getGameVersion())
const isUnsupported = computed(() => {
  if (!data.value || !launcherVersion.value) return false
  const projectVersions = Array.isArray(data.value.game_versions) ? data.value.game_versions : []
  if (projectVersions.includes(launcherVersion.value)) return false
  if (versions.value.some((v) => v.game_versions?.includes(launcherVersion.value))) return false
  return projectVersions.length > 0 || versions.value.length > 0
})
const isNativeBlocked = computed(() => Boolean(isUnsupported.value && data.value?.has_native_libs))

const [allLoaders, allGameVersions] = await Promise.all([
  get_loaders().catch(handleError).then(ref),
  get_game_versions().catch(handleError).then(ref),
])

async function fetchProjectData() {
  const project = await get_project(route.params.id, 'must_revalidate').catch(handleError)
  if (!project) {
    data.value = null
    return
  }

  data.value = project
  const [fetchedVersions, fetchedMembers, fetchedOrg, fetchedCategories, fetchedInstance, fetchedInstanceProjects] =
    await Promise.all([
      get_version_many(project.versions, 'must_revalidate').catch(handleError),
      get_team(project.team).catch(handleError),
      get_project_organization(project.id).catch(() => null),
      get_categories().catch(handleError),
      route.query.i ? getInstance(route.query.i).catch(handleError) : Promise.resolve(),
      route.query.i ? getInstanceProjects(route.query.i).catch(handleError) : Promise.resolve(),
    ])
  versions.value = fetchedVersions ?? []
  members.value = fetchedMembers ?? []
  organization.value = fetchedOrg?.id && Array.isArray(fetchedOrg.members) ? fetchedOrg : null
  categories.value = fetchedCategories ?? []
  instance.value = fetchedInstance ?? null
  instanceProjects.value = fetchedInstanceProjects ?? null

  versions.value = versions.value.sort((a, b) => new Date(b.date_published).getTime() - new Date(a.date_published).getTime())

  if (instanceProjects.value) {
    const installedFile = Object.values(instanceProjects.value).find(
      (x) => x.metadata && x.metadata.project_id === data.value.id,
    )
    if (installedFile) {
      installed.value = true
      installedVersion.value = installedFile.metadata.version_id
    }
  }
  breadcrumbs.setName('Project', data.value.title)
}

await fetchProjectData()

watch(
  () => route.params.id,
  async () => {
    if (route.params.id && route.path.startsWith('/project')) {
      await fetchProjectData()
    }
  },
)

async function install(version) {
  if (isNativeBlocked.value) return
  installing.value = true
  await installVersion(
    data.value.id,
    version,
    instance.value ? instance.value.path : null,
    'ProjectPage',
    (version) => {
      installing.value = false

      if (instance.value && version) {
        installed.value = true
        installedVersion.value = version
      }
    },
  )
}

const options = ref(null)
const handleRightClick = (event) => {
  options.value.showMenu(event, data.value, [
    {
      name: 'install',
    },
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
    case 'install':
      install(null)
      break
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
</script>

<style scoped lang="scss">
.root-container {
  display: flex;
  flex-direction: row;
  min-height: 100%;
}

.project-sidebar {
  position: fixed;
  width: calc(300px + 1.5rem);
  min-height: calc(100vh - 3.25rem);
  height: fit-content;
  max-height: calc(100vh - 3.25rem);
  padding: 1rem 0.5rem 1rem 1rem;
  overflow-y: auto;
  -ms-overflow-style: none;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    width: 0;
    background: transparent;
  }
}

.sidebar-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.content-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 1rem;
  margin-left: calc(300px + 1rem);
}

.button-group {
  display: flex;
  flex-wrap: wrap;
  flex-direction: row;
  gap: 0.5rem;
}

.stats {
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
      min-height: var(--stat-strong-size);
      min-width: var(--stat-strong-size);
    }
  }

  .date {
    margin-top: auto;
  }
}

.tabs {
  display: flex;
  flex-direction: row;
  gap: 1rem;
  margin-bottom: var(--gap-md);
  justify-content: space-between;

  .tab {
    display: flex;
    flex-direction: row;
    align-items: center;
    border-radius: var(--border-radius);
    cursor: pointer;
    transition: background-color 0.2s ease-in-out;

    &:hover {
      background-color: var(--color-raised-bg);
    }

    &.router-view-active {
      background-color: var(--color-raised-bg);
    }
  }
}

.links {
  a {
    display: inline-flex;
    align-items: center;
    border-radius: 1rem;
    color: var(--color-text);

    svg,
    img {
      height: 1rem;
      width: 1rem;
    }

    span {
      margin-left: 0.25rem;
      text-decoration: underline;
      line-height: 2rem;
    }

    &:focus-visible,
    &:hover {
      svg,
      img,
      span {
        color: var(--color-heading);
      }
    }

    &:active {
      svg,
      img,
      span {
        color: var(--color-text-dark);
      }
    }

    &:not(:last-child)::after {
      content: '•';
      margin: 0 0.25rem;
    }
  }
}

.install-loading {
  scale: 0.2;
  height: 1rem;
  width: 1rem;
  margin-right: -1rem;

  :deep(svg) {
    color: var(--color-contrast);
  }
}

.project-sidebar-section {
  @apply p-4 flex flex-col gap-2 border-0 border-b-[1px] border-[--brand-gradient-border] border-solid;
}
</style>
