<template>
  <div class="flex flex-col gap-3">
    <h2 class="text-lg m-0">{{ formatMessage(messages.title) }}</h2>
    <div class="flex flex-col gap-3 font-semibold [&>div]:flex [&>div]:gap-2 [&>div]:items-center">
      <div>
        <BookTextIcon aria-hidden="true" />
        <div>
          {{ formatMessage(messages.licensedLabel) }}
          <a
            v-if="project.license.url"
            class="text-link hover:underline"
            :href="project.license.url"
            :target="linkTarget"
            rel="noopener nofollow ugc"
          >
            {{ licenseIdDisplay }}
            <ExternalIcon aria-hidden="true" class="external-icon ml-1 mt-[-1px] inline" />
          </a>
          <span
            v-else-if="
              project.license.id === 'LicenseRef-All-Rights-Reserved' ||
              !project.license.id.includes('LicenseRef')
            "
          >
            {{ licenseIdDisplay }}
          </span>
          <span v-else>{{ licenseIdDisplay }}</span>
        </div>
      </div>
      <div
        v-if="aiUsageKind"
        v-tooltip="aiUsageTooltip"
        class="cursor-help"
        :style="aiUsageKind === 'created' ? 'color: var(--color-orange)' : undefined"
      >
        <SparklesIcon aria-hidden="true" />
        <div>
          {{ aiUsageLabel }}
        </div>
      </div>
      <div
        v-if="project.approved"
        v-tooltip="formatDateTooltip(project.approved)"
      >
        <CalendarIcon aria-hidden="true" />
        <div>
          {{ formatMessage(messages.published, { date: publishedDate }) }}
        </div>
      </div>
      <div v-else v-tooltip="formatDateTooltip(project.published)">
        <CalendarIcon aria-hidden="true" />
        <div>
          {{ formatMessage(messages.created, { date: createdDate }) }}
        </div>
      </div>
      <div
        v-if="project.status === 'processing' && project.queued"
        v-tooltip="formatDateTooltip(project.queued)"
      >
        <ScaleIcon aria-hidden="true" />
        <div>
          {{ formatMessage(messages.submitted, { date: submittedDate }) }}
        </div>
      </div>
      <div
        v-if="hasVersions && project.updated"
        v-tooltip="formatDateTooltip(project.updated)"
      >
        <VersionIcon aria-hidden="true" />
        <div>
          {{ formatMessage(messages.updated, { date: updatedDate }) }}
        </div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { BookTextIcon, CalendarIcon, ScaleIcon, SparklesIcon, VersionIcon, ExternalIcon } from '@icmods/assets'
import { useVIntl, defineMessages } from '@vintl/vintl'
import { computed } from 'vue'
import dayjs from 'dayjs'
import { commonMessages } from '../../utils/common-messages'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  title: {
    id: 'project.about.details.title',
    defaultMessage: 'Details',
  },
  licensed: {
    id: 'project.about.details.licensed',
    defaultMessage: 'Licensed {license}',
  },
  licensedLabel: {
    id: 'project.about.details.licensed-label',
    defaultMessage: 'Licensed',
  },
  unknownDate: {
    id: 'project.about.details.unknown-date',
    defaultMessage: 'unknown',
  },
  created: {
    id: 'project.about.details.created',
    defaultMessage: 'Created {date}',
  },
  submitted: {
    id: 'project.about.details.submitted',
    defaultMessage: 'Submitted {date}',
  },
  published: {
    id: 'project.about.details.published',
    defaultMessage: 'Published {date}',
  },
  updated: {
    id: 'project.about.details.updated',
    defaultMessage: 'Updated {date}',
  },
  aiDriven: {
    id: 'project.about.details.ai_usage.ai_driven',
    defaultMessage: 'Assisted with AI',
  },
  aiDrivenTooltip: {
    id: 'project.about.details.ai_usage.ai_driven.tooltip',
    defaultMessage: 'Development of this project is assisted by AI tools.',
  },
  vibecode: {
    id: 'project.about.details.ai_usage.vibecode',
    defaultMessage: 'Created with AI',
  },
  vibecodeTooltip: {
    id: 'project.about.details.ai_usage.vibecode.tooltip',
    defaultMessage: 'This project was primarily created using AI code generation.',
  },
})

const props = defineProps<{
  project: {
    id: string
    published: string
    updated: string
    approved: string
    queued: string
    status: string
    ai_usage?: 'none' | 'ai-driven' | 'vibecode' | 'dumpcode'
    license: {
      id: string
      url: string
    }
  }
  linkTarget: string
  hasVersions: boolean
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

function formatDateTooltip(value?: string) {
  if (!value) return formatMessage(messages.unknownDate)
  const date = new Date(value)
  return formatMessage(commonMessages.dateAtTimeTooltip, { date, time: date })
}

const createdDate = computed(() =>
  props.project.published ? dayjs(props.project.published).fromNow() : formatMessage(messages.unknownDate),
)
const submittedDate = computed(() =>
  props.project.queued ? dayjs(props.project.queued).fromNow() : formatMessage(messages.unknownDate),
)
const publishedDate = computed(() =>
  props.project.approved ? dayjs(props.project.approved).fromNow() : formatMessage(messages.unknownDate),
)
const updatedDate = computed(() =>
  props.project.updated ? dayjs(props.project.updated).fromNow() : formatMessage(messages.unknownDate),
)

const licenseIdDisplay = computed(() => {
  const id = props.project.license.id

  if (id === 'LicenseRef-All-Rights-Reserved') {
    return 'ARR'
  } else if (id.includes('LicenseRef')) {
    return id.replaceAll('LicenseRef-', '').replaceAll('-', ' ')
  } else {
    return id
  }
})
</script>
