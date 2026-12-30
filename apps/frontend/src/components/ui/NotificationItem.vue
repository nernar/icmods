<template>
  <div
    class="notification"
    :class="{
      'has-body': hasBody,
      compact: compact,
      read: notification.read,
    }"
  >
    <nuxt-link
      v-if="!type"
      :to="notification.link"
      class="notification__icon backed-svg"
      :class="{ raised: raised }"
    >
      <NotificationIcon />
    </nuxt-link>
    <DoubleIcon v-else class="notification__icon">
      <template #primary>
        <nuxt-link v-if="project" :to="getProjectLink(project)" tabindex="-1">
          <Avatar size="xs" :src="project.icon_url" :raised="raised" no-shadow />
        </nuxt-link>
        <nuxt-link
          v-else-if="organization"
          :to="`/organization/${organization.slug}`"
          tabindex="-1"
        >
          <Avatar size="xs" :src="organization.icon_url" :raised="raised" no-shadow />
        </nuxt-link>
        <nuxt-link v-else-if="user" :to="getUserLink(user)" tabindex="-1">
          <Avatar size="xs" :src="user.avatar_url" :raised="raised" no-shadow />
        </nuxt-link>
        <Avatar v-else size="xs" :raised="raised" no-shadow />
      </template>
      <template #secondary>
        <ModerationIcon
          v-if="type === 'moderator_message' || type === 'status_change'"
          class="moderation-color"
        />
        <InvitationIcon v-else-if="type === 'team_invite' && project" class="creator-color" />
        <InvitationIcon
          v-else-if="type === 'organization_invite' && organization"
          class="creator-color"
        />
        <VersionIcon v-else-if="type === 'project_update' && project && version" />
        <NotificationIcon v-else />
      </template>
    </DoubleIcon>
    <div class="notification__title">
      <template v-if="type === 'project_update' && project && version">
        {{ formatMessage(messages.followedUpdatedPrefix) }}
        <nuxt-link :to="getProjectLink(project)" class="title-link">{{ project.title }}</nuxt-link
        >{{ formatMessage(messages.followedUpdatedSuffix) }}
      </template>
      <template v-else-if="type === 'team_invite' && project && invitedBy">
        <nuxt-link
          :to="`/user/${invitedBy.username}`"
          class="iconified-link title-link inline-flex"
        >
          <Avatar
            :src="invitedBy.avatar_url"
            circle
            size="xxs"
            no-shadow
            :raised="raised"
            class="inline-flex"
          />
          <span class="space">&nbsp;</span>
          <span>{{ invitedBy.username }}</span>
        </nuxt-link>
        <span>
          {{ formatMessage(messages.invitedToJoin) }}
          <nuxt-link :to="getProjectLink(project)" class="title-link">
            {{ project.title }} </nuxt-link
          >.
        </span>
      </template>
      <template v-else-if="type === 'organization_invite' && organization && invitedBy">
        <nuxt-link
          :to="`/user/${invitedBy.username}`"
          class="iconified-link title-link inline-flex"
        >
          <Avatar
            :src="invitedBy.avatar_url"
            circle
            size="xxs"
            no-shadow
            :raised="raised"
            class="inline-flex"
          />
          <span class="space">&nbsp;</span>
          <span>{{ invitedBy.username }}</span>
        </nuxt-link>
        <span>
          {{ formatMessage(messages.invitedToJoin) }}
          <nuxt-link :to="`/organization/${organization.slug}`" class="title-link">
            {{ organization.name }} </nuxt-link
          >.
        </span>
      </template>
      <template v-else-if="type === 'status_change' && project">
        <nuxt-link :to="getProjectLink(project)" class="title-link">
          {{ project.title }}
        </nuxt-link>
        <template v-if="tags.rejectedStatuses.includes(notification.body.new_status)">
          {{ formatMessage(messages.statusRejectedPrefix) }} <Badge :type="notification.body.new_status" />
        </template>
        <template v-else>
          {{ formatMessage(messages.statusUpdatedFrom) }}
          <Badge :type="notification.body.old_status" />
          {{ formatMessage(messages.statusTo) }}
          <Badge :type="notification.body.new_status" />
        </template>
        {{ formatMessage(messages.statusByModerators) }}
      </template>
      <template v-else-if="type === 'moderator_message' && thread && project && !report">
        {{ formatMessage(messages.modMessagePrefix) }}
        <nuxt-link :to="getProjectLink(project)" class="title-link">{{ project.title }}</nuxt-link
        >{{
          notification.grouped_notifs
            ? formatMessage(messages.modMessageReceivedMany)
            : formatMessage(messages.modMessageReceivedOne)
        }}
      </template>
      <template v-else-if="type === 'moderator_message' && thread && report">
        {{ formatMessage(messages.reportReplyPrefix) }}
        <template v-if="version">
          {{ formatMessage(messages.reportReplyVersion) }}
          <nuxt-link :to="getVersionLink(project, version)" class="title-link">
            {{ version.name }}
          </nuxt-link>
          {{ formatMessage(messages.reportReplyOfProject) }}
        </template>
        <nuxt-link v-if="project" :to="getProjectLink(project)" class="title-link">
          {{ project.title }}
        </nuxt-link>
        <nuxt-link v-else-if="user" :to="getUserLink(user)" class="title-link">
          {{ user.username }} </nuxt-link
        >.
      </template>
      <nuxt-link v-else-if="fallbackLink && fallbackLink !== '#'" :to="fallbackLink" class="title-link">
        <span v-if="fallbackTitle">{{ fallbackTitle }}</span>
        <span v-else v-html="renderString(notification.title)" />
      </nuxt-link>
      <span v-else-if="fallbackTitle" class="title-link">{{ fallbackTitle }}</span>
      <span v-else class="title-link" v-html="renderString(notification.title)" />
      <!--      <span v-else class="known-errors">Error reading notification.</span>-->
    </div>
    <div v-if="hasBody" class="notification__body">
      <ThreadSummary
        v-if="type === 'moderator_message' && thread"
        :thread="thread"
        :link="threadLink"
        :raised="raised"
        :messages="getMessages()"
        class="thread-summary"
        :auth="auth"
      />
      <div v-else-if="type === 'project_update'" class="version-list">
        <div
          v-for="notif in (notification.grouped_notifs
            ? [notification, ...notification.grouped_notifs]
            : [notification]
          ).filter((x) => x.extra_data?.version && x.extra_data?.project)"
          :key="notif.id"
          class="version-link"
        >
          <VersionIcon />
          <nuxt-link
            :to="getVersionLink(notif.extra_data.project, notif.extra_data.version)"
            class="text-link"
          >
            {{ notif.extra_data.version.name }}
          </nuxt-link>
          <span class="version-info">
            {{ formatMessage(messages.versionFor) }}
            <Categories
              :categories="notif.extra_data.version.loaders"
              :type="notif.extra_data.project.project_type"
              class="categories"
            />
            {{ $formatVersion(notif.extra_data.version.game_versions) }}
            <span
              v-tooltip="formatDateTime(notif.extra_data.version.date_published)"
              class="date"
            >
              {{ formatRelativeTime(notif.extra_data.version.date_published) }}
            </span>
          </span>
        </div>
      </div>
      <template v-else>
        {{
          notification.text === "Click on the link to read more."
            ? formatMessage(messages.clickToReadMore)
            : notification.text
        }}
      </template>
    </div>
    <span class="notification__date">
      <span v-if="notification.read" class="read-badge inline-flex"> <ReadIcon /> {{ formatMessage(messages.read) }} </span>
      <span
        v-tooltip="formatDateTime(notification.created)"
        class="inline-flex"
      >
        <CalendarIcon class="mr-1" /> {{ formatMessage(messages.received, { ago: formatRelativeTime(notification.created) }) }}
      </span>
    </span>
    <div v-if="compact" class="notification__actions">
      <template v-if="type === 'team_invite' || type === 'organization_invite'">
        <button
          v-tooltip="formatMessage(messages.accept)"
          class="iconified-button square-button brand-button button-transparent"
          @click="
            () => {
              acceptTeamInvite(notification.body.team_id);
              read();
            }
          "
        >
          <CheckIcon />
        </button>
        <button
          v-tooltip="formatMessage(messages.decline)"
          class="iconified-button square-button danger-button button-transparent"
          @click="
            () => {
              removeSelfFromTeam(notification.body.team_id);
              read();
            }
          "
        >
          <CrossIcon />
        </button>
      </template>
      <button
        v-else-if="!notification.read"
        v-tooltip="formatMessage(messages.markRead)"
        class="iconified-button square-button button-transparent"
        @click="read()"
      >
        <CrossIcon />
      </button>
    </div>
    <div v-else class="notification__actions">
      <div v-if="type !== null" class="input-group">
        <template
          v-if="(type === 'team_invite' || type === 'organization_invite') && !notification.read"
        >
          <button
            class="iconified-button brand-button"
            @click="
              () => {
                acceptTeamInvite(notification.body.team_id);
                read();
              }
            "
          >
            <CheckIcon /> {{ formatMessage(messages.accept) }}
          </button>
          <button
            class="iconified-button danger-button"
            @click="
              () => {
                removeSelfFromTeam(notification.body.team_id);
                read();
              }
            "
          >
            <CrossIcon /> {{ formatMessage(messages.decline) }}
          </button>
        </template>
        <button
          v-else-if="!notification.read"
          class="iconified-button"
          :class="{ 'raised-button': raised }"
          @click="read()"
        >
          <CheckIcon /> {{ formatMessage(messages.markRead) }}
        </button>
        <CopyCode v-if="flags.developerMode" :text="notification.id" />
      </div>
      <div v-else class="input-group">
        <nuxt-link
          v-if="notification.link && notification.link !== '#'"
          class="iconified-button"
          :class="{ 'raised-button': raised }"
          :to="notification.link"
          target="_blank"
        >
          <ExternalIcon />
          {{ formatMessage(messages.openLink) }}
        </nuxt-link>
        <button
          v-for="(action, actionIndex) in notification.actions"
          :key="actionIndex"
          class="iconified-button"
          :class="{ 'raised-button': raised }"
          @click="performAction(notification, actionIndex)"
        >
          <CheckIcon v-if="action.title === 'Accept'" />
          <CrossIcon v-else-if="action.title === 'Deny'" />
          {{
            action.title === "Accept"
              ? formatMessage(messages.accept)
              : action.title === "Deny"
                ? formatMessage(messages.decline)
                : action.title
          }}
        </button>
        <button
          v-if="notification.actions.length === 0 && !notification.read"
          class="iconified-button"
          :class="{ 'raised-button': raised }"
          @click="performAction(notification, null)"
        >
          <CheckIcon /> {{ formatMessage(messages.markRead) }}
        </button>
        <CopyCode v-if="flags.developerMode" :text="notification.id" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { useDateFormat } from "@icmods/ui";
