import type { Food } from '#lib/server/db/schema.js';
import type { CategoryId } from '#lib/utils/categories.js';
import { getStageForAgeMonths, type Stage, type StageId } from '#lib/content/guidance.js';
import { getQuantitiesForStage, type StageQuantities } from '#lib/content/quantities.js';
import { FORBIDDEN_FOODS } from '#lib/content/guidance.js';
import {
  ROLE_POOLS,
  CHARCUTERIE_MATCHERS,
  PORC_MATCHERS,
  SOFT_CHEESE,
  CHOKING_BY_FOOD,
  MEAL_TEMPLATES,
  PROTEIN_WEEK,
  OILY_FISH,
  type RoleId,
  type MealId
} from './tables';
import { rotatePick } from './rotation';
import { PRIORITY_INTRODUCTION_ALLERGENS, isPriorityAllergen } from '#lib/utils/allergens.js';
import type { AllergenHistory } from '#lib/server/guidance/allergen-history.js';
import type { DietExclusion } from '#lib/utils/diet.js';

export type MenuInput = {
  childId: number;
  ageMonths: number;
  dayIndex: number;
  weekday: number;
  catalog: Food[];
  introducedFoodIds: Set<number>;
  avoidFoodIds: Set<number>;
  reactionTierFoodIds: Set<number>;
  allergens: AllergenHistory;
  // Typed against #lib/utils/diet's enum (not a bare string[]) so a DIET_EXCLUSIONS
  // rename/removal is a compile error at every literal match site below.
  dietaryExclusions: DietExclusion[];
};

type MenuItem = {
  role: RoleId;
  food: Food;
  amountHint: string | null;
  texture: string;
  caution: string | null;
  isNew: boolean;
  allergenType: string | null;
};
type Meal = { id: MealId; label: string; items: MenuItem[]; discoverRoles: RoleId[] };
export type Menu = {
  stageId: StageId;
  quantities: StageQuantities;
  textures: string;
  redFlags: string[];
  meals: Meal[];
  allergenFocus: { food: Food; mode: 'introduce' | 'maintain'; caution: string | null } | null;
};

const CHARCUTERIE = (f: Food) => CHARCUTERIE_MATCHERS.some((m) => f.name.includes(m));

function forbiddenAtAge(f: Food, ageMonths: number): boolean {
  for (const ff of FORBIDDEN_FOODS) {
    if (ff.untilMonths == null || !ff.nameMatchers) continue;
    if (ageMonths < ff.untilMonths && ff.nameMatchers.some((s) => f.name.toLowerCase().includes(s)))
      return true;
  }
  return false;
}

function excludedByDiet(f: Food, exclusions: DietExclusion[]): boolean {
  if (exclusions.includes('porc') && PORC_MATCHERS.some((m) => f.name.includes(m))) return true;
  if (exclusions.includes('vegetarien') && (f.category === 'viandes' || f.category === 'poissons'))
    return true;
  if (exclusions.includes('sans_poisson') && f.category === 'poissons') return true;
  return false;
}

// Role-independent safety gates shared by EVERY food-surfacing path (role pools
// via safeForRole, AND the allergen-focus catalog scan via catalogSafe): age
// window, ¬custom, ¬forbidden-at-age, ¬diet-excluded, ¬avoid/reaction-blocked.
// Charcuterie is deliberately not here because it is role-scoped; callers that
// surface proteins or allergen cards layer that rule on top.
function safeFood(f: Food, input: MenuInput): boolean {
  return (
    !f.isCustom &&
    f.suggestedAgeMonths <= Math.max(input.ageMonths, 4) &&
    !forbiddenAtAge(f, input.ageMonths) &&
    !excludedByDiet(f, input.dietaryExclusions) &&
    // symptom avoidance: per-food and per-allergen for any non-RAS observation
    !input.avoidFoodIds.has(f.id) &&
    !input.reactionTierFoodIds.has(f.id) &&
    !(f.allergenType && input.allergens.isBlocked(f.allergenType))
  );
}

/** Age-eligible ∩ ¬forbidden ∩ ¬diet ∩ ¬reaction-blocked, for a role, sorted by id. */
function safeForRole(role: RoleId, input: MenuInput): Food[] {
  const cats = new Set<CategoryId>(ROLE_POOLS[role]);
  return input.catalog
    .filter((f) => cats.has(f.category as CategoryId))
    .filter((f) => safeFood(f, input))
    .filter((f) => (role === 'proteine' ? !CHARCUTERIE(f) : true))
    .sort((a, b) => a.id - b.id);
}

