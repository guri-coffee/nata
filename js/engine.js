// ローテーションバトルの純粋ロジック。ブラウザ/Node 両対応 (DOM 非依存)。
import { CLASSES, MONSTERS, ROWS, ROW_LABEL } from './data.js';

const REGEN_RATE = 0.08; // 後列にいるユニットは毎ターン最大HPの8%回復
const GUARD_REDUCTION = 0.4; // 護衛による同ライン被ダメージ軽減率

export function makeUnit({ id, name, cls, side, row, col, lvl = 1 }) {
  const def = side === 'ally' ? CLASSES[cls] : MONSTERS[cls];
  const scale = 1 + 0.12 * (lvl - 1);
  const s = (v) => Math.round(v * scale);
  return {
    id, name: name ?? def.name, cls, icon: def.icon,
    clsName: def.name ?? name, rows: def.rows,
    side, row, col,
    maxHp: s(def.base.hp), hp: s(def.base.hp),
    atk: s(def.base.atk), def: s(def.base.def), spd: def.base.spd,
    alive: true,
  };
}

export function makeBattle(allies, enemies) {
  return {
    allies, enemies, turn: 1, over: false, winner: null,
    debuff: { ally: 0, enemy: 0 }, // 攻撃力低下率 (幻惑系)
    debuffTurns: { ally: 0, enemy: 0 },
    guards: { ally: new Set(), enemy: new Set() },
    log: [],
  };
}

const NEXT_ROW = { front: 'back', mid: 'front', back: 'mid' };

// 隊列回転: 前列→後列、中列→前列、後列→中列
export function rotate(units) {
  for (const u of units) u.row = NEXT_ROW[u.row];
}

function sideUnits(state, side) {
  return side === 'ally' ? state.allies : state.enemies;
}

function foeSide(side) {
  return side === 'ally' ? 'enemy' : 'ally';
}

function aliveIn(units, row) {
  return units.filter((u) => u.alive && u.row === row);
}

// 最前の(生存者がいる)列を返す
function frontmostRow(units) {
  for (const row of ROWS) if (aliveIn(units, row).length) return row;
  return null;
}

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function dealDamage(state, attacker, target, power, rng) {
  const debuff = state.debuff[attacker.side === 'ally' ? 'ally' : 'enemy'];
  let raw = attacker.atk * power * (1 - debuff);
  raw *= 0.85 + rng() * 0.3; // ±15% のゆらぎ
  let dmg = Math.max(1, Math.round(raw - target.def * 0.7));
  const targetSide = target.side === 'ally' ? 'ally' : 'enemy';
  if (state.guards[targetSide].has(target.col) && target.row === 'front') {
    dmg = Math.max(1, Math.round(dmg * (1 - GUARD_REDUCTION)));
  }
  target.hp = Math.max(0, target.hp - dmg);
  if (target.hp === 0) target.alive = false;
  return dmg;
}

