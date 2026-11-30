/** Event names scenes use on game.events, with their payloads. */
export const GameEvents = {
  DialogueOpen: 'dialogue:open',
  DialogueClosed: 'dialogue:closed',
  ShootFinished: 'shoot:finished',
} as const;

export type DialogueOpen = { npcId: string };
export type DialogueClosed = { pendingShoot: string | null };
export type ShootFinished = { shootId: string };
