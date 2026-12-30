<template>
  <span
    :class="
      'badge flex items-center gap-1 font-bold ' + color + ' type--' + type
    "
  >
    <template v-if="color">
      <span class="circle" /> {{ channelLabels[type] ? formatMessage(channelLabels[type]) : capitalizeString(type) }}
    </template>

    <!-- User roles -->
    <template v-else-if="type === 'admin'"> <IcmodsIcon /> {{ formatMessage(messages.admin) }}</template>
    <template v-else-if="type === 'moderator'"> <ModeratorIcon /> {{ formatMessage(messages.moderator) }}</template>
    <template v-else-if="type === 'creator'"><CreatorIcon /> {{ formatMessage(messages.creator) }}</template>
    <template v-else-if="type === 'plus'"><PlusIcon /> {{ formatMessage(messages.plus) }}</template>

    <!-- Project statuses -->
    <template v-else-if="type === 'approved'"><GlobeIcon /> {{ formatMessage(messages.approved) }}</template>
    <template v-else-if="type === 'approved-general'"><CheckIcon /> {{ formatMessage(messages.approvedGeneral) }}</template>
    <template v-else-if="type === 'unlisted' || type === 'withheld'"
      ><LinkIcon /> {{ formatMessage(messages.unlisted) }}</template
    >
    <template v-else-if="type === 'private'"><LockIcon /> {{ formatMessage(messages.private) }}</template>
    <template v-else-if="type === 'scheduled'"> <CalendarIcon /> {{ formatMessage(messages.scheduled) }}</template>
    <template v-else-if="type === 'draft'"><DraftIcon /> {{ formatMessage(messages.draft) }}</template>
    <template v-else-if="type === 'archived'"> <ArchiveIcon /> {{ formatMessage(messages.archived) }}</template>
    <template v-else-if="type === 'rejected'">
      <CrossIcon /> {{ formatMessage(messages.rejected) }}
    </template>
    <template v-else-if="type === 'low_quality'">
      <CrossIcon /> {{ formatMessage(messages.lowQuality) }}
    </template>
    <template v-else-if="type === 'processing'"> <ProcessingIcon /> {{ formatMessage(messages.processing) }}</template>

    <!-- Team members -->
    <template v-else-if="type === 'accepted'"><CheckIcon /> {{ formatMessage(messages.accepted) }}</template>
    <template v-else-if="type === 'pending'"> <ProcessingIcon /> {{ formatMessage(messages.pending) }} </template>

    <!-- Transaction statuses -->
    <template v-else-if="type === 'success'"><CheckIcon /> {{ formatMessage(messages.success) }}</template>

    <!-- Report status -->
    <template v-else-if="type === 'closed'"> <CloseIcon /> {{ formatMessage(messages.closed) }}</template>

    <!-- Other -->
    <template v-else> <span class="circle" /> {{ capitalizeString(type) }} </template>
  </span>
</template>

<script setup>
import {
  GlobeIcon,
  LinkIcon,
  IcmodsIcon,
  PlusIcon,
  ScaleIcon as ModeratorIcon,
  BoxIcon as CreatorIcon,
  FileTextIcon as DraftIcon,
  XIcon as CrossIcon,
  ArchiveIcon,
  UpdatedIcon as ProcessingIcon,
  CheckIcon,
  LockIcon,
  CalendarIcon,
  XCircleIcon as CloseIcon,
} from "@icmods/assets";
import { capitalizeString } from "@icmods/utils";
import { defineMessages, useVIntl } from "@vintl/vintl";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  admin: { id: "badge.role.admin", defaultMessage: "Horizon Team" },
  moderator: { id: "badge.role.moderator", defaultMessage: "Moderator" },
  creator: { id: "badge.role.creator", defaultMessage: "Creator" },
  plus: { id: "badge.role.plus", defaultMessage: "Inner Core Plus" },
  approved: { id: "badge.status.public", defaultMessage: "Public" },
  approvedGeneral: { id: "badge.status.approved", defaultMessage: "Approved" },
  unlisted: { id: "badge.status.unlisted", defaultMessage: "Unlisted" },
  private: { id: "badge.status.private", defaultMessage: "Private" },
  scheduled: { id: "badge.status.scheduled", defaultMessage: "Scheduled" },
  draft: { id: "badge.status.draft", defaultMessage: "Draft" },
  archived: { id: "badge.status.archived", defaultMessage: "Archived" },
  rejected: { id: "badge.status.rejected", defaultMessage: "Rejected" },
  lowQuality: { id: "badge.status.low-quality", defaultMessage: "Low quality" },
  processing: { id: "badge.status.under-review", defaultMessage: "Under review" },
  accepted: { id: "badge.status.accepted", defaultMessage: "Accepted" },
  pending: { id: "badge.status.pending", defaultMessage: "Pending" },
  success: { id: "badge.status.success", defaultMessage: "Success" },
  closed: { id: "badge.status.closed", defaultMessage: "Closed" },
  release: { id: "project.versions.channel.release", defaultMessage: "Release" },
  beta: { id: "project.versions.channel.beta", defaultMessage: "Beta" },
  alpha: { id: "project.versions.channel.alpha", defaultMessage: "Alpha" },
});

const channelLabels = {
  release: messages.release,
  beta: messages.beta,
  alpha: messages.alpha,
};

defineProps({
  type: {
    type: String,
    required: true,
  },
  color: {
    type: String,
    default: "",
  },
});
</script>

<style lang="scss" scoped>
.badge {
  --badge-color: var(--color-secondary);
  color: var(--badge-color);

  .circle {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    display: inline-block;
    margin-right: 0.25rem;
    background-color: var(--badge-color);
  }

  svg {
    vertical-align: -15%;
    width: 1em;
    height: 1em;
  }

  &.type--closed,
  &.type--withheld,
  &.type--rejected,
  &.type--low_quality,
  &.red {
    --badge-color: var(--color-red);
  }

  &.type--pending,
  &.type--moderator,
  &.type--processing,
  &.type--scheduled,
  &.orange {
    --badge-color: var(--color-orange);
  }

  &.green {
    --badge-color: var(--color-green);
  }

  &.type--creator,
  &.blue {
    --badge-color: var(--color-blue);
  }

  &.type--unlisted,
  &.type--plus,
  &.purple {
    --badge-color: var(--color-purple);
  }

  &.type--private,
  &.type--approved,
  &.gray {
    --badge-color: var(--color-secondary);
  }

  &.type--accepted,
  &.type--admin,
  &.type--success,
  &.type--approved-general,
  &.brand {
    --badge-color: var(--color-brand);
  }
}
</style>
