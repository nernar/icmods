<script setup>
import { list } from '@/helpers/profile'
import { handleError } from '@/store/notifications'
import dayjs from 'dayjs'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useTheming } from '@/store/state'
import { profile_listener } from '@/helpers/events.js'
import NavButton from '@/components/ui/NavButton.vue'
import { Avatar } from '@icmods/ui'
import { getInstanceSlug, pathToUrl } from '@/helpers/utils'
import { SpinnerIcon } from '@icmods/assets'

const themeStore = useTheming()
const isHorizontal = computed(() => false)
const allProfiles = ref([])
const maxVisible = ref(0)
const recentInstances = computed(() => {
  return allProfiles.value.slice(0, maxVisible.value)
})

const containerRef = ref(null)
let mounted = true
let resizeObserver = null
let rafId = null

const calculateMaxVisible = () => {
  const navbar = document.querySelector('.app-grid-navbar')
  const container = containerRef.value
  if (!navbar || !container) return

  const navbarRect = navbar.getBoundingClientRect()
  const horizontal = isHorizontal.value
  const totalSpan = horizontal ? navbarRect.width : navbarRect.height
  if (totalSpan <= 0) return

  let usedSpace = 0
  const computedStyle = window.getComputedStyle(navbar)
  const padStart = parseFloat(horizontal ? computedStyle.paddingLeft : computedStyle.paddingTop) || 0
  const padEnd = parseFloat(horizontal ? computedStyle.paddingRight : computedStyle.paddingBottom) || 0
  const gap = parseFloat(horizontal ? computedStyle.columnGap : computedStyle.rowGap) || 6

  usedSpace += padStart + padEnd

  const children = Array.from(navbar.children)
  for (const child of children) {
    if (child === container) continue
    const style = window.getComputedStyle(child)
    const childRect = child.getBoundingClientRect()
    usedSpace +=
      (horizontal ? childRect.width : childRect.height) +
      (parseFloat(horizontal ? style.marginLeft : style.marginTop) || 0) +
      (parseFloat(horizontal ? style.marginRight : style.marginBottom) || 0)
  }

  usedSpace += Math.max(0, children.length - 1) * gap

  const availableSpace = totalSpan - usedSpace
  const sampleButton = navbar.querySelector('a, button')
  const sampleRect = sampleButton?.getBoundingClientRect()
  const buttonSize = (horizontal ? sampleRect?.width : sampleRect?.height) || 48
  const itemStride = buttonSize + gap

  const count = Math.floor(availableSpace / itemStride)
  maxVisible.value = Math.max(0, count)
}

const getInstances = async () => {
  const profiles = await list().catch(handleError)
  if (!mounted || !Array.isArray(profiles)) return

  allProfiles.value = [...profiles].sort((a, b) => {
    const dateACreated = dayjs(a.created)
    const dateAPlayed = a.last_played ? dayjs(a.last_played) : dayjs(0)

    const dateBCreated = dayjs(b.created)
    const dateBPlayed = b.last_played ? dayjs(b.last_played) : dayjs(0)

    const dateA = dateACreated.isAfter(dateAPlayed) ? dateACreated : dateAPlayed
    const dateB = dateBCreated.isAfter(dateBPlayed) ? dateBCreated : dateBPlayed

    if (dateA.isSame(dateB)) {
      return a.name.localeCompare(b.name)
    }

    return dateB - dateA
  })

  await nextTick()
  if (mounted) {
    calculateMaxVisible()
  }
}

const unlistenProfilePromise = profile_listener(async (event) => {
  if (event.event !== 'synced') {
    await getInstances()
  }
})

watch(isHorizontal, async () => {
  await nextTick()
  if (mounted) {
    calculateMaxVisible()
  }
})

onMounted(() => {
  const navbar = document.querySelector('.app-grid-navbar')
  if (navbar) {
    resizeObserver = new ResizeObserver(calculateMaxVisible)
    resizeObserver.observe(navbar)
  }
  window.addEventListener('resize', calculateMaxVisible)
  calculateMaxVisible()
  nextTick(calculateMaxVisible)
  rafId = requestAnimationFrame(calculateMaxVisible)
  getInstances()
})

onUnmounted(() => {
  mounted = false
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  window.removeEventListener('resize', calculateMaxVisible)
  Promise.resolve(unlistenProfilePromise).then((unlisten) => unlisten?.()).catch(() => {})
})
</script>

<template>
  <div
    ref="containerRef"
    class="flex gap-[0.375rem] items-center"
    :class="isHorizontal ? 'flex-row' : 'flex-col'"
  >
    <NavButton
      v-for="instance in recentInstances"
      :key="instance.path"
      v-tooltip="{ content: instance.name, placement: isHorizontal ? 'top' : 'right' }"
      :to="`/instance/${encodeURIComponent(getInstanceSlug(instance.path))}`"
      class="relative"
    >
      <Avatar
        :src="instance.icon_path ? pathToUrl(instance.icon_path) : null"
        size="28px"
        :tint-by="instance.path"
        :class="`transition-all ${instance.install_stage !== 'installed' ? `brightness-[0.25] scale-[0.85]` : `group-hover:brightness-75`}`"
      />
      <div
        v-if="instance.install_stage !== 'installed'"
        class="absolute inset-0 flex items-center justify-center z-10"
      >
        <SpinnerIcon class="animate-spin w-4 h-4" />
      </div>
    </NavButton>
  </div>
</template>

<style scoped lang="scss"></style>
