<template>
  <div v-if="project.versions.length > 0" class="flex flex-col gap-3">
    <h2 class="text-lg m-0">{{ formatMessage(messages.title) }}</h2>
    <section class="flex flex-col gap-2">
      <h3 class="text-primary text-base m-0">{{ formatMessage(messages.innercore) }}</h3>
      <div class="flex flex-wrap gap-1">
        <TagItem
          v-for="version in getVersionsToDisplay(project, tags.gameVersions)"
          :key="`version-tag-${version}`"
        >
          {{ version }}
        </TagItem>
      </div>
    </section>
    <!-- TODO: Do we really need to support other loaders, like ModPE and such? -->
    <!-- section class="flex flex-col gap-2">
      <h3 class="text-primary text-base m-0">{{ formatMessage(messages.platforms) }}</h3>
      <div class="flex flex-wrap gap-1">
        <TagItem
          v-for="platform in project.loaders"
          :key="`platform-tag-${platform}`"
          :action="() => router.push(`/${project.project_type}s?g=categories:${platform}`)"
          :style="`--_color: var(--color-platform-${platform})`"
        >
          <svg v-html="tags.loaders.find((x) => x.name === platform).icon"></svg>
          {{ formatCategory(platform) }}
        </TagItem>
      </div>
    </section -->
    <section
      v-if="
        (project.project_type === 'mod' || project.project_type === 'modpack') &&
        !(project.client_side === 'unsupported' && project.server_side === 'unsupported') &&
        !(project.client_side === 'unknown' && project.server_side === 'unknown')
      "
      class="flex flex-col gap-2"
    >
      <h3 class="text-primary text-base m-0">{{ formatMessage(messages.environments) }}</h3>
      <div class="flex flex-wrap gap-1">
        <TagItem
          v-if="
            (project.client_side === 'required' && project.server_side !== 'required') ||
            (project.client_side === 'optional' && project.server_side === 'optional')
          "
        >
          <ClientIcon aria-hidden="true" />
          Client-side
        </TagItem>
        <TagItem
          v-if="
            (project.server_side === 'required' && project.client_side !== 'required') ||
            (project.client_side === 'optional' && project.server_side === 'optional')
          "
        >
          <ServerIcon aria-hidden="true" />
          Server-side
        </TagItem>
        <TagItem v-if="false">
          <UserIcon aria-hidden="true" />
          Singleplayer
        </TagItem>
        <TagItem
          v-if="
            project.client_side !== 'unsupported' &&
            project.server_side !== 'unsupported' &&
            project.client_side !== 'unknown' &&
            project.server_side !== 'unknown'
          "
        >
          <MonitorSmartphoneIcon aria-hidden="true" />
          Client and server
        </TagItem>
      </div>
    </section>
    <div
      v-if="aiUsageKind"
      v-tooltip="aiUsageTooltip"
      class="flex items-center gap-2 font-semibold cursor-help"
      :class="aiUsageKind === 'created' ? 'text-[var(--color-orange)]' : 'text-secondary'"
    >
      <SparklesIcon class="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{{ aiUsageLabel }}</span>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ClientIcon, MonitorSmartphoneIcon, ServerIcon, SparklesIcon, UserIcon } from '@icmods/assets'
import { computed } from 'vue'
import { getVersionsToDisplay } from '@icmods/utils'
import type { GameVersionTag, PlatformTag } from '@icmods/utils'
import { useVIntl, defineMessages } from '@vintl/vintl'
import { useRouter } from 'vue-router'
import TagItem from '../base/TagItem.vue'

const { formatMessage } = useVIntl()
const router = useRouter()

type EnvironmentValue = 'optional' | 'required' | 'unsupported' | 'unknown'

const props = defineProps<{
  project: {
    actualProjectType: string
    project_type: string
    loaders: string[]
    client_side: EnvironmentValue
    server_side: EnvironmentValue
    ai_usage?: 'none' | 'ai-driven' | 'vibecode' | 'dumpcode'
    status?: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    versions: any[]
  }
  tags: {
    gameVersions: GameVersionTag[]
    loaders: PlatformTag[]
  }
}>()

const aiUsageKind = computed<'assisted' | 'created' | null>(() => {
  if (
    props.project.status === 'low_quality' ||
    props.project.ai_usage === 'vibecode' ||
    props.project.ai_usage === 'dumpcode'
  ) {
    return 'created'
  }
  if (props.project.ai_usage === 'ai-driven') {
    return 'assisted'
  }
  return null
})

const aiUsageLabel = computed(() => {
  if (aiUsageKind.value === 'created') {
    return formatMessage(messages.vibecode)
  }
  if (aiUsageKind.value === 'assisted') {
    return formatMessage(messages.aiDriven)
  }
  return ''
})

const aiUsageTooltip = computed(() => {
  if (aiUsageKind.value === 'created') {
    return formatMessage(messages.vibecodeTooltip)
  }
  if (aiUsageKind.value === 'assisted') {
    return formatMessage(messages.aiDrivenTooltip)
  }
  return ''
})

const messages = defineMessages({
  title: {
    id: 'project.about.compatibility.title',
    defaultMessage: 'Compatibility',
  },
  innercore: {
    id: 'project.about.compatibility.game.innercore',
    defaultMessage: 'Inner Core',
  },
  platforms: {
    id: 'project.about.compatibility.platforms',
    defaultMessage: 'Platforms',
  },
  environments: {
    id: 'project.about.compatibility.environments',
    defaultMessage: 'Supported environments',
  },
  aiUsage: {
    id: 'project.about.compatibility.ai_usage',
    defaultMessage: 'AI usage',
  },
  aiDriven: {
    id: 'project.about.compatibility.ai_usage.ai_driven',
    defaultMessage: 'Assisted with AI',
  },
  aiDrivenTooltip: {
    id: 'project.about.compatibility.ai_usage.ai_driven.tooltip',
    defaultMessage: 'Development of this project is assisted by AI tools.',
  },
  vibecode: {
    id: 'project.about.compatibility.ai_usage.vibecode',
    defaultMessage: 'Created with AI',
  },
  vibecodeTooltip: {
    id: 'project.about.compatibility.ai_usage.vibecode.tooltip',
    defaultMessage: 'This project was primarily created using AI code generation.',
  },
})
</script>
