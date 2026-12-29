<template>
  <div>
    <div v-if="moderation" class="mb-4">
      <Chips
        v-model="viewMode"
        :items="['open', 'history']"
        :format-label="formatViewMode"
      />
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
      <p v-if="displayedReports.length === 0">
        {{ formatMessage(viewMode === "history" ? messages.emptyHistory : messages.empty) }}
      </p>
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
import { Pagination } from "@icmods/ui";
import Chips from "~/components/ui/Chips.vue";
import ReportInfo from "~/components/ui/report/ReportInfo.vue";
import LogoAnimated from "~/components/brand/LogoAnimated.vue";
import { addReportMessage } from "~/helpers/threads.js";

const config = useRuntimeConfig();
const vintl = useVIntl();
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
  emptyHistory: { id: "report.list.empty-history", defaultMessage: "No closed reports yet." },
  tabOpen: { id: "report.list.tab.open", defaultMessage: "Open" },
  tabHistory: { id: "report.list.tab.history", defaultMessage: "History" },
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
const reports = ref([]);
const historyReports = ref([]);
const historyTotal = ref(0);
const historyPage = ref(1);
const historyLoaded = ref(false);
const loadingHistory = ref(false);

const filteredReports = computed(() =>
  reports.value.filter(
    (x) =>
      (props.moderation || x.reporterUser?.id === props.auth.user?.id) &&
      (viewMode.value === "open" ? x.open : !x.open),
  ),
);

const displayedReports = computed(() =>
  props.moderation && viewMode.value === "history" ? historyReports.value : filteredReports.value,
);

const historyPageCount = computed(() => Math.max(1, Math.ceil(historyTotal.value / HISTORY_LIMIT)));

function formatViewMode(mode) {
  return formatMessage(mode === "history" ? messages.tabHistory : messages.tabOpen);
}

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
    const res = await fetchWithContext(
      `moderation/reports_history?offset=${offset}&limit=${HISTORY_LIMIT}`,
      true,
    );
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

const { data: initialReports } = await useAsyncData("report-hydrated", async () => {
  const raw = await fetchWithContext("report?count=1000");
  return await hydrateReports(raw ?? []);
});
reports.value = initialReports.value ?? [];
</script>
