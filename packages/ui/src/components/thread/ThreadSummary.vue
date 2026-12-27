<template>
  <AutoLink :to="link" class="thread-summary" :class="{ raised: raised }">
    <div class="thread-title-row">
      <span v-if="report" class="thread-title">{{ formatMessage(messages.reportTitle) }}</span>
      <span v-else class="thread-title">{{ formatMessage(messages.title) }}</span>
      <span class="thread-messages">
        {{ formatMessage(messages.messagesCount, { count: thread.messages.length }) }}
        <ChevronRightIcon />
      </span>
    </div>
    <template v-if="displayMessages.length > 0">
      <ThreadMessage
        v-for="message in displayMessages"
        :key="message.id"
        :message="message"
        :report="report"
        :members="members"
        :auth="auth"
        :user-link="userLink"
        :format-relative-time="formatRelativeTime"
        force-compact
        no-links
      />
    </template>
    <span v-else>{{ formatMessage(messages.empty) }}</span>
  </AutoLink>
</template>

<script setup>
import { computed } from 'vue'
import dayjs from 'dayjs'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { ChevronRightIcon } from '@icmods/assets'
import AutoLink from '../base/AutoLink.vue'
import ThreadMessage from './ThreadMessage.vue'

const { formatMessage } = useVIntl()
const messages = defineMessages({
  reportTitle: { id: 'thread.summary.report-title', defaultMessage: 'Report thread' },
  title: { id: 'thread.summary.title', defaultMessage: 'Thread' },
  messagesCount: {
    id: 'thread.summary.messages',
    defaultMessage: '{count} {count, plural, one {message} other {messages}}',
  },
  empty: {
    id: 'thread.summary.empty',
    defaultMessage: 'There are no messages in this thread yet.',
  },
})

const props = defineProps({
  thread: {
    type: Object,
    required: true,
  },
  report: {
    type: Object,
    default: null,
  },
  raised: {
    type: Boolean,
    default: false,
  },
  link: {
    type: String,
    required: true,
  },
  messages: {
    type: Array,
    default: () => [],
  },
  auth: {
    type: Object,
    default: null,
  },
  userLink: {
    type: Function,
    default: (username) => `/user/${username}`,
  },
  formatRelativeTime: {
    type: Function,
    default: null,
  },
})

const members = computed(() => {
  const map = {}
  for (const member of props.thread.members || []) {
    map[member.id] = member
  }
  if (props.auth?.user?.id) {
    map[props.auth.user.id] = props.auth.user
  }
  return map
})

const displayMessages = computed(() => {
  const sortedMessages = (props.thread.messages || [])
    .slice()
    .sort((a, b) => dayjs(a.created) - dayjs(b.created))
  if (props.messages.length > 0) {
    return sortedMessages.filter((msg) => props.messages.includes(msg.id))
  }
  return sortedMessages.length > 0 ? [sortedMessages[sortedMessages.length - 1]] : []
})
</script>

<style lang="scss" scoped>
.thread-summary {
  display: flex;
  flex-direction: column;
  background-color: var(--color-bg);
  padding: var(--spacing-card-bg, 1rem);
  border-radius: var(--size-rounded-card, var(--radius-md));
  border: 1px solid var(--color-divider-dark, var(--color-button-bg));
  gap: var(--spacing-card-sm, 0.5rem);

  .thread-title-row {
    display: flex;
    flex-direction: row;
    align-items: center;

    .thread-title {
      font-weight: bold;
      color: var(--color-heading, var(--color-contrast));
    }

    .thread-messages {
      margin-left: auto;
      display: inline-flex;
      align-items: center;
      color: var(--color-link, var(--color-brand));

      svg {
        vertical-align: top;
      }
    }
  }

  &.raised {
    background-color: var(--color-raised-bg);
  }

  &:hover .thread-title-row,
  &:focus-visible .thread-title-row {
    text-decoration: underline;
    filter: var(--hover-filter);
  }

  &:active .thread-title-row {
    filter: var(--active-filter);
  }
}
</style>
