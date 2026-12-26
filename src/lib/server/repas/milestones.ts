import { eq } from 'drizzle-orm';
import { foodEntries, foods, type Food } from '#lib/server/db/schema.js';
import { ALLERGENS, PRIORITY_INTRODUCTION_ALLERGENS } from '#lib/utils/allergens.js';
import {
  loadAllergenHistory,
  type AllergenHistory
} from '#lib/server/guidance/allergen-history.js';
import type { Milestones } from '#lib/utils/milestones.js';
import type { Tx } from './core';

type CategoryRow = { category: string | null };

// Even an entry whose food is missing or in "autre" rules out a first food.
// Keep those rows until we count the categories.
function entryCategories(tx: Tx, childId: number): CategoryRow[] {
  return tx
    .selectDistinct({ category: foods.category })
    .from(foodEntries)
    .leftJoin(foods, eq(foods.id, foodEntries.foodId))
    .where(eq(foodEntries.childId, childId))
    .all();
}

function countCategoriesCovered(rows: CategoryRow[]): number {
  const covered = new Set<string>();
  for (const { category } of rows) {
    if (category !== null && category !== 'autre') covered.add(category);
  }
  return covered.size;
}

type MilestoneBaseline = {
  priorCategories: CategoryRow[];
  priorAllergens: AllergenHistory;
};

// Read the history before the first entry insert so this repas cannot
// count as a previous exposure to its own allergens.
export function milestoneBaseline(tx: Tx, childId: number, now: number): MilestoneBaseline {
  return {
    priorCategories: entryCategories(tx, childId),
    priorAllergens: loadAllergenHistory(tx, childId, now)
  };
}

// The milestones celebrate an allergen once a reliable exposure was logged
// without symptoms (the history's isTolerated), matching the "proposé sans
// symptôme" copy, and never while it is blocked: both toasts go on to ask the
// parent to keep offering it (#373).
const isCelebrated = (allergens: AllergenHistory, id: string) =>
  allergens.isTolerated(id) && !allergens.isBlocked(id);
const allCelebrated = (allergens: AllergenHistory) =>
  ALLERGENS.every((a) => isCelebrated(allergens, a.id));

// This repas's milestones, by diffing the allergen history before and after
// the insert, which differ only by this repas's rows (every aliment, not just
// the first). Call after the rows are inserted, with the baseline taken before.
export function measureMilestones(
  tx: Tx,
  childId: number,
  baseline: MilestoneBaseline,
  aliments: readonly Food[],
  now: number
): Milestones {
  // Bun can round an unsafe id to a different food id. In that case read
  // both the allergen tags and the categories back from the stored entries.
  const safeIds = aliments.every((food) => Number.isSafeInteger(food.id));
  const before = baseline.priorAllergens;
  // The history query excludes foods with a null allergen tag.
  const after =
    safeIds && aliments.every((food) => food.allergenType === null)
      ? before
      : loadAllergenHistory(tx, childId, now);
  // Celebrate only allergens for which the app actually recommends prompt
  // introduction; the wider 12-item EU tracking list includes soja and
  // allergens with no preventive introduction calendar.
  const firstAllergen =
    PRIORITY_INTRODUCTION_ALLERGENS.find(
      (id) => isCelebrated(after, id) && !before.isTolerated(id)
    ) ?? null;

  // Use the resolved foods because a reused name keeps its stored category.
  const prior = baseline.priorCategories;
  const current = safeIds ? [...prior, ...aliments] : entryCategories(tx, childId);

  return {
    firstFood: prior.length === 0,
    firstAllergen,
    allAllergens: allCelebrated(after) && !allCelebrated(before),
    categories: {
      before: countCategoriesCovered(prior),
      after: countCategoriesCovered(current)
    }
  };
}
