<template>
  <div>
    <template v-if="!flowId">
      <h1>{{ formatMessage(messages.invalidTitle) }}</h1>
      <section class="auth-form">
        <p>{{ formatMessage(messages.invalidDescription) }}</p>
      </section>
    </template>
    <template v-else-if="approved">
      <h1>{{ formatMessage(messages.approvedTitle) }}</h1>
      <section class="auth-form">
        <p>{{ formatMessage(messages.approvedDescription) }}</p>
      </section>
    </template>
    <template v-else-if="auth.user">
      <h1>{{ formatMessage(messages.title) }}</h1>
      <section class="auth-form">
        <div class="auth-app__user">
          <Avatar :src="auth.user.avatar_url" :alt="auth.user.username" size="48px" circle />
          <div class="auth-app__meta">
            <strong>{{ auth.user.username }}</strong>
            <span>{{ formatMessage(messages.signedInAs) }}</span>
          </div>
        </div>
        <p>{{ formatMessage(messages.description) }}</p>
        <div class="auth-app__actions">
          <button class="btn" :disabled="pending" @click="cancel">
            <XIcon aria-hidden="true" />
            {{ formatMessage(commonMessages.cancelButton) }}
          </button>
          <button class="btn btn-primary" :disabled="pending" @click="approve">
            <CheckIcon aria-hidden="true" />
            {{ formatMessage(messages.approveButton) }}
          </button>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
import { CheckIcon, XIcon } from "@icmods/assets";
import { Avatar, commonMessages } from "@icmods/ui";

const { formatMessage } = useVIntl();
const nuxtApp = useNuxtApp();
const route = useRoute();
const auth = await useAuth();

const messages = defineMessages({
  title: {
    id: "auth.app.title",
    defaultMessage: "Sign in to app",
  },
  description: {
    id: "auth.app.description",
    defaultMessage: "Confirm that you want to sign in to the Inner Core Mods app with this account.",
  },
  signedInAs: {
    id: "auth.app.signed-in-as",
    defaultMessage: "Active account",
  },
  approveButton: {
    id: "auth.app.approve",
    defaultMessage: "Authorize app",
  },
  approvedTitle: {
    id: "auth.app.approved.title",
    defaultMessage: "You're signed in",
  },
  approvedDescription: {
    id: "auth.app.approved.description",
    defaultMessage: "You can return to the Inner Core Mods app and close this browser tab.",
  },
  invalidTitle: {
    id: "auth.app.invalid.title",
    defaultMessage: "Invalid sign-in link",
  },
  invalidDescription: {
    id: "auth.app.invalid.description",
    defaultMessage: "Start signing in again from the Inner Core Mods app.",
  },
});

useHead({
  title: () => `${formatMessage(messages.title)} — Inner Core Mods`,
});

const flowId = computed(() => (typeof route.query.flow === "string" ? route.query.flow : ""));
const pending = ref(false);
const approved = ref(false);

if (flowId.value && !auth.value.user) {
  await navigateTo({
    path: "/auth/sign-in",
    query: {
      redirect: `/auth/app?flow=${flowId.value}`,
    },
  });
}

async function approve() {
  if (!flowId.value || pending.value) return;
  pending.value = true;
  try {
    await useBaseFetch("auth/app/approve", {
      method: "POST",
      body: { flow: flowId.value },
    });
    approved.value = true;
  } catch (err) {
    nuxtApp.$notify({
      group: "main",
      title: formatMessage(commonMessages.errorNotificationTitle),
      text: err?.data?.description || String(err),
      type: "error",
    });
  } finally {
    pending.value = false;
  }
}

function cancel() {
  if (import.meta.client && window.history.length > 1) {
    window.close();
  }
  navigateTo("/");
}
</script>

<style scoped lang="scss">
.auth-app__user {
  display: flex;
  align-items: center;
  gap: var(--gap-md);
  padding: var(--gap-md);
  border-radius: var(--radius-md);
  background: var(--color-button-bg);
}

.auth-app__meta {
  display: flex;
  flex-direction: column;
  min-width: 0;

  strong {
    color: var(--color-contrast);
  }

  span {
    font-size: var(--font-size-sm);
    color: var(--color-secondary);
  }
}

.auth-app__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--gap-sm);
}
</style>
