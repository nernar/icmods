<script setup>
import ContextMenu from '@/components/ui/ContextMenu.vue'
import Instance from '@/components/ui/Instance.vue'
import ConfirmModalWrapper from '@/components/ui/modal/ConfirmModalWrapper.vue'
import { duplicate, remove } from '@/helpers/profile.js'
import { handleError } from '@/store/notifications.js'
import {
  AlignLeftIcon,
  SortAscendingIcon,
  ClipboardCopyIcon,
  CopyIcon,
  PlayIcon,
  PlusIcon,
  SearchIcon,
  StopCircleIcon,
  TextQuoteIcon,
  TrashIcon,
  XIcon,
} from '@icmods/assets'
import { Button, DropdownSelect } from '@icmods/ui'
import { computed, ref } from 'vue'
import { useVIntl, defineMessages } from '@vintl/vintl'

const { formatMessage } = useVIntl()

const messages = defineMessages({
  searchPlaceholder: {
    id: 'grid-display.search.placeholder',
    defaultMessage: 'Search',
  },
  sortDropdownName: {
    id: 'grid-display.sort.name',
    defaultMessage: 'Sort Dropdown',
  },
  sortPlaceholder: {
    id: 'grid-display.sort.placeholder',
    defaultMessage: 'Select...',
  },
  sortOptionName: {
    id: 'grid-display.sort.option.name',
    defaultMessage: 'Name',
  },
  sortOptionLastPlayed: {
    id: 'grid-display.sort.option.last-played',
    defaultMessage: 'Last played',
  },
  sortOptionDateCreated: {
    id: 'grid-display.sort.option.date-created',
    defaultMessage: 'Date created',
  },
  sortOptionDateModified: {
    id: 'grid-display.sort.option.date-modified',
    defaultMessage: 'Date modified',
  },
  ungroup: {
    id: 'grid-display.group.ungroup',
    defaultMessage: 'Ungroup',
  },
  groupByCategory: {
    id: 'grid-display.group.by-category',
    defaultMessage: 'Group by category',
  },
  deleteConfirmTitle: {
    id: 'grid-display.delete.confirm-title',
    defaultMessage: 'Are you sure you want to delete this modpack?',
  },
  deleteConfirmDescription: {
    id: 'grid-display.delete.confirm-description',
    defaultMessage:
      'If you proceed, all data for your modpack will be removed. You will not be able to recover it.',
  },
  deleteLabel: {
    id: 'grid-display.action.delete',
    defaultMessage: 'Delete',
  },
  play: {
    id: 'grid-display.action.play',
    defaultMessage: 'Play',
  },
  stop: {
    id: 'grid-display.action.stop',
    defaultMessage: 'Stop',
  },
  addContent: {
    id: 'grid-display.action.add-content',
    defaultMessage: 'Add content',
  },
  duplicate: {
    id: 'grid-display.action.duplicate',
    defaultMessage: 'Duplicate modpack',
  },
  copyPath: {
    id: 'grid-display.action.copy-path',
    defaultMessage: 'Copy path',
  },
})

const sortOptionMessages = {
  Name: messages.sortOptionName,
  'Last played': messages.sortOptionLastPlayed,
  'Date created': messages.sortOptionDateCreated,
  'Date modified': messages.sortOptionDateModified,
}

const props = defineProps({
  instances: {
    type: Array,
    default() {
      return []
    },
  },
  label: {
    type: String,
    default: '',
  },
})
const instanceOptions = ref(null)
const instanceComponents = ref(null)

const currentDeleteInstance = ref(null)
const confirmModal = ref(null)

async function deleteProfile() {
  if (currentDeleteInstance.value) {
    instanceComponents.value = instanceComponents.value.filter(
      (x) => x.instance.path !== currentDeleteInstance.value,
    )
    await remove(currentDeleteInstance.value).catch(handleError)
  }
}

async function duplicateProfile(p) {
  await duplicate(p).catch(handleError)
}

const handleRightClick = (event, profilePathId) => {
  const item = instanceComponents.value.find((x) => x.instance.path === profilePathId)
  const baseOptions = [
    { name: 'add_content' },
    { name: 'duplicate' },
    {
      name: 'delete',
      color: 'danger',
    },
  ]

  instanceOptions.value.showMenu(
    event,
    item,
    item.playing
      ? [
          {
            name: 'stop',
            color: 'danger',
          },
          ...baseOptions,
        ]
      : [
          {
            name: 'play',
            color: 'primary',
          },
          ...baseOptions,
        ],
  )
}

const handleOptionsClick = async (args) => {
  switch (args.option) {
    case 'play':
      args.item.play(null, 'InstanceGridContextMenu')
      break
    case 'stop':
      args.item.stop(null, 'InstanceGridContextMenu')
      break
    case 'add_content':
      await args.item.addContent()
      break
    case 'duplicate':
      if (args.item.instance.install_stage == 'installed')
        await duplicateProfile(args.item.instance.path)
      break
    case 'open':
      await args.item.openFolder()
      break
    case 'copy_path':
      await navigator.clipboard.writeText(args.item.instance.path)
      break
    case 'delete':
      currentDeleteInstance.value = args.item.instance.path
      confirmModal.value.show()
      break
  }
}

const search = ref('')
const group = ref('Group')
const sortBy = ref('Name')

