<template>
  <transition name="fade">
    <div
      v-show="shown"
      ref="contextMenu"
      class="context-menu"
      :style="{
        left: left,
        top: top,
      }"
    >
      <template v-for="(option, index) in options" :key="index">
        <div v-if="option.type === 'divider'" class="h-px mx-3 my-2 bg-button-bg"></div>
        <Button
          v-else-if="!(isLinkedData(item) && option.name === `add_content`)"
          transparent
          :color="option.color && option.color !== 'base' ? option.color : 'default'"
          class="context-btn"
          @click.stop="optionClicked(option.name)"
        >
          <slot :name="option.name" />
        </Button>
      </template>
    </div>
  </transition>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Button } from '@icmods/ui'

const emit = defineEmits(['menu-closed', 'option-clicked'])

const item = ref(null)
const contextMenu = ref(null)
const options = ref([])
const left = ref('0px')
const top = ref('0px')
const shown = ref(false)

defineExpose({
  isShown: () => shown.value,
  hideMenu: () => hideContextMenu(),
  showMenu: (event, passedItem, passedOptions) => {
    item.value = passedItem
    options.value = passedOptions

    const menuWidth = contextMenu.value.clientWidth
    const menuHeight = contextMenu.value.clientHeight

    if (menuWidth + event.pageX >= window.innerWidth) {
      left.value = event.pageX - menuWidth + 2 + 'px'
    } else {
      left.value = event.pageX - 2 + 'px'
    }

    if (menuHeight + event.pageY >= window.innerHeight) {
      top.value = event.pageY - menuHeight + 2 + 'px'
    } else {
      top.value = event.pageY - 2 + 'px'
    }

    shown.value = true
  },
})

const isLinkedData = (item) => {
  if (item.instance != undefined && item.instance.linked_data) {
    return true
  } else if (item != undefined && item.linked_data) {
    return true
  }
  return false
}

const hideContextMenu = () => {
  shown.value = false
  emit('menu-closed')
}

const optionClicked = (option) => {
  emit('option-clicked', {
    item: item.value,
    option: option,
  })
  hideContextMenu()
}

const onEscKeyRelease = (event) => {
  if (event.keyCode === 27) {
    hideContextMenu()
  }
}

const handleClickOutside = (event) => {
  if (!shown.value) return
  const elements = document.elementsFromPoint(event.clientX, event.clientY)
  if (
    contextMenu.value &&
    !contextMenu.value.contains(event.target) &&
    !elements.includes(contextMenu.value)
  ) {
    hideContextMenu()
  }
}

onMounted(() => {
  window.addEventListener('pointerdown', handleClickOutside, true)
  document.body.addEventListener('keyup', onEscKeyRelease)
})

onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', handleClickOutside, true)
  document.removeEventListener('keyup', onEscKeyRelease)
})
</script>

<style lang="scss" scoped>
.context-menu {
  background-color: var(--color-raised-bg);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-floating);
  margin: 0;
  position: fixed;
  z-index: 1000000;
  overflow: hidden;
  padding: var(--gap-sm);

  .context-btn {
    white-space: nowrap;
    width: 100%;
    box-shadow: none;
    justify-content: flex-start;

    &:not(:last-child) {
      margin-bottom: var(--gap-xs);
    }
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease-in-out;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
