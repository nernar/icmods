<script setup>
import { CheckIcon } from '@icmods/assets'
import { Button, Badge } from '@icmods/ui'
import { computed, ref } from 'vue'
import { update_managed_modrinth_version } from '@/helpers/profile'
import { releaseColor } from '@/helpers/utils'
import { SwapIcon } from '@/assets/icons/index.js'
import ModalWrapper from '@/components/ui/modal/ModalWrapper.vue'
import { handleError, useNotifications } from '@/store/notifications.js'
import { useVIntl, defineMessages } from '@vintl/vintl'

const { formatMessage } = useVIntl()

const channelMessages = defineMessages({
  release: { id: 'project.versions.channel.release', defaultMessage: 'Release' },
  beta: { id: 'project.versions.channel.beta', defaultMessage: 'Beta' },
  alpha: { id: 'project.versions.channel.alpha', defaultMessage: 'Alpha' },
})

function formatReleaseChannel(channel) {
  return channelMessages[channel] ? formatMessage(channelMessages[channel]) : channel
}

const messages = defineMessages({
  header: {
    id: 'modal.modpack-version.header',
    defaultMessage: 'Change modpack version',
  },
  columnName: {
    id: 'modal.modpack-version.column.name',
    defaultMessage: 'Name',
  },
  columnSupports: {
    id: 'modal.modpack-version.column.supports',
    defaultMessage: 'Supports',
  },
  updatedTitle: {
    id: 'modal.modpack-version.updated.title',
    defaultMessage: 'Modpack updated',
  },
  updatedText: {
    id: 'modal.modpack-version.updated.text',
    defaultMessage: '{name} version has been updated.',
  },
})

const props = defineProps({
  versions: {
    type: Array,
    required: true,
  },
  instance: {
    type: Object,
    default: null,
  },
})

defineExpose({
  show: () => {
    modpackVersionModal.value.show()
  },
})

const emit = defineEmits(['finish-install'])

const filteredVersions = computed(() => {
  return props.versions
})

const modpackVersionModal = ref(null)
const installedVersion = computed(() => props.instance?.linked_data?.version_id)
const installing = computed(() => props.instance.install_stage !== 'installed')
const inProgress = ref(false)

const switchVersion = async (versionId) => {
  modpackVersionModal.value.hide()
  inProgress.value = true
  try {
    await update_managed_modrinth_version(props.instance.path, versionId)
    useNotifications().addNotification({
      title: formatMessage(messages.updatedTitle),
      text: formatMessage(messages.updatedText, { name: props.instance.name }),
      type: 'success',
    })
  } catch (err) {
    handleError(err)
  } finally {
    inProgress.value = false
    emit('finish-install')
  }
}

const onHide = () => {
  if (!inProgress.value) {
    emit('finish-install')
  }
}
</script>

<template>
  <ModalWrapper
    ref="modpackVersionModal"
    class="modpack-version-modal"
    :header="formatMessage(messages.header)"
    :on-hide="onHide"
  >
    <div class="modal-body">
      <div v-if="instance.linked_data" class="mod-card">
        <div class="table">
          <div class="table-row with-columns table-head">
            <div class="table-cell table-text download-cell" />
            <div class="name-cell table-cell table-text">
              {{ formatMessage(messages.columnName) }}
            </div>
            <div class="table-cell table-text">{{ formatMessage(messages.columnSupports) }}</div>
          </div>
          <div class="scrollable">
            <div
              v-for="version in filteredVersions"
              :key="version.id"
              class="table-row with-columns selectable"
              @click="$router.push(`/project/${$route.params.id}/version/${version.id}`)"
            >
              <div class="table-cell table-text">
                <Button
                  :color="version.id === installedVersion ? '' : 'primary'"
                  icon-only
                  :disabled="inProgress || installing || version.id === installedVersion"
                  @click.stop="() => switchVersion(version.id)"
                >
                  <SwapIcon v-if="version.id !== installedVersion" />
                  <CheckIcon v-else />
                </Button>
              </div>
              <div class="name-cell table-cell table-text">
                <div class="version-link">
                  {{ version.name.charAt(0).toUpperCase() + version.name.slice(1) }}
                  <div class="version-badge">
                    <div class="channel-indicator">
                      <Badge
                        :color="releaseColor(version.version_type)"
                        :type="formatReleaseChannel(version.version_type)"
                      />
                    </div>
                    <div>
                      {{ version.version_number }}
                    </div>
                  </div>
                </div>
              </div>
              <div class="table-cell table-text stacked-text">
                <span>
                  {{
                    version.loaders
                      .map((str) => str.charAt(0).toUpperCase() + str.slice(1))
                      .join(', ')
                  }}
                </span>
                <span>
                  {{ version.game_versions.join(', ') }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </ModalWrapper>
</template>

<style scoped lang="scss">
.filter-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.with-columns {
  grid-template-columns: min-content 1fr 1fr;
}

.scrollable {
  overflow-y: auto;
  max-height: 25rem;
}

.card-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: var(--color-raised-bg);
}

.mod-card {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  overflow: hidden;
  margin-top: 0.5rem;
}

.version-link {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;

  .version-badge {
    display: flex;
    flex-wrap: wrap;

    .channel-indicator {
      margin-right: 0.5rem;
    }
  }
}

.stacked-text {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  align-items: flex-start;
}

.download-cell {
  width: 4rem;
  padding: 1rem;
}

.modal-body {
  display: flex;
  flex-direction: column;
  gap: var(--gap-md);
}

.table {
  border: 1px solid var(--color-bg);
}
</style>
