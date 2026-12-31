<template>
  <button
    v-tooltip="resolvedLabel"
    type="button"
    class="view-mode-toggle"
    :class="{ 'is-nav': size === 'nav' }"
    :aria-label="resolvedLabel"
    @click="emit('click', $event)"
  >
    <GridIcon v-if="mode === 'grid'" aria-hidden="true" />
    <ListIcon v-else aria-hidden="true" />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useVIntl } from '@vintl/vintl'
import { GridIcon, ListIcon } from '@icmods/assets'
import { commonMessages } from '../../utils/common-messages'

const props = withDefaults(
  defineProps<{
    mode?: string
    label?: string
    size?: 'default' | 'nav'
  }>(),
  {
    mode: 'list',
    label: '',
    size: 'default',
  },
)

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

const { formatMessage } = useVIntl()

const resolvedLabel = computed(() => {
  if (props.label) return props.label
  const key = `${props.mode === 'grid' ? 'grid' : 'list'}InputView` as
    | 'gridInputView'
    | 'listInputView'
  return formatMessage(commonMessages[key])
})
</script>

<style scoped lang="scss">
.view-mode-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  margin: 0;
  border: none;
  border-radius: var(--radius-md, 0.75rem);
  background-color: var(--color-button-bg);
  color: var(--color-base);
  box-shadow:
    var(--shadow-inset-sm),
    0 0 0 0 transparent;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    scale 0.1s ease;

  &.is-nav {
    width: 2.25rem;
    height: 2.25rem;
  }

  svg {
    width: 1.2rem;
    height: 1.2rem;
    margin: 0;
  }

  &:hover,
  &:focus-visible {
    background-color: var(--color-button-bg-hover);
  }

  &:active {
    scale: 0.96;
  }
}
</style>
