<template>
  <ReportView
    v-if="isMod"
    :auth="auth"
    :report-id="route.params.id"
    :breadcrumbs-stack="[{ href: '/moderation/reports', label: formatMessage(messages.reports) }]"
  />
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import ReportView from "~/components/ui/report/ReportView.vue";
import { isStaff } from "~/helpers/users.js";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  reports: { id: "moderation.reports.title", defaultMessage: "Reports" },
  pageTitle: { id: "moderation.report.page-title", defaultMessage: "Report {id} — Inner Core Mods" },
});

const route = useNativeRoute();
useHead({
  title: () => formatMessage(messages.pageTitle, { id: route.params.id }),
});
const auth = await useAuth();
const isMod = computed(() => isStaff(auth.value?.user));
if (!isMod.value) {
  await navigateTo(`/dashboard/report/${route.params.id}`, { replace: true });
}
</script>
