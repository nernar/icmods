<template>
  <div
    class="message"
    :class="{
      'has-body': message.body.type === 'text' && !forceCompact,
      'no-actions': noLinks,
      private: message.body.private,
    }"
  >
    <template v-if="members[message.author_id]">
      <AutoLink
        class="message__icon"
        :to="noLinks ? '' : userLink(members[message.author_id].username)"
        tabindex="-1"
        aria-hidden="true"
      >
        <Avatar
          class="message__icon"
          :src="members[message.author_id].avatar_url"
          circle
          :raised="raised"
        />
      </AutoLink>
      <span :class="`message__author role-${members[message.author_id].role}`">
        <LockIcon
          v-if="message.body.private"
          v-tooltip="formatMessage(messages.onlyModerators)"
          class="private-icon"
        />
        <AutoLink :to="noLinks ? '' : userLink(members[message.author_id].username)">
          {{ members[message.author_id].username }}
        </AutoLink>
        <ScaleIcon
          v-if="members[message.author_id].role === 'moderator'"
          v-tooltip="formatMessage(messages.moderator)"
        />
        <IcmodsIcon
          v-else-if="members[message.author_id].role === 'admin'"
          v-tooltip="formatMessage(messages.horizonTeam)"
        />
        <MicrophoneIcon
          v-if="report && message.author_id === report.reporterUser?.id"
          v-tooltip="formatMessage(messages.reporter)"
          class="reporter-icon"
        />
      </span>
    </template>
    <template v-else>
      <div class="message__icon backed-svg circle moderation-color" :class="{ raised: raised }">
        <ScaleIcon />
      </div>
      <span class="message__author moderation-color">
        {{ formatMessage(messages.moderator) }}
        <ScaleIcon v-tooltip="formatMessage(messages.moderator)" />
      </span>
    </template>
    <div
      v-if="message.body.type === 'text'"
      class="message__body markdown-body"
      v-html="formattedMessage"
    />
    <div v-else class="message__body status-message">
      <span v-if="message.body.type === 'deleted'">
        {{ formatMessage(messages.deletedMessage) }}
      </span>
      <template v-else-if="message.body.type === 'status_change'">
        <span v-if="message.body.new_status === 'processing'">
          {{ formatMessage(messages.submittedForReview) }}
        </span>
        <span v-else>
          {{ formatMessage(messages.changedStatusPrefix) }}
          <Badge :type="message.body.old_status" />
          {{ formatMessage(messages.changedStatusTo) }}
          <Badge :type="message.body.new_status" />.
        </span>
      </template>
      <span v-else-if="message.body.type === 'thread_closure'">{{
        formatMessage(messages.closedThread)
      }}</span>
      <span v-else-if="message.body.type === 'thread_reopen'">{{
        formatMessage(messages.reopenedThread)
      }}</span>
    </div>
    <span class="message__date">
      <span
        v-tooltip="
          formatMessage(commonMessages.dateAtTimeTooltip, {
            date: new Date(message.created),
            time: new Date(message.created),
          })
        "
      >
        {{ timeSincePosted }}
      </span>
    </span>
    <div v-if="canDeleteMessage" class="message__actions">
      <OverflowMenu
        class="btn btn-transparent icon-only"
        :options="[
          {
            id: 'delete',
            action: () => deleteMessage(),
            color: 'red',
            hoverFilled: true,
          },
        ]"
      >
        <MoreHorizontalIcon />
        <template #delete> <TrashIcon /> {{ formatMessage(messages.delete) }} </template>
      </OverflowMenu>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/ru'
import 'dayjs/locale/en'
import { useVIntl, defineMessages } from '@vintl/vintl'
import {
  MoreHorizontalIcon,
  TrashIcon,
  MicrophoneIcon,
  LockIcon,
  IcmodsIcon,
  ScaleIcon,
} from '@icmods/assets'
import { renderString } from '@icmods/utils'
import { commonMessages } from '../../utils/common-messages'
import AutoLink from '../base/AutoLink.vue'
import Avatar from '../base/Avatar.vue'
import Badge from '../base/Badge.vue'
import OverflowMenu from '../base/OverflowMenu.vue'

dayjs.extend(relativeTime)

const STAFF_ROLES = ['moderator', 'admin']

const vintl = useVIntl()
const { formatMessage } = vintl

const messages = defineMessages({
  onlyModerators: {
    id: 'thread.message.only-moderators',
    defaultMessage: 'Only visible to moderators',
  },
  moderator: {
    id: 'thread.message.moderator',
    defaultMessage: 'Moderator',
  },
  horizonTeam: {
    id: 'thread.message.horizon-team',
    defaultMessage: 'Horizon Team',
  },
  reporter: {
    id: 'thread.message.reporter',
    defaultMessage: 'Reporter',
  },
  deletedMessage: {
    id: 'thread.message.deleted',
    defaultMessage: 'posted a message that has been deleted.',
  },
  submittedForReview: {
    id: 'thread.message.submitted-for-review',
    defaultMessage: 'submitted the project for review.',
  },
  changedStatusPrefix: {
    id: 'thread.message.changed-status-prefix',
    defaultMessage: "changed the project's status from",
  },
  changedStatusTo: {
    id: 'thread.message.changed-status-to',
    defaultMessage: 'to',
  },
  closedThread: {
    id: 'thread.message.closed-thread',
    defaultMessage: 'closed the thread.',
  },
  reopenedThread: {
    id: 'thread.message.reopened-thread',
    defaultMessage: 'reopened the thread.',
  },
  delete: {
    id: 'thread.message.delete',
    defaultMessage: 'Delete',
  },
  sentImage: {
    id: 'thread.message.sent-image',
    defaultMessage: 'sent an image.',
  },
  sentMessage: {
    id: 'thread.message.sent-message',
    defaultMessage: 'sent a message.',
  },
})

