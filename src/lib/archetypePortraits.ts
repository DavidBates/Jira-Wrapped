import type { PersonaResult } from '../types/jira';

export const ARCHETYPE_PORTRAITS: Record<PersonaResult['archetype'], string> = {
  Explorer: '/archetypes/explorer.png',
  Closer: '/archetypes/closer.png',
  Builder: '/archetypes/builder.png',
  Connector: '/archetypes/connector.png',
  Triage: '/archetypes/triage.png',
};
