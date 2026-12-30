<template>
  <div class="moderation-users">
    <div v-if="showControls" class="users-toolbar mb-3">
      <DropdownSelect
        v-slot="{ selected }"
        v-model="selectedProjectsOption"
        class="!w-auto"
        :name="formatMessage(messages.filterProjectsLabel)"
        :options="presenceOptions"
        :display-name="(opt) => presenceOptions.find((o) => o.value === opt?.value)?.label ?? opt?.label"
      >
        <span class="font-semibold text-primary">{{ formatMessage(messages.filterProjectsLabel) }} </span>
        <span class="font-semibold text-secondary">{{ selected }}</span>
      </DropdownSelect>
      <DropdownSelect
        v-slot="{ selected }"
        v-model="selectedCommentsOption"
        class="!w-auto"
        :name="formatMessage(messages.filterCommentsLabel)"
        :options="presenceOptions"
        :display-name="(opt) => presenceOptions.find((o) => o.value === opt?.value)?.label ?? opt?.label"
      >
        <span class="font-semibold text-primary">{{ formatMessage(messages.filterCommentsLabel) }} </span>
        <span class="font-semibold text-secondary">{{ selected }}</span>
      </DropdownSelect>
      <button
        v-tooltip="formatMessage(messages.resetFilter)"
        type="button"
        class="reset-filter-btn"
        :aria-label="formatMessage(messages.resetFilter)"
        :disabled="hasProjects === 'all' && hasComments === 'all'"
        @click="resetFilters"
      >
        <FilterXIcon aria-hidden="true" />
      </button>
      <ViewModeToggle :mode="activeViewMode" @click="toggleViewMode" />
      <Pagination
        v-if="paginated && pageCount > 1"
        :page="currentPage"
        :count="pageCount"
        class="mx-auto sm:ml-auto sm:mr-0"
        @switch-page="setPage"
      />
    </div>

    <div v-if="pending" class="flex justify-center py-8">
      <LogoAnimated />
    </div>
    <MascotMessage
      v-else-if="hits.length === 0"
      mood="clueless"
      :message="formatMessage(messages.empty)"
    />
    <div v-else :class="`users-list display-mode--${activeViewMode}`">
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
              <span
                v-if="item.role && item.role !== 'developer' && roleIconMeta[item.role]"
                v-tooltip="formatMessage(roleIconMeta[item.role].label)"
                class="role-icon"
                :class="`is-${item.role}`"
                :aria-label="formatMessage(roleIconMeta[item.role].label)"
                role="img"
              >
                <component :is="roleIconMeta[item.role].icon" aria-hidden="true" />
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
import { computed, onMounted, ref, watch } from "vue";
import { defineMessages, useVIntl } from "@vintl/vintl";
import { BoxIcon, FilterXIcon, IcmodsIcon, MessageIcon, PlusIcon, ScaleIcon } from "@icmods/assets";
import { Avatar, DropdownSelect, MascotMessage, Pagination, useDateFormat } from "@icmods/ui";
import LogoAnimated from "~/components/brand/LogoAnimated.vue";
import ViewModeToggle from "~/components/ui/ViewModeToggle.vue";

const emit = defineEmits(["update:total"]);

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
  viewMode: {
    type: String,
    default: "list",
  },
  showControls: {
    type: Boolean,
    default: false,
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
  filterProjectsLabel: {
    id: "moderation.users.filter.projects",
    defaultMessage: "Projects:",
  },
  filterCommentsLabel: {
    id: "moderation.users.filter.comments",
    defaultMessage: "Comments:",
  },
  filterAll: { id: "report.list.type.all", defaultMessage: "All" },
  filterYes: { id: "moderation.users.filter.yes", defaultMessage: "Has" },
  filterNo: { id: "moderation.users.filter.no", defaultMessage: "None" },
  resetFilter: { id: "report.list.reset-filter", defaultMessage: "Reset filter" },
  roleAdmin: { id: "badge.role.admin", defaultMessage: "Horizon Team" },
  roleModerator: { id: "badge.role.moderator", defaultMessage: "Moderator" },
  roleCreator: { id: "badge.role.creator", defaultMessage: "Creator" },
  rolePlus: { id: "badge.role.plus", defaultMessage: "Inner Core Plus" },
  viewAll: { id: "moderation.overview.view-all", defaultMessage: "View all ({total})" },
});

