<template>
  <div>
    <section class="universal-card">
      <h2>{{ formatMessage(messages.statusTitle) }}</h2>
      <Badge :type="project.status" />
      <p v-if="isApproved(project)">
        {{ formatMessage(messages.approvedPrefix) }}
        <router-link :to="`${getProjectLink(project)}/settings`" class="text-link">{{
          formatMessage(messages.projectSettingsLink)
        }}</router-link
        >.
      </p>
      <div v-else-if="isUnderReview(project)">
        <p>
          {{ formatMessage(messages.underReviewIntro) }}
        </p>
        <p>
          {{ formatMessage(messages.underReviewDelayPrefix) }}
          <a
            class="text-link"
            href="https://support.modrinth.com/en/articles/8793355-modrinth-project-review-times"
            target="_blank"
          >
            {{ formatMessage(messages.reviewTimesLink) }}
          </a>
          {{ formatMessage(messages.underReviewDelaySuffix) }}
        </p>
      </div>
      <template v-else-if="isRejected(project)">
        <p>
          {{ formatMessage(messages.rejectedPrefix) }}
          <nuxt-link to="/legal/rules" class="text-link" target="_blank">{{
            formatMessage(messages.contentRulesLink)
          }}</nuxt-link>
          {{ formatMessage(messages.rejectedSuffix) }}
        </p>
        <p class="warning">
          <IssuesIcon /> {{ formatMessage(messages.rejectedWarning) }}
        </p>
      </template>
      <p v-else-if="project.status === 'low_quality'">
        {{ formatMessage(messages.lowQualityDesc) }}
      </p>
      <h3>{{ formatMessage(messages.currentVisibility) }}</h3>
      <ul class="visibility-info">
        <li v-if="isListed(project)">
          <CheckIcon class="good" />
          {{ formatMessage(messages.listedInSearch) }}
        </li>
        <li v-else>
          <ExitIcon class="bad" />
          {{ formatMessage(messages.notListedInSearch) }}
        </li>
        <li v-if="isListed(project) || project.status === 'low_quality'">
          <CheckIcon class="good" />
          {{ formatMessage(messages.listedOnProfiles) }}
        </li>
        <li v-else>
          <ExitIcon class="bad" />
          {{ formatMessage(messages.notListedOnProfiles) }}
        </li>
        <li v-if="isPrivate(project)">
          <ExitIcon class="bad" />
          {{ formatMessage(messages.notAccessibleByLink) }}
        </li>
        <li v-else>
          <CheckIcon class="good" />
          {{ formatMessage(messages.accessibleByLink) }}
        </li>
      </ul>
    </section>
    <section v-if="isStaff(auth.user)" class="universal-card">
      <h2>{{ formatMessage(messages.moderationLabelsTitle) }}</h2>
      <ModerationFlagsControls :project="project" :reset-project="resetProject" />
    </section>
    <section id="messages" class="universal-card">
      <h2>{{ formatMessage(messages.messagesTitle) }}</h2>
      <p>
        {{ formatMessage(messages.messagesIntro) }}
        <a href="https://vk.me/core_engine">{{ formatMessage(messages.supportLink) }}</a
        >.
      </p>
      <ConversationThread
        v-if="thread"
        :thread="thread"
        :project="project"
        :set-status="setStatus"
        :current-member="currentMember"
        :auth="auth"
        @update-thread="(newThread) => (thread = newThread)"
      />
    </section>
  </div>
