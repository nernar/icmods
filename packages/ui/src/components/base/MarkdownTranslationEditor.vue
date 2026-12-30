<template>
  <div class="markdown-body markdown-translation-editor">
    <div
      v-for="block in blocks"
      :key="block.sourceIndex"
      class="mte-block"
      :class="[
        `is-${block.status}`,
        {
          'is-editable': block.translatable && !disabled,
          'is-editing': editingIndex === block.sourceIndex,
        },
      ]"
      :title="getBlockTooltip(block)"
    >
      <template v-if="!block.translatable">
        <div
          class="mte-preview"
          v-html="renderHighlightedString(block.sourceText)"
        />
      </template>

      <template v-else-if="editingIndex === block.sourceIndex">
        <div
          v-if="block.status === 'outdated' && block.previousSourceText && block.previousSourceText.trim() !== block.sourceText.trim()"
          class="mte-source mte-source--prev"
        >
          {{ block.previousSourceText }}
        </div>
        <div class="mte-source">{{ block.sourceText }}</div>
        <textarea
          ref="activeTextarea"
          :value="draftValue"
          :placeholder="placeholder"
          :disabled="disabled"
          rows="1"
          class="mte-input"
          @input="onBlockInput(block.sourceIndex, $event)"
          @keydown.tab.prevent="focusAdjacentBlock(block.sourceIndex, $event.shiftKey ? -1 : 1)"
          @keydown.esc.prevent="stopEdit"
          @blur="stopEdit"
        />
      </template>

      <div
        v-else
        class="mte-preview"
        :class="{ 'is-missing-preview': block.status === 'missing' }"
        :tabindex="disabled ? -1 : 0"
        :role="disabled ? undefined : 'button'"
        @click="startEdit(block.sourceIndex)"
        @keydown.enter.prevent="startEdit(block.sourceIndex)"
        @keydown.space.prevent="startEdit(block.sourceIndex)"
      >
        <div v-html="renderHighlightedString(block.targetText.trim() ? block.targetText : block.sourceText)" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'
import {
  type AlignedTranslationBlock,
  joinMarkdownBlocks,
  renderHighlightedString,
  splitMarkdownBlocks,
} from '@icmods/utils'

const props = withDefaults(
  defineProps<{
    modelValue: string
    source: string
    blocks: AlignedTranslationBlock[]
    disabled?: boolean
    placeholder?: string
    sourceChangedLabel?: string
    missingLabel?: string
  }>(),
  {
    disabled: false,
    placeholder: '',
    sourceChangedLabel: '',
    missingLabel: '',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const editingIndex = ref<number | null>(null)
const draftValue = ref('')
const activeTextarea = ref<HTMLTextAreaElement | HTMLTextAreaElement[] | null>(null)

function getTextareaEl(): HTMLTextAreaElement | null {
  if (!activeTextarea.value) return null
  return Array.isArray(activeTextarea.value) ? activeTextarea.value[0] ?? null : activeTextarea.value
}

function resizeTextarea(el: HTMLTextAreaElement | null) {
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

function getBlockTooltip(block: AlignedTranslationBlock): string | undefined {
  if (block.status === 'outdated' && props.sourceChangedLabel) return props.sourceChangedLabel
  if (block.status === 'missing' && props.missingLabel) return props.missingLabel
  return undefined
}

async function startEdit(index: number) {
  if (props.disabled) return
  const block = props.blocks.find((b) => b.sourceIndex === index)
  draftValue.value = block
    ? block.targetText.trim()
      ? block.targetText
      : block.sourceText
    : ''
  editingIndex.value = index
  await nextTick()
  const el = getTextareaEl()
  if (el) {
    resizeTextarea(el)
    el.focus()
    const len = el.value.length
    el.setSelectionRange(len, len)
  }
}

function stopEdit() {
  editingIndex.value = null
  draftValue.value = ''
}

function focusAdjacentBlock(currentSourceIndex: number, delta: number) {
  const translatable = props.blocks.filter((b) => b.translatable)
  const pos = translatable.findIndex((b) => b.sourceIndex === currentSourceIndex)
  if (pos === -1) {
    stopEdit()
    return
  }
  const target = translatable[pos + delta]
  if (target) {
    void startEdit(target.sourceIndex)
  } else {
    stopEdit()
  }
}

function ensureAlignedBlocksForEdit() {
  const sourceBlocks = splitMarkdownBlocks(props.source || '')
  const targetBlocks = splitMarkdownBlocks(props.modelValue || '')
  return sourceBlocks.map((sb, idx) => ({
    leading: sb.leading,
    text: targetBlocks[idx]?.text ?? (sb.translatable ? '' : sb.text),
    trailing: sb.trailing,
  }))
}

function onBlockInput(idx: number, event: Event) {
  const el = event.target as HTMLTextAreaElement | null
  if (!el) return
  draftValue.value = el.value
  resizeTextarea(el)
  const aligned = ensureAlignedBlocksForEdit()
  if (!aligned[idx]) return
  aligned[idx].text = el.value
  emit('update:modelValue', joinMarkdownBlocks(aligned))
}
</script>

<style scoped lang="scss">
.markdown-translation-editor {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.mte-block {
  --_diff-color: var(--color-divider);
  border-left: 3px solid var(--_diff-color);
  padding: 0.2rem 0.5rem 0.2rem 0.85rem;
  border-radius: 0 0.25rem 0.25rem 0;
  transition: background-color 0.12s ease, border-color 0.12s ease;

  &.is-outdated {
    --_diff-color: var(--color-orange);
  }

  &.is-missing {
    --_diff-color: var(--color-red);
  }

  &.is-editable:not(.is-editing):hover {
    background-color: color-mix(in srgb, var(--color-button-bg) 50%, transparent);
    cursor: text;
  }

  &.is-editing {
    background-color: var(--color-button-bg);
    padding-block: 0.45rem;
  }
}

.mte-preview {
  :deep(> div > :first-child) {
    margin-top: 0;
  }

  :deep(> div > :last-child) {
    margin-bottom: 0;
  }

  :deep(> :first-child) {
    margin-top: 0;
  }

  :deep(> :last-child) {
    margin-bottom: 0;
  }

  &.is-missing-preview {
    opacity: 0.65;
  }

  &:focus-visible {
    outline: 2px solid var(--color-brand);
    outline-offset: 2px;
    border-radius: 0.2rem;
  }
}

.mte-source {
  font-size: 0.8em;
  line-height: 1.4;
  color: var(--color-secondary);
  white-space: pre-wrap;
  word-break: break-word;
  margin-bottom: 0.3rem;

  &.mte-source--prev {
    text-decoration: line-through;
    opacity: 0.75;
    margin-bottom: 0.15rem;
  }
}

.mte-input {
  display: block;
  width: 100%;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  min-height: 1.5em;
  border: none;
  outline: none;
  box-shadow: none;
  background: transparent;
  color: var(--color-contrast);
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 400;
  line-height: 1.5;
  resize: none;
  overflow: hidden;

  &:focus,
  &:focus-visible {
    border: none;
    outline: none;
    box-shadow: none;
  }

  &::placeholder {
    color: var(--color-secondary);
    opacity: 0.7;
  }
}
</style>