const roleIconMeta = {
  admin: { icon: IcmodsIcon, label: messages.roleAdmin },
  moderator: { icon: ScaleIcon, label: messages.roleModerator },
  creator: { icon: BoxIcon, label: messages.roleCreator },
  plus: { icon: PlusIcon, label: messages.rolePlus },
};

const hasProjects = ref("all");
const hasComments = ref("all");
const localViewMode = ref(props.viewMode);

const activeViewMode = computed(() => (props.showControls ? localViewMode.value : props.viewMode));

function toggleViewMode() {
  localViewMode.value = localViewMode.value === "grid" ? "list" : "grid";
}

const presenceOptions = computed(() => [
  { value: "all", label: formatMessage(messages.filterAll) },
  { value: "yes", label: formatMessage(messages.filterYes) },
  { value: "no", label: formatMessage(messages.filterNo) },
]);

const selectedProjectsOption = computed({
  get: () =>
    presenceOptions.value.find((opt) => opt.value === hasProjects.value) ??
    presenceOptions.value[0],
  set: (opt) => {
    hasProjects.value = opt?.value ?? "all";
  },
});

const selectedCommentsOption = computed({
  get: () =>
    presenceOptions.value.find((opt) => opt.value === hasComments.value) ??
    presenceOptions.value[0],
  set: (opt) => {
    hasComments.value = opt?.value ?? "all";
  },
});

function resetFilters() {
  hasProjects.value = "all";
  hasComments.value = "all";
}

const currentPage = ref(1);
const offset = computed(() => (props.paginated ? (currentPage.value - 1) * props.limit : 0));

const { data, pending, refresh } = await useAsyncData(
  `moderation/recent_users/${props.limit}/${props.paginated}`,
  () => {
    const params = new URLSearchParams({
      offset: String(offset.value),
      limit: String(props.limit),
    });
    if (hasProjects.value !== "all") {
      params.set("has_projects", hasProjects.value === "yes" ? "true" : "false");
    }
    if (hasComments.value !== "all") {
      params.set("has_comments", hasComments.value === "yes" ? "true" : "false");
    }
    return useBaseFetch(`moderation/recent_users?${params.toString()}`, {
      internal: true,
    });
  },
);

watch([hasProjects, hasComments], () => {
  currentPage.value = 1;
  refresh();
});

const hits = computed(() => data.value?.hits ?? []);
const total = computed(() => data.value?.total ?? 0);
const pageCount = computed(() => Math.max(1, Math.ceil(total.value / props.limit)));

onMounted(() => {
  if (data.value != null) {
    emit("update:total", total.value);
  }
});

watch(total, (val) => {
  if (data.value != null) {
    emit("update:total", val);
  }
});

function setPage(page) {
  currentPage.value = page;
  refresh();
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}
</script>

<style scoped lang="scss">
.users-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.reset-filter-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  border: none;
  border-radius: var(--radius-md, 0.75rem);
  background-color: var(--color-button-bg);
  color: var(--color-base);
  box-shadow:
    var(--shadow-inset-sm),
    0 0 0 0 transparent;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    opacity 0.15s ease,
    scale 0.1s ease;

  svg {
    width: 1.15rem;
    height: 1.15rem;
  }

  &:not(:disabled):hover,
  &:not(:disabled):focus-visible {
    background-color: var(--color-button-bg-hover);
  }

  &:not(:disabled):active {
    scale: 0.96;
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    box-shadow: none;
  }
}

.users-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-sm);

  &.display-mode--grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
  }
}

.user-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-card-md);
  padding: 0.75rem 1rem;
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
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  color: var(--color-text-dark);
}

.role-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  svg {
    width: 1rem;
    height: 1rem;
  }

  &.is-admin {
    color: var(--color-brand);
  }

  &.is-moderator {
    color: var(--color-orange);
  }

  &.is-creator {
    color: var(--color-blue);
  }

  &.is-plus {
    color: var(--color-purple);
  }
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
