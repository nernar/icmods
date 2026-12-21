<template>
  <div class="gallery">
    <Card v-for="(image, index) in project.gallery" :key="image.url" class="gallery-item">
      <a class="cursor-pointer" @click="expandImage(image, index)">
        <img :src="image.url" :alt="image.title" class="gallery-image" />
      </a>
      <div v-if="image.title || image.description" class="gallery-body">
        <h3 v-if="image.title">{{ image.title }}</h3>
        <p v-if="image.description">{{ image.description }}</p>
      </div>
      <span class="gallery-time" :class="{ 'gallery-time--compact': !image.title && !image.description }">
        <CalendarIcon />
        {{
          new Date(image.created).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })
        }}
      </span>
    </Card>
  </div>
  <Teleport to="body">
    <ContextMenu ref="imageOptions" @option-clicked="handleImageOptionClick">
      <template #copy_link> <ClipboardCopyIcon /> {{ formatMessage(messages.copyLink) }} </template>
      <template #open_link> <ExternalIcon /> {{ formatMessage(messages.openInBrowser) }} </template>
    </ContextMenu>
    <div
      v-if="expandedGalleryItem"
      class="expanded-image-modal"
      :style="galleryModalStyle"
      @click="onBackdropClick"
      @contextmenu.prevent.stop="openImageContextMenu"
      @pointerdown="onGalleryPointerDown"
      @pointermove="onGalleryPointerMove"
      @pointerup="onGalleryPointerUp"
      @pointercancel="resetGallerySwipe"
    >
    <div class="content">
      <img
        class="image"
        :class="{ 'zoomed-in': zoomedIn, 'is-swiping': isGallerySwiping }"
        :style="galleryImageStyle"
        draggable="false"
        @dragstart.prevent
        :src="
          expandedGalleryItem.raw_url
            ? expandedGalleryItem.raw_url
            : 'https://cdn.inner-core.org/artwork/placeholder-banner.svg'
        "
        :alt="expandedGalleryItem.title ? expandedGalleryItem.title : formatMessage(messages.galleryImageAlt)"
        @click.stop=""
      />

      <div
        v-if="expandedGalleryItem.title || expandedGalleryItem.description"
        class="floating"
        @click.stop=""
        @pointerdown.stop=""
      >
        <div class="text">
          <h2 v-if="expandedGalleryItem.title">
            {{ expandedGalleryItem.title }}
          </h2>
          <p v-if="expandedGalleryItem.description">
            {{ expandedGalleryItem.description }}
          </p>
        </div>
        <div v-if="false" class="controls">
          <div class="buttons">
            <Button class="close" icon-only @click="hideImage">
              <XIcon aria-hidden="true" />
            </Button>
            <a
              class="open btn icon-only"
              target="_blank"
              :href="
                expandedGalleryItem.raw_url
                  ? expandedGalleryItem.raw_url
                  : 'https://cdn.inner-core.org/artwork/placeholder-banner.svg'
              "
            >
              <ExternalIcon aria-hidden="true" />
            </a>
            <!-- Zoom button removed <Button icon-only @click="zoomedIn = !zoomedIn">
              <ExpandIcon v-if="!zoomedIn" aria-hidden="true" />
              <ContractIcon v-else aria-hidden="true" />
            </Button> -->
            <Button
              v-if="project.gallery.length > 1"
              class="previous"
              icon-only
              @click="previousImage()"
            >
              <LeftArrowIcon aria-hidden="true" />
            </Button>
            <Button v-if="project.gallery.length > 1" class="next" icon-only @click="nextImage()">
              <RightArrowIcon aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>
  </Teleport>
</template>

<script setup>
import {
  ExpandIcon,
  RightArrowIcon,
  LeftArrowIcon,
  ExternalIcon,
  ContractIcon,
  XIcon,
  CalendarIcon,
  ClipboardCopyIcon,
} from '@icmods/assets'
import { Button, Card } from '@icmods/ui'
import { computed, onUnmounted, ref } from 'vue'
import { defineMessages, useVIntl } from '@vintl/vintl'
import { trackEvent } from '@/helpers/analytics'
import { show_ads_window, hide_ads_window } from '@/helpers/ads.js'
import ContextMenu from '@/components/ui/ContextMenu.vue'
import { openUrl } from '@/helpers/intents'
import { handleError } from '@/store/notifications.js'

