import './book.css'
import { drawCat, drawGem, drawRat } from './art'
import { drawPickup } from './pickupArt'
import { icon } from './icons'
import { balance, cats, guardians, rats, rules } from './rules'
import type { Cat, Rat } from './rules'

const visitors: Rat[] = ['nibbler', 'skitter', 'slinger', 'guard', 'bellcap', 'regent']
const keys = (label: string) => '<kbd>' + label + '</kbd>'
const percent = (amount: number) => Number((amount * 100).toFixed(2)) + '%'
const illustration = (sprite: string, label: string) =>
  '<canvas data-book-sprite="' + sprite + '" width="64" height="48" role="img" aria-label="' + label + '"></canvas>'

const elements = [
  { name: 'Fire', color: '#da8968', glyph: 'M0 -12 C5 -5 3 -4 4 -2 Q8 -4 7 -7 Q15 8 5 12 Q7 7 1 3 Q2 9 -3 11 Q-13 5 -6 -3 Q-5 0 -4 1 Q0 -3 0 -12Z', text: `Ignite a rat for ${balance.burnDuration} seconds. Another hit refreshes the burn and keeps the stronger damage.` },
  { name: 'Lightning', color: '#d9b86b', glyph: 'M0 -12H8L2 -3H9L-5 13L-2 3H-8Z', text: `A hit has a ${percent(balance.lightningChance)} chance to arc to a nearby rat for ${percent(balance.lightningFraction)} damage. Each attack or cast can jump once.` },
  { name: 'Ice', color: '#86bdcb', glyph: 'M0 -12L3 -7L1.5 -3L5 -5L9 -5L7 -1L3 0L7 2L9 6L4 5L1.5 3L3 7L0 12L-3 7L-1.5 3L-5 5L-9 5L-7 1L-3 0L-7 -2L-9 -6L-4 -5L-1.5 -3L-3 -7Z', text: `Slow an enemy’s movement by ${percent(balance.iceSlow)} for ${balance.iceDuration} seconds. Each new hit refreshes the slow.` },
  { name: 'Poison', color: '#a2b580', glyph: 'M-4 -11H4V-8H3V-5Q3 -3 7 1Q13 11 3 11H-3Q-13 11 -7 1Q-3 -3 -3 -5V-8H-4ZM-5 3Q-4 7 -1 7Q-2 4 -5 3Z', text: `Weaken the target for ${balance.poisonDuration} seconds. Its attacks deal ${percent(balance.poisonReduction)} less damage. Repeated hits refresh the effect.` },
] as const

const chapters = [
  { title: 'The first watch', plate: 'The garden patrol', caption: 'Keep moving while your weapon attacks the nearest rat in range.', note: 'Defeat the Regent at 10:00 to clear a round. Keep your build for a harder round or end your watch to post your score.' },
  { title: 'Meet the guardians', plate: 'Six garden guardians', caption: 'Each guardian carries a different weapon and an active skill.', note: 'Bolts, seeds, drops and thorns can each hit three different rats. Bell swings and star impacts have their own areas of effect.' },
  { title: 'Gems and supplies', plate: 'From rat to reward', caption: 'Defeat a rat, collect its mint gem, then choose a reward when your XP bar fills.', note: 'Gems stay where they fall. Circle the horde and return when the route is clear.' },
  { title: 'The fifth level', plate: 'Weapon enchantments', caption: 'At level 5, give your basic attack and active skill one element for the rest of the watch.', note: 'Choose an enchantment with a click or the 1–4 keys, then take the usual three-card reward. Extra levels wait in order.' },
  { title: 'Reading the rats', plate: 'Inside a charge lane', caption: 'Leave the amber lane before the charge. Attack while the guard recovers.', note: 'Every rat you defeat adds points across rounds. Open the Leaderboard to see the point values and player rankings.' },
] as const
export const bookPages = chapters.length

const row = (mark: string, name: string, body: string) =>
  '<div class="field-row"><div class="field-mark">' + mark + '</div><div><h4>' + name + '</h4><p>' + body + '</p></div></div>'

