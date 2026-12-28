import { createApp } from 'vue'
import router from '@/routes'
import App from '@/App.vue'
import { createPinia } from 'pinia'
import FloatingVue from 'floating-vue'
import 'floating-vue/dist/style.css'
import { createPlugin } from '@vintl/vintl/plugin'
import * as Sentry from '@sentry/vue'
import {
  AVAILABLE_LOCALES,
  getMessagesForLocale,
  getSavedLocalePref,
  resolveLocaleTag,
  setAppIntlController,
} from '@/helpers/locale'

const initialLocaleTag = resolveLocaleTag(getSavedLocalePref())

const VIntlPlugin = createPlugin({
  controllerOpts: {
    defaultLocale: 'en-US',
    locale: initialLocaleTag,
    locales: AVAILABLE_LOCALES.map(({ tag, meta }) => ({ tag, meta })),
    listen: {
      localeload(event) {
        event.addMessages(getMessagesForLocale(event.locale.tag))
      },
    },
  },
  globalMixin: true,
  injectInto: [],
})

const pinia = createPinia()

const app = createApp(App)

Sentry.init({
  app,
  dsn: 'https://9508775ee5034536bc70433f5f531dd4@o485889.ingest.us.sentry.io/4504579615227904',
  integrations: [Sentry.browserTracingIntegration({ router })],
  tracesSampleRate: 0.1,
})

app.use(router)
app.use(pinia)
app.use(FloatingVue, {
  themes: {
    'ribbit-popout': {
      $extend: 'dropdown',
      placement: 'bottom-end',
      instantMove: true,
      distance: 8,
    },
  },
})
app.use(VIntlPlugin)

const controller = VIntlPlugin.getOrCreateController()
setAppIntlController(controller)
controller.addMessages('en-US', getMessagesForLocale('en-US'))
controller.addMessages('ru-RU', getMessagesForLocale('ru-RU'))
document.documentElement.lang = initialLocaleTag.split('-')[0]

app.mount('#app')
