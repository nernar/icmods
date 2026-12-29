<template>
  <Card class="flex flex-col gap-4">
    <h2 class="m-0 text-xl font-extrabold text-contrast">
      {{ formatMessage(messages.commentsTitle) }}
    </h2>
    <p class="m-0 text-sm text-secondary">
      <IntlFormatted :message-id="messages.commentsDisclaimer">
        <template #rules-link="{ children }">
          <a
            href="https://inner-core.org/legal/rules"
            class="text-link hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            <component :is="() => children" />
          </a>
        </template>
        <template #issues-link="{ children }">
          <a
            v-if="project?.issues_url"
            :href="project.issues_url"
            class="text-link hover:underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            <component :is="() => children" />
          </a>
          <component :is="() => children" v-else />
        </template>
      </IntlFormatted>
    </p>
    <div v-if="loading" class="flex items-center justify-center py-8">
      <AnimatedLogo />
    </div>
    <MascotMessage v-else-if="loadError" mood="exhausted" :message="formatMessage(messages.loadFailed)">
      <ButtonStyled>
        <button class="!h-10 !px-4" @click="fetchThread()">
          <UpdatedIcon />
          {{ formatMessage(messages.retry) }}
        </button>
      </ButtonStyled>
    </MascotMessage>
    <ConversationThread
      v-else-if="thread"
      :thread="thread"
      :project="project"
      :commentary="true"
      :media-buttons="false"
      :user-link="(username) => `/user/${username}`"
      :auth="conversationAuth"
      :on-sign-in="() => authStore.signIn()"
      :on-send-reply="handleSendReply"
      :on-delete-message="handleDeleteMessage"
      :on-refresh-thread="handleRefreshThread"
      @update-thread="(newThread) => (thread = newThread)"
    />
  </Card>
</template>

<script setup>
import { computed, ref, shallowRef, watch } from 'vue'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { IntlFormatted } from '@vintl/vintl/components'
import { ofetch } from 'ofetch'
import { UpdatedIcon } from '@icmods/assets'
import { AnimatedLogo, ButtonStyled, Card, ConversationThread, MascotMessage } from '@icmods/ui'

import { get_thread } from '@/helpers/cache.js'
import { useAuthStore } from '@/store/auth.js'
import { handleError } from '@/store/notifications.js'

const authStore = useAuthStore()
const conversationAuth = computed(() =>
  authStore.user && authStore.token ? { user: authStore.user, token: authStore.token } : null,
)

const { formatMessage } = useVIntl()

const messages = defineMessages({
  commentsTitle: {
    id: 'project.comments.title',
    defaultMessage: 'Comments',
  },
  commentsDisclaimer: {
    id: 'project.comments.disclaimer',
    defaultMessage:
      "All comments are published publicly and visible to everyone who visits this page, access to your account may be restricted for violating <rules-link>content rules</rules-link>. Remember also that comments are not the place for bug reports — submit them via the project's <issues-link>Issues</issues-link> link or contact the author via socials.",
  },
  loadFailed: {
    id: 'project.comments.load-failed',
    defaultMessage: 'Failed to load comments.',
  },
  retry: {
    id: 'common.retry',
    defaultMessage: 'Retry',
  },
})

const props = defineProps({
  project: {
    type: Object,
    default: () => null,
  },
})

const thread = shallowRef(null)
const loading = ref(false)
const loadError = ref(false)
let requestId = 0

async function handleRefreshThread() {
  const threadId = props.project?.comment_thread_id
  if (!threadId) return null
  return await ofetch(`https://api.inner-core.org/v2/thread/${encodeURIComponent(threadId)}`, {
    headers: authStore.token ? { Authorization: authStore.token } : undefined,
  }).catch(() => get_thread(threadId, 'must_revalidate'))
}

async function handleSendReply(payload) {
  if (!authStore.token || !thread.value?.id) return false
  try {
    await ofetch(`https://api.inner-core.org/v2/thread/${encodeURIComponent(thread.value.id)}`, {
      method: 'POST',
      headers: { Authorization: authStore.token },
      body: payload,
    })
    return true
  } catch (err) {
    handleError(err?.data?.description ?? err)
    return false
  }
}

async function handleDeleteMessage(messageId) {
  if (!authStore.token) return
  try {
    await ofetch(`https://api.inner-core.org/v2/message/${encodeURIComponent(messageId)}`, {
      method: 'DELETE',
      headers: { Authorization: authStore.token },
    })
  } catch (err) {
    handleError(err?.data?.description ?? err)
  }
}

async function fetchThread() {
  const threadId = props.project?.comment_thread_id
  if (!threadId) {
    thread.value = null
    loadError.value = false
    loading.value = false
    return
  }

  const currentRequest = ++requestId
  loading.value = true
  loadError.value = false

  try {
    const result = await get_thread(threadId, 'must_revalidate')
    if (currentRequest !== requestId) return
    if (!result?.id) {
      thread.value = null
      loadError.value = true
    } else {
      thread.value = result
    }
  } catch {
    if (currentRequest !== requestId) return
    thread.value = null
    loadError.value = true
  } finally {
    if (currentRequest === requestId) {
      loading.value = false
    }
  }
}

watch(
  () => props.project?.comment_thread_id,
  () => {
    fetchThread()
  },
  { immediate: true },
)
</script>

<script>
export default {
  name: 'Comments',
}
</script>
