<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useTheming } from '@/store/theme.js'

const HCAPTCHA_SITEKEY = '41468818-ab70-47ba-9968-0e209aae2540'
const HCAPTCHA_SCRIPT_SRC = 'https://js.hcaptcha.com/1/api.js?render=explicit'

const token = defineModel({ type: String, default: '' })
const emit = defineEmits(['error'])

const themeStore = useTheming()
const container = ref(null)
const widgetId = ref(null)

const captchaTheme = computed(() => {
  if (themeStore.selectedTheme === 'light') return 'light'
  if (themeStore.selectedTheme === 'system' && typeof document !== 'undefined') {
    return document.documentElement.classList.contains('light-mode') ? 'light' : 'dark'
  }
  return 'dark'
})

function loadScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'))
  if (window.hcaptcha) return Promise.resolve()
  if (window.__icmodsHCaptchaPromise) return window.__icmodsHCaptchaPromise

  window.__icmodsHCaptchaPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src^="${HCAPTCHA_SCRIPT_SRC}"]`)
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('hCaptcha failed to load')), {
        once: true,
      })
      return
    }
    const script = document.createElement('script')
    script.src = HCAPTCHA_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      window.__icmodsHCaptchaPromise = null
      reject(new Error('hCaptcha failed to load'))
    }
    document.head.appendChild(script)
  })
  return window.__icmodsHCaptchaPromise
}

function renderWidget() {
  if (!container.value || !window.hcaptcha) return
  if (widgetId.value !== null) return
  widgetId.value = window.hcaptcha.render(container.value, {
    sitekey: HCAPTCHA_SITEKEY,
    theme: captchaTheme.value,
    callback: (newToken) => {
      token.value = newToken
    },
    'expired-callback': () => {
      token.value = ''
    },
    'error-callback': () => {
      token.value = ''
      emit('error', 'captcha')
    },
  })
}

let mounted = true
onMounted(async () => {
  try {
    await loadScript()
    if (mounted) {
      renderWidget()
    }
  } catch {
    if (mounted) {
      emit('error', 'load')
    }
  }
})

onBeforeUnmount(() => {
  mounted = false
  if (widgetId.value !== null && window.hcaptcha?.remove) {
    try {
      window.hcaptcha.remove(widgetId.value)
    } catch {
      // Ignore cleanup errors
    }
    widgetId.value = null
  }
})

defineExpose({
  reset: () => {
    token.value = ''
    if (widgetId.value !== null && window.hcaptcha?.reset) {
      try {
        window.hcaptcha.reset(widgetId.value)
      } catch {
        // Ignore reset errors
      }
    }
  },
})
</script>

<template>
  <div ref="container" class="h-captcha-box" />
</template>

<style scoped lang="scss">
.h-captcha-box {
  display: flex;
  justify-content: center;
  min-height: 78px;
  overflow: hidden;
  border-radius: var(--radius-md);
}
</style>
