import { describe, it, expect } from 'vitest';
import { RECIPES, dayLevel, dayContext, dayMenu, plate, recipe, shoppingList, carbRich, food } from '../src/lib/kitchen.js';

describe('cuisine', () => {
  it('importe les 49 recettes avec leurs ingrédients, et chaque aliment a un visuel', () => {
    expect(RECIPES.length).toBe(49);
    for (const r of RECIPES) {
      expect(r.ing.length).toBeGreaterThan(0);
      for (const i of r.ing) expect(food(i.name).emoji).not.toBe('🍽️');
    }
  });
  it('lit le niveau du jour selon les séances', () => {
    expect(dayLevel([])).toBe('repos');
    expect(dayLevel([{ duration: 30, effort: 4 }])).toBe('leger');
    expect(dayLevel([{ duration: 60, effort: 5 }])).toBe('modere');
    expect(dayLevel([{ duration: 50, effort: 7, isQuality: true }])).toBe('dur');
  });
  it('propose 4 repas stables, des féculents le soir avant une grosse séance', () => {
    const days = [{ date: '2026-03-02', items: [] }, { date: '2026-03-03', items: [{ duration: 100, effort: 6, isLong: true }] }];
    const ctx = dayContext(days, '2026-03-02');
    const a = dayMenu(ctx);
    expect(a.map((m) => m.meal)).toEqual(['pdj', 'midi', 'collation', 'soir']);
    expect(dayMenu(ctx).map((m) => m.recipe.id)).toEqual(a.map((m) => m.recipe.id));
    expect(carbRich(a.find((m) => m.meal === 'soir').recipe)).toBe(true);
  });
  it('retire, ajoute un aliment et un dessert, et ajuste les calories', () => {
    const r = recipe('din-steak');
    const p = plate(r, { removed: ['Salade verte'], added: ['Avocats'], dessert: 'chocolat' });
    expect(p.items.find((i) => i.name === 'Salade verte').off).toBe(true);
    expect(p.items.some((i) => i.name === 'Avocats' && i.added)).toBe(true);
    expect(p.kcal).toBeGreaterThan(r.kcal);
  });
  it('liste de courses : une portion par repas, recette entière pour un batch, sans ce qu’on a déjà', () => {
    const m = plate(recipe('din-wok'));
    const list = shoppingList({ menus: [m], recipes: ['bsem-bolo'], pantry: ['Sauce soja'] });
    expect(list.some((i) => i.name === 'Sauce soja')).toBe(false);
    expect(list.find((i) => i.name === 'Bœuf haché 5 %').qty).toBe('750 g');
    expect(list.find((i) => i.name === 'Filets de poulet').qty).toBe('150 g');
    expect(list.find((i) => i.name === 'Oignons').qty).toBe('2 pièces');
  });
});
