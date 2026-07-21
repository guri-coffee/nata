import { CLASSES, PARTY, STAGES } from './data.js';
import { makeUnit, makeBattle, stepTurn } from './engine.js';
import { renderGrid, unitInfoHtml, appendLog, showScreen } from './ui.js';

const $ = (id) => document.getElementById(id);

// ---- キャンペーン状態 ----
let allies = [];      // 隊員 (戦闘をまたいで HP・成長を持ち越す)
let stageIndex = 0;
let battle = null;
let selectedId = null;
let logCursor = 0;

const DEFAULT_POSITIONS = {
  p1: ['front', 0], p2: ['front', 1], p3: ['front', 2],
  p4: ['mid', 1], p7: ['mid', 2],
  p5: ['back', 1], p6: ['back', 2],
};

function newCampaign() {
  stageIndex = 0;
  allies = PARTY.map((m) => {
    const [row, col] = DEFAULT_POSITIONS[m.id];
    return makeUnit({ ...m, side: 'ally', row, col, lvl: 1 });
  });
}

// ---- 編成画面 ----
function openFormation() {
  const stage = STAGES[stageIndex];
  $('formation-title').textContent = `${stage.name} — 出撃前の編成`;
  selectedId = null;
  renderFormation();
  $('unit-info').innerHTML = `<p class="muted">${stage.intro}</p><p>隊員を選択すると詳細が表示されます。</p>`;
  showScreen('screen-formation');
}

function renderFormation() {
  renderGrid($('formation-grid'), allies, {
    facing: 'right',
    selectedId,
    showAction: false,
    onCellClick: (row, col, unit) => {
      if (selectedId === null) {
        if (unit) {
          selectedId = unit.id;
          $('unit-info').innerHTML = unitInfoHtml(unit, CLASSES[unit.cls]);
        }
      } else {
        const moving = allies.find((u) => u.id === selectedId);
        if (unit && unit.id !== selectedId) {
          [unit.row, moving.row] = [moving.row, unit.row];
          [unit.col, moving.col] = [moving.col, unit.col];
        } else if (!unit) {
          moving.row = row;
          moving.col = col;
        }
        selectedId = null;
      }
      renderFormation();
    },
  });
}

// ---- 戦闘 ----
function startBattle() {
  const stage = STAGES[stageIndex];
  const enemies = stage.units.map(([cls, col, row], i) =>
    makeUnit({ id: `e${i}`, cls, side: 'enemy', row, col, lvl: stage.lvl }));
  battle = makeBattle(allies, enemies);
  logCursor = 0;
  $('battle-title').textContent = stage.name;
  $('battle-log').innerHTML = '';
  appendLog($('battle-log'), [stage.intro]);
  renderBattle();
  showScreen('screen-battle');
}

function renderBattle() {
  $('battle-turn').textContent = `第${battle.turn}ターン`;
  renderGrid($('ally-grid'), battle.allies, { facing: 'right' });
  renderGrid($('enemy-grid'), battle.enemies, { facing: 'left' });
}

function takeTurn(rotateFlag) {
  if (battle.over) return;
  stepTurn(battle, rotateFlag);
  appendLog($('battle-log'), battle.log.slice(logCursor));
  logCursor = battle.log.length;
  renderBattle();
  if (battle.over) {
    setTimeout(() => finishBattle(), 700);
  }
}

function finishBattle() {
  if (battle.winner === 'ally') {
    // 勝利処理: 生存者は失った HP の半分を回復、倒れた者も 30% で復帰。全員わずかに成長。
    for (const u of allies) {
      if (u.alive) {
        u.hp = Math.min(u.maxHp, u.hp + Math.round((u.maxHp - u.hp) / 2));
      } else {
        u.alive = true;
        u.hp = Math.max(1, Math.round(u.maxHp * 0.3));
      }
      u.maxHp = Math.round(u.maxHp * 1.06);
      u.atk = Math.round(u.atk * 1.06);
      u.def = Math.round(u.def * 1.06);
      u.hp = Math.min(u.hp + Math.round(u.maxHp * 0.06), u.maxHp);
    }
    if (stageIndex === STAGES.length - 1) {
      $('result-title').textContent = '🏆 完全勝利!';
      $('result-desc').innerHTML = '魔将グロムは倒れ、王国に平和が戻った。<br>七人の騎兵隊の名は、千年先まで語り継がれるだろう。';
      $('btn-next').textContent = 'タイトルへ戻る';
      $('btn-next').onclick = () => showScreen('screen-title');
    } else {
      $('result-title').textContent = '⚔ 勝利!';
      $('result-desc').textContent = `${STAGES[stageIndex].name}を制圧した。隊員たちは休息を取り、わずかに成長した。`;
      $('btn-next').textContent = '次の戦場へ';
      $('btn-next').onclick = () => { stageIndex += 1; openFormation(); };
    }
  } else {
    // 敗北: 同じステージに全快で再挑戦できる
    for (const u of allies) { u.alive = true; u.hp = u.maxHp; }
    $('result-title').textContent = '💀 敗北…';
    $('result-desc').textContent = '騎兵隊は撤退した。傷を癒やし、再び挑もう。';
    $('btn-next').textContent = '再挑戦する';
    $('btn-next').onclick = () => openFormation();
  }
  showScreen('screen-result');
}

// ---- イベント ----
$('btn-start').addEventListener('click', () => { newCampaign(); openFormation(); });
$('btn-deploy').addEventListener('click', () => startBattle());
$('btn-rotate').addEventListener('click', () => takeTurn(true));
$('btn-hold').addEventListener('click', () => takeTurn(false));