const { formatMessage } = useVIntl()
const messages = defineMessages({
  copyLink: {
    id: 'common.copy-link',
    defaultMessage: 'Copy link',
  },
  openInBrowser: {
    id: 'common.open-in-browser',
    defaultMessage: 'Open in browser',
  },
  galleryImageAlt: {
    id: 'project.gallery.image-alt',
    defaultMessage: 'Gallery image',
  },
})

const props = defineProps({
  project: {
    type: Object,
    default: () => {},
  },
})

const expandedGalleryItem = ref(null)
const expandedGalleryIndex = ref(0)
const zoomedIn = ref(false)
const imageOptions = ref(null)
const galleryDragX = ref(0)
const galleryDragY = ref(0)
const isGallerySwiping = ref(false)
let gallerySwipeAxis = null
let galleryPointerId = null
let galleryStartX = 0
let galleryStartY = 0
let gallerySuppressClick = false
let longPressTimer = null
let swipeAnimationTimer = null

const getExpandedImageUrl = (item) =>
  item?.raw_url || item?.url || 'https://cdn.inner-core.org/artwork/placeholder-banner.svg'

const openImageContextMenu = (e) => {
  if (!expandedGalleryItem.value || !imageOptions.value) return
  imageOptions.value.showMenu(e, expandedGalleryItem.value, [
    { name: 'copy_link' },
    { name: 'open_link' },
  ])
}

const handleImageOptionClick = (args) => {
  const url = getExpandedImageUrl(args.item)
  switch (args.option) {
    case 'copy_link':
      navigator.clipboard.writeText(url).catch(handleError)
      break
    case 'open_link':
      openUrl(url).catch(handleError)
      break
  }
}

const swallowNextClickCapture = (e) => {
  e.preventDefault()
  e.stopPropagation()
}

const clearLongPressTimer = () => {
  if (longPressTimer !== null) {
    clearTimeout(longPressTimer)
    longPressTimer = null
  }
}

const clearSwipeAnimationTimer = () => {
  if (swipeAnimationTimer !== null) {
    clearTimeout(swipeAnimationTimer)
    swipeAnimationTimer = null
  }
}

const galleryImageStyle = computed(() => {
  if (galleryDragX.value === 0 && galleryDragY.value === 0) return undefined
  const style = {
    transform: `translate(calc(-50% + ${galleryDragX.value}px), calc(-50% + ${galleryDragY.value}px))`,
  }
  if (galleryDragY.value !== 0) {
    const progress = Math.min(
      1,
      Math.abs(galleryDragY.value) / Math.max(220, window.innerHeight * 0.55),
    )
    style.opacity = Math.max(0.12, 1 - progress * 0.88)
  }
  return style
})

const galleryModalStyle = computed(() => {
  if (galleryDragY.value === 0) return undefined
  const progress = Math.min(1, Math.abs(galleryDragY.value) / Math.max(240, window.innerHeight * 0.6))
  const alpha = Math.max(0, 0.7 * (1 - progress))
  return { backgroundColor: `rgba(0, 0, 0, ${alpha})` }
})

const resetGallerySwipe = () => {
  clearLongPressTimer()
  clearSwipeAnimationTimer()
  galleryPointerId = null
  gallerySwipeAxis = null
  isGallerySwiping.value = false
  galleryDragX.value = 0
  galleryDragY.value = 0
}

const onBackdropClick = () => {
  if (gallerySuppressClick) {
    gallerySuppressClick = false
    return
  }
  hideImage()
}

const onGalleryPointerDown = (e) => {
  if (e.button !== undefined && e.button !== 0) return
  if (imageOptions.value?.isShown?.()) {
    imageOptions.value.hideMenu()
    gallerySuppressClick = true
    setTimeout(() => {
      gallerySuppressClick = false
    }, 300)
    return
  }
  clearLongPressTimer()
  clearSwipeAnimationTimer()
  galleryPointerId = e.pointerId
  gallerySwipeAxis = null
  galleryStartX = e.clientX
  galleryStartY = e.clientY
  isGallerySwiping.value = false
  galleryDragX.value = 0
  galleryDragY.value = 0
  e.currentTarget?.setPointerCapture?.(e.pointerId)

  const pageX = e.pageX
  const pageY = e.pageY
  longPressTimer = setTimeout(() => {
    longPressTimer = null
    if (!expandedGalleryItem.value || gallerySwipeAxis !== null) return
    galleryPointerId = null
    gallerySuppressClick = true
    window.addEventListener('click', swallowNextClickCapture, { capture: true, once: true })
    setTimeout(() => {
      window.removeEventListener('click', swallowNextClickCapture, true)
      gallerySuppressClick = false
    }, 600)
    openImageContextMenu({ pageX, pageY })
  }, 450)
}

