# Whiskerwatch

Choose Ember, Mochi, Pepper, Lyra, Clover or Briar and defend the Moonlit Garden. The Rat Regent arrives ten minutes into each round. Defeat the Regent to finish your watch or start another round at full health. Your upgrades, enchantment, level, XP and points carry over. The arena resets and rats become stronger and faster each round.

On GitHub Pages, end your watch from the pause menu or after a victory to post your score under a public nickname. Defeat also opens the score form. The Leaderboard shows scores across all rounds and lists the points for each enemy. The game works offline, with score posting available on the hosted game.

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
| Enchant at level 5 | Click an element or press 1–4 |
| Change simulation speed | Click 1× or 2× in the HUD |
| Read How to Play | Open the book from the main menu or pause menu. Use the page buttons or arrow keys |
| View guardian stats | Click Stats in the HUD or pause menu |

Walk near mint gems to collect XP. At level 5, choose an element before taking the ordinary reward. Each level earned from excess XP gets its own choice. Combat stays paused throughout. You recover 10% of maximum HP at levels 5, 10, 15 and every fifth level after that. Health packs have a 1% drop chance and restore 20% of maximum HP.

**XP Magnet** — Collects all XP gems on the map. Each defeated rat has an independent 0.5% chance to drop one.

## GitHub Pages

The included Pages workflow builds the game from source on pushes to `main`. Select **GitHub Actions** as the repository's Pages publishing source. The **Publish Whiskerwatch** workflow supports manual runs as well.

## Game settings

`src/rules.ts` defines weapons, enemy scaling, pickups, elemental effects, and reward rolls. Bolts and seeds can each hit three distinct rats. Extra Projectiles adds one basic shot or falling star per pick, up to five bonus stacks. Astral Dial reduces cooldown and increases skill area together. Percentage rewards add to base stats.
