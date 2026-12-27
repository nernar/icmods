<script setup>
import { computed, onUnmounted, ref } from 'vue'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { ofetch } from 'ofetch'
import {
  ExternalIcon,
  KeyIcon,
  LeftArrowIcon,
  LogInIcon,
  MailIcon,
  RightArrowIcon,
  UpdatedIcon,
  XIcon,
} from '@icmods/assets'
import { ButtonStyled } from '@icmods/ui'
import ModalWrapper from '@/components/ui/modal/ModalWrapper.vue'
import HCaptcha from '@/components/ui/HCaptcha.vue'
import { openUrl } from '@/helpers/intents'
import { saveSession } from '@/helpers/auth.js'
import { useAuthStore } from '@/store/auth.js'
import { handleError } from '@/store/notifications.js'

const API_BASE = 'https://api.inner-core.org/v2'
const SITE_URL = 'https://inner-core.org'
const POLL_INTERVAL_MS = 2000

const { formatMessage } = useVIntl()
const authStore = useAuthStore()

const messages = defineMessages({
  header: {
    id: 'app.auth.modal.header',
    defaultMessage: 'Sign in',
  },
  browserButton: {
    id: 'app.auth.modal.open-browser',
    defaultMessage: 'Continue in browser',
  },
  browserHint: {
    id: 'app.auth.modal.browser-hint',
    defaultMessage: 'Google, Discord, GitHub, saved passwords, or 2FA',
  },
  orPassword: {
    id: 'app.auth.modal.or-password',
    defaultMessage: 'Or use a password',
  },
  emailUsernamePlaceholder: {
    id: 'app.auth.modal.email-username',
    defaultMessage: 'Email or username',
  },
  passwordPlaceholder: {
    id: 'app.auth.modal.password',
    defaultMessage: 'Password',
  },
  submit: {
    id: 'app.auth.sign-in',
    defaultMessage: 'Sign in',
  },
  twoFactorTitle: {
    id: 'app.auth.modal.2fa-title',
    defaultMessage: 'Enter two-factor code',
  },
  twoFactorDescription: {
    id: 'app.auth.modal.2fa-description',
    defaultMessage: 'Please enter a two-factor code from your authenticator app or a backup code.',
  },
  twoFactorPlaceholder: {
    id: 'app.auth.modal.2fa-placeholder',
    defaultMessage: 'Enter code...',
  },
  back: {
    id: 'app.auth.modal.back',
    defaultMessage: 'Back',
  },
  waitingTitle: {
    id: 'app.auth.modal.waiting-title',
    defaultMessage: 'Waiting for browser confirmation...',
  },
  waitingHint: {
    id: 'app.auth.modal.waiting-hint',
    defaultMessage: 'Finish signing in inside the opened browser tab, then return here.',
  },
  reopenBrowser: {
    id: 'app.auth.modal.reopen-browser',
    defaultMessage: 'Open browser again',
  },
  cancel: {
    id: 'common.cancel',
    defaultMessage: 'Cancel',
  },
  expired: {
    id: 'app.auth.modal.expired',
    defaultMessage: 'The sign-in request expired. Please try again.',
  },
  startFailed: {
    id: 'app.auth.modal.start-failed',
    defaultMessage: 'Could not start sign-in. Check your internet connection and try again.',
  },
  captchaError: {
    id: 'app.auth.modal.captcha-error',
    defaultMessage: 'Captcha could not be verified here. Please use "Continue in browser" instead.',
  },
  invalidCredentials: {
    id: 'app.auth.modal.invalid-credentials',
    defaultMessage: 'Invalid username, email, password, or code.',
  },
})

const modal = ref(null)
const captcha = ref(null)
const isOpen = ref(false)

// 'form' | '2fa' | 'browser-starting' | 'browser-waiting'
const step = ref('form')
const submitting = ref(false)
const errorText = ref('')

const email = ref('')
const password = ref('')
const captchaToken = ref('')
const twoFactorFlow = ref('')
const twoFactorCode = ref('')

const activeFlow = ref(null)
const activeSecret = ref(null)
const authUrl = ref('')

let pollTimer = null
let polling = false
let attemptId = 0

const canSubmitPassword = computed(() =>
  Boolean(email.value.trim() && password.value && captchaToken.value && !submitting.value),
)
const canSubmitTwoFactor = computed(() => Boolean(twoFactorCode.value.trim() && !submitting.value))

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  document.removeEventListener('visibilitychange', handleVisibilityChange)
}

function resetState() {
  attemptId++
  stopPolling()
  step.value = 'form'
  submitting.value = false
  errorText.value = ''
  email.value = ''
  password.value = ''
  captchaToken.value = ''
  twoFactorFlow.value = ''
  twoFactorCode.value = ''
  activeFlow.value = null
  activeSecret.value = null
  authUrl.value = ''
  polling = false
  captcha.value?.reset()
}