const filteredResults = computed(() => {
  const instances = props.instances.filter((instance) => {
    return instance.name.toLowerCase().includes(search.value.toLowerCase())
  })

  if (sortBy.value === 'Name') {
    instances.sort((a, b) => {
      return a.name.localeCompare(b.name)
    })
  }

  if (sortBy.value === 'Last played') {
    instances.sort((a, b) => {
      return new Date(b.last_played ?? 0).getTime() - new Date(a.last_played ?? 0).getTime()
    })
  }

  if (sortBy.value === 'Date created') {
    instances.sort((a, b) => {
      return new Date(b.date_created).getTime() - new Date(a.date_created).getTime()
    })
  }

  if (sortBy.value === 'Date modified') {
    instances.sort((a, b) => {
      return new Date(b.date_modified).getTime() - new Date(a.date_modified).getTime()
    })
  }

  const instanceMap = new Map()

  if (group.value === 'Group') {
    instances.forEach((instance) => {
      if (instance.groups.length === 0) {
        instance.groups.push('None')
      }

      for (const category of instance.groups) {
        if (!instanceMap.has(category)) {
          instanceMap.set(category, [])
        }

        instanceMap.get(category).push(instance)
      }
    })
  } else {
    return instanceMap.set('None', instances)
  }

  // For 'name', we intuitively expect the sorting to apply to the name of the group first, not just the name of the instance
  // ie: Category A should come before B, even if the first instance in B comes before the first instance in A
  if (sortBy.value === 'Name') {
    const sortedEntries = [...instanceMap.entries()].sort((a, b) => {
      // None should always be first
      if (a[0] === 'None' && b[0] !== 'None') {
        return -1
      }
      if (a[0] !== 'None' && b[0] === 'None') {
        return 1
      }
      return a[0].localeCompare(b[0])
    })
    instanceMap.clear()
    sortedEntries.forEach((entry) => {
      instanceMap.set(entry[0], entry[1])
    })
  }

  return instanceMap
})
</script>
<template>
  <div class="flex gap-2">
    <div class="iconified-input flex-1">
      <SearchIcon />
      <input v-model="search" type="text" :placeholder="formatMessage(messages.searchPlaceholder)" />
      <Button class="r-btn" @click="() => (search = '')">
        <XIcon />
      </Button>
    </div>
    <DropdownSelect
      v-slot="{ selected }"
      v-model="sortBy"
      :name="formatMessage(messages.sortDropdownName)"
      :options="['Name', 'Last played', 'Date created', 'Date modified']"
      :display-name="(option) => formatMessage(sortOptionMessages[option] ?? messages.sortOptionName)"
      :placeholder="formatMessage(messages.sortPlaceholder)"
    >
      <SortAscendingIcon class="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
      <span class="font-semibold text-secondary">
        {{ sortOptionMessages[selected] ? formatMessage(sortOptionMessages[selected]) : selected }}
      </span>
    </DropdownSelect>
    <Button
      v-tooltip="
        group === 'Group'
          ? formatMessage(messages.ungroup)
          : formatMessage(messages.groupByCategory)
      "
      icon-only
      toolbar
      @click="group = group === 'Group' ? 'None' : 'Group'"
    >
      <TextQuoteIcon v-if="group === 'Group'" class="w-5 h-5" />
      <AlignLeftIcon v-else class="w-5 h-5" />
    </Button>
  </div>
  <div
    v-for="instanceSection in Array.from(filteredResults, ([key, value]) => ({
      key,
      value,
    }))"
    :key="instanceSection.key"
    class="row"
  >
    <div v-if="instanceSection.key !== 'None'" class="divider">
      <p>{{ instanceSection.key }}</p>
      <hr aria-hidden="true" />
    </div>
    <section class="instances">
      <Instance
        v-for="instance in instanceSection.value"
        ref="instanceComponents"
        :key="instance.path + instance.install_stage"
        :instance="instance"
        @contextmenu.prevent.stop="(event) => handleRightClick(event, instance.path)"
      />
    </section>
  </div>
  <ConfirmModalWrapper
    ref="confirmModal"
    :title="formatMessage(messages.deleteConfirmTitle)"
    :description="formatMessage(messages.deleteConfirmDescription)"
    :has-to-type="false"
    :proceed-label="formatMessage(messages.deleteLabel)"
    @proceed="deleteProfile"
  />
  <ContextMenu ref="instanceOptions" @option-clicked="handleOptionsClick">
    <template #play> <PlayIcon /> {{ formatMessage(messages.play) }} </template>
    <template #stop> <StopCircleIcon /> {{ formatMessage(messages.stop) }} </template>
    <template #add_content> <PlusIcon /> {{ formatMessage(messages.addContent) }} </template>
    <template #duplicate> <CopyIcon /> {{ formatMessage(messages.duplicate) }}</template>
    <template #copy_path> <ClipboardCopyIcon /> {{ formatMessage(messages.copyPath) }} </template>
    <template #delete> <TrashIcon /> {{ formatMessage(messages.deleteLabel) }} </template>
  </ContextMenu>
</template>
<style lang="scss" scoped>
.row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;

  .divider {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    gap: 1rem;
    margin-bottom: 1rem;

    p {
      margin: 0;
      font-size: 1rem;
      white-space: nowrap;
      color: var(--color-contrast);
    }

    hr {
      background-color: var(--color-gray);
      height: 1px;
      width: 100%;
      border: none;
    }
  }
}

.header {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
  align-items: inherit;
  margin: 1rem 1rem 0 !important;
  padding: 1rem;
  width: calc(100% - 2rem);

  .iconified-input {
    flex-grow: 1;

    input {
      min-width: 100%;
    }
  }

  .sort-dropdown {
    width: 10rem;
  }

  .filter-dropdown {
    width: 15rem;
  }

  .group-dropdown {
    width: 10rem;
  }

  .labeled_button {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 0.5rem;
    white-space: nowrap;
  }
}

.instances {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
  width: 100%;
  gap: 0.75rem;
  margin-right: auto;
  scroll-behavior: smooth;
  overflow-y: auto;
}
</style>
