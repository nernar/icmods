<script setup>
import { DownloadIcon, XIcon } from '@icmods/assets'
import { Button } from '@icmods/ui'
import { create_profile_and_install as pack_install } from '@/helpers/pack'
import { ref } from 'vue'
import { useVIntl, defineMessages } from '@vintl/vintl'
import { trackEvent } from '@/helpers/analytics'
import { handleError } from '@/store/state.js'
import ModalWrapper from '@/components/ui/modal/ModalWrapper.vue'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  header: {
    id: 'modal.install-confirm.header',
    defaultMessage: 'Are you sure?',
  },
  body: {
    id: 'modal.install-confirm.body',
    defaultMessage: 'You already have this modpack installed. Are you sure you want to install it again?',
  },
  cancel: {
    id: 'modal.install-confirm.cancel',
    defaultMessage: 'Cancel',
  },
  installing: {
    id: 'modal.install-confirm.installing',
    defaultMessage: 'Installing',
  },
  install: {
    id: 'modal.install-confirm.install',
    defaultMessage: 'Install',
  },
})

const versionId = ref()
const project = ref()
const confirmModal = ref(null)
const installing = ref(false)

const onInstall = ref(() => {})

defineExpose({
  show: (projectVal, versionIdVal, callback) => {
    project.value = projectVal
    versionId.value = versionIdVal
    installing.value = false
    confirmModal.value.show()

    onInstall.value = callback

    trackEvent('PackInstallStart')
  },
})

async function install() {
  installing.value = true
  confirmModal.value.hide()

  await pack_install(
    project.value.id,
    versionId.value,
    project.value.title,
    project.value.icon_url,
  ).catch(handleError)
  trackEvent('PackInstall', {
    id: project.value.id,
    version_id: versionId.value,
    title: project.value.title,
    source: 'ConfirmModal',
  })

  onInstall.value(versionId.value)
  installing.value = false
}
</script>

<template>
  <ModalWrapper ref="confirmModal" :header="formatMessage(messages.header)" :on-hide="onInstall">
    <div class="modal-body">
      <p>{{ formatMessage(messages.body) }}</p>
      <div class="input-group push-right">
        <Button @click="() => $refs.confirmModal.hide()">
          <XIcon />{{ formatMessage(messages.cancel) }}
        </Button>
        <Button color="primary" :disabled="installing" @click="install()">
          <DownloadIcon />
          {{ installing ? formatMessage(messages.installing) : formatMessage(messages.install) }}
        </Button>
      </div>
    </div>
  </ModalWrapper>
</template>

<style lang="scss" scoped>
.modal-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
</style>
