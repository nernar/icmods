<template>
  <ReportView
    :auth="auth"
    :report-id="route.params.id"
    :breadcrumbs-stack="[
      { href: '/dashboard/reports', label: formatMessage(messages.activeReports) },
    ]"
  />
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import ReportView from "~/components/ui/report/ReportView.vue";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  activeReports: {
    id: "dashboard.report.breadcrumb.active-reports",
    defaultMessage: "Active reports",
  },
  pageTitle: {
    id: "dashboard.report.page-title",
    defaultMessage: "Report {id} — Inner Core Mods",
  },
});

const route = useNativeRoute();
const auth = await useAuth();

useHead({
  title: () => formatMessage(messages.pageTitle, { id: route.params.id }),
});
</script>