const onGalleryPointerMove = (e) => {
  if (galleryPointerId === null || e.pointerId !== galleryPointerId) return
  const dx = e.clientX - galleryStartX
  const dy = e.clientY - galleryStartY
  if (Math.hypot(dx, dy) > 8) {
    clearLongPressTimer()
  }
  if (!gallerySwipeAxis) {
    if (Math.abs(dx) > 10 && Math.abs(dx) >= Math.abs(dy)) {
      gallerySwipeAxis = 'horizontal'
      isGallerySwiping.value = true
      e.currentTarget?.setPointerCapture?.(e.pointerId)
    } else if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
      gallerySwipeAxis = 'vertical'
      isGallerySwiping.value = true
      e.currentTarget?.setPointerCapture?.(e.pointerId)
    }
  }
  if (gallerySwipeAxis === 'horizontal') {
    const canPaginate = (props.project?.gallery?.length ?? 0) > 1
    galleryDragX.value = canPaginate ? dx : dx * 0.25
    galleryDragY.value = 0
  } else if (gallerySwipeAxis === 'vertical') {
    galleryDragX.value = 0
    galleryDragY.value = dy
  }
}

const onGalleryPointerUp = (e) => {
  clearLongPressTimer()
  if (galleryPointerId === null || e.pointerId !== galleryPointerId) return
  if (e.currentTarget?.hasPointerCapture?.(e.pointerId)) {
    e.currentTarget.releasePointerCapture(e.pointerId)
  }
  const dx = e.clientX - galleryStartX
  const dy = e.clientY - galleryStartY
  const axis = gallerySwipeAxis
  galleryPointerId = null
  gallerySwipeAxis = null
  isGallerySwiping.value = false
  if (axis) {
    gallerySuppressClick = true
    setTimeout(() => {
      gallerySuppressClick = false
    }, 0)
  }
  if (axis === 'horizontal' && Math.abs(dx) > 36 && (props.project?.gallery?.length ?? 0) > 1) {
    const dir = dx < 0 ? -1 : 1
    galleryDragX.value = dir * window.innerWidth
    swipeAnimationTimer = setTimeout(() => {
      swipeAnimationTimer = null
      if (!expandedGalleryItem.value) return
      if (dir < 0) {
        nextImage()
      } else {
        previousImage()
      }
      isGallerySwiping.value = true
      galleryDragX.value = -dir * window.innerWidth * 0.45
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          isGallerySwiping.value = false
          galleryDragX.value = 0
        })
      })
    }, 150)
  } else if (axis === 'vertical' && Math.abs(dy) > 60) {
    const dir = dy < 0 ? -1 : 1
    galleryDragY.value = dir * window.innerHeight
    swipeAnimationTimer = setTimeout(() => {
      swipeAnimationTimer = null
      hideImage()
    }, 150)
  } else {
    galleryDragX.value = 0
    galleryDragY.value = 0
  }
}

const hideImage = () => {
  imageOptions.value?.hideMenu?.()
  resetGallerySwipe()
  expandedGalleryItem.value = null
  show_ads_window()
}

const nextImage = () => {
  expandedGalleryIndex.value++
  if (expandedGalleryIndex.value >= props.project.gallery.length) {
    expandedGalleryIndex.value = 0
  }
  expandedGalleryItem.value = props.project.gallery[expandedGalleryIndex.value]
  trackEvent('GalleryImageNext', {
    project_id: props.project.id,
    url: expandedGalleryItem.value.url,
  })
}

const previousImage = () => {
  expandedGalleryIndex.value--
  if (expandedGalleryIndex.value < 0) {
    expandedGalleryIndex.value = props.project.gallery.length - 1
  }
  expandedGalleryItem.value = props.project.gallery[expandedGalleryIndex.value]
  trackEvent('GalleryImagePrevious', {
    project_id: props.project.id,
    url: expandedGalleryItem.value,
  })
}

const expandImage = (item, index) => {
  hide_ads_window()
  expandedGalleryItem.value = item
  expandedGalleryIndex.value = index
  zoomedIn.value = false

  trackEvent('GalleryImageExpand', {
    project_id: props.project.id,
    url: item.url,
  })
}

