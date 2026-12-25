<template>
  <div class="normal-page">
    <div class="normal-page__sidebar">
      <aside class="universal-card">
        <h1>{{ formatMessage(messages.title) }}</h1>
        <NavStack>
          <NavStackItem link="/moderation" :label="formatMessage(messages.overview)">
            <IcmodsIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem link="/moderation/review" :label="formatMessage(messages.review)">
            <ModerationIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem link="/moderation/reports" :label="formatMessage(messages.reports)">
            <ReportIcon aria-hidden="true" />
          </NavStackItem>
        </NavStack>
      </aside>
    </div>
    <div class="normal-page__content">
      <NuxtPage />
    </div>
  </div>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import NavStack from "~/components/ui/NavStack.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  title: { id: "moderation.nav.title", defaultMessage: "Moderation" },
  overview: { id: "moderation.nav.overview", defaultMessage: "Overview" },
  review: { id: "moderation.nav.review", defaultMessage: "Review projects" },
  reports: { id: "moderation.nav.reports", defaultMessage: "Reports" },
});
import NavStackItem from "~/components/ui/NavStackItem.vue";

import IcmodsIcon from "~/assets/images/logo.svg?component";
import ModerationIcon from "~/assets/images/sidebar/admin.svg?component";
import ReportIcon from "~/assets/images/utils/report.svg?component";

definePageMeta({
  middleware: "auth",
});
</script>
