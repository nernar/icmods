<script setup>
import { XIcon, HammerIcon, UpdatedIcon } from '@icmods/assets'
import { ChatIcon } from '@/assets/icons'
import { computed, ref } from 'vue'
import { useVIntl, defineMessages } from '@vintl/vintl'
import { handleError } from '@/store/notifications.js'
import { handleSevereError } from '@/store/error.js'
import { cancel_directory_change } from '@/helpers/settings.js'
import { install } from '@/helpers/profile.js'
import ModalWrapper from '@/components/ui/modal/ModalWrapper.vue'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  titleUnknown: {
    id: 'modal.error.title.unknown',
    defaultMessage: 'An error occurred',
  },
  titleMinecraftAuth: {
    id: 'modal.error.title.minecraft-auth',
    defaultMessage: 'Unable to sign in to Minecraft',
  },
  titleDirectoryMove: {
    id: 'modal.error.title.directory-move',
    defaultMessage: 'Could not change app directory',
  },
  titleNoLoader: {
    id: 'modal.error.title.no-loader',
    defaultMessage: 'No loader selected',
  },
  titleStateInit: {
    id: 'modal.error.title.state-init',
    defaultMessage: 'Error initializing Inner Core Mod Browser',
  },
  networkIssuesTitle: {
    id: 'modal.error.network-issues.title',
    defaultMessage: 'Network issues',
  },
  minecraftAuthNetworkPrefix: {
    id: 'modal.error.minecraft-auth.network.prefix',
    defaultMessage:
      "It looks like there were issues with the Inner Core Mod Browser connecting to Microsoft's servers. This is often the result of a poor connection, so we recommend trying again to see if it works. If issues continue to persist, follow the steps in",
  },
  supportArticle: {
    id: 'modal.error.support-article',
    defaultMessage: 'our support article',
  },
  minecraftAuthNetworkSuffix: {
    id: 'modal.error.minecraft-auth.network.suffix',
    defaultMessage: 'to troubleshoot.',
  },
  minecraftAuthHostsPrefix: {
    id: 'modal.error.minecraft-auth.hosts.prefix',
    defaultMessage:
      'The Inner Core Mod Browser tried to connect to Microsoft / Xbox / Minecraft services, but the remote server rejected the connection. This may indicate that these services are blocked by the hosts file. Please visit',
  },
  minecraftAuthHostsSuffix: {
    id: 'modal.error.minecraft-auth.hosts.suffix',
    defaultMessage: 'for steps on how to fix the issue.',
  },
  directoryReadOnlyTitle: {
    id: 'modal.error.directory.read-only.title',
    defaultMessage: 'Change directory permissions',
  },
  directoryReadOnlyBody: {
    id: 'modal.error.directory.read-only.body',
    defaultMessage:
      'It looks like the Inner Core Mod Browser is unable to write to the directory you selected. Please adjust the permissions of the directory and try again or cancel the directory change.',
  },
  directorySpaceTitle: {
    id: 'modal.error.directory.space.title',
    defaultMessage: 'Not enough space',
  },
  directorySpaceBody: {
    id: 'modal.error.directory.space.body',
    defaultMessage:
      'It looks like there is not enough space on the disk containing the directory you selected. Please free up some space and try again or cancel the directory change.',
  },
  directoryGenericBody: {
    id: 'modal.error.directory.generic.body',
    defaultMessage:
      'The Inner Core Mod Browser is unable to migrate to the new directory you selected. Please contact support for help or cancel the directory change.',
  },
  retryDirectoryChange: {
    id: 'modal.error.directory.retry',
    defaultMessage: 'Retry directory change',
  },
  cancelDirectoryChange: {
    id: 'modal.error.directory.cancel',
    defaultMessage: 'Cancel directory change',
  },
  stateInitBody: {
    id: 'modal.error.state-init.body',
    defaultMessage:
      'Inner Core Mod Browser failed to load correctly. This may be because of a corrupted file, or because the app is missing crucial files.',
  },
  stateInitHint: {
    id: 'modal.error.state-init.hint',
    defaultMessage: 'You may be able to fix it through one of the following ways:',
  },
  stateInitStep1: {
    id: 'modal.error.state-init.step1',
    defaultMessage: 'Ensuring you are connected to the internet, then try restarting the app.',
  },
  stateInitStep2: {
    id: 'modal.error.state-init.step2',
    defaultMessage: 'Redownloading the app.',
  },
  noLoaderBody1: {
    id: 'modal.error.no-loader.body1',
    defaultMessage: 'The Inner Core Mod Browser failed to find the loader version for this modpack.',
  },
  noLoaderBody2: {
    id: 'modal.error.no-loader.body2',
    defaultMessage: 'To resolve this, you need to repair the modpack. Click the button below to do so.',
  },
  repairModpack: {
    id: 'modal.error.no-loader.repair',
    defaultMessage: 'Repair modpack',
  },
  supportFooterPrefix: {
    id: 'modal.error.support-footer.prefix',
    defaultMessage: 'If nothing is working and you need help, visit',
  },
  supportPage: {
    id: 'modal.error.support-footer.link',
    defaultMessage: 'our support page',
  },
  supportFooterSuffix: {
    id: 'modal.error.support-footer.suffix',
    defaultMessage:
      'and start a chat using the widget in the bottom right and we will be more than happy to assist! Make sure to provide the following debug information to the agent:',
  },
  debugInformation: {
    id: 'modal.error.debug-info',
    defaultMessage: 'Debug information',
  },
  getSupport: {
    id: 'modal.error.get-support',
    defaultMessage: 'Get support',
  },
  close: {
    id: 'modal.error.close',
    defaultMessage: 'Close',
  },
})