import { renderString } from "@icmods/utils";
import InvitationIcon from "~/assets/images/utils/user-plus.svg?component";
import ModerationIcon from "~/assets/images/sidebar/admin.svg?component";
import NotificationIcon from "~/assets/images/sidebar/notifications.svg?component";
import ReadIcon from "~/assets/images/utils/check-circle.svg?component";
import CalendarIcon from "~/assets/images/utils/calendar.svg?component";
import VersionIcon from "~/assets/images/utils/version.svg?component";
import CheckIcon from "~/assets/images/utils/check.svg?component";
import CrossIcon from "~/assets/images/utils/x.svg?component";
import ExternalIcon from "~/assets/images/utils/external.svg?component";
import ThreadSummary from "~/components/ui/thread/ThreadSummary.vue";
import { getProjectLink, getVersionLink } from "~/helpers/projects.js";
import { getUserLink } from "~/helpers/users.js";
import { acceptTeamInvite, removeSelfFromTeam } from "~/helpers/teams.js";
import { markAsRead } from "~/helpers/notifications.js";
import DoubleIcon from "~/components/ui/DoubleIcon.vue";
import Avatar from "~/components/ui/Avatar.vue";
import Badge from "~/components/ui/Badge.vue";
import CopyCode from "~/components/ui/CopyCode.vue";
import Categories from "~/components/ui/search/Categories.vue";

