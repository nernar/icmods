<template>
  <NewModal ref="modal" :noblur="noblur" :danger="danger" :on-hide="onHide">
    <template #title>
      <slot name="title">
        <span class="font-extrabold text-contrast text-lg">{{ title }}</span>
      </slot>
    </template>
    <div>
      <div class="markdown-body max-w-[35rem]" v-html="renderString(description)" />
      <label v-if="hasToType" for="confirmation" class="confirmation-label">
        <span>
          <strong>{{ formatMessage(messages.verifyPrefix) }}</strong>
          <em class="confirmation-text">{{ confirmationText }}</em>
          <strong>{{ formatMessage(messages.verifyBelow) }}</strong>
        </span>
      </label>
      <div class="confirmation-input">
        <input
          v-if="hasToType"
          id="confirmation"
          v-model="confirmation_typed"
          type="text"
          :placeholder="formatMessage(messages.typeHere)"
          @input="type"
        />
      </div>
      <div class="flex gap-2 mt-6">
        <ButtonStyled :color="danger ? 'red' : 'brand'">
          <button :disabled="action_disabled" @click="proceed">
            <component :is="proceedIcon" />
            {{ proceedLabel }}
          </button>
        </ButtonStyled>
        <ButtonStyled>
          <button @click="modal.hide()">
            <XIcon />
            {{ formatMessage(messages.cancel) }}
          </button>
        </ButtonStyled>
      </div>
    </div>
  </NewModal>
</template>

<script setup>
import { renderString } from '@icmods/utils'
import { ref } from 'vue'
import { TrashIcon, XIcon } from '@icmods/assets'
import NewModal from './NewModal.vue'
import ButtonStyled from '../base/ButtonStyled.vue'
import { defineMessages, useVIntl } from '@vintl/vintl'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  verifyPrefix: {
    id: 'omorphia.component.confirm_modal.verify_prefix',
    defaultMessage: 'To verify, type',
  },
  verifyBelow: {
    id: 'omorphia.component.confirm_modal.verify_below',
    defaultMessage: 'below:',
  },
  typeHere: {
    id: 'omorphia.component.confirm_modal.type_here',
    defaultMessage: 'Type here...',
  },
  cancel: {
    id: 'button.cancel',
    defaultMessage: 'Cancel',
  },
})

const props = defineProps({
  confirmationText: {
    type: String,
    default: '',
  },
  hasToType: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: 'No title defined',
    required: true,
  },
  description: {
    type: String,
    default: 'No description defined',
    required: true,
  },
  proceedIcon: {
    type: Object,
    default: TrashIcon,
  },
  proceedLabel: {
    type: String,
    default: 'Proceed',
  },
  noblur: {
    type: Boolean,
    default: false,
  },
  danger: {
    type: Boolean,
    default: true,
  },
  onHide: {
    type: Function,
    default() {
      return () => {}
    },
  },
})

const emit = defineEmits(['proceed'])
const modal = ref(null)

const action_disabled = ref(props.hasToType)
const confirmation_typed = ref('')

function proceed() {
  modal.value.hide()
  emit('proceed')
}

function type() {
  if (props.hasToType) {
    action_disabled.value =
      confirmation_typed.value.toLowerCase() !== props.confirmationText.toLowerCase()
  }
}

function show() {
  modal.value.show()
}

defineExpose({ show })
</script>
