import { beforeEach, describe, expect, it, mock, setSystemTime } from 'bun:test';
import { testDb, resetTestDb } from '../../../../test/db';
import { seedFood } from '../../../../test/repas';
import {
  makeRouteEvent,
  safeUser,
  seedChild,
  seedMembership,
  seedUser,
  loadData
} from '../../../../test/route';

mock.module('#lib/server/db/index.js', () => ({ db: testDb }));

import { foodEntries, foods } from '#lib/server/db/schema.js';
import type { TextureKey } from '#lib/utils/textures.js';
import { load } from './+page.server';

beforeEach(async () => {
  await resetTestDb();
});

async function setup() {
  const u = await seedUser();
  const c = await seedChild({ createdBy: u.id });
  const m = await seedMembership({ userId: u.id, childId: c.id, role: 'owner' });
  const carrot = (
    await testDb
      .insert(foods)
      .values({
        name: 'Carotte',
        category: 'legumes',
        isMajorAllergen: false,
        allergenType: null,
        suggestedAgeMonths: 4,
        notes: null,
        isCustom: false,
        customForChildId: null
      })
      .returning()
  )[0];
  const apple = (
    await testDb
      .insert(foods)
      .values({
        name: 'Pomme',
        category: 'fruits',
        isMajorAllergen: false,
        allergenType: null,
        suggestedAgeMonths: 4,
        notes: null,
        isCustom: false,
        customForChildId: null
      })
      .returning()
  )[0];
  const log = async (foodId: number, reaction: 'ras' | 'inconfort' | 'reaction', daysAgo = 0) => {
    await testDb.insert(foodEntries).values({
      childId: c.id,
      foodId,
      givenAt: new Date(Date.now() - daysAgo * 86400_000),
      reaction,
      notes: null,
      loggedBy: u.id,
      createdAt: new Date()
    });
  };
  return { u, c, m, carrot, apple, log };
}

type SetupCtx = Awaited<ReturnType<typeof setup>>;
function loadFor(ctx: SetupCtx, url: string) {
  return load(
    makeRouteEvent({
      user: safeUser(ctx.u),
      memberships: [ctx.m],
      params: { id: String(ctx.c.id) },
      url
    }) as unknown as Parameters<typeof load>[0]
  );
}

