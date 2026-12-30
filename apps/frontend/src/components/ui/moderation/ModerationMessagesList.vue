<template>
  <div class="moderation-messages">
    <div v-if="showControls" class="messages-toolbar mb-3">
      <DropdownSelect
        v-slot="{ selected }"
        v-model="selectedTypeOption"
        class="!w-auto"
        :name="formatMessage(messages.typeLabel)"
        :options="messageTypeOptions"
        :display-name="(opt) => messageTypeOptions.find((t) => t.value === opt?.value)?.label ?? opt?.label"
      >
        <span class="font-semibold text-primary">{{ formatMessage(messages.typeLabel) }} </span>
        <span class="font-semibold text-secondary">{{ selected }}</span>
      </DropdownSelect>
      <button
        v-tooltip="formatMessage(messages.resetFilter)"
        type="button"
        class="reset-filter-btn"
        :aria-label="formatMessage(messages.resetFilter)"
        :disabled="messageType === 'all'"
        @click="messageType = 'all'"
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
    <div v-else :class="`messages-list display-mode--${activeViewMode}`">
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
          <span
            v-tooltip="formatMessage(msg.thread_kind === 'moderation' ? messages.kindModeration : messages.kindComment)"
            class="kind-icon"
            :class="msg.thread_kind === 'moderation' ? 'is-mod' : 'is-comment'"
            :aria-label="formatMessage(msg.thread_kind === 'moderation' ? messages.kindModeration : messages.kindComment)"
            role="img"
          >
            <ScaleIcon v-if="msg.thread_kind === 'moderation'" aria-hidden="true" />
            <MessageIcon v-else aria-hidden="true" />
          </span>
          <span
            v-if="msg.private"
            v-tooltip="formatMessage(messages.privateBadge)"
            class="kind-icon is-private"
            :aria-label="formatMessage(messages.privateBadge)"
            role="img"
          >
            <LockIcon aria-hidden="true" />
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
import { computed, onMounted, ref, watch } from "vue";
import { defineMessages, useVIntl } from "@vintl/vintl";
import { FilterXIcon, LockIcon, MessageIcon, ScaleIcon } from "@icmods/assets";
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
  userId: {
    type: String,
    default: null,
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
  empty: { id: "moderation.messages.empty", defaultMessage: "No messages yet." },
  systemAuthor: { id: "moderation.messages.system", defaultMessage: "System" },
  kindComment: { id: "moderation.messages.kind.comment", defaultMessage: "Comment" },
  kindModeration: { id: "moderation.messages.kind.moderation", defaultMessage: "Moderation" },
  privateBadge: { id: "moderation.messages.private", defaultMessage: "Private" },
  inProject: { id: "moderation.messages.in-project", defaultMessage: "in" },
  typeLabel: { id: "report.list.type-label", defaultMessage: "Type:" },
  typeAll: { id: "report.list.type.all", defaultMessage: "All" },
  resetFilter: { id: "report.list.reset-filter", defaultMessage: "Reset filter" },
  viewAll: { id: "moderation.overview.view-all", defaultMessage: "View all ({total})" },
});

const messageType = ref("all");
const localViewMode = ref(props.viewMode);

const activeViewMode = computed(() => (props.showControls ? localViewMode.value : props.viewMode));

function toggleViewMode() {
  localViewMode.value = localViewMode.value === "grid" ? "list" : "grid";
}

const messageTypeOptions = computed(() => [
  { value: "all", label: formatMessage(messages.typeAll) },
  { value: "comment", label: formatMessage(messages.kindComment) },
  { value: "moderation", label: formatMessage(messages.kindModeration) },
  { value: "private", label: formatMessage(messages.privateBadge) },
]);

const selectedTypeOption = computed({
  get: () =>
    messageTypeOptions.value.find((opt) => opt.value === messageType.value) ??
    messageTypeOptions.value[0],
  set: (opt) => {
    messageType.value = opt?.value ?? "all";
  },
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
    if (messageType.value !== "all") {
      params.set("message_type", messageType.value);
    }
    return useBaseFetch(`moderation/recent_messages?${params.toString()}`, { internal: true });
  },
);

watch(
  [() => props.userId, messageType],
  () => {
    currentPage.value = 1;
    refresh();
  },
);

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

function getMessageTargetUrl(msg) {
  const type = msg.project_type || "mod";
  const slug = msg.project_slug || msg.project_id;
  const tab = msg.thread_kind === "moderation" ? "moderation" : "comments";
  return `/${type}/${slug}/${tab}`;
}
</script>

<style scoped lang="scss">
.messages-toolbar {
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

.messages-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-sm);

  &.display-mode--grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
  }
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
  gap: 0.4rem;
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

.kind-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--color-secondary);
  flex-shrink: 0;

  svg {
    width: 0.95rem;
    height: 0.95rem;
  }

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
  white-space: nowrap;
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
