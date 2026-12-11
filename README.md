# Whiskerwatch

Choose Ember, Mochi, or Pepper and defend the Moonlit Garden. The Rat Regent arrives ten minutes into each watch. Defeat the Regent to win.

## Play locally

Open `dist/index.html` in a desktop browser. Keep the files inside the `dist` folder together. The artwork, game code, and synthesized audio all run locally.

To run the TypeScript project, use Node.js 22 or later from this directory.

```sh
npm install
npm run dev
```

Open the local address printed by Vite. Run `npm run build` to check the TypeScript and recreate the offline release in `dist`.

## Controls

| Action | Input |
| --- | --- |
| Select guardian | Click a card or use the left and right arrows |
| Begin watch | Enter or the gold button |
| Move | WASD or arrow keys |
| Basic attack | Automatic when a rat is in range |
| Weapon skill | E |
| Dodge | Space |
| Pause or resume | Escape |
| Claim an upgrade | Click a card or press 1, 2, or 3 |

Walk near mint gems to collect XP. Time and combat freeze for every upgrade choice. The field guide explains each weapon's fallback aim and the warnings for elite and boss attacks.

## GitHub Pages

The included Pages workflow builds the game from source on pushes to `main`. Select **GitHub Actions** as the repository's Pages publishing source. The **Publish Whiskerwatch** workflow supports manual runs as well.

## Game settings

`src/rules.ts` defines the arena, weapons, enemy stats, spawn budget, encounter times, upgrade pool, caps, and rarity rolls. Percentage upgrades add to base stats. Pierce uses a discrete gain table of 1, 1, 2, 2, 3, and 4 targets across the six tiers. Healing and capped bonuses show the actual amount available on the card.
