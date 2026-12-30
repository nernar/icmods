<template>
  <div>
    <div v-if="moderation" class="reports-toolbar mb-3">
      <button
        type="button"
        class="btn control-height"
        :class="{ 'btn-primary': viewMode === 'history' }"
        :aria-pressed="viewMode === 'history'"
        @click="viewMode = viewMode === 'history' ? 'open' : 'history'"
      >
        <HistoryIcon aria-hidden="true" />
        {{ formatMessage(messages.tabHistory) }}
      </button>
      <DropdownSelect
        v-slot="{ selected }"
        v-model="selectedTypeOption"
        class="!w-auto"
        :name="formatMessage(messages.typeLabel)"
        :options="reportTypeSelectOptions"
        :display-name="(opt) => reportTypeSelectOptions.find((t) => t.value === opt?.value)?.label ?? opt?.label"
      >
        <span class="font-semibold text-primary">{{ formatMessage(messages.typeLabel) }} </span>
        <span class="font-semibold text-secondary">{{ selected }}</span>
      </DropdownSelect>
      <button
        v-tooltip="formatMessage(messages.resetFilter)"
        type="button"
        class="reset-filter-btn"
        :aria-label="formatMessage(messages.resetFilter)"
        :disabled="reportType === 'all'"
        @click="reportType = 'all'"
      >
        <FilterXIcon aria-hidden="true" />
      </button>
    </div>

    <div v-if="loadingHistory" class="flex justify-center py-8">
      <LogoAnimated />
    </div>
    <template v-else>
      <ReportInfo
        v-for="report in displayedReports"
        :key="report.id"
        :report="report"
        :thread="report.thread"
        :moderation="moderation"
        raised
        :auth="auth"
        class="universal-card recessed"
      />
      <MascotMessage
        v-if="displayedReports.length === 0"
        mood="clueless"
        :message="emptyMessage"
      />
      <div
        v-if="moderation && viewMode === 'history' && historyPageCount > 1"
        class="mt-4 flex justify-end"
      >
        <Pagination
          :page="historyPage"
          :count="historyPageCount"
          @switch-page="setHistoryPage"
        />
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import { defineMessages, useVIntl } from "@vintl/vintl";
import { FilterXIcon, HistoryIcon } from "@icmods/assets";
import { DropdownSelect, MascotMessage, Pagination } from "@icmods/ui";
import ReportInfo from "~/components/ui/report/ReportInfo.vue";
import LogoAnimated from "~/components/brand/LogoAnimated.vue";
import { addReportMessage } from "~/helpers/threads.js";

