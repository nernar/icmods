<script setup>
import { computed, nextTick, onErrorCaptured, onMounted, onUnmounted, ref, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import {
  IcmodsIcon,
  CompassIcon,
  DownloadIcon,
  FilterIcon,
  HomeIcon,
  InfoIcon,
  LeftArrowIcon,
  LibraryIcon,
  LogInIcon,
  LogOutIcon,
  NewspaperIcon,
  PlusIcon,
  RightArrowIcon,
  SettingsIcon,
  TerminalSquareIcon,
} from '@icmods/assets'
import { Avatar, ButtonStyled, Notifications, OverflowMenu, SnowOverlay } from '@icmods/ui'
import { useLoading, useTheming } from '@/store/state'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { applyAppLocale } from '@/helpers/locale'
import InstanceCreationModal from '@/components/ui/InstanceCreationModal.vue'
import { get, set } from '@/helpers/settings'
import Breadcrumbs from '@/components/ui/Breadcrumbs.vue'
import RunningAppBar from '@/components/ui/RunningAppBar.vue'
import ErrorModal from '@/components/ui/ErrorModal.vue'
import IcmodsLoadingIndicator from '@/components/LoadingIndicatorBar.vue'
import { handleError, useNotifications } from '@/store/notifications.js'
import { command_listener, warning_listener } from '@/helpers/events.js'
import { isDev, getVersion, setFullscreen } from '@/helpers/utils.js'
import { trackEvent } from '@/helpers/analytics'
import URLConfirmModal from '@/components/ui/URLConfirmModal.vue'
import { create_profile_and_install_from_file } from './helpers/pack'
import { useError } from '@/store/error.js'
import ModInstallModal from '@/components/ui/install_flow/ModInstallModal.vue'
import IncompatibilityWarningModal from '@/components/ui/install_flow/IncompatibilityWarningModal.vue'
import InstallConfirmModal from '@/components/ui/install_flow/InstallConfirmModal.vue'
import { useInstall } from '@/store/install.js'
import { invoke } from '@/composables/bridge'
import { get_opening_command, initialize_state } from '@/helpers/state'
import { renderString } from '@icmods/utils'
import { useFetch } from '@/helpers/fetch.js'
import { checkUpdates as check_updates } from '@/helpers/utils'
import NavButton from '@/components/ui/NavButton.vue'
import { useAuthStore } from '@/store/auth.js'
import AppSettingsModal from '@/components/ui/modal/AppSettingsModal.vue'
import SignInModal from '@/components/ui/modal/SignInModal.vue'
import { useDateFormat } from '@icmods/ui'
// import PromotionWrapper from '@/components/ui/PromotionWrapper.vue'
import { hide_ads_window } from '@/helpers/ads.js'
// import FriendsList from '@/components/ui/friends/FriendsList.vue'
import { openUrl } from '@/helpers/intents'
import QuickInstanceSwitcher from '@/components/ui/QuickInstanceSwitcher.vue'

const themeStore = useTheming()
const vintl = useVIntl()
const { formatMessage } = vintl
const { formatRelativeTime } = useDateFormat()

const messages = defineMessages({
  warning: {
    id: 'app.warning',
    defaultMessage: 'Warning',
  },
  discoverMods: {
    id: 'app.nav.discover-mods',
    defaultMessage: 'Discover mods',
  },
  modpacks: {
    id: 'app.nav.modpacks',
    defaultMessage: 'Modpacks',
  },
  logs: {
    id: 'app.nav.logs',
    defaultMessage: 'Logs',
  },
  sidebarFilters: {
    id: 'app.sidebar.filters',
    defaultMessage: 'Filters',
  },
  sidebarProjectInfo: {
    id: 'app.sidebar.project-info',
    defaultMessage: 'Project info',
  },
  sidebarNews: {
    id: 'app.sidebar.news',
    defaultMessage: 'News',
  },
  sidebarFiltersHint: {
    id: 'app.sidebar.filters-hint',
    defaultMessage: 'Hey, click here to access search filters!',
  },
  installUpdate: {
    id: 'app.update.install',
    defaultMessage: 'Install update',
  },
  settings: {
    id: 'app.settings.title',
    defaultMessage: 'Settings',
  },
  newsThumbnail: {
    id: 'app.news.thumbnail-alt',
    defaultMessage: 'News thumbnail',
  },
  signIn: {
    id: 'app.auth.sign-in',
    defaultMessage: 'Sign in',
  },
  signOut: {
    id: 'app.auth.sign-out',
    defaultMessage: 'Sign out',
  },
  profile: {
    id: 'app.auth.profile',
    defaultMessage: 'Profile',
  },
  account: {
    id: 'app.auth.account',
    defaultMessage: 'Account',
  },
})

const news = ref([])

const urlModal = ref(null)

const showOnboarding = ref(false)

const stateInitialized = ref(false)

const criticalErrorMessage = ref()

onMounted(async () => {
  document.querySelector('body').addEventListener('click', handleClick)
  document.querySelector('body').addEventListener('auxclick', handleAuxClick)
  window.addEventListener('resize', updateScreenSize)
})

onUnmounted(() => {
  document.querySelector('body').removeEventListener('click', handleClick)
  document.querySelector('body').removeEventListener('auxclick', handleAuxClick)
  window.removeEventListener('resize', updateScreenSize)
  if (modalObserver) {
    modalObserver.disconnect()
    modalObserver = null
  }
})

async function setupApp() {
  stateInitialized.value = true
  const {
    theme,
    language,
    telemetry,
    collapsed_navigation,
    advanced_rendering,
    onboarded,
    default_page,
    toggle_sidebar,
    bottom_navigation,
    ui_scale,
    festive_decorations,
    fullscreen,
    developer_mode,
    feature_flags,
    sidebar_hint_shown,
  } = await get()

  sidebarHintShown.value = Boolean(sidebar_hint_shown)
  sidebarHintLoaded.value = true

  if (route.path === '/' || default_page === 'Modpacks' || default_page === 'Library') {
    await router.push('/library')
  }

  const dev = await isDev()
  const version = await getVersion()
  showOnboarding.value = !onboarded

  themeStore.setThemeState(theme)
  if (language) {
    applyAppLocale(vintl, language)
  }
  themeStore.setUiScale(ui_scale || 'normal')
  themeStore.festiveDecorations = festive_decorations !== false
  themeStore.fullscreen = Boolean(fullscreen)
  setFullscreen(themeStore.fullscreen)
  themeStore.collapsedNavigation = collapsed_navigation
  themeStore.advancedRendering = advanced_rendering
  themeStore.toggleSidebar = toggle_sidebar
  themeStore.bottomNavigation = Boolean(bottom_navigation)
  watch(
    () => themeStore.bottomNavigation,
    (enabled) => {
      document.documentElement.style.setProperty(
        '--app-bottom-offset',
        enabled ? '3rem' : '0px',
      )
    },
    { immediate: true },
  )
  themeStore.devMode = developer_mode
  themeStore.featureFlags = feature_flags || {}

  trackEvent('Launched', { version, dev, onboarded })

  if (!dev) document.addEventListener('contextmenu', (event) => event.preventDefault())

  warning_listener((e) =>
    notificationsWrapper.value.addNotification({
      title: formatMessage(messages.warning),
      text: e.message,
      type: 'warn',
    }),
  )

  useFetch(
    `https://api.inner-core.org/appCriticalAnnouncement.json?version=${version}`,
    'criticalAnnouncements',
    true,
  ).then((res) => {
    if (res && res.header && res.body) {
      criticalErrorMessage.value = res
    }
  })

  useFetch(`https://cdn.inner-core.org/icmods/news.json`, 'news', true).then((res) => {
    if (res && res.articles) {
      news.value = res.articles
    }
  })

  get_opening_command().then(handleCommand)
  checkUpdates()
  fetchCredentials()
}

const stateFailed = ref(false)
initialize_state()
  .then(() => {
    setupApp().catch((err) => {
      stateFailed.value = true
      console.error(err)
      error.showError(err, null, false, 'state_init')
    })
  })
  .catch((err) => {
    stateFailed.value = true
    console.error('Failed to initialize app', err)
    error.showError(err, null, false, 'state_init')
  })

const router = useRouter()
router.afterEach((to, from, failure) => {
  trackEvent('PageView', { path: to.path, fromPath: from.path, failed: failure })
})
const route = useRoute()

const loading = useLoading()
loading.setEnabled(false)

const notifications = useNotifications()
const notificationsWrapper = ref()

const error = useError()
const errorModal = ref()

const install = useInstall()
const modInstallModal = ref()
const installConfirmModal = ref()
const incompatibilityWarningModal = ref()

const authStore = useAuthStore()
const credentials = computed(() => authStore.credentials)
const signInModal = ref(null)
authStore.registerSignInHandler(() => signInModal.value?.show())

async function fetchCredentials() {
  return await authStore.fetchCredentials()
}

async function signIn() {
  return await authStore.signIn()
}

async function logOut() {
  return await authStore.logOut()
}

const MIDAS_BITFLAG = 1 << 0
const hasPlus = computed(
  () =>
    credentials.value &&
    credentials.value.user &&
    (credentials.value.user.badges & MIDAS_BITFLAG) === MIDAS_BITFLAG,
)

const isNarrowScreen = ref(typeof window !== 'undefined' ? window.innerWidth <= 960 : false)
const isOverlaySidebar = computed(() => isNarrowScreen.value || Boolean(themeStore.toggleSidebar))
const sidebarToggled = ref(!isOverlaySidebar.value)
themeStore.isNarrowScreen = isOverlaySidebar.value
themeStore.sidebarOpen = sidebarToggled.value

function updateScreenSize() {
  const narrow = window.innerWidth <= 960
  if (narrow !== isNarrowScreen.value) {
    isNarrowScreen.value = narrow
    themeStore.isNarrowScreen = isOverlaySidebar.value
    sidebarToggled.value = isOverlaySidebar.value ? false : true
  }
}

watch(
  () => themeStore.toggleSidebar,
  () => {
    themeStore.isNarrowScreen = isOverlaySidebar.value
    sidebarToggled.value = isOverlaySidebar.value ? false : true
  },
)

watch(
  () => themeStore.uiScale,
  () => {
    nextTick(updateScreenSize)
    setTimeout(updateScreenSize, 150)
  },
)

watch(sidebarToggled, (val) => {
  if (themeStore.sidebarOpen !== val) {
    themeStore.sidebarOpen = val
  }
})

watch(
  () => themeStore.sidebarOpen,
  (val) => {
    if (sidebarToggled.value !== val) {
      sidebarToggled.value = val
      if (val) {
        markSidebarHintShown()
      }
    }
  },
)

watch(
  () => route.path,
  () => {
    if (isOverlaySidebar.value) {
      sidebarToggled.value = false
    }
  },
)



const forceSidebar = ref(false) // computed(() => route.path.startsWith('/browse') || route.path.startsWith('/project'))
const sidebarVisible = computed(() => sidebarToggled.value || forceSidebar.value)
const sidebarHintShown = ref(false)
const sidebarHintLoaded = ref(false)

const isSearchPage = computed(
  () =>
    route.path.startsWith('/browse') ||
    route.name === 'Discovery' ||
    route.path === '/library/discovery',
)

const isProjectPage = computed(() => route.path.startsWith('/project'))

const sidebarButtonTooltip = computed(() => {
  if (isSearchPage.value) return formatMessage(messages.sidebarFilters)
  if (isProjectPage.value) return formatMessage(messages.sidebarProjectInfo)
  return formatMessage(messages.sidebarNews)
})

const canShowSidebarButton = computed(
  () => !forceSidebar.value && (themeStore.toggleSidebar || isNarrowScreen.value),
)

const showSidebarHint = computed(
  () =>
    sidebarHintLoaded.value &&
    !sidebarHintShown.value &&
    isSearchPage.value &&
    canShowSidebarButton.value &&
    !sidebarVisible.value,
)

let savingSidebarHint = false
async function markSidebarHintShown() {
  if (sidebarHintShown.value || savingSidebarHint) return
  sidebarHintShown.value = true
  savingSidebarHint = true
  try {
    const current = (await get().catch(() => null)) || {}
    if (!current.sidebar_hint_shown) {
      await set({ ...current, sidebar_hint_shown: true })
    }
  } catch (err) {
    handleError(err)
  } finally {
    savingSidebarHint = false
  }
}

watch(
  () => [sidebarHintLoaded.value, sidebarVisible.value, isSearchPage.value],
  ([loaded, visible, onSearch]) => {
    if (!loaded || sidebarHintShown.value) return
    if (visible && onSearch) {
      markSidebarHintShown()
    }
  },
  { immediate: true },
)

function toggleSidebarFromButton() {
  const next = !sidebarToggled.value
  sidebarToggled.value = next
  if (next) {
    markSidebarHintShown()
  }
}

const sidebarSwipeOffset = ref(0)
const isSwipingSidebar = ref(false)
let sidebarPointerId = null
let sidebarStartX = 0
let sidebarStartY = 0
let sidebarStartVisible = false
let sidebarSuppressClick = false

const sidebarSwipeStyle = computed(() => {
  if (!isOverlaySidebar.value || !isSwipingSidebar.value) return undefined
  const translate = sidebarStartVisible
    ? `${sidebarSwipeOffset.value}px`
    : `calc(100% + ${sidebarSwipeOffset.value}px)`
  return {
    transform: `translateX(${translate})`,
    transition: 'none',
  }
})

function hasHorizontalScrollAncestor(target, root) {
  let el = target
  while (el && el !== root) {
    const style = window.getComputedStyle(el)
    if (
      (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
      el.scrollWidth > el.clientWidth + 2
    ) {
      return true
    }
    el = el.parentElement
  }
  return false
}

function resetSidebarSwipe() {
  sidebarPointerId = null
  isSwipingSidebar.value = false
  sidebarSwipeOffset.value = 0
}

function onSidebarPointerDown(e) {
  if (!isOverlaySidebar.value) return
  if (e.button !== undefined && e.button !== 0) return
  const target = e.target instanceof Element ? e.target : null
  if (
    target?.closest('input, textarea, select, [role="slider"], .no-sidebar-swipe') ||
    hasHorizontalScrollAncestor(target, e.currentTarget)
  ) {
    return
  }
  sidebarPointerId = e.pointerId
  sidebarStartX = e.clientX
  sidebarStartY = e.clientY
  sidebarStartVisible = sidebarVisible.value
  isSwipingSidebar.value = false
  sidebarSwipeOffset.value = 0
}

function onSidebarPointerMove(e) {
  if (sidebarPointerId === null || e.pointerId !== sidebarPointerId) return
  const dx = e.clientX - sidebarStartX
  const dy = e.clientY - sidebarStartY
  if (!isSwipingSidebar.value) {
    if (Math.abs(dy) > 16 && Math.abs(dy) > Math.abs(dx)) {
      resetSidebarSwipe()
      return
    }
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      const validDirection = sidebarStartVisible ? dx > 0 : dx < 0
      if (!validDirection) {
        resetSidebarSwipe()
        return
      }
      isSwipingSidebar.value = true
    }
  }
  if (isSwipingSidebar.value) {
    const drawerWidth = Math.min(270, window.innerWidth * 0.85)
    sidebarSwipeOffset.value = sidebarStartVisible
      ? Math.min(drawerWidth, Math.max(0, dx))
      : Math.max(-drawerWidth, Math.min(0, dx))
  }
}

function onSidebarPointerUp(e) {
  if (sidebarPointerId === null || e.pointerId !== sidebarPointerId) return
  const dx = e.clientX - sidebarStartX
  const dy = e.clientY - sidebarStartY
  const wasSwiping = isSwipingSidebar.value
  const drawerWidth = Math.min(270, window.innerWidth * 0.85)
  const threshold = Math.min(64, drawerWidth * 0.28)
  const completed =
    wasSwiping && Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 1.15
  resetSidebarSwipe()
  if (wasSwiping) {
    sidebarSuppressClick = true
    setTimeout(() => {
      sidebarSuppressClick = false
    }, 0)
  }
  if (completed) {
    const next = !sidebarStartVisible
    sidebarToggled.value = next
    if (next) {
      markSidebarHintShown()
    }
  }
}

function onAppContentsClickCapture(e) {
  if (sidebarSuppressClick) {
    sidebarSuppressClick = false
    e.preventDefault()
    e.stopPropagation()
  }
}
const showAd = computed(() => !(!sidebarVisible.value || hasPlus.value))

watch(
  showAd,
  () => {
    hide_ads_window(true)
    // if (!showAd.value) {
    //   hide_ads_window(true)
    // } else {
    //   init_ads_window(true)
    // }
  },
  { immediate: true },
)

const hasOpenModal = ref(false)
let modalObserver = null

const updateModalOpenState = () => {
  hasOpenModal.value = Boolean(document.querySelector('.modal-container.shown'))
}

onMounted(() => {
  invoke('show_window')
  updateModalOpenState()
  modalObserver = new MutationObserver(updateModalOpenState)
  modalObserver.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class'],
  })

  notifications.setNotifs(notificationsWrapper.value)

  error.setErrorModal(errorModal.value)

  install.setIncompatibilityWarningModal(incompatibilityWarningModal)
  install.setInstallConfirmModal(installConfirmModal)
  install.setModInstallModal(modInstallModal)
})

