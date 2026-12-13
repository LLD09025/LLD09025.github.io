// 角色原型：按武将的历史身份决定体型、甲胄、头饰、武器
// 服务端/客户端/3D 层共用（不依赖 three）
export const ARCHETYPES = {
  warrior: {          // 猛将：重甲、宽肩、兜鍪、长兵器
    build: { bulk: 1.0, tall: 0.35, shoulder: 1.22 },
    armor: 'plate', head: 'helm', weapon: 'spear',
    accent: 0xd8b45e,
  },
  assassin: {         // 刺客：轻装、瘦削、头巾、短刃
    build: { bulk: 0.25, tall: 0.8, shoulder: 0.92 },
    armor: 'cloth', head: 'hood', weapon: 'dagger',
    accent: 0x9a6ad8,
  },
  strategist: {       // 军师：长袍、羽扇/法杖、束发
    build: { bulk: 0.3, tall: 0.6, shoulder: 0.96 },
    armor: 'robe', head: 'crown', weapon: 'staff',
    accent: 0x6ac8e0,
  },
  scholar: {          // 文士：儒袍、卷册、高冠
    build: { bulk: 0.35, tall: 0.5, shoulder: 0.9 },
    armor: 'robe', head: 'cap', weapon: 'scroll',
    accent: 0xe8d9a8,
  },
  king: {             // 君王：华服、冕旒、青铜剑
    build: { bulk: 0.7, tall: 0.45, shoulder: 1.1 },
    armor: 'royal', head: 'crown', weapon: 'sword',
    accent: 0xe8c14a,
  },
};

// 18 个武将 → 原型 + 专属色 + 专属头饰细节
export const HERO_LOOK = {
  baiqi:      { arch: 'warrior',    accent: 0xd84a3a, head: 'helm',  weapon: 'greatsword', cape: true },
  lianpo:     { arch: 'warrior',    accent: 0x8ad46a, head: 'helm',  weapon: 'axe',  shield: true },
  jingke:     { arch: 'assassin',   accent: 0x9a6ad8, head: 'hood',  weapon: 'dagger', cape: true },
  sunbin:     { arch: 'strategist', accent: 0x6ac8e0, head: 'crown', weapon: 'staff' },
  shangyang:  { arch: 'scholar',    accent: 0xc8b070, head: 'cap',   weapon: 'scroll' },
  suqin:      { arch: 'scholar',    accent: 0x9ad8b0, head: 'cap',   weapon: 'scroll' },
  quyuan:     { arch: 'scholar',    accent: 0x7ac8e8, head: 'crown', weapon: 'scroll', cape: true },
  tiandan:    { arch: 'warrior',    accent: 0xe86a2a, head: 'helm',  weapon: 'spear', horns: true },
  zhaokuo:    { arch: 'warrior',    accent: 0x8ab4e8, head: 'helm',  weapon: 'spear' },
  yueyi:      { arch: 'warrior',    accent: 0x5fa0e0, head: 'helm',  weapon: 'halberd', cape: true },
  wuqi:       { arch: 'warrior',    accent: 0xd8a04a, head: 'helm',  weapon: 'sword' },
  mengchang:  { arch: 'strategist', accent: 0xb0a0e0, head: 'cap',   weapon: 'fan' },
  linxiangru: { arch: 'scholar',    accent: 0xe0e0b0, head: 'cap',   weapon: 'scroll' },
  baoyuan:    { arch: 'king',       accent: 0x7ac8b0, head: 'crown', weapon: 'sword', cape: true },
  kuangzhang: { arch: 'warrior',    accent: 0xe8c14a, head: 'helm',  weapon: 'halberd' },
  weiliao:    { arch: 'assassin',   accent: 0x8fd3ff, head: 'hood',  weapon: 'sword', cape: true },
  zhaoshe:    { arch: 'warrior',    accent: 0xff8a5c, head: 'helm',  weapon: 'greatsword' },
  zhaoxiang:  { arch: 'king',       accent: 0xd8dee9, head: 'crown', weapon: 'sword', cape: true },
};

// 上传照片的角色：通用模型，分男女
export const PHOTO_LOOK = {
  male:   { arch: 'warrior', build: { bulk: 0.72, tall: 0.5, shoulder: 1.12 },
            armor: 'plate', head: 'helm', weapon: 'sword', accent: 0xd9b45e },
  female: { arch: 'strategist', build: { bulk: 0.3, tall: 0.66, shoulder: 0.94 },
            armor: 'robe', head: 'crown', weapon: 'staff', accent: 0xe8a0c0 },
};

/** 取一个玩家该用哪套外观 */
export function lookOf(p) {
  if (p.heroId && HERO_LOOK[p.heroId]) {
    const l = HERO_LOOK[p.heroId];
    return { ...ARCHETYPES[l.arch], ...l, build: { ...ARCHETYPES[l.arch].build, ...(l.build || {}) } };
  }
  const g = p.gender === 'female' ? 'female' : 'male';
  return { ...PHOTO_LOOK[g] };
}