function handleModalHide() {
  isOpen.value = false
  resetState()
}

async function finishWithSession(sessionData) {
  await saveSession({
    session: sessionData.session,
    user_id: sessionData.user_id ?? '',
    expires: sessionData.expires ?? '',
  })
  await authStore.fetchCredentials()
  modal.value?.hide()
  isOpen.value = false
  resetState()
}

async function submitPasswordSignIn() {
  if (!canSubmitPassword.value) return
  submitting.value = true
  errorText.value = ''

  try {
    const res = await ofetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: {
        username: email.value.trim(),
        password: password.value,
        challenge: captchaToken.value,
      },
    })

    if (res?.flow) {
      twoFactorFlow.value = res.flow
      twoFactorCode.value = ''
      step.value = '2fa'
    } else if (res?.session) {
      await finishWithSession(res)
    } else {
      throw new Error('Unexpected login response')
    }
  } catch (err) {
    errorText.value = err?.data?.description || formatMessage(messages.invalidCredentials)
    captcha.value?.reset()
  } finally {
    submitting.value = false
  }
}

async function submitTwoFactorSignIn() {
  if (!canSubmitTwoFactor.value || !twoFactorFlow.value) return
  submitting.value = true
  errorText.value = ''

  try {
    const res = await ofetch(`${API_BASE}/auth/login/2fa`, {
      method: 'POST',
      body: {
        flow: twoFactorFlow.value,
        code: twoFactorCode.value.trim(),
      },
    })

    if (res?.session) {
      await finishWithSession(res)
    } else {
      throw new Error('Unexpected 2FA response')
    }
  } catch (err) {
    errorText.value = err?.data?.description || formatMessage(messages.invalidCredentials)
  } finally {
    submitting.value = false
  }
}

function goBackToForm() {
  attemptId++
  stopPolling()
  errorText.value = ''
  twoFactorFlow.value = ''
  twoFactorCode.value = ''
  activeFlow.value = null
  activeSecret.value = null
  authUrl.value = ''
  step.value = 'form'
  captcha.value?.reset()
}

function onCaptchaError() {
  errorText.value = formatMessage(messages.captchaError)
}

async function pollOnce(currentAttempt) {
  if (polling || currentAttempt !== attemptId || !activeFlow.value || !activeSecret.value) {
    return
  }
  polling = true
  try {
    const res = await ofetch(`${API_BASE}/auth/app/poll`, {
      method: 'POST',
      body: {
        flow: activeFlow.value,
        secret: activeSecret.value,
      },
    })
    if (currentAttempt !== attemptId) return

    if (res?.status === 'approved' && res.session) {
      stopPolling()
      try {
        await finishWithSession(res)
      } catch (saveErr) {
        step.value = 'form'
        errorText.value = formatMessage(messages.startFailed)
        handleError(saveErr)
      }
    } else if (res?.status === 'expired') {
      stopPolling()
      step.value = 'form'
      errorText.value = formatMessage(messages.expired)
    }
  } catch {
    // Keep polling on transient network errors while user completes login in browser
  } finally {
    polling = false
  }
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible' && step.value === 'browser-waiting') {
    pollOnce(attemptId)
  }
}

async function openAuthBrowser() {
  if (!authUrl.value) return
  await openUrl(authUrl.value).catch(handleError)
}

async function startBrowserSignIn() {
  const currentAttempt = ++attemptId
  stopPolling()
  step.value = 'browser-starting'
  errorText.value = ''

  try {
    const init = await ofetch(`${API_BASE}/auth/app/init`, {
      method: 'POST',
    })
    if (currentAttempt !== attemptId) return
    if (!init?.flow || !init?.secret) {
      throw new Error('Invalid auth init response')
    }

    activeFlow.value = init.flow
    activeSecret.value = init.secret
    authUrl.value = `${SITE_URL}/auth/app?flow=${encodeURIComponent(init.flow)}`
    step.value = 'browser-waiting'

    await openAuthBrowser()
    document.addEventListener('visibilitychange', handleVisibilityChange)
    pollTimer = setInterval(() => {
      pollOnce(currentAttempt)
    }, POLL_INTERVAL_MS)
  } catch {
    if (currentAttempt !== attemptId) return
    step.value = 'form'
    errorText.value = formatMessage(messages.startFailed)
  }
}

function cancelAndClose() {
  isOpen.value = false
  resetState()
  modal.value?.hide()
}

function show() {
  resetState()
  isOpen.value = true
  modal.value?.show()
}

onUnmounted(() => {
  stopPolling()
})

defineExpose({
  show,
  hide: cancelAndClose,
})
</script>