command_listener(handleCommand)
async function handleCommand(e) {
  if (!e) return

  if (e.event === 'RunMRPack') {
    // RunMRPack should directly install a local mrpack given a path
    if (e.path.endsWith('.mrpack')) {
      await create_profile_and_install_from_file(e.path).catch(handleError)
      trackEvent('InstanceCreate', {
        source: 'CreationModalFileDrop',
      })
    }
  } else {
    // Other commands are URL-based (deep linking)
    urlModal.value.show(e)
  }
}

const updateAvailable = ref(false)
async function checkUpdates() {
  const update = await check_updates()
  updateAvailable.value = !!update
  setTimeout(() => checkUpdates(), 5 * 1000 * 60)
}

function handleClick(e) {
  let target = e.target
  while (target != null) {
    if (target.matches('a')) {
      if (
        !e.defaultPrevented &&
        target.href &&
        ['http://', 'https://', 'mailto:', 'tel:'].some((v) => target.href.startsWith(v)) &&
        !target.classList.contains('router-link-active') &&
        !target.href.startsWith(window.location.origin) &&
        !target.href.startsWith('https://icmods.app') &&
        !target.href.startsWith('http://localhost')
      ) {
        openUrl(target.href).catch(handleError)
      }
      e.preventDefault()
      break
    }
    target = target.parentElement
  }
}

