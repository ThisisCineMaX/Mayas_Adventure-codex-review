import type { ContentDb } from './registry';
import { findWorldReferenceErrors } from './validateWorld';
import type { Condition, Effect } from './schema';

/** Content the scenes start by id, so a typo or a deleted file fails at boot instead of mid-game. */
const REQUIRED_CUTSCENES = ['intro'];
const REQUIRED_IMAGES = ['bg_pier_placeholder'];

/**
 * Cross-file checks the schemas can't do on their own: every id one file names must exist.
 * Returns one readable message per broken reference ([] when everything resolves).
 */
export function findReferenceErrors(db: ContentDb): string[] {
  const errors: string[] = [];
  const missing = (where: string, kind: string, id: string) => errors.push(`${where}: missing ${kind} "${id}"`);

  const checkConditions = (where: string, conditions: Condition[] | undefined) => {
    for (const c of conditions ?? []) {
      switch (c.type) {
        case 'flag':
        case 'notFlag':
          break;
        case 'questActive':
        case 'questDone':
          if (!db.quests.has(c.quest)) missing(where, 'quest', c.quest);
          break;
        case 'questAt': {
          const quest = db.quests.get(c.quest);
          if (!quest) missing(where, 'quest', c.quest);
          else if (!quest.steps.some((s) => s.id === c.step)) {
            errors.push(`${where}: quest "${c.quest}" has no step "${c.step}"`);
          }
          break;
        }
        case 'shootStars':
          if (!db.shoots.has(c.shoot)) missing(where, 'shoot', c.shoot);
          break;
        case 'hasItem':
          if (!db.items.has(c.item)) missing(where, 'item', c.item);
          break;
        case 'hearts':
          if (!db.npcs.has(c.npc)) missing(where, 'NPC', c.npc);
          break;
      }
    }
  };

  const checkEffects = (where: string, effects: Effect[] | undefined) => {
    for (const e of effects ?? []) {
      if (e.type === 'startQuest' && !db.quests.has(e.quest)) missing(where, 'quest', e.quest);
      if (e.type === 'startShoot' && !db.shoots.has(e.shoot)) missing(where, 'shoot', e.shoot);
      if (e.type === 'openShop' && !db.shops.has(e.shop)) missing(where, 'shop', e.shop);
      if (e.type === 'addHearts' && !db.npcs.has(e.npc)) missing(where, 'NPC', e.npc);
      if ((e.type === 'giveItem' || e.type === 'takeItem') && !db.items.has(e.item)) missing(where, 'item', e.item);
    }
  };

  for (const npc of db.npcs.values()) {
    const where = `npc ${npc.id}`;
    if (!db.dialogues.has(npc.dialogue)) missing(where, 'dialogue', npc.dialogue);
    if (!db.sprites.has(npc.sprite)) missing(where, 'sprite', npc.sprite);
    if (npc.portrait !== undefined && !(npc.portrait in db.assets.images)) {
      errors.push(`${where}: portrait "${npc.portrait}" is not in assets.images`);
    }
  }

  for (const dialogue of db.dialogues.values()) {
    const where = `dialogue ${dialogue.id}`;
    const hasNode = (id: string) => id in dialogue.nodes;
    const last = dialogue.entries[dialogue.entries.length - 1];
    if (last?.if && last.if.length > 0) {
      errors.push(`${where}: the last entry must have no "if", so talking always has a starting line`);
    }
    dialogue.entries.forEach((entry, i) => {
      checkConditions(`${where}: entry ${i}`, entry.if);
      if (!hasNode(entry.node)) errors.push(`${where}: entry ${i} → missing node "${entry.node}"`);
    });
    for (const [nodeId, node] of Object.entries(dialogue.nodes)) {
      const at = `${where}: node "${nodeId}"`;
      if (!db.npcs.has(node.speaker) && !(node.speaker in db.speakers)) {
        errors.push(`${at}: unknown speaker "${node.speaker}"`);
      }
      if (node.next !== undefined && !hasNode(node.next)) errors.push(`${at} → missing node "${node.next}"`);
      for (const choice of node.choices ?? []) {
        if (choice.next !== null && !hasNode(choice.next)) errors.push(`${at} → missing node "${choice.next}"`);
        checkConditions(at, choice.if);
      }
      checkEffects(at, node.effects);
    }
  }

  for (const quest of db.quests.values()) {
    const where = `quest ${quest.id}`;
    if (!db.npcs.has(quest.giver)) missing(where, 'NPC', quest.giver);
    for (const step of quest.steps) {
      checkConditions(`${where}: step "${step.id}"`, step.completeWhen);
      checkEffects(`${where}: step "${step.id}"`, step.onComplete);
    }
  }

  for (const shoot of db.shoots.values()) {
    const where = `shoot ${shoot.id}`;
    if (!db.npcs.has(shoot.npc)) missing(where, 'NPC', shoot.npc);
    if (!db.sprites.has(shoot.subject.sprite)) missing(where, 'sprite', shoot.subject.sprite);
    if (!(shoot.background in db.assets.images)) {
      errors.push(`${where}: background "${shoot.background}" is not in assets.images`);
    }
    if (!db.npcs.has(shoot.reviewer) && !(shoot.reviewer in db.speakers)) {
      errors.push(`${where}: unknown reviewer "${shoot.reviewer}"`);
    }
    for (const image of Object.values(shoot.reveal)) {
      if (!(image in db.assets.images)) errors.push(`${where}: reveal "${image}" is not in assets.images`);
    }
    const fidget = shoot.subject.prop?.fidget;
    if (fidget && !shoot.poses.some((p) => p.state === fidget.state)) {
      errors.push(`${where}: prop fidget state "${fidget.state}" is not one of its poses`);
    }
  }

  for (const cutscene of db.cutscenes.values()) {
    const where = `cutscene ${cutscene.id}`;
    if (!(cutscene.background in db.assets.images)) {
      errors.push(`${where}: background "${cutscene.background}" is not in assets.images`);
    }
    if (!db.dialogues.has(cutscene.dialogue)) missing(where, 'dialogue', cutscene.dialogue);
    for (const actor of cutscene.actors) {
      if (!db.sprites.has(actor.sprite)) missing(where, 'sprite', actor.sprite);
      if (!db.npcs.has(actor.id) && !(actor.id in db.speakers)) errors.push(`${where}: unknown actor "${actor.id}"`);
    }
  }

  for (const sprite of db.sprites.values()) {
    if (!(sprite.texture in db.assets.spritesheets)) {
      errors.push(`sprite ${sprite.id}: texture "${sprite.texture}" is not in assets.spritesheets`);
    }
  }

  for (const required of ['maya', 'glorp']) {
    if (!(required in db.speakers)) errors.push(`speakers.json: missing built-in speaker "${required}"`);
  }
  // Ids the code starts by name (TitleScene).
  for (const required of REQUIRED_CUTSCENES) {
    if (!db.cutscenes.has(required)) {
      errors.push(`cutscenes/${required}.json: missing cutscene "${required}" (the title screen starts it for new players)`);
    }
  }
  for (const required of REQUIRED_IMAGES) {
    if (!(required in db.assets.images)) {
      errors.push(`assets.json: images is missing "${required}" (the title screen background)`);
    }
  }
  for (const [id, speaker] of Object.entries(db.speakers)) {
    if (speaker.portrait !== undefined && !(speaker.portrait in db.assets.images)) {
      errors.push(`speaker ${id}: portrait "${speaker.portrait}" is not in assets.images`);
    }
  }

  errors.push(...findWorldReferenceErrors(db));

  return errors;
}
