<template>
  <div>
    <section class="universal-card">
      <Breadcrumbs
        v-if="history"
        :current-title="formatMessage(messages.historyBreadcrumb)"
        :link-stack="[
          { href: `/dashboard/notifications`, label: formatMessage(messages.notificationsTitle) },
        ]"
      />
      <div class="header__row">
        <div class="header__title">
          <h2 v-if="history" class="text-2xl">{{ formatMessage(messages.historyTitle) }}</h2>
          <h2 v-else class="text-2xl">{{ formatMessage(messages.notificationsTitle) }}</h2>
        </div>
        <template v-if="!history">
          <Button v-if="hasRead" @click="updateRoute()">
            <HistoryIcon /> {{ formatMessage(messages.viewHistory) }}
          </Button>
          <Button v-if="notifications.length > 0" color="danger" @click="readAll()">
            <CheckCheckIcon /> {{ formatMessage(messages.markAllAsRead) }}
          </Button>
        </template>
      </div>
      <Chips
        v-if="notifTypes.length > 1"
        v-model="selectedType"
        :items="notifTypes"
        :format-label="formatNotifType"
        :capitalize="false"
      />
      <p v-if="pending">{{ formatMessage(messages.loading) }}</p>
      <template v-else-if="error">
        <p>{{ formatMessage(messages.errorLoading) }}</p>
        <pre>
          {{ error }}
        </pre>
      </template>
      <template v-else-if="notifications && notifications.length > 0">
        <NotificationItem
          v-for="notification in notifications"
          :key="notification.id"
          :notifications="notifications"
          class="universal-card recessed"
          :notification="notification"
          :auth="auth"
          raised
          @update:notifications="() => refresh()"
        />
      </template>
      <p v-else>{{ formatMessage(messages.emptyState) }}</p>
      <Pagination :page="page" :count="pages" @switch-page="changePage" />
    </section>
  </div>
</template>
<script setup>
import { defineMessages, useVIntl } from "@vintl/vintl";
import { Button } from "@icmods/ui";
import { HistoryIcon } from "@icmods/assets";
import {
  fetchExtraNotificationData,
  groupNotifications,
  markAsRead,
} from "~/helpers/notifications.js";
import NotificationItem from "~/components/ui/NotificationItem.vue";
import Chips from "~/components/ui/Chips.vue";
import CheckCheckIcon from "~/assets/images/utils/check-check.svg?component";
import Breadcrumbs from "~/components/ui/Breadcrumbs.vue";
import Pagination from "~/components/ui/Pagination.vue";

const { formatMessage } = useVIntl();

const messages = defineMessages({
  pageTitle: {
    id: "dashboard.notifications.page-title",
    defaultMessage: "Notifications — Inner Core Mods",
  },
  historyBreadcrumb: {
    id: "dashboard.notifications.breadcrumb.history",
    defaultMessage: "History",
  },
  historyTitle: {
    id: "dashboard.notifications.history.title",
    defaultMessage: "Notification history",
  },
  notificationsTitle: {
    id: "dashboard.notifications.title",
    defaultMessage: "Notifications",
  },
  viewHistory: {
    id: "dashboard.notifications.button.view-history",
    defaultMessage: "View history",
  },
  markAllAsRead: {
    id: "dashboard.notifications.button.mark-all-read",
    defaultMessage: "Mark all as read",
  },
  filterAll: {
    id: "dashboard.notifications.filter.all",
    defaultMessage: "All",
  },
  filterProjectUpdate: {
    id: "dashboard.notifications.filter.project-update",
    defaultMessage: "Project updates",
  },
  filterTeamInvite: {
    id: "dashboard.notifications.filter.team-invite",
    defaultMessage: "Team invites",
  },
  filterOrganizationInvite: {
    id: "dashboard.notifications.filter.organization-invite",
    defaultMessage: "Organization invites",
  },
  filterStatusChange: {
    id: "dashboard.notifications.filter.status-change",
    defaultMessage: "Status changes",
  },
  filterModeratorMessage: {
    id: "dashboard.notifications.filter.moderator-message",
    defaultMessage: "Moderator messages",
  },
  filterLegacyMarkdown: {
    id: "dashboard.notifications.filter.legacy-markdown",
    defaultMessage: "Other",
  },
  loading: {
    id: "dashboard.notifications.loading",
    defaultMessage: "Loading notifications...",
  },
  errorLoading: {
    id: "dashboard.notifications.error.loading",
    defaultMessage: "Error loading notifications:",
  },
  emptyState: {
    id: "dashboard.notifications.empty",
    defaultMessage: "You don't have any unread notifications.",
  },
});

