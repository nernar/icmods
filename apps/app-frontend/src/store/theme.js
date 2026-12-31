import { defineStore } from 'pinia'
import { setUiScale as setNativeUiScale } from '@/helpers/utils'

const DISPLAY_MODE_STORAGE_KEY = 'icmods_display_mode'

function loadSearchDisplayMode() {
  const defaults = { browse: 'list', profile: 'list' }
  try {
    const raw = localStorage.getItem(DISPLAY_MODE_STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw)
    return {
      browse: parsed?.browse === 'grid' ? 'grid' : 'list',
      profile: parsed?.profile === 'grid' ? 'grid' : 'list',
    }
  } catch {
    return defaults
  }
}

export const useTheming = defineStore('themeStore', {
  state: () => ({
    themeOptions: ['dark', 'light', 'oled', 'system'],
    advancedRendering: true,
    selectedTheme: 'dark',
    toggleSidebar: false,
    bottomNavigation: false,
    uiScale: 'normal',
    festiveDecorations: true,
    fullscreen: false,
    isNarrowScreen: false,
    sidebarOpen: false,
    hasActiveFilters: false,
    searchDisplayMode: loadSearchDisplayMode(),

    devMode: false,
    featureFlags: {},
  }),
  actions: {
    toggleSearchDisplayMode(key = 'browse') {
      const next = this.searchDisplayMode[key] === 'grid' ? 'list' : 'grid'
      this.searchDisplayMode = {
        ...this.searchDisplayMode,
        [key]: next,
      }
      try {
        localStorage.setItem(DISPLAY_MODE_STORAGE_KEY, JSON.stringify(this.searchDisplayMode))
      } catch {
        // Ignore storage errors
      }
    },
    setThemeState(newTheme) {
      if (this.themeOptions.includes(newTheme)) this.selectedTheme = newTheme
      else console.warn('Selected theme is not present. Check themeOptions.')

      this.setThemeClass()
    },
    setThemeClass() {
      for (const theme of this.themeOptions) {
        document.getElementsByTagName('html')[0].classList.remove(`${theme}-mode`)
      }

      let theme = this.selectedTheme
      if (this.selectedTheme === 'system') {
        const darkThemeMq = window.matchMedia('(prefers-color-scheme: dark)')
        if (darkThemeMq.matches) {
          theme = 'dark'
        } else {
          theme = 'light'
        }
      }

      document.getElementsByTagName('html')[0].classList.add(`${theme}-mode`)
    },
    setUiScale(newScale) {
      const scaleMap = {
        small: 0.75,
        normal: 1,
        large: 1.25,
      }
      const scale = newScale in scaleMap ? newScale : 'normal'
      const factor = scaleMap[scale]
      this.uiScale = scale
      document.documentElement.style.fontSize = ''
      const viewportMeta = document.querySelector('meta[name="viewport"]')
      if (viewportMeta) {
        const content =
          factor === 1
            ? 'width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover'
            : `initial-scale=${factor}, minimum-scale=${factor}, maximum-scale=${factor}, user-scalable=no, viewport-fit=cover`
        viewportMeta.setAttribute('content', content)
      }
      setNativeUiScale(scale).catch(() => {})
    },
  },
})