function act(state, unit, rng) {
  const behavior = unit.rows[unit.row];
  const foes = sideUnits(state, foeSide(unit.side));
  const friends = sideUnits(state, unit.side);
  const aliveFoes = foes.filter((u) => u.alive);
  if (!aliveFoes.length) return;
  const tag = unit.side === 'ally' ? '' : '敵';
  const name = `${tag}${unit.name}`;

  switch (behavior.action) {
    case 'attack': {
      const row = frontmostRow(foes);
      const target = pick(aliveIn(foes, row), rng);
      const dmg = dealDamage(state, unit, target, behavior.power, rng);
      state.log.push(`${name}の${behavior.label}! ${target.name}に${dmg}ダメージ${target.alive ? '' : '。撃破!'}`);
      break;
    }
    case 'sweep': {
      const row = frontmostRow(foes);
      const targets = aliveIn(foes, row);
      const parts = targets.map((t) => {
        const dmg = dealDamage(state, unit, t, behavior.power, rng);
        return `${t.name}に${dmg}${t.alive ? '' : '(撃破)'}`;
      });
      state.log.push(`${name}の${behavior.label}! ${parts.join('、')}`);
      break;
    }
    case 'volley': {
      const target = pick(aliveFoes, rng);
      const dmg = dealDamage(state, unit, target, behavior.power, rng);
      state.log.push(`${name}の${behavior.label}! ${ROW_LABEL[target.row]}の${target.name}に${dmg}ダメージ${target.alive ? '' : '。撃破!'}`);
      break;
    }
    case 'blast': {
      const target = pick(aliveFoes, rng);
      const dmg = dealDamage(state, unit, target, behavior.power, rng);
      let msg = `${name}の${behavior.label}! ${target.name}に${dmg}ダメージ${target.alive ? '' : '(撃破)'}`;
      const splash = foes.filter((u) => u.alive && u.col === target.col && u !== target);
      for (const s of splash) {
        const d = dealDamage(state, unit, s, behavior.power * 0.5, rng);
        msg += `、${s.name}に${d}${s.alive ? '' : '(撃破)'}`;
      }
      state.log.push(msg);
      break;
    }
    case 'heal': {
      const hurt = friends.filter((u) => u.alive && u.hp < u.maxHp)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (!hurt) {
        state.log.push(`${name}は様子を見ている。`);
        break;
      }
      const amount = Math.round(unit.atk * behavior.power * (0.9 + rng() * 0.2));
      hurt.hp = Math.min(hurt.maxHp, hurt.hp + amount);
      state.log.push(`${name}の${behavior.label}! ${hurt.name}のHPが${amount}回復`);
      break;
    }
    case 'weaken': {
      const foeKey = foeSide(unit.side) === 'ally' ? 'ally' : 'enemy';
      state.debuff[foeKey] = Math.max(state.debuff[foeKey], behavior.power);
      state.debuffTurns[foeKey] = 2;
      state.log.push(`${name}の${behavior.label}! 敵全体の攻撃力が低下した`);
      break;
    }
    case 'guard': {
      const key = unit.side === 'ally' ? 'ally' : 'enemy';
      state.guards[key].add(unit.col);
      state.log.push(`${name}の${behavior.label}! 前方の仲間を守っている`);
      break;
    }
    case 'rest':
    default:
      break;
  }
}

// 敵AI: 前列の消耗が激しければ回転。まれに気まぐれで回転。
export function enemyWantsRotate(state, rng) {
  const enemies = state.enemies.filter((u) => u.alive);
  if (enemies.length <= 1) return false;
  const front = enemies.filter((u) => u.row === 'front');
  if (!front.length) return true;
  const avg = front.reduce((s, u) => s + u.hp / u.maxHp, 0) / front.length;
  if (avg < 0.4) return true;
  return rng() < 0.15;
}

// 1ターン進行。playerRotate: プレイヤーの唯一の指示 (回転するか否か)。
export function stepTurn(state, playerRotate, rng = Math.random) {
  if (state.over) return state;
  state.log.push(`―― 第${state.turn}ターン ――`);

  const enemyRotate = enemyWantsRotate(state, rng);
  if (playerRotate) {
    rotate(state.allies);
    state.log.push('隊長の号令! 隊列が回転した (前列→後列)');
  }
  if (enemyRotate) {
    rotate(state.enemies);
    state.log.push('敵の隊列が回転した');
  }

  state.guards.ally.clear();
  state.guards.enemy.clear();

  // 素早さ順に両軍が行動 (護衛役を先に立たせるため guard を最優先)
  const order = [...state.allies, ...state.enemies]
    .filter((u) => u.alive)
    .sort((a, b) => {
      const ga = a.rows[a.row].action === 'guard' ? 1 : 0;
      const gb = b.rows[b.row].action === 'guard' ? 1 : 0;
      if (ga !== gb) return gb - ga;
      return b.spd - a.spd;
    });

  for (const u of order) {
    if (state.over) break;
    if (!u.alive) continue;
    act(state, u, rng);
    if (!state.enemies.some((e) => e.alive)) { state.over = true; state.winner = 'ally'; break; }
    if (!state.allies.some((a) => a.alive)) { state.over = true; state.winner = 'enemy'; break; }
  }

  if (!state.over) {
    // 後列回復: 休ませる意味を持たせる原作由来のリズム
    for (const u of [...state.allies, ...state.enemies]) {
      if (u.alive && u.row === 'back' && u.hp < u.maxHp) {
        const heal = Math.max(1, Math.round(u.maxHp * REGEN_RATE));
        u.hp = Math.min(u.maxHp, u.hp + heal);
      }
    }
    for (const key of ['ally', 'enemy']) {
      if (state.debuffTurns[key] > 0 && --state.debuffTurns[key] === 0) {
        state.debuff[key] = 0;
      }
    }
  }

  state.turn += 1;
  return state;
}
