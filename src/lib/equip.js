// Matériel de renfo.
export const EQUIP = {
  pdc: 'Poids du corps',
  elastique: 'Élastiques',
  halteres: 'Haltères / kettlebell',
  salle: 'Salle de sport',
};

// En salle on a aussi haltères et élastiques sous la main.
export function equipSet(equip = []) {
  const set = new Set(['pdc', ...equip]);
  if (set.has('salle')) { set.add('halteres'); set.add('elastique'); }
  return set;
}
