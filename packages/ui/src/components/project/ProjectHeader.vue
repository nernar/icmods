<template>
  <ContentPageHeader>
    <template #icon>
      <Avatar :src="project.icon_url" :alt="project.title" size="96px" />
    </template>
    <template #title>
      {{ project.title }}
    </template>
    <template #title-suffix>
      <ProjectStatusBadge v-if="member || project.status !== 'approved'" :status="project.status" />
      <SimpleBadge
        v-if="project.is_exclusive"
        :icon="CrownIcon"
        :formatted-name="formatMessage(messages.exclusive)"
        color="orange"
        class="!text-[var(--color-orange)]"
      />
    </template>
    <template #summary>
      {{ project.description }}
    </template>
    <template #stats>
      <div
        v-tooltip="
          formatMessage(messages.downloadsTooltip, {
            count: project.downloads,
            formatted: formatNumber(project.downloads, false),
          })
        "
        class="flex items-center gap-2 border-0 border-r border-solid border-divider pr-4 font-semibold cursor-help"
      >
        <DownloadIcon class="h-6 w-6 text-secondary" />
        {{ formatNumber(project.downloads) }}
      </div>
      <div
        v-tooltip="
          formatMessage(messages.followersTooltip, {
            count: project.followers,
            formatted: formatNumber(project.followers, false),
          })
        "
        class="flex items-center gap-2 border-0 border-solid border-divider pr-4 cursor-help"
        :class="{ 'md:border-r': project.categories.length > 0 }"
      >
        <HeartIcon class="h-6 w-6 text-secondary" />
        <span class="font-semibold">
          {{ formatNumber(project.followers) }}
        </span>
      </div>
      <div v-if="project.categories.length > 0" class="hidden items-center gap-2 md:flex">
        <TagsIcon class="h-6 w-6 text-secondary" />
        <div class="flex flex-wrap gap-2">
          <TagItem
            v-for="(category, index) in project.categories"
            :key="index"
            :action="() => router.push(`/${project.project_type}s?f=categories:${category}`)"
          >
            {{ formatLocalizedCategory(formatMessage, category) }}
          </TagItem>
        </div>
      </div>
    </template>
    <template #actions>
      <slot name="actions" />
    </template>
  </ContentPageHeader>
</template>
<script setup lang="ts">
import { CrownIcon, DownloadIcon, HeartIcon, TagsIcon } from '@icmods/assets'
import SimpleBadge from '../base/SimpleBadge.vue'
import Avatar from '../base/Avatar.vue'
import ContentPageHeader from '../base/ContentPageHeader.vue'
import { formatNumber, type Project } from '@icmods/utils'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { useRouter } from 'vue-router'
import { formatLocalizedCategory } from '../../utils/search'
import TagItem from '../base/TagItem.vue'
import ProjectStatusBadge from './ProjectStatusBadge.vue'

const { formatMessage } = useVIntl()
const messages = defineMessages({
  exclusive: {
    id: 'search.filter_type.exclusivity.exclusive',
    defaultMessage: 'Exclusive',
  },
  downloadsTooltip: {
    id: 'project.header.downloads-tooltip',
    defaultMessage: '{formatted} {count, plural, one {download} other {downloads}}',
  },
  followersTooltip: {
    id: 'project.header.followers-tooltip',
    defaultMessage: '{formatted} {count, plural, one {follower} other {followers}}',
  },
})

const router = useRouter()

withDefaults(
  defineProps<{
    project: Project
    member?: boolean
  }>(),
  {
    member: false,
  },
)
</script>
