<template>
  <div class="moderation-users">
    <div v-if="pending" class="flex justify-center py-8">
      <LogoAnimated />
    </div>
    <MascotMessage
      v-else-if="hits.length === 0"
      mood="clueless"
      :message="formatMessage(messages.empty)"
    />
    <div v-else class="users-list">
      <NuxtLink
        v-for="item in hits"
        :key="item.id"
        :to="`/user/${item.username}`"
        class="universal-card recessed user-row"
      >
        <div class="user-main">
          <Avatar :src="item.avatar_url" :alt="item.username" circle size="xs" raised />
          <div class="user-meta">
            <div class="user-title">
              <strong>{{ item.username }}</strong>
              <span v-if="item.role && item.role !== 'developer'" class="role-pill">
                {{ item.role }}
              </span>
            </div>
            <span class="user-date" v-tooltip="formatDateTime(item.created)">
              {{ formatMessage(messages.joined, { ago: formatRelativeTime(item.created) }) }}
            </span>
          </div>
        </div>
        <div class="user-stats">
          <span class="stat-item">
            <BoxIcon aria-hidden="true" />
            {{ formatMessage(messages.projectsCount, { count: item.projects_count ?? 0 }) }}
          </span>
          <span class="stat-item">
            <MessageIcon aria-hidden="true" />
            {{ formatMessage(messages.commentsCount, { count: item.comments_count ?? 0 }) }}
          </span>
        </div>
      </NuxtLink>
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
import { computed, ref } from "vue";
import { defineMessages, useVIntl } from "@vintl/vintl";
import { BoxIcon, MessageIcon } from "@icmods/assets";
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
  viewAllLink: {
    type: String,
    default: null,
  },
});

const { formatMessage } = useVIntl();
const { formatDateTime, formatRelativeTime } = useDateFormat();
const messages = defineMessages({
  empty: { id: "moderation.users.empty", defaultMessage: "No users found." },
  joined: { id: "moderation.users.joined", defaultMessage: "Joined {ago}" },
  projectsCount: {
    id: "moderation.users.projects-count",
    defaultMessage: "{count} {count, plural, one {project} other {projects}}",
  },
  commentsCount: {
    id: "moderation.users.comments-count",
    defaultMessage: "{count} {count, plural, one {comment} other {comments}}",
  },
  viewAll: { id: "moderation.overview.view-all", defaultMessage: "View all ({total})" },
});

const currentPage = ref(1);
const offset = computed(() => (props.paginated ? (currentPage.value - 1) * props.limit : 0));

const { data, pending, refresh } = await useAsyncData(
  `moderation/recent_users/${props.limit}/${props.paginated}`,
  () =>
    useBaseFetch(`moderation/recent_users?offset=${offset.value}&limit=${props.limit}`, {
      internal: true,
    }),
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
</script>

<style scoped lang="scss">
.users-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-sm);
}

.user-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-card-md);
  margin-bottom: 0;
  color: inherit;
  text-decoration: none;
  transition: background-color 0.15s ease;

  &:hover {
    background-color: var(--color-button-bg-hover);
  }
}

.user-main {
  display: flex;
  align-items: center;
  gap: var(--spacing-card-sm);
  min-width: 0;
}

.user-meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.user-title {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  color: var(--color-text-dark);
}

.role-pill {
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-transform: capitalize;
  padding: 0.1rem 0.45rem;
  border-radius: var(--size-rounded-max);
  background-color: var(--color-button-bg);
  color: var(--color-secondary);
}

.user-date {
  font-size: var(--font-size-sm);
  color: var(--color-secondary);
}

.user-stats {
  display: flex;
  align-items: center;
  gap: var(--spacing-card-md);
  color: var(--color-secondary);
  font-size: var(--font-size-sm);
  font-weight: 600;
}

.stat-item {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;

  svg {
    width: 1rem;
    height: 1rem;
  }
}
</style>