// Un-introduced priority-allergen foods stay gated to the one-a-day allergène card
// (several new allergens in one day breaks the one-at-a-time safety line). Introduced
// foods (allergen or not) and un-introduced NON-priority-allergen foods fill slots freely.
function slotEligible(f: Food, input: MenuInput): boolean {
  if (input.introducedFoodIds.has(f.id)) return true;
  return !(isPriorityAllergen(f.allergenType) && !input.allergens.isIntroduced(f.allergenType));
}

/** safeForRole, further gated so an un-introduced priority allergen never fills a meal slot. */
function slotPool(role: RoleId, input: MenuInput): Food[] {
  return safeForRole(role, input).filter((f) => slotEligible(f, input));
}

const textureFor = (f: Food): string | null => CHOKING_BY_FOOD[f.name] ?? null;

function cautionFor(f: Food): string | null {
  const choke = textureFor(f);
  if (choke) return choke;
  if (f.category === 'poissons') return 'Bien cuit, sans arêtes.';
  if (f.category === 'viandes') return 'Haché ou petits morceaux fondants.';
  if (SOFT_CHEESE.includes(f.name)) return 'Au lait pasteurisé uniquement.';
  return null;
}

// Full-variety pool (slotPool), not introduced-only: an un-introduced protein CAN win here,
// badged as the day's novelty by the caller — EXCEPT an un-introduced priority allergen, which
// slotPool already excludes. Empty weekday-category (or vegetarien/sans_poisson) → the whole
// slot-eligible protein pool. null → "à découvrir" when no protein is eligible at all yet.
function pickProtein(input: MenuInput): Food | null {
  const cat = PROTEIN_WEEK[input.weekday];
  const pickable = slotPool('proteine', input);
  const inCat = pickable.filter((f) => f.category === cat);
  const pool = inCat.length ? inCat : pickable;
  if (pool.length === 0) return null;
  const oily = input.weekday === 1 ? pool.filter((f) => OILY_FISH.includes(f.name)) : [];
  const list = oily.length ? oily : pool;
  // rotatePick (not an occurrence counter): on a FIXED weekday, dayIndex strides
  // by 7 across weeks, so this index strides by 7 mod n — a full cycle of the
  // whole pool for any n coprime with 7 (every realistic pool size), unlike an
  // occurrence counter whose fixed parity on a fixed weekday only ever reaches
  // half an even-sized pool.
  return rotatePick(list, `${input.childId}:proteine`, input.dayIndex);
}

// After 1 year, schedule legumes at two lunches per week; otherwise use a
// cereal/starch. This keeps legumes in their official >=2/week role instead
// of counting them as the daily meat/fish/egg portion.
function pickStarch(input: MenuInput, stage: Stage, mealId: MealId): Food | null {
  const pickable = slotPool('feculent', input);
  const wantsLegume = stage.id === '12-36' && mealId === 'midi' && [2, 5].includes(input.weekday);
  const category = wantsLegume ? 'legumineuses' : 'feculents';
  const preferred = pickable.filter((f) => f.category === category);
  return rotatePick(
    preferred.length ? preferred : pickable,
    `${input.childId}:${mealId}:feculent`,
    input.dayIndex
  );
}

// Per-role amount hint, sourced from the stage's quantities. A plain lookup (not a branching
// chain) — every RoleId is an explicit key, so TS itself enforces exhaustiveness. `dessert`
// draws from TWO categories (ROLE_POOLS.dessert = fruits ∪ produits_laitiers), so its hint
// follows the resolved food's actual category rather than a single role-wide default —
// otherwise a fruit dessert would render the laitier hint (e.g. "Pomme · 1 laitage").
// Legume protein fallbacks do not use the meat/fish/egg gram allowance, and daily toddler
// starch totals stay in the quantities card instead of being repeated on every meal.
function amountFor(role: RoleId, quantities: StageQuantities, food: Food): string | null {
  const q = quantities.portions;
  const byRole: Record<RoleId, string | null> = {
    proteine: food.category === 'legumineuses' ? null : quantities.proteinPerDay,
    legume: q.legume,
    fruit: q.fruit,
    feculent: quantities.stageId === '12-36' ? null : q.feculent,
    laitier: q.laitier,
    dessert: food.category === 'fruits' ? q.fruit : q.laitier,
    matiereGrasse: '1 c. à café'
  };
  return byRole[role];
}

