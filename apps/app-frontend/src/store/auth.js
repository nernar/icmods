import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { get as getCreds, logout } from '@/helpers/auth.js'
import { get_user } from '@/helpers/cache.js'
import { handleError } from '@/store/notifications.js'

export const useAuthStore = defineStore('authStore', () => {
  const credentials = ref(null)
  const loading = ref(false)
  let signInModalHandler = null

  const user = computed(() => credentials.value?.user ?? null)
  const token = computed(() => credentials.value?.session ?? '')
  const isLoggedIn = computed(() => Boolean(token.value && user.value))

  function registerSignInHandler(handler) {
    signInModalHandler = handler
  }

  async function fetchCredentials() {
    const creds = await getCreds().catch(handleError)
    if (creds && creds.user_id) {
      creds.user = await get_user(creds.user_id, 'must_revalidate').catch(() => null)
    }
    credentials.value = creds ?? null
    return credentials.value
  }

  async function signIn() {
    if (signInModalHandler) {
      signInModalHandler()
      return null
    }
    return null
  }

  async function logOut() {
    if (loading.value) return
    loading.value = true
    try {
      await logout().catch(handleError)
      credentials.value = null
    } finally {
      loading.value = false
    }
  }

  return {
    credentials,
    user,
    token,
    isLoggedIn,
    loading,
    registerSignInHandler,
    fetchCredentials,
    signIn,
    logOut,
  }
})
