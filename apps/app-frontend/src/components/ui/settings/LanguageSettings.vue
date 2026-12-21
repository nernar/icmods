<script setup lang="ts">
import { computed, ref } from 'vue'
import { useVIntl, defineMessages } from '@vintl/vintl'
import { RadioButtonChecked, RadioButtonIcon, IssuesIcon as WarningIcon } from '@icmods/assets'
import {
  AVAILABLE_LOCALES,
  applyAppLocale,
  getSavedLocalePref,
} from '@/helpers/locale'
import { get, set } from '@/helpers/settings'

const vintl = useVIntl()
const { formatMessage } = vintl

const messages = defineMessages({
  title: {
    id: 'settings.language.title',
    defaultMessage: 'Language',
  },
  languagesDescription: {
    id: 'settings.language.description',
    defaultMessage: 'Choose your preferred language for the app.',
  },
  automaticLocale: {
    id: 'settings.language.languages.automatic',
    defaultMessage: 'Sync with the system language',
  },
  noResults: {
    id: 'settings.language.languages.search.no-results',
    defaultMessage: 'No languages match your search.',
  },
  searchFieldDescription: {
    id: 'settings.language.languages.search-field.description',
    defaultMessage: 'Submit to focus the first search result',
  },
  searchFieldPlaceholder: {
    id: 'settings.language.languages.search-field.placeholder',
    defaultMessage: 'Search for a language...',
  },
  searchResultsAnnouncement: {
    id: 'settings.language.languages.search-results-announcement',
    defaultMessage:
      '{matches, plural, =0 {No languages match} one {# language matches} other {# languages match}} your search.',
  },
  loadFailed: {
    id: 'settings.language.languages.load-failed',
    defaultMessage: 'Cannot load this language. Try again in a bit.',
  },
  languageLabelApplying: {
    id: 'settings.language.languages.language-label-applying',
    defaultMessage: '{label}. Applying...',
  },
  languageLabelError: {
    id: 'settings.language.languages.language-label-error',
    defaultMessage: '{label}. Error',
  },
})

const categoryNames = defineMessages({
  auto: {
    id: 'settings.language.categories.auto',
    defaultMessage: 'Automatic',
  },
  default: {
    id: 'settings.language.categories.default',
    defaultMessage: 'Standard languages',
  },
  searchResult: {
    id: 'settings.language.categories.search-result',
    defaultMessage: 'Search results',
  },
})

type Category = 'auto' | 'default' | 'searchResult'

type LocaleItem = {
  tag: string
  category: Category
  auto?: boolean
  displayName?: string
  translatedName?: string
  searchTerms: string[]
}

const savedPref = ref(getSavedLocalePref())
const query = ref('')
const changingTo = ref<string | undefined>()
const failedLocale = ref<string | undefined>()
const languagesList = ref<HTMLDivElement | undefined>()

const isQueryEmpty = () => query.value.trim().length === 0
const isChanging = () => changingTo.value != null

const locales = computed<LocaleItem[]>(() => {
  const list: LocaleItem[] = [
    {
      auto: true,
      tag: 'auto',
      category: 'auto',
      searchTerms: ['automatic', 'auto', 'system', formatMessage(messages.automaticLocale)],
    },
  ]

  for (const locale of AVAILABLE_LOCALES) {
    list.push({
      tag: locale.tag,
      category: 'default',
      displayName: locale.meta.displayName,
      translatedName:
        locale.names[vintl.locale as keyof typeof locale.names] ?? locale.meta.displayName,
      searchTerms: [
        locale.tag,
        locale.meta.displayName,
        ...(locale.meta.searchTerms?.split('\n') ?? []),
      ],
    })
  }

  return list
})

const displayCategories = computed(() => {
  const map = new Map<Category, LocaleItem[]>()
  if (!isQueryEmpty()) {
    const q = query.value.trim().toLowerCase()
    const filtered = locales.value.filter((item) => {
      if (item.displayName?.toLowerCase().includes(q)) return true
      if (item.translatedName?.toLowerCase().includes(q)) return true
      return item.searchTerms.some((term) => term.toLowerCase().includes(q))
    })
    map.set('searchResult', filtered)
    return map
  }

  for (const item of locales.value) {
    const existing = map.get(item.category) ?? []
    existing.push(item)
    map.set(item.category, existing)
  }
  return map
})

const activeLocale = computed(() => changingTo.value ?? savedPref.value)

async function changeLocale(value: string) {
  if (activeLocale.value === value || isChanging()) return
  changingTo.value = value
  try {
    applyAppLocale(vintl, value)
    savedPref.value = value
    failedLocale.value = undefined
    const current = (await get().catch(() => null)) || {}
    await set({ ...current, language: value })
  } catch {
    failedLocale.value = value
  } finally {
    changingTo.value = undefined
  }
}