const { formatMessage } = useVIntl();
const { formatDateTime, formatRelativeTime } = useDateFormat();
const messages = defineMessages({
  followedUpdatedPrefix: { id: "notification.followed-updated.prefix", defaultMessage: "A project you follow," },
  followedUpdatedSuffix: { id: "notification.followed-updated.suffix", defaultMessage: ", has been updated:" },
  invitedToJoin: { id: "notification.invited-to-join", defaultMessage: "has invited you to join" },
  statusRejectedPrefix: { id: "notification.status.rejected-prefix", defaultMessage: "has been" },
  statusUpdatedFrom: { id: "notification.status.updated-from", defaultMessage: "updated from" },
  statusTo: { id: "notification.status.to", defaultMessage: "to" },
  statusByModerators: { id: "notification.status.by-moderators", defaultMessage: "by the moderators." },
  modMessagePrefix: { id: "notification.mod-message.prefix", defaultMessage: "Your project," },
  modMessageReceivedMany: { id: "notification.mod-message.received-many", defaultMessage: ", has received messages from the moderators." },
  modMessageReceivedOne: { id: "notification.mod-message.received-one", defaultMessage: ", has received a message from the moderators." },
  reportReplyPrefix: { id: "notification.report-reply.prefix", defaultMessage: "A moderator replied to your report of" },
  reportReplyVersion: { id: "notification.report-reply.version", defaultMessage: "version" },
  reportReplyOfProject: { id: "notification.report-reply.of-project", defaultMessage: "of project" },
  versionFor: { id: "notification.version.for", defaultMessage: "for" },
  read: { id: "notification.read", defaultMessage: "Read" },
  received: { id: "notification.received", defaultMessage: "Received {ago}" },
  accept: { id: "notification.action.accept", defaultMessage: "Accept" },
  decline: { id: "notification.action.decline", defaultMessage: "Decline" },
  markRead: { id: "notification.action.mark-read", defaultMessage: "Mark as read" },
  openLink: { id: "notification.action.open-link", defaultMessage: "Open link" },
  errorMarkRead: { id: "notification.error.mark-read", defaultMessage: "Error marking notification as read" },
  errorGeneric: { id: "notification.error.generic", defaultMessage: "An error occurred" },
  fallbackModeratorMessage: { id: "notification.fallback.moderator-message", defaultMessage: "A moderator has sent you a message!" },
  fallbackStatusChange: { id: "notification.fallback.status-change", defaultMessage: "Project status has changed" },
  fallbackProjectUpdate: { id: "notification.fallback.project-update", defaultMessage: "A project you follow has been updated!" },
  fallbackTeamInvite: { id: "notification.fallback.team-invite", defaultMessage: "You have been invited to join a team!" },
  fallbackOrganizationInvite: { id: "notification.fallback.organization-invite", defaultMessage: "You have been invited to join an organization!" },
  clickToReadMore: { id: "notification.fallback.read-more", defaultMessage: "Click on the link to read more." },
});
const app = useNuxtApp();
const emit = defineEmits(["update:notifications"]);

