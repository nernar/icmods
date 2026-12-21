<template>
  <div>
    <ChartDisplay :projects="projects ?? undefined" :personal="true" />
  </div>
</template>

<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import ChartDisplay from "~/components/ui/charts/ChartDisplay.vue";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  pageTitle: {
    id: "dashboard.analytics.title",
    defaultMessage: "Analytics — Inner Core Mods",
  },
});

definePageMeta({
  middleware: "auth",
});

useHead({
  title: () => formatMessage(messages.pageTitle),
});

const auth = await useAuth();
const id = auth.value?.user?.id;

const { data: projects } = await useAsyncData(`user/${id}/projects`, () =>
  useBaseFetch(`user/${id}/projects`),
);
</script>