// 4-6: exactly one first food, drawn from the full slot-eligible legume+fruit pool (a
// genuine first food may be new and is then badged as a novelty).
function buildStarterMeal(input: MenuInput, stage: Stage, quantities: StageQuantities): Meal[] {
  const pool = [...slotPool('legume', input), ...slotPool('fruit', input)].sort(
    (a, b) => a.id - b.id
  );
  const food = rotatePick(pool, `${input.childId}:starter`, input.dayIndex);
  if (!food) return [];
  const role: RoleId = food.category === 'fruits' ? 'fruit' : 'legume';
  const isNew = !input.introducedFoodIds.has(food.id);
  return [
    {
      id: 'midi',
      label: food.name,
      items: [mkItem(role, food, stage.textures, amountFor(role, quantities, food), isNew)],
      discoverRoles: []
    }
  ];
}

// 6-9 / 9-12 / 12-36: each slot picks from its full slot-eligible pool (slotPool) — the whole
// age-appropriate safe catalog, not just introduced foods — badging an un-introduced pick as
// the day's "Nouveauté". slotPool already keeps an un-introduced priority allergen out of every
// slot (gated to the allergène-du-jour card instead).
function assembleFullDayMeals(input: MenuInput, stage: Stage, quantities: StageQuantities): Meal[] {
  const meals: Meal[] = [];
  for (const t of MEAL_TEMPLATES[stage.id]) {
    const items: MenuItem[] = [];
    for (const role of t.roles) {
      const food =
        role === 'proteine'
          ? pickProtein(input)
          : role === 'feculent'
            ? pickStarch(input, stage, t.id)
            : rotatePick(slotPool(role, input), `${input.childId}:${t.id}:${role}`, input.dayIndex);
      if (food) {
        const isNew = !input.introducedFoodIds.has(food.id);
        items.push(mkItem(role, food, stage.textures, amountFor(role, quantities, food), isNew));
      }
      // null → empty slot; MenuDay renders an "à découvrir" prompt for the missing role.
    }
    meals.push({ id: t.id, label: '', items, discoverRoles: [] });
  }
  return meals;
}

// ---- allergen-du-jour focus card (meal slots carry their own novelties directly) ----

function allowedAllergen(input: MenuInput, a: string): boolean {
  return (
    !input.allergens.isBlocked(a) &&
    !(input.dietaryExclusions.includes('sans_poisson') && a === 'poisson') &&
    !(input.dietaryExclusions.includes('vegetarien') && a === 'poisson')
  );
}

// The allergen-focus card scans the WHOLE catalog by allergenType, not a role pool, so it uses
// THIS predicate rather than safeForRole — which means it must repeat every role-independent
// safety gate safeForRole applies, or an unsafe food slips onto the card. Charcuterie (Jambon)
// is never a protéine and never card-eligible, and neither is an allergenic fat, which is never
// a reliable exposure.
function catalogSafe(f: Food, input: MenuInput): boolean {
  return safeFood(f, input) && !CHARCUTERIE(f) && input.allergens.isExposureFood(f);
}

// A priority allergen due? Rotate the "allergène du jour" by dayIndex. It IS the day's one
// novelty and is surfaced ONLY in the allergenFocus card (allergenes has no meal role;
// role-bearing allergens stay card-only too, so no meal slot ever shows a new food).
function pickDueAllergenFood(input: MenuInput): Food | null {
  const dueList = PRIORITY_INTRODUCTION_ALLERGENS.filter(
    (a) => !input.allergens.isIntroduced(a) && allowedAllergen(input, a)
  ).sort();
  const dueAllergen = rotatePick(dueList, `${input.childId}:allergenFocus`, input.dayIndex);
  if (!dueAllergen) return null;
  return (
    input.catalog
      .filter((f) => f.allergenType === dueAllergen && catalogSafe(f, input))
      .sort((a, b) => a.id - b.id)[0] ?? null
  );
}

// No allergen to introduce → maintain the first allergen of the history's maintain queue (the
// oldest last reliable exposure) that the diet allows and that still has a safe, already
// introduced food. The Aujourd'hui maintain reminders nudge the same queue's first overdue
// entries, so the card names their first allergen unless the diet or a missing safe introduced
// food rules it out.
function pickMaintainAllergenFood(input: MenuInput): Food | null {
  for (const { id } of input.allergens.maintainQueue) {
    if (!allowedAllergen(input, id)) continue;
    const food = input.catalog
      .filter((f) => f.allergenType === id && input.introducedFoodIds.has(f.id))
      .filter((f) => catalogSafe(f, input))
      .sort((a, b) => a.id - b.id)[0];
    if (food) return food;
  }
  return null;
}

