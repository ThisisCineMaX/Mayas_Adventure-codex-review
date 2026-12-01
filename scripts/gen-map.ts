/**
 * Writes the placeholder maps (Old Harbor and three interiors, Tiled 1.10 JSON, tileset embedded) to public/assets/maps/.
 * Run with `npm run gen:placeholders`. Replaced by Tiled-made maps when real art arrives.
 * Door exits are 2 tiles wide; each matching spawn stands two tiles from the door row, so the feet point starts clearly outside.
 */
import { MapGrid } from './map-kit';

function oldHarbor(): void {
  const m = new MapGrid(120, 68, '.');
  // Waterfront first, then the borders on top of land.
  m.fill(2, 54, 116, 3, '_'); // sand strip
  m.fill(0, 57, 120, 11, '~'); // sea
  m.fill(0, 0, 120, 2, '#');
  m.fill(0, 0, 2, 57, '#');
  m.fill(118, 0, 2, 57, '#');
  // The square, with the fountain in the middle.
  m.fill(44, 18, 32, 28, ':');
  m.fill(57, 29, 6, 6, '#');
  m.fill(58, 30, 4, 4, '~');
  m.fill(48, 24, 4, 2, 'f');
  m.fill(68, 24, 4, 2, 'f');
  m.fill(48, 38, 4, 2, 'f');
  m.fill(68, 38, 4, 2, 'f');
  for (const [c, r] of [[46, 20], [73, 20], [46, 43], [73, 43]] as const) m.fill(c, r, 1, 1, 'L');
  // West park.
  m.fill(4, 22, 36, 16, ',');
  m.fill(6, 24, 10, 2, 'f');
  m.fill(26, 24, 10, 2, 'f');
  m.fill(6, 34, 10, 2, 'f');
  m.fill(26, 34, 10, 2, 'f');
  m.fill(20, 29, 1, 1, 'L');
  m.fill(2, 40, 18, 10, ',');
  m.fill(4, 44, 6, 2, 'f');
  // Buildings and stalls.
  m.building(6, 4, 14, 10, 'k', 12); // Maya's building
  m.fill(20, 10, 1, 4, 'f');
  m.building(54, 4, 14, 10, 'y', 60); // The Peachy Post
  m.building(98, 8, 16, 10, 'm'); // fish market
  m.fill(100, 19, 3, 1, 'x');
  m.fill(104, 19, 6, 1, 's');
  m.fill(72, 22, 4, 1, 's'); // kiosk
  m.fill(88, 26, 6, 1, 's'); // rival chef's stall
  m.building(84, 36, 12, 9, 'k');
  m.building(100, 36, 14, 9, 'y');
  m.building(22, 40, 16, 10, 'p', 29); // Samantha's bistro
  for (const c of [10, 40, 80]) m.fill(c, 51, 1, 1, 'L');
  // Pier and the lighthouse spit.
  m.fill(58, 54, 4, 11, '=');
  m.fill(54, 64, 12, 2, '=');
  m.fill(94, 57, 20, 5, '_');
  m.fill(98, 62, 12, 3, '_');
  m.building(103, 55, 5, 8, '#');
  // Entities.
  m.spawn('player', 14, 17);
  m.spawnBetween('maya_door', 12, 15);
  m.exit('maya_flat', 12, 13, 2, 'maya_flat', 'door');
  m.spawnBetween('post_door', 60, 15);
  m.exit('peachy_post', 60, 13, 2, 'peachy_post', 'door');
  m.spawnBetween('bistro_door', 29, 51);
  m.exit('bistro', 29, 49, 2, 'bistro', 'door');
  m.npc('landlady', 22, 12);
  m.npc('kiosk', 73, 23);
  m.npc('postwoman', 50, 27);
  m.npc('rival_chef', 90, 27);
  m.save('old_harbor');
}

/** An interior room: walls on three sides, wood floor, a 2-wide door at the bottom middle. */
function room(): MapGrid {
  const m = new MapGrid(20, 12, 'w');
  m.fill(0, 0, 20, 3, 'i');
  m.fill(0, 3, 1, 9, 'i');
  m.fill(19, 3, 1, 9, 'i');
  m.fill(0, 11, 20, 1, 'i');
  m.fill(9, 11, 2, 1, 'D');
  m.spawnBetween('door', 9, 9);
  return m;
}

function mayaFlat(): void {
  const m = room();
  m.fill(2, 3, 2, 2, 'b');
  m.action('sleep', 4, 4);
  m.fill(12, 2, 3, 1, 'n');
  m.action('board', 13, 3);
  m.fill(7, 6, 6, 3, 'g');
  m.exit('old_harbor', 9, 11, 2, 'old_harbor', 'maya_door');
  m.save('maya_flat');
}

function bistro(): void {
  const m = room();
  m.fill(6, 5, 10, 1, 'c'); // counter along the back; Samantha stands in front of it
  m.npc('samantha', 10, 6);
  m.fill(3, 8, 2, 1, 'c'); // tables
  m.fill(15, 8, 2, 1, 'c');
  m.fill(7, 7, 6, 3, 'g');
  m.exit('old_harbor', 9, 11, 2, 'old_harbor', 'bistro_door');
  m.save('bistro');
}

function peachyPost(): void {
  const m = room();
  m.fill(6, 5, 8, 1, 'c'); // Glorp's desk along the back; he stands in front of it
  m.npc('glorp', 9, 6);
  m.fill(3, 2, 2, 1, 'n'); // notice boards
  m.fill(15, 2, 2, 1, 'n');
  m.fill(7, 7, 6, 3, 'g');
  m.exit('old_harbor', 9, 11, 2, 'old_harbor', 'post_door');
  m.save('peachy_post');
}

oldHarbor();
mayaFlat();
bistro();
peachyPost();