onErrorCaptured((err) => {
  loading.stopLoading()
  handleError(err)
  return false
})

function handleAuxClick(e) {
  // disables middle click -> new tab
  if (e.button === 1) {
    e.preventDefault()
    // instead do a left click
    const event = new MouseEvent('click', {
      view: window,
      bubbles: true,
      cancelable: true,
    })
    e.target.dispatchEvent(event)
  }
}
</script>

<template>
  <!-- SplashScreen v-if="!stateFailed" ref="splashScreen" data-icmods-drag-region /-->
  <div id="teleports"></div>
  <div
    v-if="stateInitialized"
    class="app-grid-layout relative"
    :class="{ 'bottom-navigation': themeStore.bottomNavigation }"
    :style="
      themeStore.bottomNavigation
        ? { '--app-bottom-offset': '3rem' }
        : { '--app-bottom-offset': '0px' }
    "
  >
    <Suspense>
      <AppSettingsModal ref="settingsModal" />
    </Suspense>
    <SignInModal ref="signInModal" />
    <div
      class="app-grid-navbar bg-bg-raised min-h-0 flex flex-col p-[0.5rem] pt-0 gap-[0.375rem] w-[--left-bar-width] overflow-y-auto overflow-x-hidden"
    >
      <!-- <NavButton v-tooltip.right="'Home'" to="/">
        <HomeIcon />
      </NavButton> -->
      <NavButton
        v-tooltip="{ content: formatMessage(messages.discoverMods), placement: themeStore.bottomNavigation ? 'left' : 'right' }"
        to="/browse/mod"
        :is-primary="() => route.path.startsWith('/browse') && !route.query.i"
        :is-subpage="(route) => route.path.startsWith('/project') && !route.query.i"
      >
        <CompassIcon />
      </NavButton>
      <NavButton
        v-tooltip="{ content: formatMessage(messages.modpacks), placement: themeStore.bottomNavigation ? 'left' : 'right' }"
        to="/library"
        :is-subpage="
          () =>
            route.path.startsWith('/instance') ||
            ((route.path.startsWith('/browse') || route.path.startsWith('/project')) &&
              route.query.i)
        "
      >
        <LibraryIcon />
      </NavButton>
      <NavButton
        v-tooltip="{ content: formatMessage(messages.logs), placement: themeStore.bottomNavigation ? 'left' : 'right' }"
        to="/logs"
      >
        <TerminalSquareIcon />
      </NavButton>
  <div class="h-px w-6 mx-auto my-2 bg-button-bg shrink-0 app-navbar-divider"></div>
      <suspense>
        <QuickInstanceSwitcher />
      </suspense>
      <!-- <NavButton
        v-tooltip.right="'Create new modpack'"
        :to="() => $refs.installationModal.show()"
      >
        <PlusIcon />
      </NavButton> -->
    </div>
    <div data-icmods-drag-region class="app-grid-statusbar bg-bg-raised h-[--top-bar-height] flex">
      <div data-icmods-drag-region class="flex p-3">
        <IcmodsIcon class="h-full w-auto text-contrast pointer-events-none" />
        <div class="flex items-center gap-1 ml-3">
          <button
            class="cursor-pointer p-0 m-0 border-none outline-none bg-button-bg rounded-lg flex items-center justify-center w-6 h-6 [@media(hover:hover)]:hover:brightness-75 active:brightness-75 transition-all"
            @mousedown.prevent
            @click="(e) => { e.currentTarget?.blur(); router.back() }"
          >
            <LeftArrowIcon />
          </button>
          <button
            class="cursor-pointer p-0 m-0 border-none outline-none bg-button-bg rounded-lg flex items-center justify-center w-6 h-6 [@media(hover:hover)]:hover:brightness-75 active:brightness-75 transition-all"
            @mousedown.prevent
            @click="(e) => { e.currentTarget?.blur(); router.forward() }"
          >
            <RightArrowIcon />
          </button>
        </div>
        <Breadcrumbs class="pt-[2px]" />
      </div>
      <section class="flex ml-auto items-center">
        <div v-if="canShowSidebarButton" class="relative flex items-center mr-3">
          <ButtonStyled
            :type="sidebarToggled ? 'standard' : 'transparent'"
            circular
          >
            <button
              v-tooltip="sidebarButtonTooltip"
              class="relative"
              @mousedown.prevent
              @click="(e) => { e.currentTarget?.blur(); toggleSidebarFromButton() }"
            >
              <FilterIcon v-if="isSearchPage" />
              <InfoIcon v-else-if="isProjectPage" />
              <NewspaperIcon v-else />
              <span
                v-if="isSearchPage && themeStore.hasActiveFilters"
                class="filter-active-dot"
                aria-hidden="true"
              />
            </button>
          </ButtonStyled>
          <div
            v-if="showSidebarHint"
            class="sidebar-hint-tooltip"
            role="tooltip"
            @click="toggleSidebarFromButton"
          >
            <div class="sidebar-hint-arrow" />
            {{ formatMessage(messages.sidebarFiltersHint) }}
          </div>
        </div>
        <ButtonStyled v-if="updateAvailable" type="standard" circular>
          <button v-tooltip="formatMessage(messages.installUpdate)" class="mr-3" @click="() => restartApp()">
            <DownloadIcon />
          </button>
        </ButtonStyled>
        <ButtonStyled type="transparent" circular>
          <button v-tooltip="formatMessage(messages.settings)" class="mr-3" @click="() => $refs.settingsModal.show()">
            <SettingsIcon />
          </button>
        </ButtonStyled>
        <ButtonStyled v-if="credentials && credentials.user" type="transparent" circular>
          <OverflowMenu
            :options="[
              {
                id: 'profile',
                action: () => router.push(`/user/${encodeURIComponent(credentials.user.username)}`),
              },
              { divider: true },
              {
                id: 'sign-out',
                action: () => logOut(),
                color: 'danger',
              },
            ]"
            direction="left"
          >
            <Avatar
              :src="credentials.user.avatar_url"
              :alt="credentials.user.username"
              size="32px"
              circle
            />
            <template #profile> {{ formatMessage(messages.profile) }} </template>
            <template #sign-out> <LogOutIcon /> {{ formatMessage(messages.signOut) }} </template>
          </OverflowMenu>
        </ButtonStyled>
        <ButtonStyled v-else-if="credentials" type="transparent" circular>
          <OverflowMenu
            :options="[
              {
                id: 'sign-out',
                action: () => logOut(),
                color: 'danger',
              },
            ]"
            direction="left"
          >
            <Avatar :alt="formatMessage(messages.account)" size="32px" circle />
            <template #sign-out> <LogOutIcon /> {{ formatMessage(messages.signOut) }} </template>
          </OverflowMenu>
        </ButtonStyled>
        <ButtonStyled v-else type="transparent" circular>
          <button
            v-tooltip="formatMessage(messages.signIn)"
            :aria-label="formatMessage(messages.signIn)"
            :disabled="authStore.loading"
            class="mr-3"
            @click="() => signIn()"
          >
            <LogInIcon />
          </button>
        </ButtonStyled>
        <div class="flex mr-3">
          <Suspense>
            <RunningAppBar />
          </Suspense>
        </div>
      </section>
    </div>
  </div>
  <div
    v-if="stateInitialized"
    class="app-contents experimental-styles-within"
    :class="{
      'sidebar-enabled': sidebarVisible,
      'bottom-navigation': themeStore.bottomNavigation,
      'narrow-screen': isOverlaySidebar,
    }"
    @click.capture="onAppContentsClickCapture"
    @pointerdown="onSidebarPointerDown"
    @pointermove="onSidebarPointerMove"
    @pointerup="onSidebarPointerUp"
    @pointercancel="resetSidebarSwipe"
  >
    <SnowOverlay
      :active="themeStore.festiveDecorations"
      :dimmed="hasOpenModal"
      class="snow-viewport-overlay"
    />
    <div class="app-viewport flex-grow router-view">
      <div
        class="loading-indicator-container h-8 fixed z-50 pointer-events-none"
        :style="
          themeStore.bottomNavigation
            ? {
                top: '0',
                left: '0',
                width: 'calc(100% - var(--left-bar-width) - var(--right-bar-width))',
              }
            : {
                top: 'calc(var(--top-bar-height))',
                left: 'calc(var(--left-bar-width))',
                width: 'calc(100% - var(--left-bar-width) - var(--right-bar-width))',
              }
        "
      >
        <IcmodsLoadingIndicator />
      </div>
      <div
        id="background-teleport-target"
        class="absolute h-full -z-10 rounded-tl-[--radius-xl] overflow-hidden"
        :style="{
          width: 'calc(100% - var(--right-bar-width))',
        }"
      ></div>
      <RouterView v-slot="{ Component }">
        <template v-if="Component">
          <Suspense
            :key="route.matched[0]?.path || route.path"
            @pending="loading.startLoading()"
            @resolve="loading.stopLoading()"
          >
            <component :is="Component"></component>
          </Suspense>
        </template>
      </RouterView>
    </div>
    <div
      v-if="themeStore.featureFlags.page_path"
      class="page-path-overlay absolute bottom-0 left-0 m-2 bg-tooltip-bg text-tooltip-text font-semibold rounded-md px-2 py-1 text-xs z-20 pointer-events-none"
    >
      {{ route.fullPath }}
    </div>
    <div
      v-if="isOverlaySidebar"
      class="sidebar-backdrop"
      :class="{ shown: sidebarVisible, 'no-blur': !themeStore.advancedRendering }"
      @click="sidebarToggled = false"
    />
    <div
      class="app-sidebar has-plus shrink-0 flex flex-col border-0 border-l-[1px] border-[--brand-gradient-border] border-solid overflow-auto"
      :style="sidebarSwipeStyle"
    >
      <div class="app-sidebar-scrollable flex-grow shrink overflow-y-auto relative">
        <div id="sidebar-teleport-target" class="sidebar-teleport-content"></div>
        <div class="sidebar-default-content" :class="{ 'sidebar-enabled': sidebarVisible }">
          <!-- div class="p-4 border-0 border-b-[1px] border-[--brand-gradient-border] border-solid">
            <suspense>
              <FriendsList :credentials="credentials" :sign-in="() => signIn()" />
            </suspense>
          </div -->
          <div v-if="news && news.length > 0" class="pt-4 flex flex-col">
            <h3 class="px-4 text-lg m-0">{{ formatMessage(messages.sidebarNews) }}</h3>
            <template v-for="(item, index) in news" :key="`news-${index}`">
              <a
                :class="`flex flex-col outline-offset-[-4px] hover:bg-[--brand-gradient-border] focus:bg-[--brand-gradient-border] px-4 transition-colors ${index === 0 ? 'pt-2 pb-4' : 'py-4'}`"
                :href="item.link"
                target="_blank"
                rel="external"
              >
                <img
                  :src="item.thumbnail"
                  :alt="formatMessage(messages.newsThumbnail)"
                  aria-hidden="true"
                  class="w-full aspect-[3/1] object-cover rounded-2xl border-[1px] border-solid border-[--brand-gradient-border]"
                />
                <h4 class="mt-2 mb-0 text-sm leading-none text-contrast font-semibold">
                  {{ item.title }}
                </h4>
                <p class="my-1 text-sm text-secondary leading-tight">{{ item.summary }}</p>
                <p class="text-right text-sm text-secondary opacity-60 leading-tight m-0">
                  {{ formatRelativeTime(item.date) }}
                </p>
              </a>
              <hr
                v-if="index !== news.length - 1"
                class="h-px my-[-2px] mx-4 border-0 m-0 bg-[--brand-gradient-border]"
              />
            </template>
          </div>
        </div>
      </div>
      <!-- <template v-if="showAd">
        <PromotionWrapper />
      </template> -->
    </div>
    <div class="view">
      <div v-if="criticalErrorMessage" class="critical-error-banner" data-icmods-drag-region>
        <h1>{{ criticalErrorMessage.header }}</h1>
        <div class="markdown-body" v-html="renderString(criticalErrorMessage.body ?? '')"></div>
      </div>
    </div>
  </div>
  <URLConfirmModal ref="urlModal" />
  <Notifications ref="notificationsWrapper" sidebar />
  <ErrorModal ref="errorModal" />
  <ModInstallModal ref="modInstallModal" />
  <IncompatibilityWarningModal ref="incompatibilityWarningModal" />
  <InstallConfirmModal ref="installConfirmModal" />
