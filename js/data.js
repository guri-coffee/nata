// 職業定義: 各職業は「列 (front/mid/back)」ごとに行動が決まる。
// action の種類:
//   attack   … 敵単体を攻撃 (power 倍率)
//   sweep    … 敵の前列全体を攻撃
//   volley   … 敵のランダム単体を攻撃(列を問わず狙える)
//   blast    … 敵単体 + 同じ横位置の後方を巻き込む魔法攻撃
//   heal     … 最もHPが減っている味方を回復
//   weaken   … 敵全体の攻撃力を一時的に下げる
//   guard    … 自分の縦ライン(同じ横位置)の味方への被ダメージを軽減
//   rest     … 何もしない(後列回復と合わせて休息)
export const CLASSES = {
  knight: {
    name: '騎士',
    icon: '🛡️',
    base: { hp: 130, atk: 16, def: 14, spd: 8 },
    rows: {
      front: { action: 'attack', power: 1.0, label: '斬撃' },
      mid: { action: 'guard', power: 0.5, label: '護衛' },
      back: { action: 'rest', power: 0, label: '休息' },
    },
    desc: '前列で堅実に戦い、中列では縦の仲間を守る壁役。',
  },
  warrior: {
    name: '戦士',
    icon: '⚔️',
    base: { hp: 110, atk: 22, def: 9, spd: 10 },
    rows: {
      front: { action: 'attack', power: 1.4, label: '強撃' },
      mid: { action: 'attack', power: 0.7, label: '投げ斧' },
      back: { action: 'rest', power: 0, label: '休息' },
    },
    desc: '前列での一撃が最も重いアタッカー。',
  },
  gladiator: {
    name: '剣闘士',
    icon: '🗡️',
    base: { hp: 100, atk: 17, def: 8, spd: 14 },
    rows: {
      front: { action: 'sweep', power: 0.6, label: '薙ぎ払い' },
      mid: { action: 'attack', power: 0.9, label: '突撃' },
      back: { action: 'rest', power: 0, label: '休息' },
    },
    desc: '前列で敵前列をまとめて薙ぎ払う速攻型。',
  },
  archer: {
    name: '弓使い',
    icon: '🏹',
    base: { hp: 80, atk: 15, def: 6, spd: 13 },
    rows: {
      front: { action: 'attack', power: 0.6, label: '近射' },
      mid: { action: 'volley', power: 1.1, label: '狙撃' },
      back: { action: 'volley', power: 0.8, label: '曲射' },
    },
    desc: 'どの列からでも射撃可能。中列からの狙撃が最も強い。',
  },
  mage: {
    name: '魔法使い',
    icon: '🔮',
    base: { hp: 70, atk: 20, def: 4, spd: 7 },
    rows: {
      front: { action: 'attack', power: 0.3, label: '杖打ち' },
      mid: { action: 'attack', power: 0.8, label: '火矢' },
      back: { action: 'blast', power: 1.2, label: '爆炎' },
    },
    desc: '後列から縦のラインを貫く爆炎を放つ。打たれ弱い。',
  },
  priest: {
    name: '司祭',
    icon: '✨',
    base: { hp: 85, atk: 12, def: 7, spd: 6 },
    rows: {
      front: { action: 'attack', power: 0.3, label: '錫杖' },
      mid: { action: 'heal', power: 0.8, label: '祈り' },
      back: { action: 'heal', power: 1.2, label: '大治癒' },
    },
    desc: '後方から傷ついた仲間を癒やす生命線。',
  },
  illusionist: {
    name: '幻術師',
    icon: '🌙',
    base: { hp: 75, atk: 14, def: 5, spd: 9 },
    rows: {
      front: { action: 'attack', power: 0.4, label: '幻打' },
      mid: { action: 'weaken', power: 0.15, label: '幻惑' },
      back: { action: 'weaken', power: 0.25, label: '悪夢' },
    },
    desc: '幻で敵全体の攻撃力を削ぐ搦め手の使い手。',
  },
};

// プレイヤー部隊: 7人の隊員(名前はオリジナル)
export const PARTY = [
  { id: 'p1', name: 'ロディ', cls: 'knight' },
  { id: 'p2', name: 'ガルム', cls: 'warrior' },
  { id: 'p3', name: 'シェラ', cls: 'gladiator' },
  { id: 'p4', name: 'ミント', cls: 'archer' },
  { id: 'p5', name: 'オルバ', cls: 'mage' },
  { id: 'p6', name: 'リーネ', cls: 'priest' },
  { id: 'p7', name: 'ノクト', cls: 'illusionist' },
];

