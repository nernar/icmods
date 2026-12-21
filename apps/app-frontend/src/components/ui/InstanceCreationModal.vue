<template>
  <ModalWrapper ref="modal" :header="formatMessage(messages.header)">
    <div class="modal-body">
      <div class="image-upload">
        <Avatar :src="display_icon" size="md" :rounded="true" />
        <div class="image-input">
          <Button @click="upload_icon()">
            <UploadIcon />
            {{ formatMessage(messages.selectIcon) }}
          </Button>
          <Button :disabled="!display_icon" @click="reset_icon">
            <XIcon />
            {{ formatMessage(messages.removeIcon) }}
          </Button>
        </div>
      </div>
      <input
        v-model="profile_name"
        autocomplete="off"
        :placeholder="formatMessage(messages.namePlaceholder)"
        class="text-input"
        type="text"
        maxlength="100"
        @keydown.enter="check_valid && !creating && create_instance()"
      />
      <div class="input-group push-right">
        <Button @click="hide()">
          <XIcon />
          {{ formatMessage(messages.cancel) }}
        </Button>
        <Button color="primary" :disabled="!check_valid || creating" @click="create_instance()">
          <PlusIcon v-if="!creating" />
          {{ creating ? formatMessage(messages.creating) : formatMessage(messages.create) }}
        </Button>
      </div>
    </div>
  </ModalWrapper>
</template>

<script setup>
import ModalWrapper from '@/components/ui/modal/ModalWrapper.vue'
import { PlusIcon, UploadIcon, XIcon } from '@icmods/assets'
import { Avatar, Button } from '@icmods/ui'
import { computed, ref } from 'vue'
import { useVIntl, defineMessages } from '@vintl/vintl'
import { create } from '@/helpers/profile'
import { selectFile } from '@/helpers/intents'
import { pathToUrl } from '@/helpers/utils'
import { handleError } from '@/store/notifications.js'
import { trackEvent } from '@/helpers/analytics'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  header: {
    id: 'modal.instance-creation.header',
    defaultMessage: 'Create modpack',
  },
  selectIcon: {
    id: 'modal.instance-creation.select-icon',
    defaultMessage: 'Select icon',
  },
  removeIcon: {
    id: 'modal.instance-creation.remove-icon',
    defaultMessage: 'Remove icon',
  },
  namePlaceholder: {
    id: 'modal.instance-creation.name-placeholder',
    defaultMessage: 'Name',
  },
  cancel: {
    id: 'modal.instance-creation.cancel',
    defaultMessage: 'Cancel',
  },
  creating: {
    id: 'modal.instance-creation.creating',
    defaultMessage: 'Creating...',
  },
  create: {
    id: 'modal.instance-creation.create',
    defaultMessage: 'Create',
  },
})

const profile_name = ref('')
const icon = ref(null)
const display_icon = ref(null)
const creating = ref(false)
const showSnapshots = ref(false)
const isShowing = ref(false)

defineExpose({
  show: async () => {
    profile_name.value = ''
    creating.value = false
    showSnapshots.value = false
    icon.value = null
    display_icon.value = null
    isShowing.value = true
    modal.value.show()

    trackEvent('InstanceCreateStart', { source: 'CreationModal' })
  },
})

const hide = () => {
  isShowing.value = false
  modal.value.hide()
}

const modal = ref(null)

const check_valid = computed(() => {
  return profile_name.value.trim()
})

const create_instance = async () => {
  creating.value = true
  hide()
  creating.value = false

  await create(
    profile_name.value,
    icon.value,
  ).catch(handleError)

  trackEvent('InstanceCreate', {
    profile_name: profile_name.value,
    has_icon: !!icon.value,
    source: 'CreationModal',
  })
}

const upload_icon = async () => {
  const res = await selectFile(false, ['png', 'jpeg', 'svg', 'webp', 'gif', 'jpg'])

  if (!res) return
  icon.value = res.path ?? res

  if (!icon.value) return
  display_icon.value = pathToUrl(icon.value)
}

const reset_icon = () => {
  icon.value = null
  display_icon.value = null
}
</script>

<style lang="scss" scoped>
.modal-body {
  display: flex;
  flex-direction: column;
  gap: var(--gap-md);
  margin-top: var(--gap-sm);
  width: min(20rem, 100%);
}

.text-input {
  width: 100%;
}

.image-upload {
  display: flex;
  gap: 1rem;
}

.image-input {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  justify-content: center;
}
</style>