</template>

<style lang="scss" scoped>
.app-grid-layout,
.app-contents {
  --top-bar-height: 3rem;
  --left-bar-width: 4rem;
  --right-bar-width: 270px;
  --nav-status-height: 3rem;
  --bottom-nav-height: 3.75rem;
}

.app-grid-layout {
  display: grid;
  grid-template: 'status status' 'nav dummy';
  grid-template-columns: auto 1fr;
  grid-template-rows: auto 1fr;
  position: relative;
  width: 100%;
  background-color: var(--color-raised-bg);
  height: 100%;
}

.app-grid-layout.bottom-navigation {
  grid-template: 'dummy nav' 'status status';
  grid-template-columns: 1fr auto;
  grid-template-rows: 1fr auto;

  .app-grid-navbar {
    flex-direction: column-reverse;
    align-items: center;
    padding: calc(0.5rem + var(--safe-area-top, env(safe-area-inset-top, 0px)))
      calc(0.5rem + var(--safe-area-right, env(safe-area-inset-right, 0px))) 0.5rem 0.5rem;
    width: calc(var(--left-bar-width) + var(--safe-area-right, env(safe-area-inset-right, 0px)));
  }

  .app-grid-statusbar {
    height: calc(var(--top-bar-height) + var(--safe-area-bottom, env(safe-area-inset-bottom, 0px)));
    padding-top: 0;
    padding-bottom: var(--safe-area-bottom, env(safe-area-inset-bottom, 0px));
  }

  .sidebar-hint-tooltip {
    top: auto;
    bottom: calc(100% + 10px);
  }

  .sidebar-hint-arrow {
    top: auto;
    bottom: -5px;
  }
}

