<template>
  <div class="version-page">
    <div class="version-top-row">
      <Card class="version-page__title">
        <div class="version-header">
          <h2>{{ version.name }}</h2>
          <Badge
            :color="releaseColor(version.version_type)"
            :type="formatReleaseChannel(version.version_type)"
          />
        </div>
        <div class="version-meta">
          <span class="meta-item">
            <DownloadIcon aria-hidden="true" />
            {{ formatDownloads(version.downloads) }}
          </span>
          <span v-tooltip="formatDateTime(version.date_published)" class="meta-item">
            <CalendarIcon aria-hidden="true" />
            {{ formatDateTime(version.date_published) }}
          </span>
        </div>
        <div class="button-group">
          <Button
            color="primary"
            :action="() => install(version.id)"
            :disabled="installing || (installed && installedVersion === version.id)"
          >
            <DownloadIcon v-if="!installed" />
            <SwapIcon v-else-if="installedVersion !== version.id" />
            <CheckIcon v-else />
            {{
              installing
                ? formatMessage(messages.installing)
                : installed && installedVersion === version.id
                  ? formatMessage(messages.installed)
                  : formatMessage(messages.install)
            }}
          </Button>
          <a
            :href="`https://inner-core.org/report?item=version&itemID=${version.id}`"
            rel="external"
            target="_blank"
            class="btn"
          >
            <ReportIcon />
            {{ formatMessage(messages.report) }}
          </a>
          <a
            :href="`https://inner-core.org/mod/${route.params.id}/version/${route.params.version}`"
            rel="external"
            class="btn"
          >
            <ExternalIcon />
            {{ formatMessage(messages.openInBrowser) }}
          </a>
        </div>
      </Card>
      <Card class="version-side-card">
        <div>
          <h3>{{ formatMessage(messages.gameVersions) }}</h3>
          <div class="game-version-pills">
            <TagItem v-for="gameVersion in displayedGameVersions" :key="`version-tag-${gameVersion}`">
              {{ gameVersion }}
            </TagItem>
          </div>
        </div>
        <div>
          <h3>{{ formatMessage(messages.versionId) }}</h3>
          <CopyCode class="copycode" :text="version.id" />
        </div>
      </Card>
    </div>

    <Card class="version-page__changelog">
      <div class="changelog-head">
        <h3 class="card-title">{{ formatMessage(messages.changelog) }}</h3>
        <UserChip
          v-if="author?.user?.username"
          :to="`/user/${encodeURIComponent(author.user.username)}`"
          :src="author.user.avatar_url"
          :alt="author.user.username"
          :name="author.user.username"
          :is-owner="Boolean(author.is_owner)"
          :subtitle="
            author.role
              ? formatRoleLabel(author.role, formatMessage)
              : version.author_id === 'GVFjtWTf'
                ? formatMessage(messages.archivist)
                : ''
          "
        />
      </div>
      <div class="markdown-body" v-html="renderString(version.changelog ?? '')" />
    </Card>

    <Card class="version-page__files">
      <h3 class="card-title">{{ formatMessage(messages.files) }}</h3>
      <Card
        v-for="file in version.files"
        :key="file.id"
        :class="{ primary: file.primary }"
        class="file"
      >
        <span class="label">
          <FileIcon />
          <span>
            <span class="title">
              {{ file.filename }}
            </span>
            ({{ formatBytes(file.size) }})
            <span v-if="file.primary" class="primary-label">
              {{ formatMessage(messages.primaryFile) }}
            </span>
          </span>
        </span>
        <Button
          v-if="project.project_type !== 'modpack' || file.primary"
          class="download"
          :action="() => install(version.id)"
          :disabled="installed"
        >
          <DownloadIcon v-if="!installed" />
          <CheckIcon v-else />
          {{ installed ? formatMessage(messages.installed) : formatMessage(messages.install) }}
        </Button>
      </Card>
    </Card>

    <Card v-if="displayDependencies.length > 0" class="version-page__dependencies">
      <h3 class="card-title">{{ formatMessage(messages.dependencies) }}</h3>
      <div v-for="dependency in displayDependencies" :key="dependency.title">
        <router-link v-if="dependency.link" class="btn dependency" :to="dependency.link">
          <Avatar size="sm" :src="dependency.icon" />
          <div>
            <span class="title"> {{ dependency.title }} </span> <br />
            <span> {{ dependency.subtitle }} </span>
          </div>
        </router-link>
        <div v-else class="dependency disabled" disabled="">
          <Avatar size="sm" :src="dependency.icon" />
          <div class="text">
            <div class="title">{{ dependency.title }}</div>
            <div>{{ dependency.subtitle }}</div>
          </div>
        </div>
      </div>
    </Card>
  </div>
