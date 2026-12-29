<template>
  <div class="moderation-messages">
    <div v-if="pending" class="flex justify-center py-8">
      <LogoAnimated />
    </div>
    <MascotMessage
      v-else-if="hits.length === 0"
      mood="clueless"
      :message="formatMessage(messages.empty)"
    />
    <div v-else class="messages-list">
      <div
        v-for="msg in hits"
        :key="msg.id"
        class="universal-card recessed message-row"
      >
        <div class="message-head">
          <NuxtLink
            v-if="msg.author_username"
            :to="`/user/${msg.author_username}`"
            class="iconified-link author-link"
          >
            <Avatar :src="msg.author_avatar_url" :alt="msg.author_username" circle size="xxs" raised />
            <strong>{{ msg.author_username }}</strong>
          </NuxtLink>
          <span v-else class="author-system">{{ formatMessage(messages.systemAuthor) }}</span>
          <span class="kind-pill" :class="msg.thread_kind === 'moderation' ? 'is-mod' : 'is-comment'">
            {{ formatMessage(msg.thread_kind === "moderation" ? messages.kindModeration : messages.kindComment) }}
          </span>
          <span v-if="msg.private" class="kind-pill is-private">
            {{ formatMessage(messages.privateBadge) }}
          </span>
          <span class="in-project">
            {{ formatMessage(messages.inProject) }}
            <NuxtLink :to="getMessageTargetUrl(msg)" class="text-link">
              {{ msg.project_title }}
            </NuxtLink>
          </span>
          <span class="msg-date" v-tooltip="formatDateTime(msg.created)">
            {{ formatRelativeTime(msg.created) }}
          </span>
        </div>
        <NuxtLink :to="getMessageTargetUrl(msg)" class="message-body">
          {{ msg.body }}
        </NuxtLink>
      </div>
    </div>

    <div v-if="paginated && pageCount > 1" class="mt-4 flex justify-end">
      <Pagination :page="currentPage" :count="pageCount" @switch-page="setPage" />
    </div>
    <div v-else-if="viewAllLink && total > limit" class="mt-4 flex justify-end">
      <NuxtLink :to="viewAllLink" class="btn">
        {{ formatMessage(messages.viewAll, { total }) }}
      </NuxtLink>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { defineMessages, useVIntl } from "@vintl/vintl";
import { Avatar, MascotMessage, Pagination, useDateFormat } from "@icmods/ui";
import LogoAnimated from "~/components/brand/LogoAnimated.vue";

const props = defineProps({
  limit: {
    type: Number,
    default: 10,
  },
  paginated: {
    type: Boolean,
    default: false,
  },
  userId: {
    type: String,
    default: null,
  },
  viewAllLink: {
    type: String,
    default: null,
  },
});

const { formatMessage } = useVIntl();
const { formatDateTime, formatRelativeTime } = useDateFormat();
const messages = defineMessages({
  empty: { id: "moderation.messages.empty", defaultMessage: "No messages yet." },
  systemAuthor: { id: "moderation.messages.system", defaultMessage: "System" },
  kindComment: { id: "moderation.messages.kind.comment", defaultMessage: "Comment" },
  kindModeration: { id: "moderation.messages.kind.moderation", defaultMessage: "Moderation" },
  privateBadge: { id: "moderation.messages.private", defaultMessage: "Private" },
  inProject: { id: "moderation.messages.in-project", defaultMessage: "in" },
  viewAll: { id: "moderation.overview.view-all", defaultMessage: "View all ({total})" },
});

const currentPage = ref(1);
const offset = computed(() => (props.paginated ? (currentPage.value - 1) * props.limit : 0));

const { data, pending, refresh } = await useAsyncData(
  `moderation/recent_messages/${props.userId ?? "all"}/${props.limit}/${props.paginated}`,
  () => {
    const params = new URLSearchParams({
      offset: String(offset.value),
      limit: String(props.limit),
    });
    if (props.userId) {
      params.set("user_id", props.userId);
    }
    return useBaseFetch(`moderation/recent_messages?${params.toString()}`, { internal: true });
  },
);

watch(
  () => props.userId,
  () => {
    currentPage.value = 1;
    refresh();
  },
);

const hits = computed(() => data.value?.hits ?? []);
const total = computed(() => data.value?.total ?? 0);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / props.limit)));

function setPage(page) {
  currentPage.value = page;
  refresh();
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

function getMessageTargetUrl(msg) {
  const type = msg.project_type || "mod";
  const slug = msg.project_slug || msg.project_id;
  const tab = msg.thread_kind === "moderation" ? "moderation" : "comments";
  return `/${type}/${slug}/${tab}`;
}
</script>

<style scoped lang="scss">
.messages-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-sm);
}

.message-row {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-xs);
  margin-bottom: 0;
}

.message-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  font-size: var(--font-size-sm);
}

.author-link {
  color: var(--color-text-dark);
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.author-system {
  font-weight: 700;
  color: var(--color-secondary);
}

.kind-pill {
  font-size: var(--font-size-xs);
  font-weight: 600;
  padding: 0.1rem 0.5rem;
  border-radius: var(--size-rounded-max);
  background-color: var(--color-button-bg);
  color: var(--color-secondary);

  &.is-mod {
    color: var(--color-orange);
  }

  &.is-private {
    color: var(--color-red);
  }
}

.in-project {
  color: var(--color-secondary);
}

.msg-date {
  margin-left: auto;
  color: var(--color-secondary);
  font-size: var(--font-size-xs);
}

.message-body {
  color: var(--color-text);
  text-decoration: none;
  white-space: pre-wrap;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;

  &:hover {
    color: var(--color-text-dark);
  }
}
</style>