const config = useRuntimeConfig();
const vintl = useVIntl();
const tags = useTags();
const { formatMessage } = vintl;
const apiBase = import.meta.server ? config.apiBaseUrl : config.public.apiBaseUrl;
const internalBase = apiBase.match(/\/v\d\//)
  ? apiBase.replace(/\/v\d\//, "/_internal/")
  : apiBase.replace(/\/v\d$/, "/_internal/");
function fetchWithContext(path, internal = false) {
  return $fetch(`${internal ? internalBase : apiBase}${path}`, {
    headers: {
      ...(import.meta.server ? { "x-ratelimit-key": config.rateLimitKey } : {}),
      ...(vintl?.locale ? { "Accept-Language": String(vintl.locale) } : {}),
      ...(props.auth?.token ? { Authorization: props.auth.token } : {}),
    },
  });
}
const messages = defineMessages({
  empty: { id: "report.list.empty", defaultMessage: "You don't have any active reports." },
  emptyModeration: { id: "report.list.empty-moderation", defaultMessage: "No active reports." },
  emptyHistory: { id: "report.list.empty-history", defaultMessage: "No closed reports yet." },
  typeLabel: { id: "report.list.type-label", defaultMessage: "Type:" },
  resetFilter: { id: "report.list.reset-filter", defaultMessage: "Reset filter" },
  tabOpen: { id: "report.list.tab.open", defaultMessage: "Open" },
  tabHistory: { id: "report.list.tab.history", defaultMessage: "History" },
  typeAll: { id: "report.list.type.all", defaultMessage: "All" },
  typeSpam: { id: "report.submit.type.spam", defaultMessage: "Spam" },
  typeCopyright: { id: "report.submit.type.copyright", defaultMessage: "Copyright" },
  typeInappropriate: { id: "report.submit.type.inappropriate", defaultMessage: "Inappropriate" },
  typeMalicious: { id: "report.submit.type.malicious", defaultMessage: "Malicious" },
  typeNameSquatting: { id: "report.submit.type.name-squatting", defaultMessage: "Name squatting" },
});

const props = defineProps({
  moderation: {
    type: Boolean,
    default: false,
  },
  auth: {
    type: Object,
    required: true,
  },
});

const HISTORY_LIMIT = 20;
const viewMode = ref("open");
const reportType = ref("all");
const reports = ref([]);
const historyReports = ref([]);
const historyTotal = ref(0);
const historyPage = ref(1);
const historyLoaded = ref(false);
const loadingHistory = ref(false);

const reportTypeOptions = computed(() => {
  const fromTags = Array.isArray(tags.value?.reportTypes) ? tags.value.reportTypes : [];
  const fromLoaded = [...reports.value, ...historyReports.value]
    .map((r) => r.report_type)
    .filter(Boolean);
  return ["all", ...new Set([...fromTags, ...fromLoaded])];
});

const reportTypeSelectOptions = computed(() =>
  reportTypeOptions.value.map((value) => ({
    value,
    label: formatReportTypeChip(value),
  })),
);

const selectedTypeOption = computed({
  get: () =>
    reportTypeSelectOptions.value.find((opt) => opt.value === reportType.value) ??
    reportTypeSelectOptions.value[0],
  set: (opt) => {
    reportType.value = opt?.value ?? "all";
  },
});

const emptyMessage = computed(() => {
  if (viewMode.value === "history") return formatMessage(messages.emptyHistory);
  if (props.moderation) return formatMessage(messages.emptyModeration);
  return formatMessage(messages.empty);
});

function formatReportTypeChip(value) {
  if (value === "all") return formatMessage(messages.typeAll);
  if (value === "spam") return formatMessage(messages.typeSpam);
  if (value === "copyright") return formatMessage(messages.typeCopyright);
  if (value === "inappropriate") return formatMessage(messages.typeInappropriate);
  if (value === "malicious") return formatMessage(messages.typeMalicious);
  if (value === "name-squatting") return formatMessage(messages.typeNameSquatting);
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "";
}

const filteredReports = computed(() =>
  reports.value.filter(
    (x) =>
      (props.moderation || x.reporterUser?.id === props.auth.user?.id) &&
      (viewMode.value === "open" ? x.open : !x.open) &&
      (reportType.value === "all" || x.report_type === reportType.value),
  ),
);

const displayedReports = computed(() => {
  if (props.moderation && viewMode.value === "history") {
    return reportType.value === "all"
      ? historyReports.value
      : historyReports.value.filter((x) => x.report_type === reportType.value);
  }
  return filteredReports.value;
});

const historyPageCount = computed(() => Math.max(1, Math.ceil(historyTotal.value / HISTORY_LIMIT)));

async function hydrateReports(rawList) {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];
  const normalized = rawList.map((report) => ({
    ...report,
    item_id: String(report.item_id ?? "").replace(/"/g, ""),
  }));

  const reporterUsers = normalized.map((report) => report.reporter).filter(Boolean);
  const reportedUsers = normalized
    .filter((report) => report.item_type === "user")
    .map((report) => report.item_id)
    .filter(Boolean);
  const versionReports = normalized.filter((report) => report.item_type === "version");
  const versionIds = [...new Set(versionReports.map((report) => report.item_id).filter(Boolean))];
  const userIds = [...new Set(reporterUsers.concat(reportedUsers))];
  const threadIds = [...new Set(normalized.map((report) => report.thread_id).filter(Boolean))];

  const [usersList, versionsList, threadsList] = await Promise.all([
    userIds.length
      ? fetchWithContext(`users?ids=${encodeURIComponent(JSON.stringify(userIds))}`).catch(() => [])
      : [],
    versionIds.length
      ? fetchWithContext(`versions?ids=${encodeURIComponent(JSON.stringify(versionIds))}`).catch(() => [])
      : [],
    threadIds.length
      ? fetchWithContext(`threads?ids=${encodeURIComponent(JSON.stringify(threadIds))}`).catch(() => [])
      : [],
  ]);

  const reportedProjects = normalized
    .filter((report) => report.item_type === "project")
    .map((report) => report.item_id)
    .filter(Boolean);
  const versionProjects = (versionsList ?? []).map((version) => version.project_id).filter(Boolean);
  const projectIds = [...new Set(reportedProjects.concat(versionProjects))];

  const projectsList = projectIds.length
    ? await fetchWithContext(`projects?ids=${encodeURIComponent(JSON.stringify(projectIds))}`).catch(() => [])
    : [];

  return normalized.map((report) => {
    report.reporterUser = (usersList ?? []).find((user) => user.id === report.reporter) ?? null;
    if (report.item_type === "user") {
      report.user = (usersList ?? []).find((user) => user.id === report.item_id) ?? null;
    } else if (report.item_type === "project") {
      report.project = (projectsList ?? []).find((project) => project.id === report.item_id) ?? null;
    } else if (report.item_type === "version") {
      report.version = (versionsList ?? []).find((version) => version.id === report.item_id) ?? null;
      report.project = report.version?.project_id
        ? (projectsList ?? []).find((project) => project.id === report.version.project_id) ?? null
        : null;
    }
    if (report.thread_id) {
      const foundThread = (threadsList ?? []).find((thread) => report.thread_id === thread.id);
      if (foundThread) {
        report.thread = addReportMessage(foundThread, report);
      }
    }
    report.open = !report.closed;
    return report;
  });
}

async function fetchHistory() {
  loadingHistory.value = true;
  try {
    const offset = (historyPage.value - 1) * HISTORY_LIMIT;
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(HISTORY_LIMIT),
    });
    if (reportType.value !== "all") {
      params.set("report_type", reportType.value);
    }
    const res = await fetchWithContext(`moderation/reports_history?${params.toString()}`, true);
    historyTotal.value = res?.total ?? 0;
    historyReports.value = await hydrateReports(res?.hits ?? []);
    historyLoaded.value = true;
  } catch {
    historyReports.value = [];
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

watch(viewMode, (mode) => {
  if (props.moderation && mode === "history" && !historyLoaded.value) {
    fetchHistory();
  }
});

watch(reportType, () => {
  if (props.moderation && viewMode.value === "history") {
    historyPage.value = 1;
    fetchHistory();
  }
});

const { data: initialReports } = await useAsyncData("report-hydrated", async () => {
  const raw = await fetchWithContext("report?count=1000");
  return await hydrateReports(raw ?? []);
});
reports.value = initialReports.value ?? [];
</script>

<style scoped lang="scss">
.reports-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.control-height {
  height: 40px;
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
</style>
