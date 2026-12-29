<template>
  <Chips v-if="false" v-model="viewMode" :items="['open', 'archived']" />
  <ReportInfo
    v-for="report in filteredReports"
    :key="report.id"
    :report="report"
    :thread="report.thread"
    :moderation="moderation"
    raised
    :auth="auth"
    class="universal-card recessed"
  />
  <p v-if="filteredReports.length === 0">{{ formatMessage(messages.empty) }}</p>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import Chips from "~/components/ui/Chips.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  empty: { id: "report.list.empty", defaultMessage: "You don't have any active reports." },
});
import ReportInfo from "~/components/ui/report/ReportInfo.vue";
import { addReportMessage } from "~/helpers/threads.js";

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

const viewMode = ref("open");
const reports = ref([]);
const filteredReports = computed(() =>
  reports.value.filter(
    (x) =>
      (props.moderation || x.reporterUser?.id === props.auth.user?.id) &&
      (viewMode.value === "open" ? x.open : !x.open),
  ),
);

let { data: rawReports } = await useAsyncData("report", () => useBaseFetch("report?count=1000"));

rawReports = (rawReports.value ?? []).map((report) => {
  report.item_id = String(report.item_id ?? "").replace(/"/g, "");
  return report;
});

const reporterUsers = rawReports.map((report) => report.reporter);
const reportedUsers = rawReports
  .filter((report) => report.item_type === "user")
  .map((report) => report.item_id);
const versionReports = rawReports.filter((report) => report.item_type === "version");
const versionIds = [...new Set(versionReports.map((report) => report.item_id))];
const userIds = [...new Set(reporterUsers.concat(reportedUsers))];
const threadIds = [
  ...new Set(rawReports.filter((report) => report.thread_id).map((report) => report.thread_id)),
];

const [{ data: users }, { data: versions }, { data: threads }] = await Promise.all([
  await useAsyncData(`users?ids=${JSON.stringify(userIds)}`, () =>
    useBaseFetch(`users?ids=${encodeURIComponent(JSON.stringify(userIds))}`),
  ),
  await useAsyncData(`versions?ids=${JSON.stringify(versionIds)}`, () =>
    useBaseFetch(`versions?ids=${encodeURIComponent(JSON.stringify(versionIds))}`),
  ),
  await useAsyncData(`threads?ids=${JSON.stringify(threadIds)}`, () =>
    useBaseFetch(`threads?ids=${encodeURIComponent(JSON.stringify(threadIds))}`),
  ),
]);

const reportedProjects = rawReports
  .filter((report) => report.item_type === "project")
  .map((report) => report.item_id);
const usersList = users.value ?? [];
const versionsList = versions.value ?? [];
const threadsList = threads.value ?? [];

const versionProjects = versionsList.map((version) => version.project_id).filter(Boolean);
const projectIds = [...new Set(reportedProjects.concat(versionProjects))];

const { data: projects } = await useAsyncData(`projects?ids=${JSON.stringify(projectIds)}`, () =>
  useBaseFetch(`projects?ids=${encodeURIComponent(JSON.stringify(projectIds))}`),
);
const projectsList = projects.value ?? [];

reports.value = rawReports.map((report) => {
  report.reporterUser = usersList.find((user) => user.id === report.reporter) ?? null;
  if (report.item_type === "user") {
    report.user = usersList.find((user) => user.id === report.item_id) ?? null;
  } else if (report.item_type === "project") {
    report.project = projectsList.find((project) => project.id === report.item_id) ?? null;
  } else if (report.item_type === "version") {
    report.version = versionsList.find((version) => version.id === report.item_id) ?? null;
    report.project = report.version?.project_id
      ? projectsList.find((project) => project.id === report.version.project_id) ?? null
      : null;
  }
  if (report.thread_id) {
    const foundThread = threadsList.find((thread) => report.thread_id === thread.id);
    if (foundThread) {
      report.thread = addReportMessage(foundThread, report);
    }
  }
  report.open = true;
  return report;
});
</script>
