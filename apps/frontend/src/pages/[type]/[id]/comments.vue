<template>
  <div>
    <section id="messages" class="universal-card">
      <h2>{{ formatMessage(messages.commentsTitle) }}</h2>
      <p>
        <IntlFormatted :message-id="messages.commentsDisclaimer">
          <template #rules-link="{ children }">
            <nuxt-link to="/legal/rules" class="text-link" target="_blank">
              <component :is="() => children" />
            </nuxt-link>
          </template>
          <template #issues-link="{ children }">
            <a
              v-if="project.issues_url"
              :href="project.issues_url"
              class="text-link"
              target="_blank"
              rel="noopener noreferrer"
            >
              <component :is="() => children" />
            </a>
            <component :is="() => children" v-else />
          </template>
        </IntlFormatted>
      </p>
      <!-- Kept heading buttons in case user wanted to write on why this mod is worth downloading -->
      <ConversationThread
        v-if="thread"
        :thread="thread"
        :project="project"
        :commentary="true"
        :current-member="currentMember"
        :media-buttons="false"
        :auth="auth"
        @update-thread="(newThread) => (thread = newThread)"
      />
    </section>
  </div>
</template>
<script setup>
import { IntlFormatted } from "@vintl/vintl/components";
import { defineMessages, useVIntl } from "@vintl/vintl";
import ConversationThread from "~/components/ui/thread/ConversationThread.vue";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  commentsTitle: {
    id: "project.comments.title",
    defaultMessage: "Comments",
  },
  commentsDisclaimer: {
    id: "project.comments.disclaimer",
    defaultMessage:
      "All comments are published publicly and visible to everyone who visits this page, access to your account may be restricted for violating <rules-link>content rules</rules-link>. Remember also that comments are not the place for bug reports — submit them via the project's <issues-link>Issues</issues-link> link or contact the author via socials.",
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

const auth = await useAuth();

const { data: thread } = await useAsyncData(`thread/${props.project.comment_thread_id}`, () =>
  useBaseFetch(`thread/${props.project.comment_thread_id}`),
);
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
</style>