const props = defineProps({
  notification: {
    type: Object,
    required: true,
  },
  notifications: {
    type: Array,
    required: true,
  },
  raised: {
    type: Boolean,
    default: false,
  },
  compact: {
    type: Boolean,
    default: false,
  },
  auth: {
    type: Object,
    required: true,
  },
});

const flags = useFeatureFlags();
const tags = useTags();

const type = computed(() =>
  !props.notification.body || props.notification.body.type === "legacy_markdown"
    ? null
    : props.notification.body.type,
);
const thread = computed(() => props.notification.extra_data?.thread);
const report = computed(() => props.notification.extra_data?.report);
const project = computed(() => props.notification.extra_data?.project);
const version = computed(() => props.notification.extra_data?.version);
const user = computed(() => props.notification.extra_data?.user);
const organization = computed(() => props.notification.extra_data?.organization);
const invitedBy = computed(() => props.notification.extra_data?.invited_by);

const fallbackTitle = computed(() => {
  switch (type.value) {
    case "moderator_message":
      return formatMessage(messages.fallbackModeratorMessage);
    case "status_change":
      return formatMessage(messages.fallbackStatusChange);
    case "project_update":
      return formatMessage(messages.fallbackProjectUpdate);
    case "team_invite":
      return formatMessage(messages.fallbackTeamInvite);
    case "organization_invite":
      return formatMessage(messages.fallbackOrganizationInvite);
    default:
      return null;
  }
});

const threadLink = computed(() => {
  if (report.value?.id) {
    return `/dashboard/report/${report.value.id}`;
  } else if (props.notification.body?.report_id) {
    return `/dashboard/report/${props.notification.body.report_id}`;
  } else if (project.value) {
    return `${getProjectLink(project.value)}/moderation#messages`;
  }
  return "#";
});

const fallbackLink = computed(() => {
  if (type.value === "moderator_message") {
    if (props.notification.body?.report_id) {
      return `/dashboard/report/${props.notification.body.report_id}`;
    }
    if (threadLink.value !== "#") {
      return threadLink.value;
    }
  }
  return props.notification.link;
});

const hasBody = computed(() => !type.value || thread.value || type.value === "project_update");