const errorModal = ref()
const error = ref()
const closable = ref(true)

const errorType = ref('unknown')
const supportLink = ref('https://vk.me/core_engine')
const metadata = ref({})

const title = computed(() => {
  switch (errorType.value) {
    case 'minecraft_auth':
      return formatMessage(messages.titleMinecraftAuth)
    case 'directory_move':
      return formatMessage(messages.titleDirectoryMove)
    case 'no_loader_version':
      return formatMessage(messages.titleNoLoader)
    case 'state_init':
      return formatMessage(messages.titleStateInit)
    default:
      return formatMessage(messages.titleUnknown)
  }
})

defineExpose({
  async show(errorVal, context, canClose = true, source = null) {
    closable.value = canClose
    metadata.value = {}

    if (errorVal.message && errorVal.message.includes('Minecraft authentication error:')) {
      errorType.value = 'minecraft_auth'
      supportLink.value =
        'https://support.modrinth.com/en/articles/9038231-minecraft-sign-in-issues'

      if (
        errorVal.message.includes('existing connection was forcibly closed') ||
        errorVal.message.includes('error sending request for url')
      ) {
        metadata.value.network = true
      }
      if (errorVal.message.includes('because the target machine actively refused it')) {
        metadata.value.hostsFile = true
      }
    } else if (errorVal.message && errorVal.message.includes('Move directory error:')) {
      errorType.value = 'directory_move'
      supportLink.value = 'https://vk.me/core_engine'

      if (errorVal.message.includes('directory is not writeable')) {
        metadata.value.readOnly = true
      }

      if (errorVal.message.includes('Not enough space')) {
        metadata.value.notEnoughSpace = true
      }
    } else if (errorVal.message && errorVal.message.includes('No loader version selected for')) {
      errorType.value = 'no_loader_version'
      supportLink.value = 'https://vk.me/core_engine'
      metadata.value.profilePath = context.profilePath
    } else if (source === 'state_init') {
      errorType.value = 'state_init'
      supportLink.value = 'https://vk.me/core_engine'
    } else {
      errorType.value = 'unknown'
      supportLink.value = 'https://vk.me/core_engine'
    }

    error.value = errorVal
    errorModal.value.show()
  },
})

async function cancelDirectoryChange() {
  try {
    await cancel_directory_change()
    window.location.reload()
  } catch (err) {
    handleError(err)
  }
}

function retryDirectoryChange() {
  window.location.reload()
}

const loadingRepair = ref(false)
async function repairInstance() {
  loadingRepair.value = true
  try {
    await install(metadata.value.profilePath, false)
    errorModal.value.hide()
  } catch (err) {
    handleSevereError(err)
  }
  loadingRepair.value = false
}
</script>

