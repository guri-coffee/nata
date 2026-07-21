import test from 'node:test';
import assert from 'node:assert/strict';
import { makeUnit, makeBattle, stepTurn, rotate, enemyWantsRotate } from '../js/engine.js';
import { PARTY, STAGES, CLASSES, MONSTERS } from '../js/data.js';

// 決定的な擬似乱数 (mulberry32)
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const POS = {
  p1: ['front', 0], p2: ['front', 1], p3: ['front', 2],
  p4: ['mid', 1], p7: ['mid', 2], p5: ['back', 1], p6: ['back', 2],
};

function makeAllies() {
  return PARTY.map((m) => {
    const [row, col] = POS[m.id];
    return makeUnit({ ...m, side: 'ally', row, col, lvl: 1 });
  });
}

function makeStageBattle(stageIdx) {
  const stage = STAGES[stageIdx];
  const enemies = stage.units.map(([cls, col, row], i) =>
    makeUnit({ id: `e${i}`, cls, side: 'enemy', row, col, lvl: stage.lvl }));
  return makeBattle(makeAllies(), enemies);
}

test('全職業・全モンスターの列行動が定義されている', () => {
  for (const [key, def] of [...Object.entries(CLASSES), ...Object.entries(MONSTERS)]) {
    for (const row of ['front', 'mid', 'back']) {
      assert.ok(def.rows[row], `${key} の ${row} 行動が未定義`);
      assert.ok(typeof def.rows[row].action === 'string');
    }
  }
});

test('rotate: 前列→後列、中列→前列、後列→中列に循環する', () => {
  const allies = makeAllies();
  const before = new Map(allies.map((u) => [u.id, u.row]));
  rotate(allies);
  const expect = { front: 'back', mid: 'front', back: 'mid' };
  for (const u of allies) {
    assert.equal(u.row, expect[before.get(u.id)]);
  }
  rotate(allies); rotate(allies);
  for (const u of allies) assert.equal(u.row, before.get(u.id), '3回転で元の列に戻る');
});

test('stepTurn: ダメージが発生しログが残る', () => {
  const b = makeStageBattle(0);
  const rng = seeded(42);
  stepTurn(b, false, rng);
  assert.equal(b.turn, 2);
  assert.ok(b.log.length > 1);
  const totalEnemyHp = b.enemies.reduce((s, u) => s + u.hp, 0);
  const totalEnemyMax = b.enemies.reduce((s, u) => s + u.maxHp, 0);
  assert.ok(totalEnemyHp < totalEnemyMax, '敵にダメージが入っている');
});

test('後列のユニットは毎ターン回復する', () => {
  const b = makeStageBattle(0);
  const rng = seeded(7);
  const priest = b.allies.find((u) => u.cls === 'priest');
  priest.hp = 10;
  assert.equal(priest.row, 'back');
  stepTurn(b, false, rng);
  assert.ok(priest.hp > 10, '後列回復が働く');
});

test('回転指示で味方全体の列が実際に移動する', () => {
  const b = makeStageBattle(0);
  const rng = seeded(3);
  const knight = b.allies.find((u) => u.cls === 'knight');
  assert.equal(knight.row, 'front');
  stepTurn(b, true, rng);
  assert.equal(knight.row, 'back');
});

test('敵AI: 前列が消耗すると回転を選ぶ', () => {
  const b = makeStageBattle(1);
  for (const u of b.enemies) if (u.row === 'front') u.hp = Math.round(u.maxHp * 0.2);
  assert.equal(enemyWantsRotate(b, seeded(1)), true);
});

test('全滅判定: 敵が全滅すると勝利で終了する', () => {
  const b = makeStageBattle(0);
  const rng = seeded(9);
  for (const u of b.enemies) u.hp = 1;
  let guard = 0;
  while (!b.over && guard++ < 50) stepTurn(b, false, rng);
  assert.equal(b.over, true);
  assert.equal(b.winner, 'ally');
});

test('キャンペーン全ステージがAI操作でも破綻なく終局する', () => {
  for (let s = 0; s < STAGES.length; s++) {
    const b = makeStageBattle(s);
    const rng = seeded(100 + s);
    let guard = 0;
    while (!b.over && guard++ < 400) {
      // 簡易プレイヤー戦略: 前列の平均HPが下がったら回転
      const front = b.allies.filter((u) => u.alive && u.row === 'front');
      const avg = front.length ? front.reduce((x, u) => x + u.hp / u.maxHp, 0) / front.length : 0;
      stepTurn(b, avg < 0.5, rng);
    }
    assert.equal(b.over, true, `ステージ${s + 1}が400ターン以内に終局する`);
    assert.ok(['ally', 'enemy'].includes(b.winner));
  }
});