// 敵ユニット定義
export const MONSTERS = {
  goblin: { name: 'ゴブリン', icon: '👺', base: { hp: 60, atk: 12, def: 4, spd: 9 }, rows: { front: { action: 'attack', power: 1.0, label: '棍棒' }, mid: { action: 'attack', power: 0.5, label: '投石' }, back: { action: 'rest', power: 0, label: '休息' } } },
  wolf: { name: '魔狼', icon: '🐺', base: { hp: 75, atk: 16, def: 5, spd: 15 }, rows: { front: { action: 'attack', power: 1.2, label: '牙' }, mid: { action: 'attack', power: 0.6, label: '威嚇' }, back: { action: 'rest', power: 0, label: '休息' } } },
  orc: { name: 'オーク', icon: '👹', base: { hp: 120, atk: 20, def: 10, spd: 6 }, rows: { front: { action: 'attack', power: 1.3, label: '大斧' }, mid: { action: 'attack', power: 0.6, label: '咆哮' }, back: { action: 'rest', power: 0, label: '休息' } } },
  shaman: { name: '妖術師', icon: '🧙', base: { hp: 70, atk: 18, def: 4, spd: 8 }, rows: { front: { action: 'attack', power: 0.4, label: '杖' }, mid: { action: 'attack', power: 0.8, label: '呪詛' }, back: { action: 'blast', power: 1.1, label: '邪炎' } } },
  harpy: { name: 'ハーピー', icon: '🦅', base: { hp: 80, atk: 15, def: 6, spd: 16 }, rows: { front: { action: 'attack', power: 0.9, label: '爪' }, mid: { action: 'volley', power: 1.0, label: '風刃' }, back: { action: 'volley', power: 0.7, label: '羽矢' } } },
  troll: { name: 'トロール', icon: '🧌', base: { hp: 200, atk: 24, def: 12, spd: 4 }, rows: { front: { action: 'sweep', power: 0.8, label: '大暴れ' }, mid: { action: 'attack', power: 0.8, label: '岩投げ' }, back: { action: 'rest', power: 0, label: '休息' } } },
  darkpriest: { name: '闇司祭', icon: '💀', base: { hp: 90, atk: 16, def: 8, spd: 7 }, rows: { front: { action: 'attack', power: 0.4, label: '杖' }, mid: { action: 'heal', power: 0.8, label: '邪癒' }, back: { action: 'heal', power: 1.1, label: '闇治癒' } } },
  demonlord: { name: '魔将グロム', icon: '😈', base: { hp: 320, atk: 26, def: 14, spd: 11 }, rows: { front: { action: 'sweep', power: 1.0, label: '地獄斬' }, mid: { action: 'blast', power: 1.0, label: '瘴気' }, back: { action: 'heal', power: 0.6, label: '再生' } } },
};

// ステージ定義: units は [職業ID, 横位置(0-3), 列] の並び
export const STAGES = [
  {
    name: '第一戦 国境の森',
    intro: '国境の森にゴブリンの群れが現れた。騎兵隊、初陣である。',
    units: [
      ['goblin', 0, 'front'], ['goblin', 1, 'front'], ['goblin', 2, 'front'],
      ['goblin', 1, 'mid'], ['goblin', 2, 'mid'],
    ],
    lvl: 1,
  },
  {
    name: '第二戦 月下の荒野',
    intro: '荒野に魔狼の遠吠えが響く。素早い敵に隊列を乱すな。',
    units: [
      ['wolf', 0, 'front'], ['wolf', 1, 'front'], ['wolf', 2, 'front'], ['wolf', 3, 'front'],
      ['goblin', 1, 'mid'], ['goblin', 2, 'mid'], ['shaman', 1, 'back'],
    ],
    lvl: 2,
  },
  {
    name: '第三戦 断崖の砦',
    intro: 'オークどもが砦を占拠した。空からはハーピーが襲いかかる。',
    units: [
      ['orc', 1, 'front'], ['orc', 2, 'front'],
      ['harpy', 0, 'mid'], ['harpy', 3, 'mid'],
      ['shaman', 1, 'back'], ['shaman', 2, 'back'],
    ],
    lvl: 3,
  },
  {
    name: '第四戦 地底回廊',
    intro: '暗闇の回廊に巨躯がうごめく。トロールの一撃に備えよ。',
    units: [
      ['troll', 1, 'front'], ['orc', 2, 'front'], ['orc', 0, 'front'],
      ['harpy', 1, 'mid'], ['shaman', 2, 'mid'],
      ['darkpriest', 1, 'back'], ['darkpriest', 2, 'back'],
    ],
    lvl: 4,
  },
  {
    name: '最終戦 魔将の玉座',
    intro: 'すべての元凶、魔将グロムが玉座で待ち受ける。騎兵隊の名の下に。',
    units: [
      ['demonlord', 1, 'front'],
      ['troll', 0, 'front'], ['orc', 2, 'front'],
      ['harpy', 0, 'mid'], ['shaman', 3, 'mid'],
      ['darkpriest', 1, 'back'], ['darkpriest', 2, 'back'],
    ],
    lvl: 5,
  },
];

export const ROWS = ['front', 'mid', 'back'];
export const ROW_LABEL = { front: '前列', mid: '中列', back: '後列' };
export const COLS = 4;