</template>
<script setup>
import { useVIntl, defineMessages } from "@vintl/vintl";
import { ExitIcon, CheckIcon, IssuesIcon } from "@icmods/assets";
import { Badge } from "@icmods/ui";
import ConversationThread from "~/components/ui/thread/ConversationThread.vue";
import ModerationFlagsControls from "~/components/ui/ModerationFlagsControls.vue";
import { isStaff } from "~/helpers/users.js";
import {
  getProjectLink,
  isApproved,
  isListed,
  isPrivate,
  isRejected,
  isUnderReview,
} from "~/helpers/projects.js";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  statusTitle: {
    id: "project.moderation.status.title",
    defaultMessage: "Project status",
  },
  approvedPrefix: {
    id: "project.moderation.approved-prefix",
    defaultMessage:
      "Your project has been approved by the moderators and you may freely change project visibility in",
  },
  projectSettingsLink: {
    id: "project.moderation.project-settings-link",
    defaultMessage: "your project's settings",
  },
  underReviewIntro: {
    id: "project.moderation.under-review.intro",
    defaultMessage:
      "Inner Core Mods team of content moderators work hard to review all submitted projects. Typically, you can expect a new project to be reviewed within 24 to 48 hours. Please keep in mind that larger projects, especially modpacks, may require more time to review. Certain holidays or events may also lead to delays depending on moderator availability. Inner Core Mods moderators will leave a message below if they have any questions or concerns for you.",
  },
  underReviewDelayPrefix: {
    id: "project.moderation.under-review.delay-prefix",
    defaultMessage: "If your review has taken more than 48 hours, check our",
  },
  reviewTimesLink: {
    id: "project.moderation.under-review.review-times-link",
    defaultMessage: "support article on review times",
  },
  underReviewDelaySuffix: {
    id: "project.moderation.under-review.delay-suffix",
    defaultMessage: "for moderation delays.",
  },
  rejectedPrefix: {
    id: "project.moderation.rejected-prefix",
    defaultMessage: "Your project does not currently meet Inner Core Mods",
  },
  contentRulesLink: {
    id: "project.moderation.content-rules-link",
    defaultMessage: "content rules",
  },
  rejectedSuffix: {
    id: "project.moderation.rejected-suffix",
    defaultMessage:
      "and the moderators have requested you make changes before it can be approved. Read the messages from the moderators below and address their comments before resubmitting.",
  },
  rejectedWarning: {
    id: "project.moderation.rejected-warning",
    defaultMessage:
      "Repeated submissions without addressing the moderators' comments may result in an account suspension.",
  },
  lowQualityDesc: {
    id: "project.moderation.low-quality-desc",
    defaultMessage:
      "This project is marked as low quality and is accessible by direct link only. It is hidden from search results and the homepage carousel.",
  },
  currentVisibility: {
    id: "project.moderation.visibility.title",
    defaultMessage: "Current visibility",
  },
  listedInSearch: {
    id: "project.moderation.visibility.listed-in-search",
    defaultMessage: "Listed in search results",
  },
  notListedInSearch: {
    id: "project.moderation.visibility.not-listed-in-search",
    defaultMessage: "Not listed in search results",
  },
  listedOnProfiles: {
    id: "project.moderation.visibility.listed-on-profiles",
    defaultMessage: "Listed on the profiles of members",
  },
  notListedOnProfiles: {
    id: "project.moderation.visibility.not-listed-on-profiles",
    defaultMessage: "Not listed on the profiles of members",
  },
  notAccessibleByLink: {
    id: "project.moderation.visibility.not-accessible-by-link",
    defaultMessage: "Not accessible with a direct link",
  },
  accessibleByLink: {
    id: "project.moderation.visibility.accessible-by-link",
    defaultMessage: "Accessible with a direct link",
  },
  moderationLabelsTitle: {
    id: "project.moderation.labels.title",
    defaultMessage: "Moderation labels",
  },
  messagesTitle: {
    id: "project.moderation.messages.title",
    defaultMessage: "Messages",
  },
  messagesIntro: {
    id: "project.moderation.messages.intro",
    defaultMessage:
      "This is a private conversation thread with the Inner Core Mods moderators. They may message you with issues concerning this project. This thread is only checked when you submit your project for review. For additional inquiries, contact",
  },
  supportLink: {
    id: "project.moderation.messages.support-link",
    defaultMessage: "Inner Core Mods support",
  },
  errorTitle: {
    id: "project.moderation.error.title",
    defaultMessage: "An error occurred",
  },
});

const props = defineProps({
  project: {
    type: Object,
    default() {
      return {};
    },
  },
  currentMember: {
    type: Object,
    default() {
      return null;
    },
  },
  resetProject: {
    type: Function,
    required: true,
    default: () => {},
  },
});

const app = useNuxtApp();
const auth = await useAuth();

const { data: thread } = await useAsyncData(`thread/${props.project.thread_id}`, () =>
  useBaseFetch(`thread/${props.project.thread_id}`),
);
async function setStatus(status) {
  startLoading();

  try {
    const data = {};
    data.status = status;
    await useBaseFetch(`project/${props.project.id}`, {
      method: "PATCH",
      body: data,
    });

    const project = props.project;
    project.status = status;
    await props.resetProject();
    thread.value = await useBaseFetch(`thread/${thread.value.id}`);
  } catch (err) {
    app.$notify({
      group: "main",
      title: formatMessage(messages.errorTitle),
      text: err.data ? err.data.description : err,
      type: "error",
    });
  }

  stopLoading();
}
</script>
<style lang="scss" scoped>
.stacked {
  display: flex;
  flex-direction: column;
}

.status-message {
  :deep(.badge) {
    display: contents;

    svg {
      vertical-align: top;
      margin: 0;
    }
  }

  p:last-child {
    margin-bottom: 0;
  }
}

.unavailable-error {
  .code {
    margin-top: var(--spacing-card-sm);
  }

  svg {
    vertical-align: top;
  }
}

.visibility-info {
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: center;
    gap: var(--spacing-card-xs);
  }
}

svg {
  &.good {
    color: var(--color-brand);
  }

  &.bad {
    color: var(--color-red);
  }
}

.warning {
  color: var(--color-orange);
  font-weight: bold;
}
</style>
