// DOM 描画ヘルパー
import { ROWS, ROW_LABEL, COLS } from './data.js';

// facing: 'right' = 前列を右側に描画 (味方)、'left' = 前列を左側に描画 (敵)
export function renderGrid(container, units, { facing = 'right', selectedId = null, onCellClick = null, showAction = true } = {}) {
  container.innerHTML = '';
  const rowOrder = facing === 'right' ? ['back', 'mid', 'front'] : ['front', 'mid', 'back'];
  for (let col = 0; col < COLS; col++) {
    for (const row of rowOrder) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.row = row;
      cell.dataset.col = String(col);
      const unit = units.find((u) => u.row === row && u.col === col);
      if (unit) {
        cell.classList.add('occupied');
        if (!unit.alive) cell.classList.add('dead');
        if (unit.id === selectedId) cell.classList.add('selected');
        const ratio = unit.hp / unit.maxHp;
        const behavior = unit.rows[unit.row];
        cell.innerHTML = `
          <span class="u-icon">${unit.icon}</span>
          <span class="u-name">${unit.name}</span>
          ${showAction ? `<span class="u-act">${behavior.label}</span>` : ''}
          <div class="hpbar"><div class="${ratio < 0.35 ? 'low' : ''}" style="width:${Math.round(ratio * 100)}%"></div></div>
        `;
      }
      if (onCellClick) {
        cell.addEventListener('click', () => onCellClick(row, col, unit ?? null));
      }
      container.appendChild(cell);
    }
  }
}

export function unitInfoHtml(unit, clsDef) {
  const rows = ROWS.map((r) => {
    const b = unit.rows[r];
    return `<tr><td>${ROW_LABEL[r]}</td><td>${b.label}</td></tr>`;
  }).join('');
  return `
    <h4>${unit.icon} ${unit.name} <span class="muted">(${clsDef.name})</span></h4>
    <p class="muted">${clsDef.desc}</p>
    <table>
      <tr><td>HP</td><td>${unit.hp} / ${unit.maxHp}</td></tr>
      <tr><td>攻撃</td><td>${unit.atk}</td></tr>
      <tr><td>防御</td><td>${unit.def}</td></tr>
      <tr><td>素早さ</td><td>${unit.spd}</td></tr>
      ${rows}
    </table>
  `;
}

export function appendLog(container, lines) {
  for (const line of lines) {
    const p = document.createElement('p');
    p.textContent = line;
    if (line.startsWith('――')) p.className = 'turn-head';
    container.appendChild(p);
  }
  container.scrollTop = container.scrollHeight;
}

export function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}
