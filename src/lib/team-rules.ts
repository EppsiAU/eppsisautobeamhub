// Shared by the team forms (input hints) and the server actions (validation), so keep it free of server imports.
import { isCountryCode } from './countries'

export const TEAM_NAME_MIN = 2
export const TEAM_NAME_MAX = 40
export const TEAM_DESCRIPTION_MAX = 1000
/** Including the leader. */
export const TEAM_MAX_MEMBERS = 24

/** Team names are unique case-insensitively, and match result team names the same way. */
export const teamNameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase()

export type TeamInput = { name: string; nameKey: string; nationality: string | null; description: string }

export function parseTeamForm(get: (key: string) => string): { value?: TeamInput; error?: string } {
  const name = get('name').trim().replace(/\s+/g, ' ')
  if (name.length < TEAM_NAME_MIN || name.length > TEAM_NAME_MAX)
    return { error: `Team name must be ${TEAM_NAME_MIN}–${TEAM_NAME_MAX} characters.` }
  if (!/[a-z0-9]/i.test(name)) return { error: 'Team name needs at least one letter or number.' }
  const nat = get('nationality').trim().toLowerCase()
  if (nat && !isCountryCode(nat)) return { error: 'Pick a country from the list.' }
  const description = get('description').trim().replace(/\r\n/g, '\n')
  if (description.length > TEAM_DESCRIPTION_MAX)
    return { error: `Description must be ${TEAM_DESCRIPTION_MAX} characters or fewer.` }
  return { value: { name, nameKey: teamNameKey(name), nationality: nat || null, description } }
}