// Resolve the day's allergen-focus card. An allergen due for introduction always wins and is
// card-only (meal slots never carry an un-introduced priority allergen — see slotEligible);
// otherwise an already-introduced allergen is maintained on the card.
function applyAllergenFocus(base: Menu, input: MenuInput): void {
  const dueFood = pickDueAllergenFood(input);
  if (dueFood) {
    base.allergenFocus = { food: dueFood, mode: 'introduce', caution: cautionFor(dueFood) };
    return;
  }
  const maintainFood = pickMaintainAllergenFood(input);
  if (maintainFood)
    base.allergenFocus = {
      food: maintainFood,
      mode: 'maintain',
      caution: cautionFor(maintainFood)
    };
}

// Intra-day dedup: when a later slot would repeat an earlier slot's food (novelty or not —
// there's no single sacred novelty anymore), swap it for an alternate from its slot pool.
function dedupSlot(
  slot: MenuItem,
  meal: Meal,
  input: MenuInput,
  quantities: StageQuantities,
  seen: Set<number>
): void {
  if (seen.has(slot.food.id)) {
    const alt = rotatePick(
      slotPool(slot.role, input).filter((f) => !seen.has(f.id)),
      `${input.childId}:${meal.id}:${slot.role}:dedup`,
      input.dayIndex
    );
    if (alt) {
      slot.food = alt;
      slot.caution = cautionFor(alt);
      slot.allergenType = alt.allergenType;
      slot.isNew = !input.introducedFoodIds.has(alt.id); // re-badge for the RESOLVED food
      // Re-derive the hint from the NEW food: dessert's hint depends on the
      // resolved food's category (fruit vs laitier), so a swap that crosses
      // categories must not leave the replaced food's stale hint behind.
      slot.amountHint = amountFor(slot.role, quantities, alt);
    }
  }
  seen.add(slot.food.id);
}

function dedupMealItems(base: Menu, input: MenuInput): void {
  const seen = new Set<number>();
  for (const meal of base.meals) {
    for (const slot of meal.items) dedupSlot(slot, meal, input, base.quantities, seen);
    meal.label = meal.items.map((i) => i.food.name).join(' · ');
  }
}

// Entry point for the post-assembly pass: allergen focus, then intra-day dedup + middot
// labels. Split into small helpers (rather than inlined here) to stay under fallow's
// per-function complexity gate.
function applyAllergenFocusAndDedup(base: Menu, input: MenuInput): void {
  applyAllergenFocus(base, input);
  dedupMealItems(base, input);
}

function baseMenu(stage: Stage): Menu {
  return {
    stageId: stage.id,
    quantities: getQuantitiesForStage(stage.id),
    textures: stage.textures,
    redFlags: [...stage.redFlags],
    meals: [],
    allergenFocus: null
  };
}

// getStageForAgeMonths returns '4-6' on both sides of the four-month boundary.
export function milkOnlyMenu(ageMonths: number): Menu | null {
  if (ageMonths < 4) {
    const menu = baseMenu(getStageForAgeMonths(ageMonths));
    // getQuantitiesForStage returns a shared record with nested objects and arrays.
    menu.quantities = structuredClone(menu.quantities);
    return menu;
  }
  return null;
}

export function buildMenu(input: MenuInput): Menu {
  const milkOnly = milkOnlyMenu(input.ageMonths);
  if (milkOnly) return milkOnly;

  const stage = getStageForAgeMonths(input.ageMonths);
  const base = baseMenu(stage);

  // Returns BEFORE the full-day assembly + allergen-focus/dedup pass.
  if (stage.id === '4-6') {
    base.meals = buildStarterMeal(input, stage, base.quantities);
    applyAllergenFocusAndDedup(base, input);
    return base;
  }

  base.meals = assembleFullDayMeals(input, stage, base.quantities);
  applyAllergenFocusAndDedup(base, input);

  for (const meal of base.meals) {
    const wanted = MEAL_TEMPLATES[stage.id].find((t) => t.id === meal.id)?.roles ?? [];
    const have = new Set(meal.items.map((i) => i.role));
    meal.discoverRoles = wanted.filter((r) => !have.has(r));
  }

  return base;
}

const mkItem = (
  role: RoleId,
  food: Food,
  stageTexture: string,
  amountHint: string | null,
  isNew: boolean
): MenuItem => ({
  role,
  food,
  amountHint,
  texture: stageTexture,
  caution: cautionFor(food),
  isNew,
  allergenType: food.allergenType
});

export { safeForRole, mkItem, cautionFor }; // internal, exported for unit tests
