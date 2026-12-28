<template>
  <div>
    <section class="universal-card">
      <Breadcrumbs
        v-if="breadcrumbsStack"
        :current-title="formatMessage(messages.breadcrumb, { id: reportId })"
        :link-stack="breadcrumbsStack"
      />
      <h2>{{ formatMessage(messages.details) }}</h2>
      <ReportInfo :report="report" :show-thread="false" :show-message="false" :auth="auth" />
    </section>
    <section class="universal-card">
      <h2>{{ formatMessage(messages.messages) }}</h2>
      <ConversationThread
        v-if="thread"
        :thread="thread"
        :report="report"
        :auth="auth"
        @update-thread="updateThread"
      />
    </section>
  </div>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import Breadcrumbs from "~/components/ui/Breadcrumbs.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  breadcrumb: { id: "report.view.breadcrumb", defaultMessage: "Report {id}" },
  details: { id: "report.view.details", defaultMessage: "Report details" },
  messages: { id: "report.view.messages", defaultMessage: "Messages" },
  notFound: { id: "report.view.not-found", defaultMessage: "Report not found" },
});
import ConversationThread from "~/components/ui/thread/ConversationThread.vue";
import ReportInfo from "~/components/ui/report/ReportInfo.vue";
import { addReportMessage } from "~/helpers/threads.js";

const props = defineProps({
  reportId: {
    type: String,
    required: true,
  },
  breadcrumbsStack: {
    type: Array,
    default: null,
  },
  auth: {
    type: Object,
    required: true,
  },
});

const report = ref(null);

await fetchReport().then((result) => {
  report.value = result;
});

const rawThread = ref(null);
if (report.value?.thread_id) {
  const { data: fetchedThread } = await useAsyncData(`thread/${report.value.thread_id}`, () =>
    useBaseFetch(`thread/${report.value.thread_id}`),
  );
  rawThread.value = fetchedThread.value ?? null;
}
const thread = computed(() =>
  rawThread.value ? addReportMessage(rawThread.value, report.value) : null,
);

async function updateThread(newThread) {
  rawThread.value = newThread;
  report.value = await fetchReport();
}

async function fetchReport() {
  const { data: rawReport } = await useAsyncData(`report/${props.reportId}`, () =>
    useBaseFetch(`report/${props.reportId}`),
  );
  if (!rawReport.value) {
    throw createError({
      statusCode: 404,
      statusMessage: formatMessage(messages.notFound),
    });
  }
  rawReport.value.item_id = String(rawReport.value.item_id ?? "").replace(/"/g, "");

  const userIds = [];
  if (rawReport.value.reporter) {
    userIds.push(rawReport.value.reporter);
  }
  if (rawReport.value.item_type === "user" && rawReport.value.item_id) {
    userIds.push(rawReport.value.item_id);
  }

  const versionId = rawReport.value.item_type === "version" ? rawReport.value.item_id : null;

  let users = [];
  if (userIds.length > 0) {
    const { data: usersVal } = await useAsyncData(`users?ids=${JSON.stringify(userIds)}`, () =>
      useBaseFetch(`users?ids=${encodeURIComponent(JSON.stringify(userIds))}`),
    );
    users = usersVal.value ?? [];
  }

  let version = null;
  if (versionId) {
    const { data: versionVal } = await useAsyncData(`version/${versionId}`, () =>
      useBaseFetch(`version/${versionId}`),
    );
    version = versionVal.value ?? null;
  }

  const projectId = version
    ? version.project_id
    : rawReport.value.item_type === "project"
      ? rawReport.value.item_id
      : null;

  let project = null;
  if (projectId) {
    const { data: projectVal } = await useAsyncData(`project/${projectId}`, () =>
      useBaseFetch(`project/${projectId}`),
    );
    project = projectVal.value ?? null;
  }

  const reportData = rawReport.value;
  reportData.project = project;
  reportData.version = version;
  reportData.reporterUser = users.find((user) => user.id === rawReport.value.reporter) ?? null;
  if (rawReport.value.item_type === "user") {
    reportData.user = users.find((user) => user.id === rawReport.value.item_id) ?? null;
  }
  return reportData;
}
</script>
<style lang="scss" scoped>
.stacked {
  display: flex;
  flex-direction: column;
}
</style>