<template>
  <ModalWrapper ref="errorModal" :header="title" :closable="closable">
    <div class="modal-body">
      <div class="markdown-body">
        <template v-if="errorType === 'minecraft_auth'">
          <template v-if="metadata.network">
            <h3>{{ formatMessage(messages.networkIssuesTitle) }}</h3>
            <p>
              {{ formatMessage(messages.minecraftAuthNetworkPrefix) }}
              <a
                href="https://support.modrinth.com/en/articles/9038231-minecraft-sign-in-issues#h_e71a5f805f"
              >
                {{ formatMessage(messages.supportArticle) }}
              </a>
              {{ formatMessage(messages.minecraftAuthNetworkSuffix) }}
            </p>
          </template>
          <template v-else>
            <h3>{{ formatMessage(messages.networkIssuesTitle) }}</h3>
            <p>
              {{ formatMessage(messages.minecraftAuthHostsPrefix) }}
              <a
                href="https://support.modrinth.com/en/articles/9038231-minecraft-sign-in-issues#h_d694a29256"
              >
                {{ formatMessage(messages.supportArticle) }}
              </a>
              {{ formatMessage(messages.minecraftAuthHostsSuffix) }}
            </p>
          </template>
        </template>
        <template v-if="errorType === 'directory_move'">
          <template v-if="metadata.readOnly">
            <h3>{{ formatMessage(messages.directoryReadOnlyTitle) }}</h3>
            <p>{{ formatMessage(messages.directoryReadOnlyBody) }}</p>
          </template>
          <template v-else-if="metadata.notEnoughSpace">
            <h3>{{ formatMessage(messages.directorySpaceTitle) }}</h3>
            <p>{{ formatMessage(messages.directorySpaceBody) }}</p>
          </template>
          <template v-else>
            <p>{{ formatMessage(messages.directoryGenericBody) }}</p>
          </template>

          <div class="cta-button">
            <button class="btn" @click="retryDirectoryChange">
              <UpdatedIcon /> {{ formatMessage(messages.retryDirectoryChange) }}
            </button>
            <button class="btn btn-danger" @click="cancelDirectoryChange">
              <XIcon /> {{ formatMessage(messages.cancelDirectoryChange) }}
            </button>
          </div>
        </template>
        <template v-else-if="errorType === 'state_init'">
          <p>{{ formatMessage(messages.stateInitBody) }}</p>
          <p>{{ formatMessage(messages.stateInitHint) }}</p>
          <ul>
            <li>{{ formatMessage(messages.stateInitStep1) }}</li>
            <li>{{ formatMessage(messages.stateInitStep2) }}</li>
          </ul>
        </template>
        <template v-else-if="errorType === 'no_loader_version'">
          <p>{{ formatMessage(messages.noLoaderBody1) }}</p>
          <p>{{ formatMessage(messages.noLoaderBody2) }}</p>
          <div class="cta-button">
            <button class="btn btn-primary" :disabled="loadingRepair" @click="repairInstance">
              <HammerIcon /> {{ formatMessage(messages.repairModpack) }}
            </button>
          </div>
        </template>
        <template v-else>
          {{ error.message ?? error }}
        </template>
        <template
          v-if="
            errorType === 'directory_move' ||
            errorType === 'minecraft_auth' ||
            errorType === 'state_init' ||
            errorType === 'no_loader_version'
          "
        >
          <hr />
          <p>
            {{ formatMessage(messages.supportFooterPrefix) }}
            <a :href="supportLink">{{ formatMessage(messages.supportPage) }}</a>
            {{ formatMessage(messages.supportFooterSuffix) }}
          </p>
          <details>
            <summary>{{ formatMessage(messages.debugInformation) }}</summary>
            {{ error.message ?? error }}
          </details>
        </template>
      </div>
      <div class="input-group push-right">
        <a :href="supportLink" class="btn" @click="errorModal.hide()">
          <ChatIcon /> {{ formatMessage(messages.getSupport) }}
        </a>
        <button v-if="closable" class="btn" @click="errorModal.hide()">
          <XIcon /> {{ formatMessage(messages.close) }}
        </button>
      </div>
    </div>
  </ModalWrapper>
</template>

<style>
.light-mode {
  --color-orange-bg: rgba(255, 163, 71, 0.2);
}

.dark-mode,
.oled-mode {
  --color-orange-bg: rgba(224, 131, 37, 0.2);
}
</style>

<style scoped lang="scss">
.cta-button {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem;
  gap: 0.5rem;
}

.warning-banner {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: var(--gap-lg);
  background-color: var(--color-orange-bg);
  border: 2px solid var(--color-orange);
  border-radius: var(--radius-md);
  margin-bottom: 1rem;
}

.warning-banner__title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 700;

  svg {
    color: var(--color-orange);
    height: 1.5rem;
    width: 1.5rem;
  }
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: var(--gap-md);
}

.markdown-body {
  overflow: auto;
}
</style>
