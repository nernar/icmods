<template>
  <section class="universal-card">
    <h2>{{ formatMessage(messages.title) }}</h2>
    <div class="review-toolbar mb-3">
      <button
        type="button"
        class="btn control-height"
        :class="{ 'btn-primary': sectionMode === 'history' }"
        :aria-pressed="sectionMode === 'history'"
        @click="sectionMode = sectionMode === 'history' ? 'queue' : 'history'"
      >
        <HistoryIcon aria-hidden="true" />
        {{ formatMessage(messages.tabHistory) }}
      </button>
      <template v-if="sectionMode === 'queue'">
        <DropdownSelect
          v-slot="{ selected }"
          v-model="selectedTypeOption"
          class="!w-auto"
          :name="formatMessage(messages.typeLabel)"
          :options="projectTypeSelectOptions"
          :display-name="(opt) => projectTypeSelectOptions.find((t) => t.value === opt?.value)?.label ?? opt?.label"
        >
          <span class="font-semibold text-primary">{{ formatMessage(messages.typeLabel) }} </span>
          <span class="font-semibold text-secondary">{{ selected }}</span>
        </DropdownSelect>
        <button
          v-tooltip="formatMessage(messages.resetFilter)"
          type="button"
          class="reset-filter-btn"
          :aria-label="formatMessage(messages.resetFilter)"
          :disabled="projectType === 'all'"
          @click="projectType = 'all'"
        >
          <FilterXIcon aria-hidden="true" />
        </button>
        <button v-if="oldestFirst" type="button" class="iconified-button control-height push-right" @click="oldestFirst = false">
          <SortDescIcon />{{ formatMessage(messages.sortOldest) }}
        </button>
        <button v-else type="button" class="iconified-button control-height push-right" @click="oldestFirst = true">
          <SortAscIcon />{{ formatMessage(messages.sortNewest) }}
        </button>
        <button
          type="button"
          class="btn btn-highlight control-height"
          :disabled="projectsFiltered.length === 0"
          @click="goToProjects()"
        >
          <ModerationIcon /> {{ formatMessage(messages.startModerating) }}
        </button>
      </template>
    </div>
    <template v-if="sectionMode === 'history'">
      <div v-if="loadingHistory" class="flex justify-center py-8">
        <LogoAnimated />
      </div>
      <MascotMessage
        v-else-if="historyHits.length === 0"
        mood="clueless"
        :message="formatMessage(messages.historyEmpty)"
      />
      <div v-else class="history-list">
        <div
          v-for="entry in historyHits"
          :key="entry.id"
          class="universal-card recessed history-row"
        >
          <div class="history-main">
            <NuxtLink
              :to="`/${entry.project_type || 'mod'}/${entry.project_slug || entry.project_id}/moderation`"
              class="text-link history-project"
            >
              {{ entry.project_title }}
            </NuxtLink>
            <div class="history-status-change">
              <Badge :type="entry.old_status" />
              <span class="history-arrow">→</span>
              <Badge :type="entry.new_status" />
            </div>
          </div>
          <div class="history-meta">
            <NuxtLink
              v-if="entry.author_username"
              :to="`/user/${entry.author_username}`"
              class="iconified-link"
            >
              <Avatar :src="entry.author_avatar_url" circle size="xxs" raised />
              <span>{{ entry.author_username }}</span>
            </NuxtLink>
            <span v-else>{{ formatMessage(messages.systemAuthor) }}</span>
            <span class="history-date" v-tooltip="formatDateTime(entry.created)">
              {{ formatRelativeTime(entry.created) }}
            </span>
          </div>
        </div>
      </div>
      <div v-if="historyPageCount > 1" class="mt-4 flex justify-end">
        <Pagination
          :page="historyPage"
          :count="historyPageCount"
          @switch-page="setHistoryPage"
        />
      </div>
    </template>
    <template v-else>
      <p v-if="projectType !== 'all'" class="project-count">
        {{ formatMessage(messages.countFiltered, { shown: projectsFiltered.length, total: projects.length }) }}
      </p>
      <p v-else class="project-count">{{ formatMessage(messages.countAll, { total: projects.length }) }}</p>
      <p v-if="projectsOver24Hours.length > 0" class="warning project-count">
        <WarningIcon /> {{ formatMessage(messages.over24h, { count: projectsOver24Hours.length }) }}
      </p>
      <p v-if="projectsOver48Hours.length > 0" class="danger project-count">
        <WarningIcon /> {{ formatMessage(messages.over48h, { count: projectsOver48Hours.length }) }}
      </p>
      <div
        v-for="project in projectsSorted"
        :key="`project-${project.id}`"
        class="universal-card recessed project"
      >
        <div class="project-title">
          <div class="project-main-row">
            <nuxt-link
              :to="`/${project.inferred_project_type}/${project.slug}`"
              class="iconified-link entity-link"
            >
              <EntityAvatar
                :src="project.icon_url"
                :alt="project.name"
                :kind="project.inferred_project_type"
                size="xs"
                raised
              />
              <span class="title">{{ project.name }}</span>
            </nuxt-link>
            <template v-if="project.owner">
              <span class="by-label">{{ formatMessage(messages.by) }}</span>
              <nuxt-link
                :to="`/user/${project.owner.user.username}`"
                class="iconified-link"
              >
                <Avatar :src="project.owner.user.avatar_url" circle size="xxs" raised />
                <span>{{ project.owner.user.username }}</span>
              </nuxt-link>
            </template>
            <template v-else-if="project.org">
              <span class="by-label">{{ formatMessage(messages.by) }}</span>
              <nuxt-link
                :to="`/organization/${project.org.slug}`"
                class="iconified-link"
              >
                <Avatar :src="project.org.icon_url" circle size="xxs" raised />
                <span>{{ project.org.name }}</span>
              </nuxt-link>
            </template>
          </div>
          <div class="project-request-row">
            <span>{{ formatMessage(messages.requesting) }}</span>
            <Badge :type="project.requested_status ? project.requested_status : 'approved'" />
          </div>
        </div>
        <div class="project-action">
          <nuxt-link
            :to="`/${project.inferred_project_type}/${project.slug}`"
            class="iconified-button raised-button"
          >
            <EyeIcon /> {{ formatMessage(messages.viewProject) }}
          </nuxt-link>
        </div>
        <span v-if="project.queued" :class="`submitter-info ${project.age_warning}`">
          <WarningIcon v-if="project.age_warning" />
          {{ formatMessage(messages.submitted) }}
          <span v-tooltip="formatDateTime(project.queued)">{{
            formatRelativeTime(project.queued)
          }}</span>
        </span>
        <span v-else class="submitter-info"><UnknownIcon /> {{ formatMessage(messages.unknownDate) }}</span>
      </div>
    </template>
  </section>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { DropdownSelect, MascotMessage, Pagination, useDateFormat } from "@icmods/ui";