</template>

<script setup>
import {
  CalendarIcon,
  CheckIcon,
  DownloadIcon,
  ExternalIcon,
  FileIcon,
  ReportIcon,
} from '@icmods/assets'
import { formatBytes, formatVersionsForDisplay, renderString } from '@icmods/utils'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CopyCode,
  TagItem,
  UserChip,
  formatRoleLabel,
  useDateFormat,
} from '@icmods/ui'
import { releaseColor } from '@/helpers/utils'
import { ref, watch, computed } from 'vue'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { useRoute } from 'vue-router'
import { useBreadcrumbs } from '@/store/breadcrumbs'
import { SwapIcon } from '@/assets/icons'
import { get_project_many, get_version_many } from '@/helpers/cache.js'
import { get_game_versions } from '@/helpers/tags.js'

const vintl = useVIntl()
const { formatMessage } = vintl
const { formatDateTime } = useDateFormat()
const formatDownloads = (count) => new Intl.NumberFormat(vintl.locale).format(count ?? 0)

const channelMessages = defineMessages({
  release: { id: 'project.versions.channel.release', defaultMessage: 'Release' },
  beta: { id: 'project.versions.channel.beta', defaultMessage: 'Beta' },
  alpha: { id: 'project.versions.channel.alpha', defaultMessage: 'Alpha' },
})

function formatReleaseChannel(channel) {
  return channelMessages[channel] ? formatMessage(channelMessages[channel]) : channel
}

const messages = defineMessages({
  installing: {
    id: 'project.install.installing',
    defaultMessage: 'Installing...',
  },
  installed: {
    id: 'project.install.installed',
    defaultMessage: 'Installed',
  },
  install: {
    id: 'project.install.action',
    defaultMessage: 'Install',
  },
  report: {
    id: 'project.action.report',
    defaultMessage: 'Report',
  },
  openInBrowser: {
    id: 'common.open-in-browser',
    defaultMessage: 'Open in browser',
  },
  changelog: {
    id: 'project.version.changelog',
    defaultMessage: 'Changelog',
  },
  files: {
    id: 'project.version.files',
    defaultMessage: 'Files',
  },
  primaryFile: {
    id: 'project.version.primary-file',
    defaultMessage: 'Primary',
  },
  dependencies: {
    id: 'project.version.dependencies',
    defaultMessage: 'Dependencies',
  },
  gameVersions: {
    id: 'project.version.game-versions',
    defaultMessage: 'Game Versions',
  },
  versionId: {
    id: 'project.version.id',
    defaultMessage: 'Version ID',
  },
  archivist: {
    id: 'project.version.archivist',
    defaultMessage: 'Archivist',
  },
  bothArches: {
    id: 'project.version.arch.both',
    defaultMessage: 'both',
  },
  dependencyVersionType: {
    id: 'project.version.dependency-version-type',
    defaultMessage: 'Version {version} is {type}',
  },
  dependencyOverrides: {
    id: 'project.version.dependency-overrides',
    defaultMessage: 'Added via overrides',
  },
})

const breadcrumbs = useBreadcrumbs()
const route = useRoute()

const props = defineProps({
  project: {
    type: Object,
    required: true,
  },
  versions: {
    type: Array,
    required: true,
  },
  members: {
    type: Array,
    required: true,
  },
  install: {
    type: Function,
    required: true,
  },
  installed: {
    type: Boolean,
    required: true,
  },
  installing: {
    type: Boolean,
    required: true,
  },
  installedVersion: {
    type: String,
    required: true,
  },
})

const gameVersionTags = ref((await get_game_versions().catch(() => [])) ?? [])
const version = ref(props.versions.find((version) => version.id === route.params.version))
breadcrumbs.setName('Version', version.value.name)

watch(
  () => props.versions,
  async () => {
    if (route.params.version) {
      version.value = props.versions.find((version) => version.id === route.params.version)
      await refreshDisplayDependencies()
      breadcrumbs.setName('Version', version.value.name)
    }
  },
)

const author = computed(() =>
  props.members ? props.members.find((member) => member.user.id === version.value.author_id) : null,
)

const displayedGameVersions = computed(() =>
  formatVersionsForDisplay(version.value?.game_versions ?? [], gameVersionTags.value, {
    bothLabel: formatMessage(messages.bothArches),
  }),
)

const displayDependencies = ref([])

