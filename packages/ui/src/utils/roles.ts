import { defineMessages } from '@vintl/vintl'

export const roleMessages = defineMessages({
  owner: { id: 'role.owner', defaultMessage: 'Owner' },
  member: { id: 'role.member', defaultMessage: 'Member' },
  admin: { id: 'badge.role.admin', defaultMessage: 'Horizon Team' },
  moderator: { id: 'badge.role.moderator', defaultMessage: 'Moderator' },
  developer: { id: 'role.developer', defaultMessage: 'Developer' },
})

export function formatRoleLabel(
  role: string | null | undefined,
  formatMessage: (descriptor: { id: string; defaultMessage?: string }) => string,
): string {
  if (!role) return ''
  const normalized = role.trim().toLowerCase()
  const descriptor = (roleMessages as Record<string, { id: string; defaultMessage?: string }>)[
    normalized
  ]
  return descriptor ? formatMessage(descriptor) : role
}