const props = defineProps({
  message: {
    type: Object,
    required: true,
  },
  report: {
    type: Object,
    default: null,
  },
  members: {
    type: Object,
    default: () => ({}),
  },
  forceCompact: {
    type: Boolean,
    default: false,
  },
  noLinks: {
    type: Boolean,
    default: false,
  },
  raised: {
    type: Boolean,
    default: false,
  },
  auth: {
    type: Object,
    default: null,
  },
  userLink: {
    type: Function,
    default: (username) => `/user/${username}`,
  },
  onDelete: {
    type: Function,
    default: null,
  },
  formatRelativeTime: {
    type: Function,
    default: null,
  },
})

const emit = defineEmits(['update-thread', 'delete-message'])

const canDeleteMessage = computed(() => {
  const user = props.auth?.user
  if (!user || !props.onDelete) return false
  return STAFF_ROLES.includes(user.role) && props.message.author_id === user.id
})

const formattedMessage = computed(() => {
  const body = renderString(props.message.body.body)
  if (props.forceCompact) {
    const hasImage = body.includes('<img')
    const noHtml = body.replace(/<\/?[^>]+(>|$)/g, '')
    if (noHtml.trim()) {
      return noHtml
    } else if (hasImage) {
      return formatMessage(messages.sentImage)
    } else {
      return formatMessage(messages.sentMessage)
    }
  }
  return body
})

const timeSincePosted = computed(() => {
  if (props.formatRelativeTime) {
    return props.formatRelativeTime(props.message.created)
  }
  const locale = String(vintl.locale || '').toLowerCase().startsWith('ru') ? 'ru' : 'en'
  return dayjs(props.message.created).locale(locale).fromNow()
})

async function deleteMessage() {
  if (props.onDelete) {
    await props.onDelete(props.message.id)
    emit('update-thread')
  } else {
    emit('delete-message', props.message.id)
  }
}
</script>

<style lang="scss" scoped>
.message {
  --gap-size: var(--spacing-card-xs, 0.375rem);
  display: flex;
  flex-direction: row;
  gap: var(--gap-size);
  flex-wrap: wrap;
  align-items: center;
  border-radius: var(--size-rounded-card, var(--radius-md));
  padding: var(--spacing-card-md, 1rem);
  word-break: break-word;

  .avatar,
  .backed-svg {
    --size: 1.5rem;
  }

  &.has-body {
    --gap-size: var(--spacing-card-sm, 0.5rem);
    display: grid;
    grid-template:
      'icon author actions'
      'icon body actions'
      'date date date';
    grid-template-columns: min-content auto 1fr;
    column-gap: var(--gap-size);
    row-gap: var(--spacing-card-xs, 0.375rem);

    .message__icon {
      margin-bottom: auto;
    }

    .avatar,
    .backed-svg {
      --size: 3rem;
    }
  }

  &:not(.no-actions):hover,
  &:not(.no-actions):focus-within {
    background-color: var(--color-table-alternate-row, var(--color-button-bg));

    .message__actions {
      opacity: 1;
    }
  }

  &.no-actions {
    padding: 0;

    .message__actions {
      display: none;
    }
  }
}

.message__icon {
  grid-area: icon;
}

.message__author {
  grid-area: author;
  font-weight: bold;
  display: flex;
  gap: var(--spacing-card-xs, 0.375rem);
  align-items: center;
  flex-wrap: wrap;
  flex-shrink: 0;

  svg {
    width: 1rem;
    height: 1rem;
  }
}

.message__date {
  grid-area: date;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary, var(--color-secondary));
}

.message__actions {
  grid-area: actions;
  margin-left: auto;

  @media (hover: hover) {
    opacity: 0;
  }
}

.message__body {
  grid-area: body;
}

.status-message > span {
  display: flex;
  align-items: center;
  gap: var(--spacing-card-xs, 0.375rem);
  flex-wrap: wrap;
}

a {
  display: flex;
  align-items: center;
  text-decoration: none;
}

a:focus-visible + .message__author a,
a:hover + .message__author a,
.message__author a:focus-visible,
.message__author a:hover {
  text-decoration: underline;
  filter: var(--hover-filter);
}

a:active + .message__author a,
.message__author a:active {
  filter: var(--active-filter);
}

.moderation-color,
.role-moderator {
  color: var(--color-orange);
}

.role-admin {
  color: var(--color-brand);
}

.reporter-icon {
  color: var(--color-purple);
}

.private-icon {
  color: var(--color-gray);
}

@media screen and (min-width: 600px) {
  .message.has-body {
    grid-template:
      'icon author actions'
      'icon body actions'
      'date date date';
    grid-template-columns: min-content auto 1fr;
  }
}

@media screen and (min-width: 1024px) {
  .message.has-body {
    grid-template:
      'icon author date actions'
      'icon body body actions';
    grid-template-columns: min-content auto 1fr;
    grid-template-rows: min-content 1fr auto;
  }
}

.private {
  color: var(--color-icon, var(--color-secondary));
}
</style>