async function read() {
  try {
    const ids = [
      props.notification.id,
      ...(props.notification.grouped_notifs
        ? props.notification.grouped_notifs.map((notif) => notif.id)
        : []),
    ];
    const updateNotifs = await markAsRead(ids);
    const newNotifs = updateNotifs(props.notifications);
    emit("update:notifications", newNotifs);
  } catch (err) {
    app.$notify({
      group: "main",
      title: formatMessage(messages.errorMarkRead),
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }
}

async function performAction(notification, actionIndex) {
  startLoading();
  try {
    await read();

    if (actionIndex !== null) {
      await useBaseFetch(`${notification.actions[actionIndex].action_route[1]}`, {
        method: notification.actions[actionIndex].action_route[0].toUpperCase(),
      });
    }
  } catch (err) {
    app.$notify({
      group: "main",
      title: formatMessage(messages.errorGeneric),
      text: err?.data?.description || err,
      type: "error",
    });
  }
  stopLoading();
}

function getMessages() {
  const messages = [];
  if (props.notification.body.message_id) {
    messages.push(props.notification.body.message_id);
  }
  if (props.notification.grouped_notifs) {
    for (const notif of props.notification.grouped_notifs) {
      if (notif.body.message_id) {
        messages.push(notif.body.message_id);
      }
    }
  }
  return messages;
}
</script>

<style lang="scss" scoped>
.notification {
  display: grid;
  grid-template:
    "icon title actions"
    "date date actions";
  grid-template-columns: min-content 1fr auto;
  grid-template-rows: min-content min-content;
  gap: var(--spacing-card-sm);

  &.compact {
    grid-template:
      "icon title actions"
      "date date date";
    grid-template-columns: min-content 1fr auto;
    grid-template-rows: auto min-content;
  }

  &.has-body {
    grid-template:
      "icon title actions"
      "body body actions"
      "date date actions";
    grid-template-columns: min-content 1fr auto;
    grid-template-rows: min-content auto min-content;

    &.compact {
      grid-template:
        "icon title actions"
        "body body body"
        "date date date";
      grid-template-columns: min-content 1fr auto;
      grid-template-rows: min-content auto min-content;
    }
  }

  .label__title,
  .label__description,
  h1,
  h2,
  h3,
  h4,
  :deep(p) {
    margin: 0 !important;
  }

  .notification__icon {
    grid-area: icon;
  }

  .notification__title {
    grid-area: title;
    color: var(--color-heading);
    margin-block: auto;
    display: inline-block;
    vertical-align: middle;
    line-height: 1.25rem;

    .iconified-link {
      display: inline;

      img {
        vertical-align: middle;
        position: relative;
        top: -2px;
      }
    }
  }
  .notification__body {
    grid-area: body;

    .version-list {
      margin: 0;
      padding: 0;
      list-style-type: none;
      display: flex;
      flex-direction: column;
      flex-wrap: wrap;
      gap: var(--spacing-card-sm);
      grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));

      .version-link {
        display: flex;
        flex-direction: row;
        gap: var(--spacing-card-xs);
        align-items: center;
        flex-wrap: wrap;

        .version-info {
          display: contents;

          :deep(span) {
            color: var(--color-text);
          }

          .date {
            color: var(--color-text-secondary);
            font-size: var(--font-size-sm);
          }
        }
      }
    }
  }

  .notification__date {
    grid-area: date;
    color: var(--color-text-secondary);

    svg {
      vertical-align: top;
    }

    .read-badge {
      font-weight: bold;
      color: var(--color-text);
      margin-right: var(--spacing-card-xs);
    }
  }

  .notification__actions {
    grid-area: actions;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    align-self: flex-start;
    justify-self: end;
    gap: var(--spacing-card-sm);

    .input-group {
      display: grid;
      grid-auto-flow: column;
      grid-template-rows: repeat(2, auto);
      align-items: stretch;
      gap: 0.5rem;

      .iconified-button {
        width: 100%;
        justify-content: flex-start;
      }

      @media screen and (max-width: 640px) {
        grid-auto-flow: row;
        grid-template-rows: none;
        grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr));
      }
    }
  }

  &.compact .notification__actions {
    flex-direction: row;
    align-items: center;
  }

  @media screen and (max-width: 640px) {
    &:not(.compact) {
      grid-template:
        "icon title"
        "actions actions"
        "date date";
      grid-template-columns: min-content 1fr;

      &.has-body {
        grid-template:
          "icon title"
          "body body"
          "actions actions"
          "date date";
        grid-template-columns: min-content 1fr;
      }

      .notification__actions {
        justify-self: stretch;
        width: 100%;
      }
    }
  }

  .notification__actions .iconified-button.square-button svg {
    margin-right: 0;
  }

  .unknown-type {
    color: var(--color-red);
  }

  .title-link {
    &:not(:hover) {
      text-decoration: none;
    }
    font-weight: bold;
  }

  .moderation-color {
    color: var(--color-orange);
  }

  .creator-color {
    color: var(--color-blue);
  }
}
</style>
