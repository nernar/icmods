<template>
  <nav
    v-if="filteredLinks.length > 1 || $slots.actions"
    ref="navRef"
    class="navtabs card-shadow experimental-styles-within relative flex max-w-full items-center overflow-x-auto overflow-y-hidden rounded-2xl bg-bg-raised p-1 text-sm font-bold"
    :class="fullWidth || $slots.actions ? 'w-full' : 'w-fit'"
  >
    <RouterLink
      v-for="(link, index) in filteredLinks"
      v-show="link.shown === undefined ? true : link.shown"
      :key="index"
      ref="tabLinkElements"
      :to="query ? (link.href ? `?${query}=${link.href}` : '?') : link.href"
      class="button-animation z-[1] flex flex-row items-center gap-2 px-4 py-2 focus:rounded-xl"
      :class="{
        'text-button-textSelected': activeIndex === index && !subpageSelected,
        'text-contrast': activeIndex === index && subpageSelected,
        'text-primary': activeIndex !== index,
      }"
    >
      <component
        :is="link.icon"
        v-if="link.icon && activeIndex === index"
        aria-hidden="true"
        class="size-5 shrink-0"
      />
      <span class="text-nowrap">{{ link.label }}</span>
    </RouterLink>
    <div v-if="$slots.actions" class="z-[1] ml-auto flex shrink-0 items-center gap-1 pl-2">
      <slot name="actions" />
    </div>
    <div
      :class="`navtabs-transition pointer-events-none absolute h-[calc(100%-0.5rem)] overflow-hidden rounded-xl p-1 ${
        subpageSelected ? 'bg-button-bg' : 'bg-button-bgSelected'
      }`"
      :style="{
        left: sliderLeftPx,
        top: sliderTopPx,
        right: sliderRightPx,
        bottom: sliderBottomPx,
        opacity: sliderLeft === 4 && sliderLeft === sliderRight ? 0 : activeIndex === -1 ? 0 : 1,
      }"
      aria-hidden="true"
    ></div>
  </nav>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import type { RouteLocationRaw } from 'vue-router'
import { RouterLink, useRoute } from 'vue-router'

export interface Tab {
  label: string
  href: string | RouteLocationRaw
  shown?: boolean
  icon?: unknown
  subpages?: string[]
}

const route = useRoute()

const props = withDefaults(
  defineProps<{
    links: Tab[]
    query?: string
    fullWidth?: boolean
    matchSubpathFallback?: boolean
  }>(),
  {
    query: undefined,
    fullWidth: false,
    matchSubpathFallback: false,
  },
)

const sliderLeft = ref(4)
const sliderTop = ref(4)
const sliderRight = ref(4)
const sliderBottom = ref(4)
const activeIndex = ref(-1)
const oldIndex = ref(-1)
const subpageSelected = ref(false)
const navRef = ref<HTMLElement | null>(null)
const tabLinkElements = ref<Array<{ $el?: HTMLElement }> | undefined>()

let animationTimers: ReturnType<typeof setTimeout>[] = []
let resizeObserver: ResizeObserver | null = null

function clearAnimationTimers() {
  for (const timer of animationTimers) {
    clearTimeout(timer)
  }
  animationTimers = []
}

function safeDecodePath(path: string) {
  try {
    return decodeURIComponent(path)
  } catch {
    return path
  }
}

function getLinkPath(href: string | RouteLocationRaw) {
  if (typeof href === 'string') return href
  return 'path' in href && typeof href.path === 'string' ? href.path : ''
}

const filteredLinks = computed(() =>
  props.links.filter((x) => (x.shown === undefined ? true : x.shown)),
)
const sliderLeftPx = computed(() => `${sliderLeft.value}px`)
const sliderTopPx = computed(() => `${sliderTop.value}px`)
const sliderRightPx = computed(() => `${sliderRight.value}px`)
const sliderBottomPx = computed(() => `${sliderBottom.value}px`)

function pickLink(animate = true) {
  let index = -1
  subpageSelected.value = false
  const currentPath = safeDecodePath(route.path)

  for (let i = filteredLinks.value.length - 1; i >= 0; i--) {
    const link = filteredLinks.value[i]
    const targetPath = getLinkPath(link.href)

    if (props.query) {
      const currentQuery = String(route.query[props.query] ?? '')
      const targetQuery = typeof link.href === 'string' ? link.href : ''
      if (currentQuery === targetQuery) {
        index = i
        break
      }
    } else if (currentPath === targetPath) {
      index = i
      break
    } else if (
      (props.matchSubpathFallback && targetPath && currentPath.includes(targetPath)) ||
      (link.subpages && link.subpages.some((subpage) => currentPath.includes(subpage)))
    ) {
      index = i
      subpageSelected.value = true
      break
    }
  }
  oldIndex.value = activeIndex.value
  activeIndex.value = index

  if (activeIndex.value !== -1) {
    // Wait for DOM update so active-only tab icons affect measured offsetLeft/offsetWidth.
    nextTick(() => startAnimation(animate))
  } else {
    clearAnimationTimers()
    oldIndex.value = -1
    sliderLeft.value = 0
    sliderRight.value = 0
  }
}

function startAnimation(animate = true) {
  clearAnimationTimers()
  const el = tabLinkElements.value?.[activeIndex.value]?.$el

  if (!el || !el.offsetParent) return

  const offsetParent = el.offsetParent as HTMLElement
  const newValues = {
    left: el.offsetLeft,
    top: el.offsetTop,
    right: offsetParent.offsetWidth - el.offsetLeft - el.offsetWidth,
    bottom: offsetParent.offsetHeight - el.offsetTop - el.offsetHeight,
  }

  const shouldSnap =
    !animate ||
    oldIndex.value === -1 ||
    oldIndex.value === activeIndex.value ||
    (sliderLeft.value === 4 && sliderRight.value === 4) ||
    (sliderLeft.value === 0 && sliderRight.value === 0)

  if (shouldSnap) {
    sliderLeft.value = newValues.left
    sliderRight.value = newValues.right
    sliderTop.value = newValues.top
    sliderBottom.value = newValues.bottom
  } else {
    const delay = 200

    if (newValues.left < sliderLeft.value) {
      sliderLeft.value = newValues.left
      animationTimers.push(
        setTimeout(() => {
          sliderRight.value = newValues.right
        }, delay),
      )
    } else {
      sliderRight.value = newValues.right
      animationTimers.push(
        setTimeout(() => {
          sliderLeft.value = newValues.left
        }, delay),
      )
    }

    if (newValues.top < sliderTop.value) {
      sliderTop.value = newValues.top
      animationTimers.push(
        setTimeout(() => {
          sliderBottom.value = newValues.bottom
        }, delay),
      )
    } else {
      sliderBottom.value = newValues.bottom
      animationTimers.push(
        setTimeout(() => {
          sliderTop.value = newValues.top
        }, delay),
      )
    }
  }
}

const syncNoAnimate = () => pickLink(false)

onMounted(() => {
  window.addEventListener('resize', syncNoAnimate)
  if (navRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(syncNoAnimate)
    resizeObserver.observe(navRef.value)
  }
  pickLink(false)
})

onUnmounted(() => {
  clearAnimationTimers()
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  window.removeEventListener('resize', syncNoAnimate)
})

watch(route, () => {
  pickLink(true)
})

watch(
  () => filteredLinks.value.length,
  () => {
    syncNoAnimate()
  },
)
</script>

<style scoped>
.navtabs {
  scrollbar-width: none;
}

.navtabs::-webkit-scrollbar {
  display: none;
}

.navtabs-transition {
  /* Delay on opacity is to hide any jankiness as the page loads */
  transition:
    all 150ms cubic-bezier(0.4, 0, 0.2, 1) 0s,
    opacity 250ms cubic-bezier(0.5, 0, 0.2, 1) 50ms;
}

.card-shadow {
  box-shadow: var(--shadow-card);
}
</style>