import { FilterXIcon, HistoryIcon } from "@icmods/assets";
import LogoAnimated from "~/components/brand/LogoAnimated.vue";
import Avatar from "~/components/ui/Avatar.vue";
import EntityAvatar from "~/components/ui/EntityAvatar.vue";
import UnknownIcon from "~/assets/images/utils/unknown.svg?component";
import EyeIcon from "~/assets/images/utils/eye.svg?component";
import SortAscIcon from "~/assets/images/utils/sort-asc.svg?component";
import SortDescIcon from "~/assets/images/utils/sort-desc.svg?component";
import WarningIcon from "~/assets/images/utils/issues.svg?component";
import ModerationIcon from "~/assets/images/sidebar/admin.svg?component";
import Badge from "~/components/ui/Badge.vue";
import { formatProjectType } from "~/plugins/shorthands.js";

const { formatMessage } = useVIntl();
const { formatDateTime, formatRelativeTime } = useDateFormat();
const messages = defineMessages({
  pageTitle: { id: "moderation.review.page-title", defaultMessage: "Review projects — Inner Core Mods" },
  title: { id: "moderation.review.title", defaultMessage: "Review projects" },
  typeLabel: { id: "report.list.type-label", defaultMessage: "Type:" },
  resetFilter: { id: "report.list.reset-filter", defaultMessage: "Reset filter" },
  typeAll: { id: "moderation.review.type.all", defaultMessage: "All" },
  typeMod: { id: "moderation.review.type.mod", defaultMessage: "Mods" },
  typeModpack: { id: "moderation.review.type.modpack", defaultMessage: "Modpacks" },
  typeServer: { id: "moderation.review.type.server", defaultMessage: "Servers" },
  sortOldest: { id: "moderation.review.sort.oldest", defaultMessage: "Sorting by oldest" },
  sortNewest: { id: "moderation.review.sort.newest", defaultMessage: "Sorting by newest" },
  startModerating: { id: "moderation.review.start", defaultMessage: "Start moderating" },
  countFiltered: { id: "moderation.review.count-filtered", defaultMessage: "Showing {shown} of {total} projects in the queue." },
  countAll: { id: "moderation.review.count-all", defaultMessage: "There are {total} projects in the queue." },
  over24h: { id: "moderation.review.over-24h", defaultMessage: "{count} {count, plural, one {project has} other {projects have}} been in the queue for over 24 hours." },
  over48h: { id: "moderation.review.over-48h", defaultMessage: "{count} {count, plural, one {project has} other {projects have}} been in the queue for over 48 hours." },
  by: { id: "moderation.review.by", defaultMessage: "by" },
  requesting: { id: "moderation.review.requesting", defaultMessage: "is requesting to be" },
  viewProject: { id: "moderation.review.view-project", defaultMessage: "View project" },
  submitted: { id: "moderation.review.submitted", defaultMessage: "Submitted" },
  unknownDate: { id: "moderation.review.unknown-date", defaultMessage: "Unknown queue date" },
  tabQueue: { id: "moderation.review.tab.queue", defaultMessage: "Queue" },
  tabHistory: { id: "moderation.review.tab.history", defaultMessage: "History" },
  historyEmpty: { id: "moderation.review.history.empty", defaultMessage: "No review history yet." },
  systemAuthor: { id: "moderation.messages.system", defaultMessage: "System" },
});

