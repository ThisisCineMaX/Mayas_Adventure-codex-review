import { mapObjects } from './mapObjects';
import type { ContentDb } from './registry';

/** Cross-map checks (exit targets, the start spawn). `maps` is loaded Tiled data keyed by tilemap key. */
export function findWorldErrors(maps: Record<string, unknown>, db: ContentDb): string[] {
  const errors: string[] = [];
  const spawnsOf = (placeId: string) => {
    const place = db.places.get(placeId);
    return place && place.map in maps ? mapObjects(maps[place.map]).spawns : undefined;
  };
  for (const place of db.places.values()) {
    if (!(place.map in db.assets.tilemaps)) errors.push(`place ${place.id}: map "${place.map}" is not in assets.tilemaps`);
  }
  for (const place of db.places.values()) {
    if (!(place.map in maps)) continue;
    for (const exit of mapObjects(maps[place.map]).exits) {
      const target = spawnsOf(exit.to);
      if (target && !target.has(exit.spawn)) {
        errors.push(`place ${place.id}: exit to "${exit.to}" names missing spawn "${exit.spawn}"`);
      }
    }
  }
  const { place, spawn } = db.world.start;
  if (!db.places.has(place)) errors.push(`world.json: start.place "${place}" is not a place`);
  else if (!spawnsOf(place)?.has(spawn)) errors.push(`world.json: start.spawn "${spawn}" is not a spawn in place "${place}"`);
  return errors;
}