useHead({
  title: () => formatMessage(messages.pageTitle),
});

const auth = await useAuth();

const route = useNativeRoute();
const router = useNativeRouter();

const history = computed(() => {
  return route.name === "dashboard-notifications-history";
});

const selectedType = ref("all");
const page = ref(1);

const perPage = ref(50);

const { data, pending, error, refresh } = await useAsyncData(
  async () => {
    const pageNum = page.value - 1;

    const notifications = (await useBaseFetch(`user/${auth.value.user.id}/notifications`)) ?? [];
    const showRead = history.value;
    const hasRead = notifications.some((notif) => notif.read);

    const types = [
      ...new Set(
        notifications
          .filter((notification) => {
            return showRead || !notification.read;
          })
          .map((notification) => notification.type),
      ),
    ];

    const filteredNotifications = notifications.filter(
      (notification) =>
        (selectedType.value === "all" || notification.type === selectedType.value) &&
        (showRead || !notification.read),
    );
    const pages = Math.ceil(filteredNotifications.length / perPage.value);

    return fetchExtraNotificationData(
      filteredNotifications.slice(pageNum * perPage.value, perPage.value + pageNum * perPage.value),
    ).then((notifications) => {
      return {
        notifications,
        types: types.length > 1 ? ["all", ...types] : types,
        pages,
        hasRead,
      };
    });
  },
  { watch: [page, history, selectedType] },
);

const notificationTypeMessages = {
  all: messages.filterAll,
  project_update: messages.filterProjectUpdate,
  team_invite: messages.filterTeamInvite,
  organization_invite: messages.filterOrganizationInvite,
  status_change: messages.filterStatusChange,
  moderator_message: messages.filterModeratorMessage,
  legacy_markdown: messages.filterLegacyMarkdown,
};

function formatNotifType(type) {
  const descriptor = notificationTypeMessages[type];
  if (descriptor) {
    return formatMessage(descriptor);
  }
  return String(type ?? "").replace(/_/g, " ");
}

const notifications = computed(() => {
  if (!data.value?.notifications) {
    return [];
  }
  return groupNotifications(data.value.notifications, history.value);
});
const notifTypes = computed(() => data.value?.types ?? []);
const pages = computed(() => data.value?.pages ?? 0);
const hasRead = computed(() => Boolean(data.value?.hasRead));

function updateRoute() {
  if (history.value) {
    router.push("/dashboard/notifications");
  } else {
    router.push("/dashboard/notifications/history");
  }
  selectedType.value = "all";
  page.value = 1;
}

async function readAll() {
  const ids = notifications.value.flatMap((notification) => [
    notification.id,
    ...(notification.grouped_notifs ? notification.grouped_notifs.map((notif) => notif.id) : []),
  ]);

  await markAsRead(ids);
  await refresh();
}

function changePage(newPage) {
  page.value = newPage;
  if (import.meta.client) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}
</script>
<style lang="scss" scoped>
.read-toggle-input {
  display: flex;
  align-items: center;
  gap: var(--spacing-card-md);

  .label__title {
    margin: 0;
  }
}

.header__title {
  h2 {
    margin: 0 auto 0 0;
  }
}
</style>