.app-grid-navbar {
  grid-area: nav;
  position: relative;
  z-index: 20;
  padding-left: calc(0.5rem + var(--safe-area-left, env(safe-area-inset-left, 0px)));
  padding-bottom: calc(0.5rem + var(--safe-area-bottom, env(safe-area-inset-bottom, 0px)));
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.app-grid-statusbar {
  grid-area: status;
  position: relative;
  z-index: 20;
  height: calc(var(--top-bar-height) + var(--safe-area-top, env(safe-area-inset-top, 0px)));
  padding-top: var(--safe-area-top, env(safe-area-inset-top, 0px));
  padding-left: var(--safe-area-left, env(safe-area-inset-left, 0px));
  padding-right: var(--safe-area-right, env(safe-area-inset-right, 0px));
}

.snow-viewport-overlay {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  border-radius: inherit;
}

.app-contents {
  position: absolute;
  z-index: 1;
  left: calc(var(--left-bar-width) + var(--safe-area-left, env(safe-area-inset-left, 0px)));
  top: calc(var(--top-bar-height) + var(--safe-area-top, env(safe-area-inset-top, 0px)));
  right: 0;
  bottom: 0;
  height: auto;
  background-color: var(--color-bg);
  border-top-left-radius: var(--radius-xl);

  display: grid;
  grid-template-columns: 1fr 0px;
  grid-template-rows: minmax(0, 1fr);
  overflow: hidden;

  &.sidebar-enabled {
    grid-template-columns: 1fr 270px;
  }

  .app-viewport {
    position: relative;
    z-index: 1;
    padding-bottom: var(--safe-area-bottom, env(safe-area-inset-bottom, 0px));
    padding-right: var(--safe-area-right, env(safe-area-inset-right, 0px));
  }

  &.bottom-navigation {
    left: 0;
    top: 0;
    right: calc(var(--left-bar-width) + var(--safe-area-right, env(safe-area-inset-right, 0px)));
    bottom: calc(var(--top-bar-height) + var(--safe-area-bottom, env(safe-area-inset-bottom, 0px)));
    height: auto;
    border-top-left-radius: 0;
    border-bottom-right-radius: var(--radius-xl);

    .app-viewport {
      padding-top: var(--safe-area-top, env(safe-area-inset-top, 0px));
      padding-bottom: 0;
      padding-left: var(--safe-area-left, env(safe-area-inset-left, 0px));
      padding-right: 0;
    }

    .loading-indicator-container {
      border-top-left-radius: 0;
    }

    .app-sidebar {
      height: 100%;
    }

    &::before {
      left: calc(-1 * var(--left-bar-width));
      top: calc(-1 * var(--left-bar-width));
      right: calc(var(--left-bar-width) + var(--safe-area-right, env(safe-area-inset-right, 0px)));
      bottom: calc(var(--top-bar-height) + var(--safe-area-bottom, env(safe-area-inset-bottom, 0px)));
    }
  }
}

.loading-indicator-container {
  border-top-left-radius: var(--radius-xl);
  overflow: hidden;
}

.app-sidebar {
  overflow: hidden;
  min-height: 0;
  max-height: 100%;
  width: 270px;
  position: relative;
  z-index: 2;
  height: 100%;
  background: var(--brand-gradient-bg);
  box-shadow: -8px 0 16px -8px rgba(0, 0, 0, 0.25);

  --color-button-bg: var(--brand-gradient-button);
  --color-button-bg-hover: var(--brand-gradient-border);
  --color-divider: var(--brand-gradient-border);
  --color-divider-dark: var(--brand-gradient-border);
}

.app-sidebar::after {
  content: '';
  position: absolute;
  bottom: 150px;
  left: 0;
  right: 0;
  height: 5rem;
  background: var(--brand-gradient-fade-out-color);
  pointer-events: none;
}

.app-sidebar.has-plus::after {
  display: none;
}

.app-sidebar::before {
  content: '';
  box-shadow: -15px 0 15px -15px rgba(0, 0, 0, 0.2) inset;
  top: 0;
  bottom: 0;
  left: -2rem;
  width: 2rem;
  position: absolute;
  pointer-events: none;
}

.app-viewport {
  flex-grow: 1;
  height: 100%;
  overflow: auto;
  overflow-x: hidden;
}

.app-contents::before {
  z-index: 1;
  content: '';
  position: fixed;
  left: calc(var(--left-bar-width) + var(--safe-area-left, env(safe-area-inset-left, 0px)));
  top: calc(var(--top-bar-height) + var(--safe-area-top, env(safe-area-inset-top, 0px)));
  right: calc(-1 * var(--left-bar-width));
  bottom: calc(-1 * var(--left-bar-width));
  border-radius: var(--radius-xl);
  box-shadow:
    1px 1px 15px rgba(0, 0, 0, 0.2) inset,
    inset 1px 1px 1px rgba(255, 255, 255, 0.23);
  pointer-events: none;
}

.sidebar-backdrop {
  position: absolute;
  inset: 0;
  z-index: 14;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  background: linear-gradient(to bottom, rgba(18, 32, 40, 0.52) 0%, rgba(14, 21, 26, 0.95) 100%);
  transition: all 0.2s ease-out;

  @media (prefers-reduced-motion) {
    transition: none !important;
  }

  &.shown {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
    backdrop-filter: blur(5px);
  }

  &.no-blur {
    backdrop-filter: none;
    filter: none;
  }
}

.app-sidebar-scrollable {
  min-height: 0;
  height: 100%;
  overflow-y: auto;
}

.app-contents.narrow-screen {
  --right-bar-width: 0px;
  grid-template-columns: minmax(0, 1fr);
  overflow: hidden;
  touch-action: pan-y;

  &.sidebar-enabled {
    grid-template-columns: minmax(0, 1fr);
  }

  .app-sidebar {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 15;
    width: min(270px, 85vw);
    height: 100%;
    background: var(--brand-gradient-bg), var(--color-bg);
    box-shadow: -4px 0 16px rgba(0, 0, 0, 0.25);
    transform: translateX(100%);
    pointer-events: none;
    transition: transform 0.2s ease-out;

    &::before,
    &::after {
      display: none;
    }
  }

  &.sidebar-enabled .app-sidebar {
    transform: translateX(0);
    pointer-events: auto;
  }
}

.sidebar-teleport-content {
  display: contents;
}

.sidebar-default-content {
  display: none;
}

.sidebar-teleport-content:empty + .sidebar-default-content.sidebar-enabled {
  display: contents;
}

.filter-active-dot {
  position: absolute;
  top: 0.3rem;
  right: 0.3rem;
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 9999px;
  background-color: var(--color-brand);
  box-shadow: 0 0 0 2px var(--color-raised-bg);
  pointer-events: none;
}

.sidebar-hint-tooltip {
  position: absolute;
  top: calc(100% + 10px);
  right: -0.25rem;
  z-index: 50;
  width: max-content;
  max-width: min(19rem, calc(100vw - 2rem));
  background: var(--color-tooltip-bg);
  color: var(--color-tooltip-text);
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-sm);
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.25;
  filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.4));
  cursor: pointer;
}

.sidebar-hint-arrow {
  position: absolute;
  top: -5px;
  right: calc(1.125rem + 0.25rem - 5px);
  width: 10px;
  height: 10px;
  background: var(--color-tooltip-bg);
  transform: rotate(45deg);
}
</style>
<style>
.mac {
  .app-grid-statusbar {
    padding-left: 5rem;
  }
}

.windows {
  .fake-appbar {
    height: 2.5rem !important;
  }

  .info-card {
    right: 8rem;
  }

  .profile-card {
    right: 8rem;
  }
}
</style>
<style src="vue-multiselect/dist/vue-multiselect.css"></style>
