<template>
  <div v-if="showInvitation" class="universal-card information invited">
    <h2>{{ formatMessage(messages.inviteTitle) }}</h2>
    <p>
      {{ formatMessage(messages.inviteDesc, { role: formatRoleLabel(currentMember.role, formatMessage) }) }}
    </p>
    <div class="input-group">
      <button class="iconified-button brand-button" @click="acceptInvite()">
        <CheckIcon />{{ formatMessage(messages.inviteAccept) }}
      </button>
      <button class="iconified-button danger-button" @click="declineInvite()">
        <CrossIcon />{{ formatMessage(messages.inviteDecline) }}
      </button>
    </div>
  </div>
  <div
    v-if="
      currentMember &&
      nags.filter((x) => x.condition).length > 0 &&
      (project.status === 'draft' || tags.rejectedStatuses.includes(project.status))
    "
    class="author-actions universal-card mb-4"
  >
    <div class="header__row">
      <div class="header__title">
        <h2>{{ formatMessage(messages.checklistTitle) }}</h2>
        <div class="checklist">
          <span class="checklist__title">{{ formatMessage(messages.progressLabel) }}</span>
          <div class="checklist__items">
            <div
              v-for="nag in nags"
              :key="`checklist-${nag.id}`"
              v-tooltip="nag.title"
              :aria-label="nag.title"
              class="circle"
              :class="'circle ' + (!nag.condition ? 'done' : '') + nag.status"
            >
              <CheckIcon v-if="!nag.condition" />
              <RequiredIcon v-else-if="nag.status === 'required'" />
              <SuggestionIcon v-else-if="nag.status === 'suggestion'" />
              <ModerationIcon v-else-if="nag.status === 'review'" />
            </div>
          </div>
        </div>
      </div>
      <div class="input-group">
        <button
          class="square-button"
          :class="{ 'not-collapsed': !collapsed }"
          @click="toggleCollapsed()"
        >
          <DropdownIcon />
        </button>
      </div>
    </div>
    <div v-if="!collapsed" class="grid-display width-16">
      <div
        v-for="nag in nags.filter((x) => x.condition && !x.hide)"
        :key="nag.id"
        class="grid-display__item"
      >
        <span class="label">
          <RequiredIcon
            v-if="nag.status === 'required'"
            v-tooltip="formatMessage(messages.statusRequired)"
            :aria-label="formatMessage(messages.statusRequired)"
            :class="nag.status"
          />
          <SuggestionIcon
            v-else-if="nag.status === 'suggestion'"
            v-tooltip="formatMessage(messages.statusSuggestion)"
            :aria-label="formatMessage(messages.statusSuggestion)"
            :class="nag.status"
          />
          <ModerationIcon
            v-else-if="nag.status === 'review'"
            v-tooltip="formatMessage(messages.statusReview)"
            :aria-label="formatMessage(messages.statusReview)"
            :class="nag.status"
          />{{ nag.title }}</span
        >
        {{ nag.description }}
        <NuxtLink
          v-if="nag.link"
          :class="{ invisible: nag.link.hide }"
          class="goto-link"
          :to="`/${project.project_type}/${project.slug ? project.slug : project.id}/${
            nag.link.path
          }`"
        >
          {{ nag.link.title }}
          <ChevronRightIcon class="featured-header-chevron" aria-hidden="true" />
        </NuxtLink>
        <button
          v-else-if="nag.action"
          class="btn btn-orange"
          :disabled="nag.action.disabled()"
          @click="nag.action.onClick"
        >
          <SendIcon />
          {{ nag.action.title }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { formatProjectType } from "~/plugins/shorthands.js";
import { formatMessageSafe } from "~/helpers/i18n.js";
import { formatRoleLabel } from "~/utils/roles.ts";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  inviteTitle: { id: "project.invite.title", defaultMessage: "Invitation to join project" },
  inviteDesc: { id: "project.invite.description", defaultMessage: "You've been invited to be a member of this project with the role of '{role}'." },
  inviteAccept: { id: "project.invite.accept", defaultMessage: "Accept" },
  inviteDecline: { id: "project.invite.decline", defaultMessage: "Decline" },
  checklistTitle: { id: "project.publishing.title", defaultMessage: "Publishing checklist" },
  progressLabel: { id: "project.publishing.progress", defaultMessage: "Progress:" },
  statusRequired: { id: "project.publishing.status.required", defaultMessage: "Required" },
  statusSuggestion: { id: "project.publishing.status.suggestion", defaultMessage: "Suggestion" },
  statusReview: { id: "project.publishing.status.review", defaultMessage: "Review" },
  uploadVersionTitle: { id: "project.publishing.upload-version.title", defaultMessage: "Upload a version" },
  uploadVersionDesc: { id: "project.publishing.upload-version.desc", defaultMessage: "At least one version is required for a project to be submitted for review." },
  uploadVersionLink: { id: "project.publishing.upload-version.link", defaultMessage: "Visit versions page" },
  addDescriptionTitle: { id: "project.publishing.add-description.title", defaultMessage: "Add a description" },
  addDescriptionDesc: { id: "project.publishing.add-description.desc", defaultMessage: "A description that clearly describes the project's purpose and function is required." },
  addDescriptionLink: { id: "project.publishing.add-description.link", defaultMessage: "Visit description settings" },
  addIconTitle: { id: "project.publishing.add-icon.title", defaultMessage: "Add an icon" },
  addIconDesc: { id: "project.publishing.add-icon.desc", defaultMessage: "Your project should have a nice-looking icon to uniquely identify your project at a glance." },
  addIconLink: { id: "project.publishing.add-icon.link", defaultMessage: "Visit general settings" },
  featureGalleryTitle: { id: "project.publishing.feature-gallery.title", defaultMessage: "Feature a gallery image" },
  featureGalleryDesc: { id: "project.publishing.feature-gallery.desc", defaultMessage: "Featured gallery images may be the first impression of many users." },
  featureGalleryLink: { id: "project.publishing.feature-gallery.link", defaultMessage: "Visit gallery page" },
  selectTagsTitle: { id: "project.publishing.select-tags.title", defaultMessage: "Select tags" },
  selectTagsDesc: { id: "project.publishing.select-tags.desc", defaultMessage: "Select all tags that apply to your project." },
  selectTagsLink: { id: "project.publishing.select-tags.link", defaultMessage: "Visit tag settings" },
  addLinksTitle: { id: "project.publishing.add-links.title", defaultMessage: "Add external links" },
  addLinksDesc: { id: "project.publishing.add-links.desc", defaultMessage: "Add any relevant links targeted outside of Inner Core Mods, such as sources, issues, or a Discord invite." },
  addLinksLink: { id: "project.publishing.add-links.link", defaultMessage: "Visit links settings" },
  selectEnvTitle: { id: "project.publishing.select-environments.title", defaultMessage: "Select supported environments" },
  selectEnvDesc: { id: "project.publishing.select-environments.desc", defaultMessage: "Select if the {type} functions on the client-side and/or server-side." },
  selectLicenseTitle: { id: "project.publishing.select-license.title", defaultMessage: "Select license" },
  selectLicenseDesc: { id: "project.publishing.select-license.desc", defaultMessage: "Select the license your {type} is distributed under." },
  selectLicenseLink: { id: "project.publishing.select-license.link", defaultMessage: "Visit license settings" },
  submitTitle: { id: "project.publishing.submit.title", defaultMessage: "Submit for review" },
  submitDesc: { id: "project.publishing.submit.desc", defaultMessage: "Your project is only viewable by members of the project. It must be reviewed by moderators in order to be published." },
  resubmitTitle: { id: "project.publishing.resubmit.title", defaultMessage: "Resubmit for review" },
  resubmitDesc: { id: "project.publishing.resubmit.desc", defaultMessage: "Your project has been {status} by Inner Core Mods staff. In most cases, you can resubmit for review after addressing the staff's message." },
  resubmitLink: { id: "project.publishing.resubmit.link", defaultMessage: "Visit moderation page" },
  typeMod: { id: "project.publishing.type.mod", defaultMessage: "mod" },
  typeModpack: { id: "project.publishing.type.modpack", defaultMessage: "modpack" },
  typeServer: { id: "project.publishing.type.server", defaultMessage: "server" },
  typeProject: { id: "project.publishing.type.project", defaultMessage: "project" },
  statusRejected: { id: "project.publishing.status-value.rejected", defaultMessage: "rejected" },
  statusWithheld: { id: "project.publishing.status-value.withheld", defaultMessage: "withheld" },
  statusLowQuality: { id: "project.publishing.status-value.low_quality", defaultMessage: "marked as low quality" },
});

function localizedProjectTypeWord(type) {
  if (type === "mod") return formatMessage(messages.typeMod);
  if (type === "modpack") return formatMessage(messages.typeModpack);
  if (type === "server") return formatMessage(messages.typeServer);
  return formatMessage(messages.typeProject) || formatProjectType(type).toLowerCase();
}

function localizedStatusWord(status) {
  if (status === "rejected") return formatMessage(messages.statusRejected);
  if (status === "withheld") return formatMessage(messages.statusWithheld);
  if (status === "low_quality") return formatMessage(messages.statusLowQuality);
  return status;
}

import ChevronRightIcon from "~/assets/images/utils/chevron-right.svg?component";
import DropdownIcon from "~/assets/images/utils/dropdown.svg?component";
import CheckIcon from "~/assets/images/utils/check.svg?component";
import CrossIcon from "~/assets/images/utils/x.svg?component";
import RequiredIcon from "~/assets/images/utils/asterisk.svg?component";
import SuggestionIcon from "~/assets/images/utils/lightbulb.svg?component";
import ModerationIcon from "~/assets/images/sidebar/admin.svg?component";
import SendIcon from "~/assets/images/utils/send.svg?component";
import { acceptTeamInvite, removeTeamMember } from "~/helpers/teams.js";

const props = defineProps({
  project: {
    type: Object,
    required: true,
  },
  versions: {
    type: Array,
    default() {
      return [];
    },
  },
  currentMember: {
    type: Object,
    default: null,
  },
  allMembers: {
    type: Object,
    default: null,
  },
  isSettings: {
    type: Boolean,
    default: false,
  },
  collapsed: {
    type: Boolean,
    default: false,
  },
  routeName: {
    type: String,
    default: "",
  },
  auth: {
    type: Object,
    required: true,
  },
  tags: {
    type: Object,
    required: true,
  },
  setProcessing: {
    type: Function,
    default() {
      return () => {
        addNotification({
          group: "main",
          title: formatMessageSafe({ id: "common.error.title", defaultMessage: "An error occurred" }),
          text: "setProcessing function not found",
          type: "error",
        });
      };
    },
  },
  toggleCollapsed: {
    type: Function,
    default() {
      return () => {
        addNotification({
          group: "main",
          title: formatMessageSafe({ id: "common.error.title", defaultMessage: "An error occurred" }),
          text: "toggleCollapsed function not found",
          type: "error",
        });
      };
    },
  },
  updateMembers: {
    type: Function,
    default() {
      return () => {
        addNotification({
          group: "main",
          title: formatMessageSafe({ id: "common.error.title", defaultMessage: "An error occurred" }),
          text: "updateMembers function not found",
          type: "error",
        });
      };
    },
  },
});

const featuredGalleryImage = computed(() => props.project.gallery.find((img) => img.featured));

const nags = computed(() => [
  {
    condition: props.versions.length < 1,
    title: formatMessage(messages.uploadVersionTitle),
    id: "upload-version",
    description: formatMessage(messages.uploadVersionDesc),
    status: "required",
    link: {
      path: "versions",
      title: formatMessage(messages.uploadVersionLink),
      hide: props.routeName === "type-id-versions",
    },
  },
  {
    condition:
      props.project.body === "" || props.project.body.startsWith("# Placeholder description"),
    title: formatMessage(messages.addDescriptionTitle),
    id: "add-description",
    description: formatMessage(messages.addDescriptionDesc),
    status: "required",
    link: {
      path: "settings/description",
      title: formatMessage(messages.addDescriptionLink),
      hide: props.routeName === "type-id-settings-description",
    },
  },
  {
    condition: !props.project.icon_url,
    title: formatMessage(messages.addIconTitle),
    id: "add-icon",
    description: formatMessage(messages.addIconDesc),
    status: "suggestion",
    link: {
      path: "settings",
      title: formatMessage(messages.addIconLink),
      hide: props.routeName === "type-id-settings",
    },
  },
  {
    condition: props.project.gallery.length === 0 || !featuredGalleryImage,
    title: formatMessage(messages.featureGalleryTitle),
    id: "feature-gallery-image",
    description: formatMessage(messages.featureGalleryDesc),
    status: "suggestion",
    link: {
      path: "gallery",
      title: formatMessage(messages.featureGalleryLink),
      hide: props.routeName === "type-id-gallery",
    },
  },
  {
    hide: props.project.versions.length === 0,
    condition: props.project.categories.length < 1,
    title: formatMessage(messages.selectTagsTitle),
    id: "select-tags",
    description: formatMessage(messages.selectTagsDesc),
    status: "suggestion",
    link: {
      path: "settings/tags",
      title: formatMessage(messages.selectTagsLink),
      hide: props.routeName === "type-id-settings-tags",
    },
  },
  {
    condition: !(
      props.project.issues_url ||
      props.project.source_url ||
      props.project.wiki_url ||
      props.project.discord_url ||
      props.project.donation_urls.length > 0
    ),
    title: formatMessage(messages.addLinksTitle),
    id: "add-links",
    description: formatMessage(messages.addLinksDesc),
    status: "suggestion",
    link: {
      path: "settings/links",
      title: formatMessage(messages.addLinksLink),
      hide: props.routeName === "type-id-settings-links",
    },
  },
  {
    hide: props.project.versions.length === 0,
    condition:
      props.project.client_side === "unknown" ||
      props.project.server_side === "unknown" ||
      (props.project.client_side === "unsupported" && props.project.server_side === "unsupported"),
    title: formatMessage(messages.selectEnvTitle),
    id: "select-environments",
    description: formatMessage(messages.selectEnvDesc, {
      type: localizedProjectTypeWord(props.project.project_type),
    }),
    status: "required",
    link: {
      path: "settings",
      title: formatMessage(messages.addIconLink),
      hide: props.routeName === "type-id-settings",
    },
  },
  {
    condition: props.project.license.id === "LicenseRef-Unknown",
    title: formatMessage(messages.selectLicenseTitle),
    id: "select-license",
    description: formatMessage(messages.selectLicenseDesc, {
      type: localizedProjectTypeWord(props.project.project_type),
    }),
    status: "required",
    link: {
      path: "settings/license",
      title: formatMessage(messages.selectLicenseLink),
      hide: props.routeName === "type-id-settings-license",
    },
  },
  {
    condition: props.project.status === "draft",
    title: formatMessage(messages.submitTitle),
    id: "submit-for-review",
    description: formatMessage(messages.submitDesc),
    status: "review",
    link: null,
    action: {
      onClick: submitForReview,
      title: formatMessage(messages.submitTitle),
      disabled: () => nags.value.filter((x) => x.condition && x.status === "required").length > 0,
    },
  },
  {
    condition: props.tags.rejectedStatuses.includes(props.project.status),
    title: formatMessage(messages.resubmitTitle),
    id: "resubmit-for-review",
    description: formatMessage(messages.resubmitDesc, {
      status: localizedStatusWord(props.project.status),
    }),
    status: "review",
    link: {
      path: "moderation",
      title: formatMessage(messages.resubmitLink),
      hide: props.routeName === "type-id-moderation",
    },
  },
]);

const showInvitation = computed(() => {
  if (props.allMembers && props.auth) {
    const member = props.allMembers.find((x) => x.user.id === props.auth.user.id);
    return member && !member.accepted;
  }
  return false;
});

const acceptInvite = () => {
  acceptTeamInvite(props.project.team);
  props.updateMembers();
};

const declineInvite = () => {
  removeTeamMember(props.project.team, props.auth.user.id);
  props.updateMembers();
};

const submitForReview = async () => {
  if (
    !props.acknowledgedMessage ||
    nags.value.filter((x) => x.condition && x.status === "required").length === 0
  ) {
    await props.setProcessing();
  }
};
</script>

<style lang="scss" scoped>
.author-actions {
  margin-top: var(--spacing-card-md);

  &:empty {
    display: none;
  }

  .invisible {
    visibility: hidden;
  }

  .header__row {
    align-items: center;
    column-gap: var(--spacing-card-lg);
    row-gap: var(--spacing-card-md);
    max-width: 100%;

    .header__title {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      column-gap: var(--spacing-card-lg);
      row-gap: var(--spacing-card-md);
      flex-basis: min-content;

      h2 {
        margin: 0 auto 0 0;
      }
    }

    button {
      svg {
        transition: transform 0.25s ease-in-out;
      }

      &.not-collapsed svg {
        transform: rotate(180deg);
      }
    }
  }

  .grid-display__item .label {
    display: flex;
    gap: var(--spacing-card-xs);
    align-items: center;

    .required {
      color: var(--color-red);
    }

    .suggestion {
      color: var(--color-purple);
    }

    .review {
      color: var(--color-orange);
    }
  }

  .checklist {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: var(--spacing-card-xs);
    width: fit-content;
    flex-wrap: wrap;
    max-width: 100%;

    .checklist__title {
      font-weight: bold;
      margin-right: var(--spacing-card-xs);
      color: var(--color-text-dark);
    }

    .checklist__items {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: var(--spacing-card-xs);
      width: fit-content;
      max-width: 100%;
    }

    .circle {
      --circle-size: 2rem;
      --background-color: var(--color-bg);
      --content-color: var(--color-gray);
      width: var(--circle-size);
      height: var(--circle-size);
      border-radius: 50%;
      background-color: var(--background-color);
      display: flex;
      justify-content: center;
      align-items: center;

      svg {
        color: var(--content-color);
        width: calc(var(--circle-size) / 2);
        height: calc(var(--circle-size) / 2);
      }

      &.required {
        --content-color: var(--color-red);
      }

      &.suggestion {
        --content-color: var(--color-purple);
      }

      &.review {
        --content-color: var(--color-orange);
      }

      &.done {
        --background-color: var(--color-brand);
        --content-color: var(--color-brand-inverted);
      }
    }
  }
}
</style>