function chapterText(page: number): string {
  if (page === 0) {
    return [
      row(icon('paw'), 'Move', keys('W A S D') + ' or the arrow keys move your guardian. Walk around planters and hedges.'),
      row(icon('star'), 'Cast a skill', keys('E') + ' or the skill button casts when its cooldown reads Ready.'),
      row(icon('wind'), 'Dodge', keys('Space') + ` or the Dodge button dashes in your movement direction. Dodge recharges in ${rules.dodgeCooldown} seconds.`),
      row(icon('pause'), 'Pause and inspect', keys('Esc') + ' or the pause button stops the watch. Open Stats to see your current build.'),
      row(icon('clock'), 'Change speed', 'Click 1× / 2× in the HUD. At 2×, the garden clock, enemies, attacks and cooldowns run twice as fast.'),
    ].join('')
  }
  if (page === 1) {
    const descriptions: Record<Cat, string> = {
      ember: 'Moonbolt seeks the nearest rat. Starfall marks a cluster, then lands a meteor. An empty garden sends it ahead of your last aim.',
      mochi: 'Seedshot fires a rapid stream of seeds. Seedstorm sends a broad fan along your last aim, initially east.',
      pepper: 'Bell swing sweeps nearby rats. Bellquake pushes minions and elites away in a ring centered on Pepper.',
      lyra: 'Falling Star marks a small circle and strikes up to two rats at base size. Meteor Shower scatters quick impacts around Lyra.',
      clover: `Dewdrop seeks the nearest rat. Stay in Healing Bloom to recover ${percent(balance.bloomHealPerSecond)} of max health per second for ${balance.bloomDuration} seconds.`,
      briar: `Thornshot slows by ${percent(balance.thornSlow)} for ${balance.thornDuration}s. Move during Bramble Trail to trap and damage rats. Bosses take damage but can move.`,
    }
    return guardians.map(id => row(illustration(id, cats[id].name), cats[id].name + ' · ' + cats[id].weapon, descriptions[id])).join('')
  }
  if (page === 2) {
    return [
      row(illustration('gem', 'Mint XP gem'), 'XP gem', `Walk near gems to gain XP. Combat pauses for rewards. Every ${balance.healEveryLevels} levels, you recover ${percent(balance.levelHealFraction)} of maximum HP.`),
      row(illustration('health', 'Coral satchel with a cream cross'), 'Health pack', `Each fallen rat has a ${percent(balance.healthChance)} chance to drop a pack. Collect it to restore ${percent(balance.healthFraction)} of maximum HP, up to full health.`),
      row(illustration('magnet', 'Violet horseshoe magnet'), 'XP magnet', `Collects all XP gems on the map. Each fallen rat has a separate ${percent(balance.magnetChance)} chance to drop one.`),
      row(icon('gem'), 'Choose a reward', 'Click a card or press ' + keys('1') + ', ' + keys('2') + ' or ' + keys('3') + '. Read its exact gain. Extra Projectiles adds one per pick, up to five. Skill upgrades improve area and cooldown together.'),
    ].join('')
  }
  if (page === 3) {
    return elements.map(e => row('<svg class="field-element" viewBox="-15 -15 30 30" aria-hidden="true"><path fill="' + e.color + '" stroke="#65594c" stroke-width="1.2" d="' + e.glyph + '"/></svg>', e.name, e.text)).join('')
  }
  const descriptions: Record<Rat, string> = {
    nibbler: 'A slow chaser. Lead it away from dropped gems.',
    skitter: 'A fast flanker. Leave a route open at your side.',
    slinger: 'Aims from range. Sidestep its marked pebble shot.',
    guard: 'At 3:00, an armored elite charges a marked lane.',
    bellcap: 'At 5:00, escape its stomp or slip between the gaps in its ring.',
    regent: 'At 10:00, dodge its charge and sweeping volleys. Strike during recovery.',
  }
  return visitors.map(id => row(illustration(id, rats[id].name), rats[id].name, descriptions[id])).join('')
}

export function bookHTML(page: number) {
  const chapter = chapters[page] ?? chapters[0]
  return `<article class="field-book">
    <header class="field-cover"><span>${icon('book')} Whiskerwatch</span><h2 id="dialogTitle">How to Play</h2><button class="field-close" data-act="close" aria-label="Close How to Play">${icon('close')}</button></header>
    <div class="field-spread"><section class="field-leaf field-plate"><h3>${chapter.plate}</h3>
      <figure><canvas data-book-scene width="320" height="200" role="img" aria-label="${chapter.plate}"></canvas><figcaption>${chapter.caption}</figcaption></figure>
      <p class="field-note">${icon(page === 3 ? 'star' : page === 2 ? 'gem' : 'moon')}<span>${chapter.note}</span></p></section>
      <section class="field-leaf field-copy"><h3>${chapter.title}</h3><div class="field-rows">${chapterText(page)}</div></section></div>
    <footer class="field-footer"><button data-act="book-prev" aria-keyshortcuts="ArrowLeft" ${page === 0 ? 'disabled' : ''}>${keys('←')} Previous</button>
      <span aria-live="polite">Chapter ${page + 1} of ${bookPages}</span>
      ${page + 1 < bookPages ? '<button data-act="book-next" aria-keyshortcuts="ArrowRight">Next ' + keys('→') + '</button>' : '<button data-act="close" aria-keyshortcuts="Escape">Close book</button>'}</footer>
  </article>`
}

