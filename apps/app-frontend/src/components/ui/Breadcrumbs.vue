<template>
  <div data-icmods-drag-region class="flex items-center gap-1 pl-3">
    <Button v-if="false" class="breadcrumbs__back transparent" icon-only @click="$router.back()">
      <ChevronLeftIcon />
    </Button>
    <Button
      v-if="false"
      class="breadcrumbs__forward transparent"
      icon-only
      @click="$router.forward()"
    >
      <ChevronRightIcon />
    </Button>
    {{ breadcrumbData.resetToNames(breadcrumbs) }}
    <template v-for="breadcrumb in breadcrumbs" :key="breadcrumb.name">
      <router-link
        v-if="breadcrumb.link"
        :to="{
          path: breadcrumb.link.replace('{id}', encodeURIComponent($route.params.id)),
          query: breadcrumb.query,
        }"
        >{{ resolveBreadcrumbName(breadcrumb.name) }}
      </router-link>
      <span
        v-else
        data-icmods-drag-region
        class="text-contrast font-semibold cursor-default select-none"
        >{{ resolveBreadcrumbName(breadcrumb.name) }}</span
      >
      <ChevronRightIcon v-if="breadcrumb.link" data-icmods-drag-region class="w-5 h-5" />
    </template>
  </div>
</template>

<script setup>
import { ChevronRightIcon, ChevronLeftIcon } from '@icmods/assets'
import { Button } from '@icmods/ui'
import { useBreadcrumbs } from '@/store/breadcrumbs'
import { useRoute } from 'vue-router'
import { computed } from 'vue'
import { defineMessages, useVIntl } from '@vintl/vintl'

const { formatMessage } = useVIntl()
const messages = defineMessages({
  home: { id: 'app.nav.home', defaultMessage: 'Home' },
  discoverMods: { id: 'app.nav.discover-mods', defaultMessage: 'Discover mods' },
  modpacks: { id: 'app.nav.modpacks', defaultMessage: 'Modpacks' },
  logs: { id: 'app.nav.logs', defaultMessage: 'Logs' },
  versions: { id: 'project.tab.versions', defaultMessage: 'Versions' },
  gallery: { id: 'project.tab.gallery', defaultMessage: 'Gallery' },
  comments: { id: 'project.tab.comments', defaultMessage: 'Comments' },
  config: { id: 'instance.project.config.title', defaultMessage: 'Config' },
})

const staticBreadcrumbMessages = {
  Home: messages.home,
  'Discover mods': messages.discoverMods,
  Modpacks: messages.modpacks,
  Logs: messages.logs,
  Versions: messages.versions,
  Gallery: messages.gallery,
  Comments: messages.comments,
  Config: messages.config,
}

function resolveBreadcrumbName(name) {
  if (!name) return ''
  if (name.charAt(0) === '?') {
    return breadcrumbData.getName(name.slice(1))
  }
  const descriptor = staticBreadcrumbMessages[name]
  return descriptor ? formatMessage(descriptor) : name
}

const route = useRoute()

const breadcrumbData = useBreadcrumbs()
const breadcrumbs = computed(() => {
  const additionalContext =
    route.meta.useContext === true
      ? breadcrumbData.context
      : route.meta.useRootContext === true
        ? breadcrumbData.rootContext
        : null
  return additionalContext ? [additionalContext, ...route.meta.breadcrumb] : route.meta.breadcrumb
})
</script>