describe('child/[id]/foods load', () => {
  it('aggregates duplicate food logs and tracks worst reaction', async () => {
    const ctx = await setup();
    // Three entries for the same food:
    //   1st (givenAt 05-03): 'reaction' → seeded first in the map via the else branch
    //   2nd (givenAt 05-02): 'inconfort' → hits if (existing), severity < existing.status → false arm of the > check
    //   3rd (givenAt 05-01): 'ras'       → hits if (existing), severity < existing.status → false arm again
    // The DESC orderBy means the most-recent row populates the map first, so subsequent
    // rows always have lower severity and exercise the false-branch of the condition.
    await testDb.insert(foodEntries).values([
      {
        childId: ctx.c.id,
        foodId: ctx.carrot.id,
        reaction: 'reaction',
        givenAt: new Date('2026-05-03T10:00:00Z'),
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      },
      {
        childId: ctx.c.id,
        foodId: ctx.carrot.id,
        reaction: 'inconfort',
        givenAt: new Date('2026-05-02T10:00:00Z'),
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      },
      {
        childId: ctx.c.id,
        foodId: ctx.carrot.id,
        reaction: 'ras',
        givenAt: new Date('2026-05-01T10:00:00Z'),
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      }
    ]);
    // Apple covers the inverse branch: the loader iterates rows in DESC
    // givenAt order, so the most-recent (ras) populates the map first. The
    // older (reaction) entry then hits if (existing) AND severity > existing.status
    // : TRUE arm of the severity check, escalating the stored status.
    await testDb.insert(foodEntries).values([
      {
        childId: ctx.c.id,
        foodId: ctx.apple.id,
        reaction: 'ras',
        givenAt: new Date('2026-05-04T10:00:00Z'),
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      },
      {
        childId: ctx.c.id,
        foodId: ctx.apple.id,
        reaction: 'reaction',
        givenAt: new Date('2026-05-03T08:00:00Z'),
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      }
    ]);
    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
    if (!('bentoFoods' in out)) throw new Error('expected bentoFoods in load result');
    const carrotEntry = out.bentoFoods.find((f) => f.name === 'Carotte');
    expect(carrotEntry).toBeDefined();
    expect(carrotEntry!.tried).toBe(3);
    expect(carrotEntry!.status).toBe('reaction');
    const appleEntry = out.bentoFoods.find((f) => f.name === 'Pomme');
    expect(appleEntry).toBeDefined();
    expect(appleEntry!.tried).toBe(2);
    expect(appleEntry!.status).toBe('reaction');
  });

  it('bentoFoods includes lastEntryId pointing to the most-recent entry row', async () => {
    const ctx = await setup();
    // Insert two entries for carrot; the most-recent one (2026-05-03) should
    // be captured as lastEntryId because rows come back DESC givenAt.
    const [older] = await testDb
      .insert(foodEntries)
      .values({
        childId: ctx.c.id,
        foodId: ctx.carrot.id,
        reaction: 'ras',
        givenAt: new Date('2026-05-01T10:00:00Z'),
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      })
      .returning();
    const [newer] = await testDb
      .insert(foodEntries)
      .values({
        childId: ctx.c.id,
        foodId: ctx.carrot.id,
        reaction: 'inconfort',
        givenAt: new Date('2026-05-03T10:00:00Z'),
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      })
      .returning();

    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
    if (!('bentoFoods' in out)) throw new Error('expected bentoFoods in load result');
    const carrotEntry = out.bentoFoods.find((f) => f.name === 'Carotte');
    expect(carrotEntry).toBeDefined();
    // lastEntryId must be the newer (higher givenAt) entry, not the older one
    expect(carrotEntry!.lastEntryId).toBe(newer.id);
    expect(carrotEntry!.lastEntryId).not.toBe(older.id);
  });

  it('uses the higher entry id first when times and food names match', async () => {
    const ctx = await setup();
    const custom = await seedFood({ name: ctx.carrot.name, customForChildId: ctx.c.id });
    const entry = {
      childId: ctx.c.id,
      givenAt: new Date('2026-05-03T10:00:00Z'),
      reaction: 'ras' as const,
      loggedBy: ctx.u.id,
      createdAt: new Date()
    };
    await testDb.insert(foodEntries).values([
      { ...entry, id: 9, foodId: ctx.carrot.id, texture: 'lisse' },
      { ...entry, id: 10, foodId: ctx.carrot.id, texture: 'ecrasee' },
      { ...entry, id: 11, foodId: custom.id },
      { ...entry, id: 12, foodId: ctx.carrot.id, givenAt: new Date('2026-05-01T10:00:00Z') }
    ]);

    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
    expect(out.bentoFoods).toMatchObject([
      { id: custom.id, lastEntryId: 11, lastTexture: null },
      { id: ctx.carrot.id, lastEntryId: 10, lastTexture: 'ecrasee' }
    ]);
  });

  it('returns no food cards when the child has no entries', async () => {
    const ctx = await setup();
    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
    if (!('bentoFoods' in out)) throw new Error('expected bentoFoods in load result');
    expect(out.bentoFoods).toHaveLength(0);
  });

  // The state ladder itself (todo, cleared, fading, inconfort, reaction) is the
  // allergen history's `statuses`, tested at its interface; this pins the wiring.
  it('bentoAllergens flips state to reaction when any entry for that allergen reacted', async () => {
    const ctx = await setup();
    const [peanutFood] = await testDb
      .insert(foods)
      .values({
        name: 'Arachide grillée',
        category: 'autres',
        isMajorAllergen: true,
        allergenType: 'arachide',
        suggestedAgeMonths: 6,
        notes: null,
        isCustom: false,
        customForChildId: null
      })
      .returning();
    // One ras entry plus one reaction entry : should escalate to 'reaction'.
    await testDb.insert(foodEntries).values([
      {
        childId: ctx.c.id,
        foodId: peanutFood.id,
        givenAt: new Date('2026-05-08T10:00:00Z'),
        reaction: 'ras',
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      },
      {
        childId: ctx.c.id,
        foodId: peanutFood.id,
        givenAt: new Date('2026-05-09T10:00:00Z'),
        reaction: 'reaction',
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      }
    ]);
    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
    if (!('bentoAllergens' in out)) throw new Error('expected bentoAllergens in load result');
    const peanut = out.bentoAllergens.find((a) => a.id === 'arachide');
    expect(peanut).toBeDefined();
    expect(peanut!.state).toBe('reaction');
    expect(peanut!.triedCount).toBe(2);
    // lastTried tracks the most-recent givenAt, regardless of reaction severity.
    expect(peanut!.lastTried).toBe('09/05/26');
  });

  it('weeklyEntries returns a 7-length array bucketed by day with today last', async () => {
    // Freeze Date so seeding (Date.now() - daysAgo), the load (new Date() in
    // loadWeeklyEntries), and the assertion all see the same wall clock —
    // without the freeze, a UTC midnight rollover between any pair flakes
    // both the bucket counts and the anchorUtc equality.
    setSystemTime(new Date()); /* [bun-test] was useFakeTimers({ toFake: ['Date'] }) */
    setSystemTime(new Date('2026-05-15T12:00:00Z'));
    try {
      const ctx = await setup();
      // Seed 5 entries across the last 3 days:
      //   - 2 today
      //   - 2 yesterday
      //   - 1 two days ago
      // Also seed one entry 30 days ago to confirm out-of-window entries are excluded.
      await ctx.log(ctx.carrot.id, 'ras', 0);
      await ctx.log(ctx.carrot.id, 'ras', 0);
      await ctx.log(ctx.apple.id, 'ras', 1);
      await ctx.log(ctx.apple.id, 'ras', 1);
      await ctx.log(ctx.carrot.id, 'ras', 2);
      await ctx.log(ctx.carrot.id, 'ras', 30);
      const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
      if (!('weeklyEntries' in out)) throw new Error('expected weeklyEntries in load result');
      expect(out.weeklyEntries.counts).toHaveLength(7);
      expect(out.weeklyEntries.counts.reduce((s, n) => s + n, 0)).toBe(5);
      expect(out.weeklyEntries.counts[6]).toBe(2); // today
      expect(out.weeklyEntries.counts[5]).toBe(2); // yesterday
      expect(out.weeklyEntries.counts[4]).toBe(1); // two days ago
      expect(out.weeklyEntries.anchorUtc).toBe(Date.UTC(2026, 4, 15));
    } finally {
      setSystemTime();
    }
  });

  it('buckets a just-after-midnight entry into the Paris "today" column, not UTC yesterday', async () => {
    // 2026-01-10T00:20:00+01:00 (CET, winter) == 2026-01-09T23:20:00Z. This
    // instant is still UTC-Jan-9 but is already local-Jan-10 in Paris; a
    // food logged "now" here must land in today's (Paris) bucket.
    const nowMs = Date.UTC(2026, 0, 9, 23, 20, 0);
    setSystemTime(new Date(nowMs));
    try {
      const ctx = await setup();
      await testDb.insert(foodEntries).values({
        childId: ctx.c.id,
        foodId: ctx.carrot.id,
        givenAt: new Date(nowMs),
        reaction: 'ras',
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date(nowMs)
      });

      const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
      if (!('weeklyEntries' in out)) throw new Error('expected weeklyEntries in load result');
      // anchorUtc must reflect the Paris civil day (Jan 10), not the UTC
      // civil day (Jan 9) `now` still falls on.
      expect(out.weeklyEntries.anchorUtc).toBe(Date.UTC(2026, 0, 10));
      expect(out.weeklyEntries.counts[6]).toBe(1); // today (Paris Jan 10)
      expect(out.weeklyEntries.counts[5]).toBe(0); // not yesterday (Paris Jan 9)
    } finally {
      setSystemTime();
    }
  });

  it('texturesTried counts distinct textures, an entry without one left out', async () => {
    const ctx = await setup();
    const textures: Array<TextureKey | null> = ['lisse', 'lisse', 'ecrasee', null];
    await testDb.insert(foodEntries).values(
      textures.map((texture, i) => ({
        childId: ctx.c.id,
        foodId: ctx.carrot.id,
        givenAt: new Date(Date.now() - (i + 1) * 1000),
        reaction: 'ras' as const,
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date(),
        texture
      }))
    );
    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
    if (!('texturesTried' in out)) throw new Error('expected texturesTried in load result');
    expect(out.texturesTried).toBe(2);
  });

  it('texturesTried is 0 with no entries', async () => {
    const ctx = await setup();
    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
    if (!('texturesTried' in out)) throw new Error('expected texturesTried in load result');
    expect(out.texturesTried).toBe(0);
  });

  it.each(['q=car', 'q=car&reaction=bogus', 'category=legumes', 'reaction=ras', 'repeat=1'])(
    "texturesTried counts all of the child's textures even when %s hides a food",
    async (query) => {
      const ctx = await setup();
      const sibling = await seedChild({ createdBy: ctx.u.id });
      const entry = {
        childId: ctx.c.id,
        foodId: ctx.carrot.id,
        givenAt: new Date(),
        reaction: 'ras' as const,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      };
      await testDb.insert(foodEntries).values([
        { ...entry, texture: 'lisse' },
        { ...entry, foodId: ctx.apple.id, reaction: 'inconfort', texture: 'ecrasee' },
        { ...entry, childId: sibling.id, texture: 'finger' }
      ]);

      const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods?${query}`));
      expect(out.bentoFoods.map((food) => food.name)).toEqual(['Carotte']);
      expect(out.texturesTried).toBe(2);
    }
  );

  it('repeat=1 keeps allergen, texture and weekly counts when no food qualifies', async () => {
    const ctx = await setup();
    const [milk] = await testDb
      .insert(foods)
      .values({
        name: 'Lait infantile',
        category: 'produits_laitiers',
        isMajorAllergen: true,
        allergenType: 'lait',
        suggestedAgeMonths: 4,
        notes: null,
        isCustom: false,
        customForChildId: null
      })
      .returning();
    await testDb.insert(foodEntries).values([
      {
        childId: ctx.c.id,
        foodId: milk.id,
        givenAt: new Date(Date.now() - 1 * 86400_000),
        reaction: 'ras',
        texture: 'lisse',
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      },
      {
        childId: ctx.c.id,
        foodId: milk.id,
        givenAt: new Date(Date.now() - 2 * 86400_000),
        reaction: 'ras',
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      },
      {
        childId: ctx.c.id,
        foodId: milk.id,
        givenAt: new Date(Date.now() - 3 * 86400_000),
        reaction: 'ras',
        notes: null,
        loggedBy: ctx.u.id,
        createdAt: new Date()
      }
    ]);
    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods?repeat=1`));
    expect(out.bentoFoods).toEqual([]);
    expect(out.texturesTried).toBe(1);
    if (!('bentoAllergens' in out))
      throw new Error('expected bentoAllergens in repeat-empty branch');
    if (!('weeklyEntries' in out)) throw new Error('expected weeklyEntries in repeat-empty branch');
    const lait = out.bentoAllergens.find((a) => a.id === 'lait');
    expect(lait).toBeDefined();
    expect(lait!.state).toBe('cleared');
    expect(lait!.triedCount).toBe(3);
    expect(out.weeklyEntries.counts).toHaveLength(7);
    expect(out.weeklyEntries.counts.reduce((s, n) => s + n, 0)).toBe(3);
  });
});
