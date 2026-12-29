<template>
  <div class="report">
    <div v-if="report.item_type === 'project' && report.project" class="item-info">
      <nuxt-link
        :to="`/${$getProjectTypeForUrl(report.project.project_type, report.project.loaders)}/${
          report.project.slug
        }`"
        class="iconified-stacked-link"
      >
        <Avatar :src="report.project.icon_url" size="xs" no-shadow :raised="raised" />
        <div class="stacked">
          <span class="title">{{ report.project.title }}</span>
          <span>{{
            $formatProjectType(
              $getProjectTypeForUrl(report.project.project_type, report.project.loaders),
            )
          }}</span>
        </div>
      </nuxt-link>
    </div>
    <div v-else-if="report.item_type === 'user' && report.user" class="item-info">
      <nuxt-link :to="`/user/${report.user.username}`" class="iconified-stacked-link">
        <Avatar :src="report.user.avatar_url" circle size="xs" no-shadow :raised="raised" />
        <div class="stacked">
          <span class="title">{{ report.user.username }}</span>
          <span>{{ formatMessage(messages.user) }}</span>
        </div>
      </nuxt-link>
    </div>
    <div
      v-else-if="report.item_type === 'version' && report.version && report.project"
      class="item-info"
    >
      <nuxt-link
        :to="`/project/${report.project.slug}/version/${report.version.id}`"
        class="iconified-link"
      >
        <div class="backed-svg" :class="{ raised: raised }"><VersionIcon /></div>
        <span class="title">{{ report.version.name }}</span>
      </nuxt-link>
      {{ formatMessage(messages.of) }}
      <nuxt-link :to="`/project/${report.project.slug}`" class="iconified-stacked-link">
        <Avatar :src="report.project.icon_url" size="xs" no-shadow :raised="raised" />
        <div class="stacked">
          <span class="title">{{ report.project.title }}</span>
          <span>{{
            $formatProjectType(
              $getProjectTypeForUrl(report.project.project_type, report.project.loaders),
            )
          }}</span>
        </div>
      </nuxt-link>
    </div>
    <div
      v-else-if="
        report.item_type === 'project' ||
        report.item_type === 'user' ||
        report.item_type === 'version'
      "
      class="item-info"
    >
      <div class="backed-svg" :class="{ raised: raised }"><UnknownIcon /></div>
      <span>{{ formatMessage(messages.unavailableItem) }}</span>
    </div>
    <div v-else class="item-info">
      <div class="backed-svg" :class="{ raised: raised }"><UnknownIcon /></div>
      <span>{{ formatMessage(messages.unknownType) }}</span>
    </div>
    <div class="report-type">
      <Badge v-if="report.closed" type="closed" />
      <Badge :type="formatReportReason(report.report_type)" color="orange" />
    </div>
    <div v-if="showMessage" class="markdown-body" v-html="renderHighlightedString(report.body)" />
    <ThreadSummary
      v-if="thread"
      :thread="thread"
      class="thread-summary"
      :raised="raised"
      :link="`/${moderation ? 'moderation' : 'dashboard'}/report/${report.id}`"
      :auth="auth"
    />
    <div class="reporter-info">
      <ReportIcon class="inline-svg" /> {{ formatMessage(messages.reportedBy) }}
      <span v-if="!report.reporterUser">{{ formatMessage(messages.unknownUser) }}</span>
      <span v-else-if="auth.user?.id === report.reporterUser.id">{{
        formatMessage(messages.you)
      }}</span>
      <nuxt-link v-else :to="`/user/${report.reporterUser.username}`" class="iconified-link">
        <Avatar
          :src="report.reporterUser.avatar_url"
          circle
          size="xxs"
          no-shadow
          :raised="raised"
        />
        <span>{{ report.reporterUser.username }}</span>
      </nuxt-link>

      <span v-tooltip="formatDateTime(report.created)">{{
        formatRelativeTime(report.created)
      }}</span>
      <CopyCode v-if="flags.developerMode" :text="report.id" class="report-id" />
    </div>
  </div>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { useDateFormat } from "@icmods/ui";
import { renderHighlightedString } from "@icmods/utils";
import Avatar from "~/components/ui/Avatar.vue";
import Badge from "~/components/ui/Badge.vue";
import ReportIcon from "~/assets/images/utils/report.svg?component";
import UnknownIcon from "~/assets/images/utils/unknown.svg?component";
import VersionIcon from "~/assets/images/utils/version.svg?component";
import ThreadSummary from "~/components/ui/thread/ThreadSummary.vue";
import CopyCode from "~/components/ui/CopyCode.vue";

defineProps({
  report: {
    type: Object,
    required: true,
  },
  raised: {
    type: Boolean,
    default: false,
  },
  thread: {
    type: Object,
    default: null,
  },
  showMessage: {
    type: Boolean,
    default: true,
  },
  moderation: {
    type: Boolean,
    default: false,
  },
  auth: {
    type: Object,
    required: true,
  },
});

const { formatMessage } = useVIntl();
const { formatDateTime, formatRelativeTime } = useDateFormat();
const messages = defineMessages({
  user: { id: "report.info.user", defaultMessage: "User" },
  of: { id: "report.info.of", defaultMessage: "of" },
  unknownType: { id: "report.info.unknown-type", defaultMessage: "Unknown report type" },
  reportedFor: { id: "report.info.reported-for", defaultMessage: "Reported for {type}" },
  reportedBy: { id: "report.info.reported-by", defaultMessage: "Reported by" },
  you: { id: "report.info.you", defaultMessage: "you" },
  unavailableItem: { id: "report.info.unavailable-item", defaultMessage: "Item unavailable" },
  unknownUser: { id: "report.info.unknown-user", defaultMessage: "Unknown user" },
  typeSpam: { id: "report.info.type.spam", defaultMessage: "Reported for spam" },
  typeCopyright: { id: "report.info.type.copyright", defaultMessage: "Reported for copyright violation" },
  typeInappropriate: { id: "report.info.type.inappropriate", defaultMessage: "Reported for inappropriate content" },
  typeMalicious: { id: "report.info.type.malicious", defaultMessage: "Reported for malicious content" },
  typeNameSquatting: { id: "report.info.type.name-squatting", defaultMessage: "Reported for name squatting" },
});
const formatReportReason = (value) => {
  if (value === "spam") return formatMessage(messages.typeSpam);
  if (value === "copyright") return formatMessage(messages.typeCopyright);
  if (value === "inappropriate") return formatMessage(messages.typeInappropriate);
  if (value === "malicious") return formatMessage(messages.typeMalicious);
  if (value === "name-squatting") return formatMessage(messages.typeNameSquatting);
  if (!value) return "";
  return formatMessage(messages.reportedFor, { type: value });
};
const flags = useFeatureFlags();
</script>

<style lang="scss" scoped>
.report {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-sm);
  flex-wrap: wrap;

  .report-type {
    grid-area: type;
    display: flex;
    flex-direction: row;
    gap: var(--spacing-card-sm);
    margin-top: var(--spacing-card-xs);
  }

  .item-info {
    display: flex;
    align-items: center;
    gap: var(--spacing-card-xs);
    color: var(--color-heading);
    grid-area: title;

    img,
    .backed-svg {
      margin-right: var(--spacing-card-xs);

    }
  }

  .markdown-body {
    grid-area: body;
  }

  .reporter-info {
    grid-area: reporter;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--spacing-card-xs);
    color: var(--color-text-secondary);

    img {
      flex-shrink: 0;
    }

    a {
      display: inline-flex;
      align-items: center;
      gap: var(--spacing-card-xs);
    }
  }

  .action {
    grid-area: action;
  }

  .thread-summary {
    grid-area: summary;
  }

  &:not(:last-child) {
    margin-bottom: var(--spacing-card-md);
  }

  .report-id {
    margin-left: var(--spacing-card-sm);
  }
}
</style>
