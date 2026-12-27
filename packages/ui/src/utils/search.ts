import { type Ref, type Component, computed, ref, watch } from 'vue'
import { type LocationQueryRaw, type LocationQueryValue, useRoute } from 'vue-router'
import { defineMessage, useVIntl } from '@vintl/vintl'
import { formatCategory, formatCategoryHeader, sortByNameOrNumber } from '@icmods/utils'
import { ClientIcon, ServerIcon } from '@icmods/assets'

type BaseOption = {
  id: string
  formatted_name?: string
  toggle_group?: string
  icon?: string | Component
  query_value?: string
}

export type FilterOption = BaseOption &
  (
    | { method: 'or' | 'and'; value: string }
    | { method: 'environment'; environment: 'client' | 'server' }
  )

export type FilterType = {
  id: string
  formatted_name: string
  options: FilterOption[]
  supported_project_types: ProjectType[]
  query_param: string
  supports_negative_filter: boolean
  toggle_groups?: {
    id: string
    formatted_name: string
    query_param?: string
  }[]
  searchable: boolean
  allows_custom_options?: 'and' | 'or'
  ordering?: number
} & (
  | {
      display: 'all' | 'scrollable' | 'none'
    }
  | {
      display: 'expandable'
      default_values: string[]
    }
)

export type FilterValue = {
  type: string
  option: string
  negative?: boolean
}

export interface GameVersion {
  version: string
  version_type: 'release' | 'snapshot' | 'alpha' | 'beta'
  date: string
  major: boolean
}

export type ProjectType = 'mod' | 'modpack'

const ALL_PROJECT_TYPES: ProjectType[] = ['mod', 'modpack']

export interface Platform {
  name: string
  icon: string
  supported_project_types: ProjectType[]
  default: boolean
  formatted_name: string
}

export interface Category {
  icon: string
  name: string
  project_type: ProjectType
  header: string
}

export interface Tags {
  gameVersions: GameVersion[]
  loaders: Platform[]
  categories: Category[]
}

export interface SortType {
  display: string
  name: string
}

export function formatLocalizedCategory(
  formatMessage: (descriptor: { id: string; defaultMessage: string }) => string,
  name: string,
): string {
  return formatMessage({
    id: `search.category.${name}`,
    defaultMessage: formatCategory(name),
  })
}

export function formatLocalizedCategoryHeader(
  formatMessage: (descriptor: { id: string; defaultMessage: string }) => string,
  header: string,
): string {
  return formatMessage({
    id: `search.category_header.${header?.toLowerCase() ?? 'categories'}`,
    defaultMessage: formatCategoryHeader(header),
  })
}