<template>
  <ModalWrapper ref="modal" :header="formatMessage(messages.header)" :on-hide="handleModalHide">
    <div class="flex w-[24rem] max-w-[calc(100vw-3rem)] flex-col gap-4 p-4">
      <template v-if="step === 'browser-waiting'">
        <div class="flex items-center gap-3">
          <UpdatedIcon class="h-5 w-5 shrink-0 animate-spin text-brand" aria-hidden="true" />
          <span class="font-semibold text-contrast">
            {{ formatMessage(messages.waitingTitle) }}
          </span>
        </div>
        <p class="m-0 text-sm text-secondary">
          {{ formatMessage(messages.waitingHint) }}
        </p>
        <div class="flex flex-wrap justify-end gap-2">
          <ButtonStyled>
            <button @click="goBackToForm">
              <LeftArrowIcon aria-hidden="true" />
              {{ formatMessage(messages.back) }}
            </button>
          </ButtonStyled>
          <ButtonStyled color="brand">
            <button @click="openAuthBrowser">
              <ExternalIcon aria-hidden="true" />
              {{ formatMessage(messages.reopenBrowser) }}
            </button>
          </ButtonStyled>
        </div>
      </template>

      <template v-else-if="step === '2fa'">
        <div class="flex flex-col gap-1">
          <span class="font-bold text-contrast">{{ formatMessage(messages.twoFactorTitle) }}</span>
          <span class="text-sm text-secondary">
            {{ formatMessage(messages.twoFactorDescription) }}
          </span>
        </div>
        <div class="iconified-input">
          <KeyIcon aria-hidden="true" />
          <input
            v-model="twoFactorCode"
            type="text"
            maxlength="11"
            autocomplete="one-time-code"
            :placeholder="formatMessage(messages.twoFactorPlaceholder)"
            @keyup.enter="submitTwoFactorSignIn"
          />
        </div>
        <p v-if="errorText" class="m-0 text-sm font-medium text-red">
          {{ errorText }}
        </p>
        <div class="flex justify-end gap-2">
          <ButtonStyled>
            <button @click="goBackToForm">
              <LeftArrowIcon aria-hidden="true" />
              {{ formatMessage(messages.back) }}
            </button>
          </ButtonStyled>
          <ButtonStyled color="brand">
            <button :disabled="!canSubmitTwoFactor" @click="submitTwoFactorSignIn">
              <UpdatedIcon v-if="submitting" class="animate-spin" aria-hidden="true" />
              <RightArrowIcon v-else aria-hidden="true" />
              {{ formatMessage(messages.submit) }}
            </button>
          </ButtonStyled>
        </div>
      </template>

      <template v-else>
        <div class="flex flex-col gap-1.5">
          <ButtonStyled color="brand">
            <button
              class="w-full justify-center"
              :disabled="step === 'browser-starting' || submitting"
              @click="startBrowserSignIn"
            >
              <UpdatedIcon
                v-if="step === 'browser-starting'"
                class="animate-spin"
                aria-hidden="true"
              />
              <ExternalIcon v-else aria-hidden="true" />
              {{ formatMessage(messages.browserButton) }}
            </button>
          </ButtonStyled>
          <span class="text-center text-xs text-secondary">
            {{ formatMessage(messages.browserHint) }}
          </span>
        </div>

        <div class="flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-secondary">
          <div class="h-px flex-1 bg-button-border" />
          <span>{{ formatMessage(messages.orPassword) }}</span>
          <div class="h-px flex-1 bg-button-border" />
        </div>

        <form class="flex flex-col gap-3" @submit.prevent="submitPasswordSignIn">
          <div class="iconified-input">
            <MailIcon aria-hidden="true" />
            <input
              v-model="email"
              type="text"
              autocomplete="username"
              :placeholder="formatMessage(messages.emailUsernamePlaceholder)"
            />
          </div>
          <div class="iconified-input">
            <KeyIcon aria-hidden="true" />
            <input
              v-model="password"
              type="password"
              autocomplete="current-password"
              :placeholder="formatMessage(messages.passwordPlaceholder)"
            />
          </div>

          <HCaptcha
            v-if="isOpen"
            ref="captcha"
            v-model="captchaToken"
            @error="onCaptchaError"
          />

          <p v-if="errorText" class="m-0 text-sm font-medium text-red">
            {{ errorText }}
          </p>

          <div class="flex justify-end gap-2">
            <ButtonStyled>
              <button type="button" @click="cancelAndClose">
                <XIcon aria-hidden="true" />
                {{ formatMessage(messages.cancel) }}
              </button>
            </ButtonStyled>
            <ButtonStyled color="brand">
              <button type="submit" :disabled="!canSubmitPassword">
                <UpdatedIcon v-if="submitting" class="animate-spin" aria-hidden="true" />
                <LogInIcon v-else aria-hidden="true" />
                {{ formatMessage(messages.submit) }}
              </button>
            </ButtonStyled>
          </div>
        </form>
      </template>
    </div>
  </ModalWrapper>
</template>