async function refreshDisplayDependencies() {
  const projectIds = new Set()
  const versionIds = new Set()
  if (version.value.dependencies) {
    for (const dependency of version.value.dependencies) {
      if (dependency.project_id) {
        projectIds.add(dependency.project_id)
      }
      if (dependency.version_id) {
        versionIds.add(dependency.version_id)
      }
    }
  }
  const [projectDeps, versionDeps] = await Promise.all([
    get_project_many([...projectIds]),
    get_version_many([...versionIds]),
  ])

  const dependencies = {
    projects: projectDeps,
    versions: versionDeps,
  }

  displayDependencies.value = (version.value.dependencies ?? []).map((dependency) => {
    const depVersion = dependencies.versions.find((obj) => obj.id === dependency.version_id)
    if (depVersion) {
      const depProject = dependencies.projects.find(
        (obj) => obj.id === depVersion.project_id || obj.id === dependency.project_id,
      )
      return {
        icon: depProject?.icon_url,
        title: depProject?.title || depProject?.name,
        subtitle: formatMessage(messages.dependencyVersionType, {
          version: depVersion.version_number,
          type: dependency.dependency_type,
        }),
        link: `/project/${depProject.slug}/version/${depVersion.id}`,
      }
    } else {
      const depProject = dependencies.projects.find((obj) => obj.id === dependency.project_id)

      if (depProject) {
        return {
          icon: depProject?.icon_url,
          title: depProject?.title || depProject?.name,
          subtitle: `${dependency.dependency_type}`,
          link: `/project/${depProject.slug}`,
        }
      } else {
        return {
          icon: null,
          title: dependency.file_name,
          subtitle: formatMessage(messages.dependencyOverrides),
          link: null,
        }
      }
    }
  })
}
await refreshDisplayDependencies()
</script>

<style scoped lang="scss">
.version-page {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.version-top-row {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 1rem;

  > .card {
    margin: 0;
  }
}

.version-page__title {
  flex: 1 1 20rem;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.version-side-card {
  flex: 0 1 18rem;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.75rem;

  h3 {
    font-size: var(--font-size-nm);
    color: var(--color-contrast);
    margin: 0 0 0.5rem;
  }
}

.game-version-pills {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
}

.version-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;

  h2 {
    font-size: var(--font-size-2xl);
    font-weight: 700;
    color: var(--color-contrast);
    margin: 0;
  }
}

.version-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.25rem;
  margin-bottom: 1rem;
  color: var(--color-base);
  font-size: var(--font-size-nm);
  font-weight: 600;

  .meta-item {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;

    svg {
      width: 1.25rem;
      height: 1.25rem;
      color: var(--color-secondary);
      flex-shrink: 0;
    }
  }
}

.version-page__changelog {
  margin: 0;
  overflow-x: hidden;

  .changelog-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 0.75rem;

    .card-title {
      margin: 0;
    }
  }
}

.version-page__files,
.version-page__dependencies {
  margin: 0;
}

.dependency {
  display: flex;
  padding: 0.5rem 1rem 0.5rem 0.5rem;
  gap: 0.5rem;
  background: var(--color-raised-bg);
  color: var(--color-base);
  width: 100%;

  .title {
    font-weight: bolder;
  }

  :deep(svg) {
    margin-right: 0 !important;
  }
}

.file {
  display: flex;
  flex-direction: row;
  gap: 0.5rem;
  background: var(--color-button-bg);
  color: var(--color-base);
  padding: 0.5rem 1rem;

  .download {
    margin-left: auto;
    background-color: var(--color-raised-bg);
  }

  .label {
    display: flex;
    margin: auto 0 auto;
    gap: 0.5rem;

    .title {
      font-weight: bolder;
      word-break: break-all;
    }

    svg {
      min-width: 1.1rem;
      min-height: 1.1rem;
      width: 1.1rem;
      height: 1.1rem;
      margin: auto 0;
    }

    .primary-label {
      font-style: italic;
    }
  }
}

.primary {
  background: var(--color-brand-highlight);
  color: var(--color-contrast);
}

.button-group {
  display: flex;
  flex-wrap: wrap;
  flex-direction: row;
  gap: 0.5rem;
}

.card-title {
  font-size: var(--font-size-lg);
  color: var(--color-contrast);
  margin: 0 0 0.5rem;
}

.markdown-body {
  :deep(hr),
  :deep(h1),
  :deep(h2),
  img {
    max-width: max(60rem, 90%) !important;
  }

  :deep(ul),
  :deep(ol) {
    margin-left: 2rem;
  }
}

.copycode {
  border: 0;
  color: var(--color-contrast);
}

.disabled {
  display: flex;
  flex-direction: row;
  vertical-align: center;
  align-items: center;
  cursor: not-allowed;
  border-radius: var(--radius-lg);

  .text {
    filter: brightness(0.5);
  }
}
</style>
