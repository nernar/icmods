/**
 * All theseus API calls return serialized values (both return values and errors);
 * So, for example, addDefaultInstance creates a blank Profile object, where the Rust struct is serialized,
 *  and deserialized into a usable JS object.
 */
import { invoke } from '@/composables/bridge'

const TAGS_CACHE_PREFIX = 'icmods_tags_cache_'

async function fetchTagWithFallback(cmd, key) {
  try {
    const result = await invoke(cmd)
    if (Array.isArray(result) && result.length > 0) {
      try {
        localStorage.setItem(TAGS_CACHE_PREFIX + key, JSON.stringify(result))
      } catch {
        // Ignore storage quota errors
      }
      return result
    }
  } catch {
    // Fallback to cached tags when offline
  }
  try {
    const cached = localStorage.getItem(TAGS_CACHE_PREFIX + key)
    return cached ? JSON.parse(cached) : []
  } catch {
    return []
  }
}

// Gets cached category tags
export async function get_categories() {
  return await fetchTagWithFallback('plugin:tags|tags_get_categories', 'categories')
}

// Gets cached loaders tags
export async function get_loaders() {
  return await fetchTagWithFallback('plugin:tags|tags_get_loaders', 'loaders')
}

// Gets cached game_versions tags
export async function get_game_versions() {
  return await fetchTagWithFallback('plugin:tags|tags_get_game_versions', 'game_versions')
}

// Gets cached donation_platforms tags
export async function get_donation_platforms() {
  return await fetchTagWithFallback('plugin:tags|tags_get_donation_platforms', 'donation_platforms')
}

// Gets cached licenses tags
export async function get_report_types() {
  return await fetchTagWithFallback('plugin:tags|tags_get_report_types', 'report_types')
}