type Brush = CanvasRenderingContext2D
const tau = Math.PI * 2
function ellipse(c: Brush, x: number, y: number, rx: number, ry: number, fill: string) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, tau); c.fill()
}
function trail(c: Brush, path: string, color: string, dashed = false, width = 1.5) {
  c.save()
  c.strokeStyle = color; c.lineWidth = width
  c.lineCap = 'round'; c.lineJoin = 'round'
  if (dashed) c.setLineDash([3, 5])
  c.stroke(new Path2D(path)); c.restore()
}
function actor(c: Brush, cat: Cat, x: number, y: number, scale: number, angle = 0) {
  c.save(); c.translate(x, y); c.scale(scale, scale)
  drawCat(c, cat, 0, 0, angle, .5, .65, .35)
  c.restore()
}
function enemy(c: Brush, rat: Rat, x: number, y: number, scale: number) {
  c.save(); c.translate(x, y); c.scale(scale, scale)
  drawRat(c, rat, 0, 0, Math.PI, .6, 0)
  c.restore()
}
function leafSpray(c: Brush, x: number, y: number, angle: number, size: number) {
  c.save(); c.translate(x, y); c.rotate(angle); c.scale(size, size)
  trail(c, 'M0 0Q-5 -23 5 -45', '#708771', false, 1.6)
  for (let n = 0; n < 4; n++) {
    c.save(); c.translate(-1 + n * .7, -5 - n * 9)
    c.scale(n % 2 ? -1 : 1, 1)
    c.fillStyle = n % 2 ? '#718475' : '#627d70'
    c.fill(new Path2D('M0 0Q-9 0 -12 -10Q-4 -9 0 0Z'))
    c.restore()
  }
  c.restore()
}
function plate(c: Brush) {
  const grad = c.createLinearGradient(0, 0, 0, 200)
  grad.addColorStop(0, '#344b54'); grad.addColorStop(.65, '#455e60'); grad.addColorStop(1, '#526b65')
  c.fillStyle = grad; c.fillRect(0, 0, 320, 200)
  for (let n = 0; n < 94; n++) {
    const x = (17 + n * 109) % 319, y = (n * n * 7 + n * 43 + 11) % 193
    ellipse(c, x, y, n % 4 ? 1 : 2.5, n % 4 ? .65 : .9, n % 2 ? '#728176' : '#5f7470')
  }
  for (const [x, y, a, s] of [[4, 197, -.2, .85], [9, 201, .77, 1.14], [308, 201, -.70, 1.15], [319, 201, -.20, 1.2], [302, 4, 2.39, .59], [9, -2, -2.8, .73]]) {
    leafSpray(c, x, y, a, s)
  }
}
function paintScene(c: Brush, page: number, cat: Cat) {
  plate(c)
  if (page === 0) {
    trail(c, 'M44 132Q68 158 113 143Q147 129 170 148', '#d5ce97', true, 2)
    trail(c, 'M165 140L172 149L161 151', '#d5ce97')
    actor(c, cat, 87, 117, 1.74)
    enemy(c, 'nibbler', cat === 'pepper' ? 166 : 251, 89, 1.4)
    enemy(c, 'nibbler', 275, 126, 1)
    if (cat === 'pepper') {
      trail(c, 'M140 69Q166 88 145 124', '#99dbc5', false, 3.5)
      trail(c, 'M150 73Q167 92 155 111', '#eddaa6')
    } else if (cat === 'lyra') {
      c.strokeStyle = '#9fe5d8'; c.beginPath(); c.ellipse(246, 95, 28, 9, 0, 0, tau); c.stroke()
      trail(c, 'M265 24L252 58 M269 29L259 54', '#c0e2e3', false, 2)
      c.fillStyle = '#f3d284'; c.fill(new Path2D('M251 52L253 59L260 61L254 64L252 71L249 65L242 63L248 60Z'))
    } else if (cat === 'briar') {
      trail(c, 'M135 99L198 87', '#b2d774', true, 2)
      c.fillStyle='#ffdf80'; c.fill(new Path2D('M190 84L211 85L190 94L194 89Z'))
    } else if (cat === 'mochi') {
      for (let i = 0; i < 3; i++) ellipse(c, 151 + i * 25, 100 - i * 4, 4.2, 2.1, '#c7e1a2')
    } else {
      trail(c, 'M129 98Q161 80 191 84', '#99d7c4', true, 2)
      ellipse(c, 194, 83, 7, 3.2, '#ace4d0')
    }
  } else if (page === 1) {
    for (let i = 0; i < guardians.length; i++) {
      const x = 55 + (i % 3) * 99, y = 66 + Math.floor(i / 3) * 90
      ellipse(c, x, y + 8, 41, 10, '#687a70')
      actor(c, guardians[i], x, y, 1.33, i % 3 === 2 ? Math.PI : 0)
    }
  } else if (page === 2) {
    enemy(c, 'nibbler', 65, 66, 1.45)
    trail(c, 'M113 62Q143 49 169 62 M164 53L173 63L161 64', '#e3cd99', true)
    c.save(); c.translate(224, 62); c.scale(2.3, 2.3); drawGem(c, 0, 0, 6, .2); c.restore()
    actor(c, cat, 76, 150, 1.4)
    for (const [x, y] of [[113, 130], [146, 115], [177, 100]]) drawGem(c, x, y, 4, .4)
    trail(c, 'M117 153Q152 161 178 148 M168 149L179 147L174 156', '#a5d5bb', true)
    for (let i = 0; i < 3; i++) {
      const x = 211 + i * 26, y = 145, tint = ['#e9d9af', '#a3c6a4', '#9bbdd0'][i]
      c.fillStyle = '#34484a'; c.fillRect(x - 11, y - 18, 22, 36)
      c.strokeStyle = tint; c.strokeRect(x - 11, y - 18, 22, 36)
      c.save(); c.translate(x, y - 6); c.rotate(Math.PI / 4)
      c.fillStyle = tint; c.fillRect(-2.6, -2.6, 5.2, 5.2); c.restore()
      c.fillStyle = tint; c.font = 'bold 11px Georgia'; c.textAlign = 'center'; c.fillText(String(i + 1), x, y + 11)
    }
  } else if (page === 3) {
    for (let i = 0; i < elements.length; i++) {
      const e = elements[i], x = 56 + i * 69, y = 71
      ellipse(c, x, y, 24, 26, '#30464b')
      c.save(); c.translate(x, y); c.scale(1.4, 1.4)
      c.fillStyle = e.color; c.fill(new Path2D(e.glyph)); c.restore()
      trail(c, 'M' + x + ' 101Q' + x + ' 111 161 130', '#bbc096', true, .8)
    }
    actor(c, cat, 161, 157, 1.3)
  } else {
    c.fillStyle = 'rgba(241,171,86,.19)'; c.fillRect(23, 76, 217, 41)
    c.save(); c.strokeStyle = '#f3ba71'; c.setLineDash([7, 5]); c.lineWidth = 1.6; c.strokeRect(23, 76, 217, 41); c.restore()
    enemy(c, 'guard', 251, 102, 1.35)
    trail(c, 'M92 111Q102 149 148 157 M139 151L150 158L139 162', '#e8d69d', true, 2)
    actor(c, cat, 75, 105, 1.4)
  }
}

function brush(canvas: HTMLCanvasElement, w: number, h: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  const c = canvas.getContext('2d')!
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  return c
}
/** Call after the new spread has been mounted in the dialog. */
export function paintBook(page: number, cat: Cat) {
  const scene = document.querySelector<HTMLCanvasElement>('[data-book-scene]')
  if (!scene) return
  paintScene(brush(scene, 320, 200), page, cat)
  for (const canvas of document.querySelectorAll<HTMLCanvasElement>('[data-book-sprite]')) {
    const id = canvas.dataset.bookSprite!
    const c = brush(canvas, 64, 48)
    if (guardians.includes(id as Cat)) actor(c, id as Cat, 33, 32, .96)
    else if (visitors.includes(id as Rat)) enemy(c, id as Rat, 33, 28, id === 'regent' ? .55 : id === 'bellcap' ? .65 : .91)
    else {
      c.translate(32, 23); c.scale(1.7, 1.7)
      if (id === 'gem') drawGem(c, 0, 0, 10, 0)
      else if (id === 'health' || id === 'magnet') drawPickup(c, id, 0, 0, 0)
    }
  }
}
