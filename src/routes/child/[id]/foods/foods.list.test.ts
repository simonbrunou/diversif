import { beforeEach, describe, expect, it, mock } from 'bun:test';
import { testDb, resetTestDb } from '../../../../test/db';
import {
  captureFlow,
  makeRouteEvent,
  safeUser,
  seedChild,
  seedMembership,
  seedUser,
  loadData
} from '../../../../test/route';

mock.module('#lib/server/db/index.js', () => ({ db: testDb }));

import { foodEntries, foods } from '#lib/server/db/schema.js';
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
  it('rejects guests with a redirect to /login', async () => {
    const { c } = await setup();
    const r = await captureFlow(() =>
      load(
        makeRouteEvent({
          user: null,
          params: { id: String(c.id) },
          url: `http://localhost/child/${c.id}/foods`
        }) as unknown as Parameters<typeof load>[0]
      )
    );
    expect(r.kind).toBe('redirect');
  });

  it('redirects guests to /login even when the URL has a malformed id', async () => {
    const r = await captureFlow(() =>
      load(
        makeRouteEvent({
          user: null,
          params: { id: 'not-a-number' },
          url: `http://localhost/child/abc/foods`
        }) as unknown as Parameters<typeof load>[0]
      )
    );
    expect(r.kind).toBe('redirect');
  });

  it('rejects non-numeric child IDs with 404 before any query or membership check', async () => {
    const ctx = await setup();
    const r = await captureFlow(() =>
      load(
        makeRouteEvent({
          user: safeUser(ctx.u),
          memberships: [ctx.m],
          params: { id: 'not-a-number' },
          url: `http://localhost/child/abc/foods`
        }) as unknown as Parameters<typeof load>[0]
      )
    );
    expect(r.kind).toBe('error');
    if (r.kind === 'error') expect(r.status).toBe(404);
  });

  it('rejects authenticated users without membership with 403', async () => {
    const ctx = await setup();
    const intruder = await seedUser({ email: 'intruder@example.com' });
    const r = await captureFlow(() =>
      load(
        makeRouteEvent({
          user: safeUser(intruder),
          memberships: [],
          params: { id: String(ctx.c.id) },
          url: `http://localhost/child/${ctx.c.id}/foods`
        }) as unknown as Parameters<typeof load>[0]
      )
    );
    expect(r.kind).toBe('error');
    if (r.kind === 'error') expect(r.status).toBe(403);
  });

  it('excludes sibling entries from the unfiltered food cards and counts', async () => {
    const ctx = await setup();
    await ctx.log(ctx.carrot.id, 'ras', 1);
    await ctx.log(ctx.apple.id, 'ras', 2);
    const sibling = await seedChild({ createdBy: ctx.u.id });
    await testDb.insert(foodEntries).values({
      childId: sibling.id,
      foodId: ctx.apple.id,
      givenAt: new Date(),
      reaction: 'reaction',
      loggedBy: ctx.u.id,
      createdAt: new Date()
    });
    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
    expect(out.bentoFoods).toMatchObject([
      { name: 'Carotte', tried: 1, status: 'ras' },
      { name: 'Pomme', tried: 1, status: 'ras' }
    ]);
    expect(out.foodCount).toBe(2);
    expect(out.categoryCount).toBe(2);
    expect(out.filters).toEqual({ q: '', category: '', reaction: '', repeat: false });
    expect(out).not.toHaveProperty('entries');
  });

  it('filters by category', async () => {
    const ctx = await setup();
    await ctx.log(ctx.carrot.id, 'ras', 1);
    await ctx.log(ctx.apple.id, 'ras', 2);
    const out = loadData(
      await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods?category=fruits`)
    );
    expect(out.bentoFoods.map((f) => f.name)).toEqual(['Pomme']);
    expect(out.foodCount).toBe(1);
    expect(out.categoryCount).toBe(1);
    expect(out.filters.category).toBe('fruits');
  });

  it('counts only entries matching the reaction filter', async () => {
    const ctx = await setup();
    await ctx.log(ctx.carrot.id, 'ras', 1);
    await ctx.log(ctx.apple.id, 'reaction', 1);
    await ctx.log(ctx.apple.id, 'inconfort', 2);
    const out = loadData(
      await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods?reaction=inconfort`)
    );
    expect(out.bentoFoods).toMatchObject([{ name: 'Pomme', tried: 1, status: 'inconfort' }]);
    expect(out.filters.reaction).toBe('inconfort');
  });

  it('ignores reaction filter for unknown values', async () => {
    const ctx = await setup();
    await ctx.log(ctx.carrot.id, 'ras', 1);
    const out = loadData(
      await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods?reaction=bogus`)
    );
    expect(out.bentoFoods.map((f) => f.name)).toEqual(['Carotte']);
    expect(out.filters.reaction).toBe('bogus');
  });

  it('filters by text query (q)', async () => {
    const ctx = await setup();
    await ctx.log(ctx.carrot.id, 'ras', 1);
    await ctx.log(ctx.apple.id, 'ras', 2);
    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods?q=pom`));
    expect(out.bentoFoods.map((f) => f.name)).toEqual(['Pomme']);
    expect(out.filters.q).toBe('pom');
  });

  it('repeat=1 keeps the filters and returns no cards when no food qualifies', async () => {
    const ctx = await setup();
    const url = `http://localhost/child/${ctx.c.id}/foods?repeat=1&q=pom&category=fruits&reaction=ras`;
    const out = loadData(await loadFor(ctx, url));
    expect(out.bentoFoods).toEqual([]);
    expect(out.foodCount).toBe(0);
    expect(out.categoryCount).toBe(0);
    expect(out.filters).toEqual({ q: 'pom', category: 'fruits', reaction: 'ras', repeat: true });
    expect(out).not.toHaveProperty('entries');
  });

  it('repeat=1 keeps a food given once and excludes one given three times', async () => {
    const ctx = await setup();
    await ctx.log(ctx.carrot.id, 'ras', 1);
    await ctx.log(ctx.apple.id, 'ras', 1);
    await ctx.log(ctx.apple.id, 'ras', 2);
    await ctx.log(ctx.apple.id, 'ras', 3);
    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods?repeat=1`));
    expect(out.bentoFoods.map((f) => [f.name, f.tried])).toEqual([['Carotte', 1]]);
  });

  it('repeat=1 keeps a food given twice and leaves out one with inconfort on any entry', async () => {
    const ctx = await setup();
    await ctx.log(ctx.carrot.id, 'ras', 1);
    await ctx.log(ctx.carrot.id, 'ras', 2);
    await ctx.log(ctx.apple.id, 'ras', 1);
    await ctx.log(ctx.apple.id, 'inconfort', 3);
    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods?repeat=1`));
    expect(out.bentoFoods.map((f) => [f.name, f.tried])).toEqual([['Carotte', 2]]);
  });

  it('counts an entry when loggedBy is null', async () => {
    const ctx = await setup();
    await testDb.insert(foodEntries).values({
      childId: ctx.c.id,
      foodId: ctx.carrot.id,
      givenAt: new Date(),
      reaction: 'ras',
      notes: null,
      loggedBy: null,
      createdAt: new Date()
    });
    const out = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
    expect(out.bentoFoods).toMatchObject([{ name: 'Carotte', tried: 1 }]);
  });

  it('finds and counts a food even after 205 newer entries', async () => {
    const ctx = await setup();
    const [epinard] = await testDb
      .insert(foods)
      .values({
        name: 'Épinard',
        category: 'legumes',
        isMajorAllergen: false,
        allergenType: null,
        suggestedAgeMonths: 6,
        notes: null,
        isCustom: false,
        customForChildId: null
      })
      .returning();
    await ctx.log(epinard.id, 'ras', 300);
    for (let i = 0; i < 205; i++) {
      await ctx.log(ctx.carrot.id, 'ras', i);
    }

    const searched = loadData(
      await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods?q=epinard`)
    );
    expect(searched.bentoFoods.map((f) => f.name)).toEqual(['Épinard']);
    expect(searched.foodCount).toBe(1);

    const all = loadData(await loadFor(ctx, `http://localhost/child/${ctx.c.id}/foods`));
    expect(all.bentoFoods).toMatchObject([
      { name: 'Carotte', tried: 205 },
      { name: 'Épinard', tried: 1 }
    ]);
    expect(all.foodCount).toBe(2); // Carotte + Épinard
    expect(all.categoryCount).toBe(1); // both are 'legumes'
  });
});
