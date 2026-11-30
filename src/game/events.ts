/** Event names scenes use on game.events, with their payloads. */
export const GameEvents = {
  DialogueOpen: 'dialogue:open',
  DialogueClosed: 'dialogue:closed',
  ShootFinished: 'shoot:finished',
  AlbumClosed: 'album:closed',
  BagClosed: 'bag:closed',
  ShopClosed: 'shop:closed',
  BoardClosed: 'board:closed',
  /** M was pressed anywhere: the sound was muted or unmuted. */
  SoundToggled: 'sound:toggled',
  /** A short notice for the always-on Toast overlay (slept, rent, broken save). */
  Toast: 'toast',
} as const;

export type DialogueOpen = { npcId: string };
export type DialogueClosed = { pendingShoot: string | null; pendingShop: string | null };
export type ShootFinished = { shootId: string };
export type SoundToggled = { muted: boolean };
export type Toast = { text: string };
