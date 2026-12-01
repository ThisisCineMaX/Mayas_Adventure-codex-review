import type { RawContent } from './registry';

/** A minimal, fully valid content set for tests. Each call returns a fresh deep copy. */
export function validRaw(): RawContent {
  return structuredClone({
    npcs: {
      'npcs/sam.json': { id: 'sam', name: 'Sam', role: 'target', sprite: 'hero', tint: '#FF00AA', dialogue: 'sam', gifts: { loved: ['coffee'] } },
    },
    dialogues: {
      'dialogue/sam.json': {
        id: 'sam',
        entries: [{ if: [{ type: 'questDone', quest: 'q' }], node: 'after' }, { node: 'hello' }],
        nodes: {
          hello: { speaker: 'sam', text: 'Hi.', next: 'pitch' },
          pitch: {
            speaker: 'maya',
            text: 'Pose?',
            choices: [
              { text: 'Yes', next: 'yes', if: [{ type: 'notFlag', flag: 'agreed' }] },
              { text: 'No', next: null },
            ],
          },
          yes: {
            speaker: 'sam',
            text: 'Fine.',
            effects: [
              { type: 'setFlag', flag: 'agreed' },
              { type: 'startQuest', quest: 'q' },
              { type: 'startShoot', shoot: 's' },
            ],
          },
          after: { speaker: 'glorp', text: 'Done.' },
        },
      },
    },
    quests: {
      'quests/q.json': {
        id: 'q',
        title: 'Q',
        giver: 'sam',
        steps: [
          { id: 'a', hint: 'Do a.', nudge: 'Look closer at a.', completeWhen: [{ type: 'flag', flag: 'a_done' }], onComplete: [{ type: 'setFlag', flag: 'after_a' }] },
          { id: 'b', hint: 'Do b.', completeWhen: [{ type: 'shootStars', shoot: 's', min: 1 }] },
        ],
      },
    },
    shoots: {
      'shoots/s.json': {
        id: 's',
        npc: 'sam',
        background: 'bg',
        shots: 3,
        subject: {
          sprite: 'hero',
          scale: 3,
          box: { w: 72, h: 168 },
          focus: { x: 36, y: 30 },
          path: [{ x: 100, y: 100 }, { x: 200, y: 100 }],
          speed: 40,
        },
        poses: [
          { state: 'pose', cue: 'POSE', quality: 1, durationMs: [900, 1400], weight: 3, moves: false },
          { state: 'blink', cue: '-_-', quality: 0, durationMs: [150, 250], weight: 1, moves: true },
        ],
        viewfinder: { aspect: 1.5, widths: [360, 260, 180], speed: 220 },
        scoring: {
          weights: { framing: 0.5, timing: 0.5 },
          framing: { thirds: 0.5, fill: 0.5, idealFill: 0.4 },
          thresholds: { two: 0.6, three: 0.82 },
        },
        reviews: { '0': 'zero', '1': 'one', '2': 'two', '3': 'three' },
        pay: [0, 40, 90, 200],
        reviewer: 'glorp',
        reveal: { '1': 'reveal_1', '2': 'reveal_2', '3': 'reveal_3' },
      },
    },
    cutscenes: {
      'cutscenes/intro.json': {
        id: 'intro',
        background: 'bg',
        actors: [
          { id: 'glorp', sprite: 'hero', x: 100, y: 200, facing: 'left', tint: '#8FBF6A' },
          { id: 'maya', sprite: 'hero', x: 300, y: 200, facing: 'right', scale: 2 },
        ],
        dialogue: 'sam',
        then: 'town',
      },
    },
    sprites: {
      'sprites/hero.json': {
        id: 'hero',
        texture: 'hero_tex',
        frameWidth: 48,
        frameHeight: 64,
        body: { w: 20, h: 10, offsetX: 14, offsetY: 52 },
        animations: { 'idle-down': { frames: [0], fps: 1 }, 'walk-down': { frames: [1, 2], fps: 8 } },
      },
    },
    items: {
      'items/coffee.json': { id: 'coffee', name: 'Coffee', description: 'Hot.', icon: 'icon_placeholder', tint: '#6F4E37', price: 5 },
      'items/truffle.json': { id: 'truffle', name: 'Truffle', description: 'Fancy.', icon: 'icon_placeholder', key: true },
    },
    shops: {
      'shops/kiosk.json': { id: 'kiosk', name: 'Kiosk', stock: [{ item: 'coffee' }] },
    },
    contracts: {
      'contracts/c1.json': {
        id: 'c1',
        place: 'old_harbor',
        title: 'Old Harbor',
        targets: ['sam'],
        bonus: 150,
        reward: [{ type: 'giveItem', item: 'truffle' }, { type: 'setFlag', flag: 'c1_reward' }],
      },
    },
    places: {
      'places/old_harbor.json': { id: 'old_harbor', name: 'Old Harbor', map: 'map', kind: 'outdoor' },
    },
    assets: {
      images: {
        icon_placeholder: 'assets/icon.png',
        bg: 'assets/bg.png',
        bg_pier_placeholder: 'assets/bg_pier.png',
        portrait_maya: 'assets/portrait_maya.png',
        portrait_glorp: 'assets/portrait_glorp.png',
        reveal_1: 'assets/reveal_1.png',
        reveal_2: 'assets/reveal_2.png',
        reveal_3: 'assets/reveal_3.png',
      },
      spritesheets: { hero_tex: 'assets/hero.png' },
      tilesets: { tiles: 'assets/tiles.png' },
      tilemaps: { map: 'assets/map.json' },
    },
    tuning: {
      player: { walkSpeed: 90 },
      interact: { range: 28, cooldownMs: 150 },
      dialogue: { charsPerSecond: 45 },
      shoot: { flashMs: 120, reviewHoldMs: 900, developMs: 2600, shakeCut: 0.15, hurryScale: 4, leaveGraceMs: 400 },
      reveal: {
        slideMs: 560,
        popHoldMs: 450,
        restMs: 420,
        starsBeforeMs: 260,
        starStaggerMs: 280,
        portraitSlideMs: 320,
        payBeforeMs: 260,
        payCountMs: 900,
        hintBeforeMs: 350,
        hintBlinkMs: 520,
      },
      hud: { moneyCountMs: 600, moneyBumpMs: 260, toastMs: 1100 },
      place: { fadeMs: 250 },
      hearts: { pointsPerHeart: 100, max: 5, loved: 40, liked: 15, neutral: 5, hated: -20, chat: 5 },
      economy: { rentAmount: 150, rentEveryDays: 7, hintPrice: 10 },
    },
    speakers: {
      maya: { name: 'Maya', portrait: 'portrait_maya', blip: 560 },
      glorp: { name: 'Mr. Glorp', portrait: 'portrait_glorp', blip: 110 },
    },
    sfx: Object.fromEntries(
      ['shutter', 'flash', 'star', 'cash', 'select', 'confirm', 'deny', 'develop', 'blip'].map((n) => [
        n,
        { wave: 'square', freq: [440, 220], durationMs: 100, volume: 0.2 },
      ]),
    ),
    world: { start: { place: 'old_harbor', spawn: 'player', money: 25 } },
    ui: {
      title: { name: 'Title', tagline: 'Tag.', pressKey: 'Press Space', continue: 'Continue', newGame: 'New game', saveBroken: 'Broken.' },
      ageGate: { question: 'Adult?', details: 'Details.', yes: 'Yes', no: 'No', refused: 'Go away.' },
      shoot: {
        controls: 'Controls',
        framing: 'FRAMING',
        timing: 'TIMING',
        quote: '"{text}"',
        backToTown: 'Space: back to town',
        shakeIt: 'Shake it!',
        developing: 'Developing...',
        paid: 'Paid {amount}$',
        unpaid: 'UNPAID',
      },
      town: {
        money: '{amount}$',
        albumHint: 'Tab: album',
        day: 'Day {day} {weekday}',
        weekdays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
        slept: 'Day {day} {weekday}',
        sleptBroke: 'Day {day} {weekday} broke',
        rentPaid: 'Paid {amount}$',
        rentOwed: 'Owe {amount}$',
        rentDebt: 'Debt {amount}$',
      },
      album: { title: 'Album', locked: '???', empty: 'Nothing yet', closeHint: 'Esc: close', counter: '{page} / {total}' },
      bag: { title: 'Bag', empty: 'Empty', giveHint: 'Give to {name}', closeHint: 'Esc: close', keyItem: 'Key item', confirmGive: 'Give {item} to {name}?' },
      shop: { broke: 'Broke', owned: 'Own {count}', price: '{amount}$', money: '{amount}$', buyHint: 'Space: buy', empty: 'Empty', closeHint: 'Esc: close' },
      board: {
        title: 'Board',
        contract: '{shot} / {total}',
        giver: 'From {name}',
        buyNudge: 'H: hint {amount}$',
        nudgeBought: 'Hint bought',
        noNudge: 'No hint',
        broke: 'Broke',
        empty: 'Empty',
        closeHint: 'Esc: close',
      },
      gift: {
        loved: '{name} loves {item}',
        liked: '{name} likes {item}',
        neutral: '{name} takes {item}',
        hated: '{name} hates {item}',
        already: '{name} had a gift',
        key: '{item} is not a gift',
        none: 'Nothing',
      },
      sound: { on: 'Sound on', off: 'Sound off' },
      errors: { header: 'CONTENT ERRORS' },
    },
  });
}
