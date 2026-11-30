# Maya Sprite Brief

Nov 30, 2026 · @Max

Maya's town sprite is 48×64 px pixel art in four directions, built from the base character image. Start with four standing frames, then animate.

## Likeness check

The base image shows carousel dots at the bottom, the kind a social media post (Instagram) has. If it's your own generated image saved from your account, that's fine. If it came from someone else's post, don't base Maya on it: an adult game can't use a real person's likeness without their consent.

Either way, give Maya a clearly stylized face in her dialogue portraits rather than a photo-real one. AI image generators sometimes produce faces close to real people, and a stylized face gives the game its own identity. At 48×64 px the sprite itself is too small for this to matter.

## What carries over into the sprite

At 48×64 px, the sprite shows Maya's silhouette and her big color areas. Her look comes down to five things:

| Trait | In the base image | In pixels |
| --- | --- | --- |
| Hair | Very long, straight, platinum blonde, past her waist | Her signature, especially from the back; add sway in the walk |
| Dress | Short grey-and-white checked slip dress, black lace neckline trim, small black bow at center | Light grey with a faint darker grid or dithering; 1 px black trim, 2–3 px bow |
| Straps | Thin black shoulder straps | 1 px black lines |
| Stockings | Black sheer thigh-highs | Dark charcoal with a darker band at the top |
| Shoes | Black strappy platform heels | A chunky black block at the feet |

**Animation notes**

- Heels mean a shorter stride with some hip sway, not a sneaker jog. That alone gives her personality.
- The base image is a seated pose. All sprite work starts from a neutral standing pose.
- In the platformer levels, the heels are a free joke: she does parkour in platform heels like it's nothing, or kicks them off at the start of each level.

## Starting palette

Approximate values picked from the base image; the artist should tune them against the town's tileset.

| Part | Light | Mid | Shadow |
| --- | --- | --- | --- |
| Hair | `#F4ECD8` | `#E0CFA8` | `#B39C70` |
| Skin | `#F3D2C1` | `#E0AE98` | `#B98270` |
| Dress | `#E2E2E6` | `#A9A9B3` | `#6E6E7A` |
| Stockings | `#4A4048` | `#2E2A30` | `#1A1A1F` |
| Shoes, trim, bow | `#2A2A2E` | `#1A1A1F` | `#0E0E10` |
| Accent (lips) | `#D9666E` |  |  |

## Brief for an artist or AI sprite tool

Copy this as is, and attach the palette above:

> Pixel art character sprite, 48×64 px per frame, top-down ¾ view (Stardew Valley / Eastward style), transparent background, limited palette (attached). Adult woman, very long straight platinum-blonde hair reaching her waist, short light-grey checked slip dress with thin black straps, black lace neckline trim and a small black bow, black sheer thigh-high stockings, black strappy platform heels. First deliverable: a standing pose facing down, up, left and right, consistent proportions in all four. Then: idle (4 frames) and walk cycle (8 frames) per direction, with a short heel stride, slight hip sway and hair swaying. Export as an Aseprite file or a PNG sheet plus JSON.

**Delivery order**

1. Four standing frames (down, up, left, right). Approve these before anything else; this is where the artist's time pays off most.
2. Idle, 4 frames per direction.
3. Walk, 8 frames per direction.
4. Later, for the platformer levels: side-view run, jump and fall.

The game doesn't wait on this: the prototype starts with a placeholder Maya and swaps in the real sprite when it's ready.