function keyListener(e) {
  if (expandedGalleryItem.value) {
    e.preventDefault()
    if (e.key === 'Escape') {
      hideImage()
    } else if (e.key === 'ArrowLeft') {
      previousImage()
    } else if (e.key === 'ArrowRight') {
      nextImage()
    }
  }
}
document.addEventListener('keydown', keyListener)
onUnmounted(() => {
  imageOptions.value?.hideMenu?.()
  clearLongPressTimer()
  clearSwipeAnimationTimer()
  window.removeEventListener('click', swallowNextClickCapture, true)
  document.removeEventListener('keydown', keyListener)
})
</script>

<style scoped lang="scss">
.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr));
  width: 100%;
  gap: 1rem;
}

.gallery-item {
  padding: 0;
  overflow: hidden;
  margin: 0;
  display: flex;
  flex-direction: column;

  .gallery-image {
    display: block;
    width: 100%;
    aspect-ratio: 2/1;
    object-fit: cover;
    object-position: center;
  }

  .gallery-body {
    flex-grow: 1;
    padding: 0.75rem 1rem 0.5rem;

    h3 {
      margin: 0 0 0.25rem;
    }

    p {
      margin: 0;
    }
  }

  .gallery-time {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0 1rem 0.75rem;

    &.gallery-time--compact {
      padding: 0.75rem 1rem;
    }
    vertical-align: center;
  }
}

.expanded-image-modal {
  position: fixed;
  z-index: 50;
  overflow: hidden;
  touch-action: none;
  transition: background-color 0.16s ease-out;

  * {
    touch-action: none;
  }
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: #000000;
  background-color: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;

  .content {
    position: relative;
    touch-action: none;
    user-select: none;
    width: calc(100vw - 2 * var(--gap-lg));
    height: calc(100vh - 2 * var(--gap-lg));

    .circle-button {
      padding: 0.5rem;
      line-height: 1;
      display: flex;
      max-width: 2rem;
      color: var(--color-button-text);
      background-color: var(--color-button-bg);
      border-radius: var(--radius-md);
      margin: 0;
      box-shadow: inset 0px -1px 1px rgb(17 24 39 / 10%);

      &:not(:last-child) {
        margin-right: 0.5rem;
      }

      &:hover {
        background-color: var(--color-button-bg-hover) !important;

        svg {
          color: var(--color-button-text-hover) !important;
        }
      }

      &:active {
        background-color: var(--color-button-bg-active) !important;

        svg {
          color: var(--color-button-text-active) !important;
        }
      }

      svg {
        height: 1rem;
        width: 1rem;
      }
    }

    .image {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate(-50%, -50%);
      transition:
        transform 0.16s ease-out,
        opacity 0.16s ease-out;

      &.is-swiping {
        transition: none;
      }
      max-width: calc(100vw - 2 * var(--gap-lg));
      max-height: calc(100vh - 2 * var(--gap-lg));
      border-radius: var(--radius-lg);

      &.zoomed-in {
        object-fit: cover;
        width: auto;
        height: calc(100vh - 2 * var(--gap-lg));
        max-width: calc(100vw - 2 * var(--gap-lg));
      }
    }
    .floating {
      position: absolute;
      left: 50%;
      transform: translateX(-50%);
      bottom: var(--gap-md);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--gap-md);
      transition: opacity 0.25s ease-in-out;
      opacity: 1;
      padding: 2rem 2rem 0 2rem;

      &:not(&:hover) {
        opacity: 0.85;
        .text {
          transform: none;
          opacity: 0.85;
        }
        .controls {
          transform: translateY(0.25rem) scale(0.9);
        }
      }

      .text {
        display: flex;
        flex-direction: column;
        max-width: 40rem;
        transition:
          opacity 0.25s ease-in-out,
          transform 0.25s ease-in-out;
        text-shadow: 1px 1px 10px #000000d4;
        margin-bottom: 0.25rem;
        gap: 0.5rem;

        h2 {
          color: var(--dark-color-base);
          font-size: 1.25rem;
          text-align: center;
          margin: 0;
        }

        p {
          color: var(--dark-color-base);
          margin: 0;
        }
      }
      .controls {
        background-color: var(--color-raised-bg);
        padding: var(--gap-md);
        border-radius: var(--radius-md);
        transition:
          opacity 0.25s ease-in-out,
          transform 0.25s ease-in-out;
      }
    }
  }
}

.buttons {
  display: flex;
  gap: 0.5rem;
}
</style>
