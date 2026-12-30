<template>
  <div class="normal-page">
    <div class="normal-page__sidebar">
      <aside class="universal-card">
        <h1>{{ formatMessage(messages.title) }}</h1>
        <NavStack>
          <NavStackItem link="/dashboard" :label="formatMessage(messages.overview)">
            <DashboardIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem
            link="/dashboard/notifications"
            :label="formatMessage(messages.notifications)"
            :subpage-active="route.path.startsWith('/dashboard/notifications/')"
          >
            <NotificationsIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem
            link="/dashboard/reports"
            :label="formatMessage(messages.activeReports)"
            :subpage-active="route.path.startsWith('/dashboard/report/')"
          >
            <ReportIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem link="/dashboard/analytics" :label="formatMessage(messages.analytics)">
            <ChartIcon aria-hidden="true" />
          </NavStackItem>

          <h3>{{ formatMessage(messages.manage) }}</h3>
          <NavStackItem v-if="true" link="/dashboard/projects" :label="formatMessage(messages.projects)">
            <ListIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem v-if="true" link="/dashboard/organizations" :label="formatMessage(messages.organizations)">
            <OrganizationIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem
            link="/dashboard/collections"
            :label="formatMessage(commonMessages.collectionsLabel)"
          >
            <LibraryIcon aria-hidden="true" />
          </NavStackItem>
          <NavStackItem
            link="/dashboard/revenue"
            :label="formatMessage(messages.revenue)"
            :subpage-active="route.path.startsWith('/dashboard/revenue/')"
          >
            <CurrencyIcon aria-hidden="true" />
          </NavStackItem>
        </NavStack>
      </aside>
    </div>
    <div class="normal-page__content">
      <NuxtPage :route="route" />
    </div>
  </div>
</template>
<script setup>
import {
  DashboardIcon,
  CurrencyIcon,
  ListIcon,
  ReportIcon,
  BellIcon as NotificationsIcon,
  OrganizationIcon,
  LibraryIcon,
  ChartIcon,
} from "@icmods/assets";
import { defineMessages, useVIntl } from "@vintl/vintl";
import { commonMessages } from "@icmods/ui";
import NavStack from "~/components/ui/NavStack.vue";
import NavStackItem from "~/components/ui/NavStackItem.vue";

const { formatMessage } = useVIntl();
const messages = defineMessages({
  title: { id: "dashboard.nav.title", defaultMessage: "Dashboard" },
  overview: { id: "dashboard.nav.overview", defaultMessage: "Overview" },
  notifications: { id: "dashboard.nav.notifications", defaultMessage: "Notifications" },
  activeReports: { id: "dashboard.nav.active-reports", defaultMessage: "Active reports" },
  analytics: { id: "dashboard.nav.analytics", defaultMessage: "Analytics" },
  manage: { id: "dashboard.nav.manage", defaultMessage: "Manage" },
  projects: { id: "dashboard.nav.projects", defaultMessage: "Projects" },
  organizations: { id: "dashboard.nav.organizations", defaultMessage: "Organizations" },
  revenue: { id: "dashboard.nav.revenue", defaultMessage: "Revenue" },
});

definePageMeta({
  middleware: "auth",
});

const route = useNativeRoute();
</script>