function onSearchKeydown(e: KeyboardEvent) {
  if (e.key !== 'Enter' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
  const focusable = languagesList.value?.querySelector('[tabindex]:not([tabindex="-1"])') as
    | HTMLElement
    | undefined
  focusable?.focus()
}

function onItemKeydown(e: KeyboardEvent, locale: LocaleItem) {
  if (e.key !== 'Enter' && e.key !== ' ') return
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || isChanging()) return
  e.preventDefault()
  changeLocale(locale.tag)
}

function getItemLabel(locale: LocaleItem) {
  const label = locale.auto
    ? formatMessage(messages.automaticLocale)
    : `${locale.translatedName}. ${locale.displayName}`

  if (changingTo.value === locale.tag) {
    return formatMessage(messages.languageLabelApplying, { label })
  }
  if (failedLocale.value === locale.tag) {
    return formatMessage(messages.languageLabelError, { label })
  }
  return label
}
</script>

<template>
  <div>
    <h2 class="m-0 text-lg font-extrabold text-contrast">
      {{ formatMessage(messages.title) }}
    </h2>
    <p class="m-0 mt-1 mb-4 text-sm text-secondary">
      {{ formatMessage(messages.languagesDescription) }}
    </p>

    <div class="mb-3">
      <input
        id="language-search"
        v-model="query"
        name="language"
        type="search"
        :placeholder="formatMessage(messages.searchFieldPlaceholder)"
        class="w-full"
        aria-describedby="language-search-description"
        :disabled="isChanging()"
        @keydown="onSearchKeydown"
      />
      <div id="language-search-description" class="sr-only">
        {{ formatMessage(messages.searchFieldDescription) }}
      </div>
      <div id="language-search-results-announcements" class="sr-only" aria-live="polite">
        {{
          isQueryEmpty()
            ? ''
            : formatMessage(messages.searchResultsAnnouncement, {
                matches: displayCategories.get('searchResult')?.length ?? 0,
              })
        }}
      </div>
    </div>

    <div ref="languagesList" class="languages-list">
      <template v-for="[category, items] in displayCategories" :key="category">
        <strong class="category-name text-sm text-secondary">
          {{ formatMessage(categoryNames[category]) }}
        </strong>

        <div
          v-if="category === 'searchResult' && items.length === 0"
          class="text-sm text-secondary"
          tabindex="0"
        >
          {{ formatMessage(messages.noResults) }}
        </div>

        <template v-for="locale in items" :key="locale.tag">
          <div
            role="button"
            :aria-pressed="activeLocale === locale.tag"
            :class="{
              'language-item': true,
              pending: changingTo === locale.tag,
              errored: failedLocale === locale.tag,
            }"
            :aria-disabled="isChanging() && changingTo !== locale.tag"
            :tabindex="0"
            :aria-label="getItemLabel(locale)"
            @click="changeLocale(locale.tag)"
            @keydown="(e) => onItemKeydown(e, locale)"
          >
            <RadioButtonChecked v-if="activeLocale === locale.tag" class="radio shrink-0" />
            <RadioButtonIcon v-else class="radio shrink-0" />

            <div class="language-names">
              <div class="language-name">
                {{ locale.auto ? formatMessage(messages.automaticLocale) : locale.displayName }}
              </div>
              <div v-if="!locale.auto" class="text-sm text-secondary">
                {{ locale.translatedName }}
              </div>
            </div>
          </div>

          <div
            v-if="failedLocale === locale.tag"
            class="flex items-center gap-1.5 text-sm text-red"
          >
            <WarningIcon class="h-4 w-4" />
            {{ formatMessage(messages.loadFailed) }}
          </div>
        </template>
      </template>
    </div>
  </div>
</template>

<style scoped lang="scss">
.languages-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.category-name {
  margin-top: 0.5rem;
}

.language-item {
  display: flex;
  align-items: center;
  column-gap: 0.5rem;
  border: 2px solid transparent;
  border-radius: var(--radius-md);
  background: var(--color-button-bg);
  padding: 0.65rem 0.75rem;
  cursor: pointer;

  &:not([aria-disabled='true']):hover {
    border-color: var(--color-button-bg-hover);
  }

  &:focus-visible {
    outline: 2px solid var(--color-brand);
  }

  &.errored {
    border-color: var(--color-red);
  }

  &[aria-disabled='true']:not(.pending) {
    opacity: 0.8;
    pointer-events: none;
    cursor: default;
  }
}

.radio {
  width: 22px;
  height: 22px;
}

.language-names {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex: 1;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.language-name {
  font-weight: 700;
}
</style>