export function useSearch(
  projectTypes: Ref<ProjectType[]>,
  tags: Ref<Tags>,
  providedFilters: Ref<FilterValue[]>,
  options?: { hideGameVersionFilter?: boolean; targetVersion?: Ref<string | null> },
) {
  const query = ref('')
  const maxResults = ref(20)

  const { formatMessage } = useVIntl()

  const sortTypeMessages = {
    relevance: defineMessage({ id: 'search.sort.relevance', defaultMessage: 'Relevance' }),
    downloads: defineMessage({ id: 'search.sort.downloads', defaultMessage: 'Downloads' }),
    follows: defineMessage({ id: 'search.sort.follows', defaultMessage: 'Followers' }),
    newest: defineMessage({ id: 'search.sort.newest', defaultMessage: 'Date published' }),
    updated: defineMessage({ id: 'search.sort.updated', defaultMessage: 'Date updated' }),
  }

  const sortTypes = computed<readonly SortType[]>(() => [
    { display: formatMessage(sortTypeMessages.relevance), name: 'relevance' },
    { display: formatMessage(sortTypeMessages.downloads), name: 'downloads' },
    { display: formatMessage(sortTypeMessages.follows), name: 'follows' },
    { display: formatMessage(sortTypeMessages.newest), name: 'newest' },
    { display: formatMessage(sortTypeMessages.updated), name: 'updated' },
  ])

  const currentSortType: Ref<SortType> = ref({ ...sortTypes.value[0] })

  const route = useRoute()
  const currentPage = ref(1)

  const currentFilters: Ref<FilterValue[]> = ref<FilterValue[]>([])
  const toggledGroups = ref<string[]>([])
  const overriddenProvidedFilterTypes = ref<string[]>([])

  function getLocalizedCategoryHeader(header: string) {
    return formatMessage(
      defineMessage({
        id: `search.category_header.${header?.toLowerCase() ?? 'categories'}`,
        defaultMessage: formatCategoryHeader(header),
      }),
    )
  }

  function getLocalizedCategory(name: string) {
    return formatMessage(
      defineMessage({
        id: `search.category.${name}`,
        defaultMessage: formatCategory(name),
      }),
    )
  }

  const filters = computed(() => {
    const categoryFilters: Record<string, FilterType> = {}
    for (const category of sortByNameOrNumber(tags.value.categories.slice(), ['header', 'name'])) {
      const filterTypeId = `category_${category.project_type}_${category.header}`
      if (!categoryFilters[filterTypeId]) {
        categoryFilters[filterTypeId] = {
          id: filterTypeId,
          formatted_name: getLocalizedCategoryHeader(category.header),
          supported_project_types:
            category.project_type === 'mod' ? ['mod'] : [category.project_type],
          display: 'all',
          query_param: category.header === 'resolutions' ? 'g' : 'f',
          supports_negative_filter: true,
          searchable: false,
          options: [],
        }
      }
      categoryFilters[filterTypeId].options.push({
        id: category.name,
        formatted_name: getLocalizedCategory(category.name),
        icon: category.icon,
        value: `categories:${category.name}`,
        method: category.header === 'resolutions' ? 'or' : 'and',
      })
    }

    const filterTypes: FilterType[] = [
      ...Object.values(categoryFilters),
      ...(options?.hideGameVersionFilter
        ? []
        : [
            {
              id: 'game_version',
              formatted_name: formatMessage(
                defineMessage({ id: 'search.filter_type.game_version', defaultMessage: 'Game version' }),
              ),
              supported_project_types: ALL_PROJECT_TYPES,
              display: 'scrollable' as const,
              query_param: 'v',
              supports_negative_filter: false,
              searchable: false,
              options: tags.value.gameVersions
                .filter((gameVersion) => gameVersion.version_type === 'release')
                .map((gameVersion) => ({
                  id: gameVersion.version,
                  value: `versions:${gameVersion.version}`,
                  query_value: gameVersion.version,
                  method: 'or' as const,
                })),
            },
          ]),
      {
        id: 'environment',
        formatted_name: formatMessage(
          defineMessage({ id: 'search.filter_type.environment', defaultMessage: 'Environment' }),
        ),
        supported_project_types: ['mod', 'modpack'],
        display: 'all',
        query_param: 'e',
        supports_negative_filter: false,
        searchable: false,
        options: [
          {
            id: 'client',
            formatted_name: formatMessage(
              defineMessage({
                id: 'search.filter_type.environment.client',
                defaultMessage: 'Client',
              }),
            ),
            icon: ClientIcon,
            method: 'environment',
            environment: 'client',
          },
          {
            id: 'server',
            formatted_name: formatMessage(
              defineMessage({
                id: 'search.filter_type.environment.server',
                defaultMessage: 'Server',
              }),
            ),
            icon: ServerIcon,
            method: 'environment',
            environment: 'server',
          },
        ],
      },

      /*
      TODO: Do we really need to support other loaders, like ModPE and such?
      {
        id: 'mod_loader',
        formatted_name: formatMessage(
          defineMessage({ id: 'search.filter_type.mod_loader', defaultMessage: 'Loader' }),
        ),
        supported_project_types: ['mod'],
        display: 'expandable',
        query_param: 'g',
        supports_negative_filter: true,
        default_values: ['innercore', 'coreengine'],
        searchable: false,
        options: tags.value.loaders
          .filter(
            (loader) =>
              loader.supported_project_types.includes('mod'),
          )
          .map((loader) => {
            return {
              id: loader.name,
              formatted_name: formatCategory(loader.name),
              icon: loader.icon,
              method: 'or',
              value: `categories:${loader.name}`,
            }
          }),
        ordering: projectTypes.value.includes('mod') ? 1 : undefined,
      },
      {
        id: 'modpack_loader',
        formatted_name: formatMessage(
          defineMessage({ id: 'search.filter_type.modpack_loader', defaultMessage: 'Loader' }),
        ),
        supported_project_types: ['modpack'],
        display: 'all',
        query_param: 'g',
        supports_negative_filter: true,
        searchable: false,
        options: tags.value.loaders
          .filter((loader) => loader.supported_project_types.includes('modpack'))
          .map((loader) => {
            return {
              id: loader.name,
              formatted_name: formatCategory(loader.name),
              icon: loader.icon,
              method: 'or',
              value: `categories:${loader.name}`,
            }
          }),
      },
      */
      {
        id: 'misc',
        formatted_name: formatMessage(
          defineMessage({ id: 'search.filter_type.misc', defaultMessage: 'Misc' }),
        ),
        supported_project_types: ['mod', 'modpack'],
        query_param: 'l',
        supports_negative_filter: true,
        display: 'all',
        searchable: false,
        options: [
          {
            id: 'open_source',
            formatted_name: formatMessage(
              defineMessage({
                id: 'search.filter_type.license.open_source',
                defaultMessage: 'Open source',
              }),
            ),
            method: 'and',
            value: 'open_source:true',
          },
          {
            id: 'exclusive',
            formatted_name: formatMessage(
              defineMessage({
                id: 'search.filter_type.exclusivity.exclusive',
                defaultMessage: 'Exclusive',
              }),
            ),
            method: 'and',
            value: 'is_exclusive:true',
          },
          ...(options?.hideGameVersionFilter
            ? [
                {
                  id: 'outdated',
                  formatted_name: formatMessage(
                    defineMessage({
                      id: 'search.filter_type.misc.outdated',
                      defaultMessage: 'Outdated projects',
                    }),
                  ),
                  method: 'and' as const,
                  value: 'outdated:true',
                },
              ]
            : []),
        ],
      },
      {
        id: 'project_id',
        formatted_name: formatMessage(
          defineMessage({ id: 'search.filter_type.project_id', defaultMessage: 'Project ID' }),
        ),
        supported_project_types: ALL_PROJECT_TYPES,
        query_param: 'pid',
        supports_negative_filter: true,
        display: 'none',
        searchable: false,
        options: [],
        allows_custom_options: 'and',
      },
    ]

    return filterTypes
      .filter((filterType) =>
        filterType.supported_project_types.some((projectType) =>
          projectTypes.value.includes(projectType),
        ),
      )
      .sort((a, b) => (b.ordering ?? 0) - (a.ordering ?? 0))
  })

  const facets = computed(() => {
    const validProvidedFilters = providedFilters.value.filter(
      (providedFilter) => !overriddenProvidedFilterTypes.value.includes(providedFilter.type),
    )
    const filteredFilters = currentFilters.value.filter(
      (userFilter) =>
        !validProvidedFilters.some((providedFilter) => providedFilter.type === userFilter.type),
    )
    const filterValues = [...filteredFilters, ...validProvidedFilters]

    const andFacets: string[][] = []
    const orFacets: Record<string, string[]> = {}
    for (const filterValue of filterValues) {
      const type = filters.value.find((type) => type.id === filterValue.type)
      if (!type) {
        console.error(`Filter type ${filterValue.type} not found`)
        continue
      }
      let option = type?.options.find((option) => option.id === filterValue.option)
      if (!option && type.allows_custom_options) {
        option = {
          id: filterValue.option,
          formatted_name: filterValue.option,
          icon: undefined,
          method: type.allows_custom_options,
          value: filterValue.option,
        }
      } else if (!option) {
        console.error(`Filter option ${filterValue.option} not found`)
        continue
      }

      if (option.method === 'or' || option.method === 'and') {
        if (filterValue.negative) {
          andFacets.push([option.value.replace(':', '!=')])
        } else {
          if (option.method === 'or') {
            if (!orFacets[type.id]) {
              orFacets[type.id] = []
            }
            orFacets[type.id].push(option.value)
          } else if (option.method === 'and') {
            andFacets.push([option.value])
          }
        }
      }
    }

    Object.values(orFacets).forEach((facets) => andFacets.push(facets))

    /*
       Add environment facets, separate from the rest because it oddly depends on the combination
       of filters selected to determine which facets to add.
     */
    const client = currentFilters.value.some(
      (filter) => filter.type === 'environment' && filter.option === 'client',
    )
    const server = currentFilters.value.some(
      (filter) => filter.type === 'environment' && filter.option === 'server',
    )
    andFacets.push(...createEnvironmentFacets(client, server))

    const projectType = projectTypes.value.map((projectType) => `project_type:${projectType}`)
    if (andFacets.length > 0) {
      return [projectType, ...andFacets]
    } else {
      return [projectType]
    }
  })

  const selectedGameVersions = computed(() =>
    currentFilters.value
      .filter((filter) => filter.type === 'game_version' && !filter.negative)
      .map((filter) => filter.option),
  )

  const outdatedFilterState = computed<'all' | 'only' | 'exclude'>(() => {
    const outdatedFilter = currentFilters.value.find(
      (filter) => filter.type === 'misc' && filter.option === 'outdated',
    )
    if (!outdatedFilter) {
      return 'all'
    }
    return outdatedFilter.negative ? 'exclude' : 'only'
  })

  const requestParams: Ref<string> = computed(() => {
    const params = [`limit=${maxResults.value}`, `index=${currentSortType.value.name}`]

    if (query.value.length > 0) {
      params.push(`query=${encodeURIComponent(query.value)}`)
    }

    if (
      options?.targetVersion?.value &&
      (options.hideGameVersionFilter || selectedGameVersions.value.length === 0)
    ) {
      params.push(`target_version=${encodeURIComponent(options.targetVersion.value)}`)
    }

    params.push(`facets=${encodeURIComponent(JSON.stringify(facets.value))}`)

    const offset = (currentPage.value - 1) * maxResults.value
    if (currentPage.value !== 1) {
      params.push(`offset=${offset}`)
    }

    return `?${params.join('&')}`
  })

  readQueryParams()

  // Reset to page 1 synchronously on query/filter/sort/limit changes so only one request fires
  watch(
    [
      query,
      () => currentSortType.value?.name,
      maxResults,
      currentFilters,
      toggledGroups,
      overriddenProvidedFilterTypes,
    ],
    () => {
      if (currentPage.value !== 1) {
        currentPage.value = 1
      }
    },
    { deep: true, flush: 'sync' },
  )

  function readQueryParams() {
    const readParams = new Set<string>()

    // Load legacy params
    loadQueryParam(['l'], (openSource) => {
      if (
        openSource === 'true' &&
        !currentFilters.value.some(
          (filter) => filter.type === 'misc' && filter.option === 'open_source',
        )
      ) {
        currentFilters.value.push({
          type: 'misc',
          option: 'open_source',
          negative: false,
        })
        readParams.add('l')
      }
    })
    loadQueryParam(['nf'], (filter) => {
      const set = typeof filter === 'string' ? new Set([filter]) : new Set(filter)

      typesLoop: for (const type of filters.value) {
        for (const option of type.options) {
          const value = getOptionValue(option, false)
          if (
            set.has(value) &&
            !currentFilters.value.some(
              (filter) => filter.type === type.id && filter.option === option.id,
            )
          ) {
            currentFilters.value.push({
              type: type.id,
              option: option.id,
              negative: true,
            })
            readParams.add(type.query_param)

            set.delete(value)

            if (set.size === 0) {
              break typesLoop
            }
          }
        }
      }
    })
    loadQueryParam(['s'], (sort) => {
      currentSortType.value = sortTypes.value.find((sortType) => sortType.name === sort) ?? sortTypes.value[0]
      readParams.add('s')
    })
    loadQueryParam(['m'], (count) => {
      maxResults.value = Number(count)
      readParams.add('m')
    })
    loadQueryParam(['o'], (offset) => {
      currentPage.value = Math.ceil(Number(offset) / maxResults.value) + 1
      readParams.add('o')
    })
    loadQueryParam(['page'], (page) => {
      currentPage.value = Number(page)
      readParams.add('page')
    })
    loadQueryParam(['q'], (queryVal) => {
      query.value = String(queryVal)
      readParams.add('q')
    })

    for (const key of Object.keys(route.query).filter((key) => !readParams.has(key))) {
      const type = filters.value.find((type) => type.query_param === key)
      if (type) {
        const values = getParamValuesAsArray(route.query[key])

        for (const value of values) {
          const negative = !value.includes(':') && value.includes('!=')
          const option = type.options.find((option) => getOptionValue(option, negative) === value)

          if (!option && type.allows_custom_options) {
            currentFilters.value.push({
              type: type.id,
              option: value.replace('!=', ':'),
              negative: negative,
            })
          } else if (option) {
            currentFilters.value.push({
              type: type.id,
              option: option.id,
              negative: negative,
            })
          } else {
            console.error(`Unknown filter option: ${value}`)
          }
        }
      } else {
        console.error(`Unknown filter type: ${key}`)
      }
    }
  }

  function createPageParams(): LocationQueryRaw {
    const items: Record<string, string[]> = {}

    if (query.value) {
      items.q = [query.value]
    }

    currentFilters.value.forEach((filterValue) => {
      const type = filters.value.find((type) => type.id === filterValue.type)
      const option = type?.options.find((option) => option.id === filterValue.option)
      if (type && option) {
        const value = getOptionValue(option, filterValue.negative)
        if (items[type.query_param]) {
          items[type.query_param].push(value)
        } else {
          items[type.query_param] = [value]
        }
      }
    })

    toggledGroups.value.forEach((groupId) => {
      const group = filters.value
        .flatMap((filter) => filter.toggle_groups)
        .find((group) => group && group.id === groupId)

      if (group && 'query_param' in group && group.query_param) {
        items[group.query_param] = [String(true)]
      }
    })

    if (currentSortType.value.name !== 'relevance') {
      items.s = [currentSortType.value.name]
    }
    if (maxResults.value !== 20) {
      items.m = [String(maxResults.value)]
    }
    if (currentPage.value > 1) {
      items.page = [String(currentPage.value)]
    }

    return items
  }

  function createPageParamsString(
    pageParams: Record<string, string | string[] | boolean | number>,
  ) {
    let url = ``

    Object.entries(pageParams).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((value) => {
          url = addQueryParam(url, key, value)
        })
      } else {
        url = addQueryParam(url, key, value)
      }
    })

    return url
  }

  function loadQueryParam(
    params: string[],
    provider: (param: LocationQueryValue | LocationQueryValue[]) => void,
  ) {
    for (const param of params) {
      if (param in route.query) {
        provider(route.query[param])
        return
      }
    }
  }

  return {
    // Selections
    query,
    currentSortType,
    currentFilters,
    toggledGroups,
    currentPage,
    maxResults,
    overriddenProvidedFilterTypes,

    // Lists
    sortTypes,
    filters,

    // Computed
    facets,
    requestParams,
    selectedGameVersions,
    outdatedFilterState,

    // Functions
    createPageParams,
    createPageParamsString,
  }
}

export function createEnvironmentFacets(client: boolean, server: boolean): string[][] {
  const facets: string[][] = []
  if (client && server) {
    facets.push(['client_side:required'], ['server_side:required'])
  } else if (client) {
    facets.push(
      ['client_side:optional', 'client_side:required'],
      ['server_side:optional', 'server_side:unsupported'],
    )
  } else if (server) {
    facets.push(
      ['client_side:optional', 'client_side:unsupported'],
      ['server_side:optional', 'server_side:required'],
    )
  }
  return facets
}

function getOptionValue(option: FilterOption, negative?: boolean): string {
  let value = option.method === 'or' || option.method === 'and' ? option.value : option.id
  if (negative === true) {
    value = value.replace(':', '!=')
  }
  if (option.query_value) {
    value = option.query_value
  }
  return value
}

function addQueryParam(existing: string, key: string, value: string | number | boolean) {
  return existing + `${!existing ? '?' : '&'}${key}=${encodeURIComponent(value)}`
}

function getParamValuesAsArray(x: LocationQueryValue | LocationQueryValue[]): string[] {
  if (x === null) {
    return []
  } else if (typeof x === 'string') {
    return [x]
  } else {
    return x.filter((x) => x !== null)
  }
}