const HISTORY_LIMIT = 20;
const sectionMode = ref("queue");
const historyHits = ref([]);
const historyTotal = ref(0);
const historyPage = ref(1);
const historyLoaded = ref(false);
const loadingHistory = ref(false);
const historyPageCount = computed(() => Math.max(1, Math.ceil(historyTotal.value / HISTORY_LIMIT)));

async function fetchHistory() {
  loadingHistory.value = true;
  try {
    const offset = (historyPage.value - 1) * HISTORY_LIMIT;
    const res = await useBaseFetch(
      `moderation/review_history?offset=${offset}&limit=${HISTORY_LIMIT}`,
      { internal: true },
    );
    historyHits.value = res?.hits ?? [];
    historyTotal.value = res?.total ?? 0;
    historyLoaded.value = true;
  } catch {
    historyHits.value = [];
    historyTotal.value = 0;
  } finally {
    loadingHistory.value = false;
  }
}

function setHistoryPage(page) {
  historyPage.value = page;
  fetchHistory();
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

watch(sectionMode, (mode) => {
  if (mode === "history" && !historyLoaded.value) {
    fetchHistory();
  }
});

function formatTypeOption(type) {
  if (type === "all") return formatMessage(messages.typeAll);
  if (type === "mod") return formatMessage(messages.typeMod);
  if (type === "modpack") return formatMessage(messages.typeModpack);
  if (type === "server") return formatMessage(messages.typeServer);
  return formatProjectType(type) + "s";
}

useHead({
  title: () => formatMessage(messages.pageTitle),
});
const app = useNuxtApp();

const router = useRouter();

const now = Date.now();
const TIME_24H = 86400000;
const TIME_48H = TIME_24H * 2;

const { data: projects } = await useAsyncData("moderation/projects?count=1000", () =>
  useBaseFetch("moderation/projects?count=1000", { internal: true }),
);
const members = ref([]);
const projectType = ref("all");
const oldestFirst = ref(true);

const projectsFiltered = computed(() =>
  (projects.value ?? []).filter(
    (x) =>
      projectType.value === "all" ||
      app.$getProjectTypeForUrl(x.project_types[0], x.loaders) === projectType.value,
  ),
);

const projectsSorted = computed(() =>
  [...projectsFiltered.value].sort((a, b) => (oldestFirst.value ? b.age - a.age : a.age - b.age)),
);

const projectsOver24Hours = computed(() =>
  projectsFiltered.value.filter((project) => project.age >= TIME_24H && project.age < TIME_48H),
);
const projectsOver48Hours = computed(() =>
  projectsFiltered.value.filter((project) => project.age >= TIME_48H),
);

const projectTypes = computed(() => {
  const set = new Set();
  set.add("all");

  if (projects.value) {
    for (const project of projects.value) {
      set.add(project.inferred_project_type ?? app.$getProjectTypeForUrl(project.project_types[0], project.loaders));
    }
  }

  return [...set];
});

const projectTypeSelectOptions = computed(() =>
  projectTypes.value.map((value) => ({
    value,
    label: formatTypeOption(value),
  })),
);

const selectedTypeOption = computed({
  get: () =>
    projectTypeSelectOptions.value.find((opt) => opt.value === projectType.value) ??
    projectTypeSelectOptions.value[0],
  set: (opt) => {
    projectType.value = opt?.value ?? "all";
  },
});

if (projects.value) {
  const teamIds = projects.value.map((x) => x.team_id || x.team).filter(Boolean);
  const organizationIds = projects.value.filter((x) => x.organization).map((x) => x.organization);

  const url = `teams?ids=${encodeURIComponent(JSON.stringify(teamIds))}`;
  const orgUrl = `organizations?ids=${encodeURIComponent(JSON.stringify(organizationIds))}`;
  const { data: result } = await useAsyncData(url, () => useBaseFetch(url));
  const { data: orgs } = organizationIds.length
    ? await useAsyncData(orgUrl, () => useBaseFetch(orgUrl, { apiVersion: 3 }))
    : { data: ref([]) };

  if (result.value) {
    members.value = result.value;
  }

  const allMembers = members.value ? members.value.flat() : [];
  projects.value = projects.value.map((project) => {
    const projectTeamId = project.team_id || project.team;
    project.owner =
      allMembers.find((x) => x.team_id === projectTeamId && x.role === "Owner") ||
      allMembers.find((x) => x.team_id === projectTeamId && x.is_owner) ||
      allMembers.find((x) => x.team_id === projectTeamId) ||
      null;
    project.org = orgs.value ? orgs.value.find((x) => x.id === project.organization) : null;
    project.age = project.queued ? now - new Date(project.queued).getTime() : Number.MAX_VALUE;
    project.age_warning = "";
    if (project.age > TIME_24H * 2) {
      project.age_warning = "danger";
    } else if (project.age > TIME_24H) {
      project.age_warning = "warning";
    }
    project.inferred_project_type = app.$getProjectTypeForUrl(
      project.project_types[0],
      project.loaders,
    );
    return project;
  });
}

async function goToProjects() {
  const project = projectsFiltered.value[0];
  await router.push({
    name: "type-id",
    params: {
      type: project.project_types[0],
      id: project.slug ? project.slug : project.id,
    },
    state: {
      showChecklist: true,
      projects: projectsFiltered.value.slice(1).map((x) => (x.slug ? x.slug : x.id)),
    },
  });
}
</script>
<style lang="scss" scoped>
.review-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.control-height {
  height: 40px;
}

.push-right {
  margin-left: auto;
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

.project {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-sm);
  @media screen and (min-width: 650px) {
    display: grid;
    grid-template: "title action" "date action";
    grid-template-columns: 1fr auto;
    align-items: center;
  }
}

.submitter-info {
  margin: 0;
  grid-area: date;

  svg {
    vertical-align: top;
  }
}

.warning {
  color: var(--color-orange);
}

.danger {
  color: var(--color-red);
  font-weight: bold;
}

.project-count {
  margin-block: var(--spacing-card-md);

  svg {
    vertical-align: top;
  }
}

.project-action {
  grid-area: action;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.project-title {
  grid-area: title;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.35rem;
}

.project-main-row,
.project-request-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.project-request-row {
  color: var(--color-secondary);
  font-size: var(--font-size-sm);
}

.by-label {
  color: var(--color-secondary);
}

:deep(.avatar) {
  flex-shrink: 0;

  &.size-xs {
    margin-right: var(--spacing-card-xs);
  }
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-card-sm);
}

.history-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-card-sm);
  margin-bottom: 0;
}

.history-main,
.history-status-change,
.history-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.history-project {
  font-weight: 700;
}

.history-arrow,
.history-date {
  color: var(--color-secondary);
  font-size: var(--font-size-sm);
}
</style>
