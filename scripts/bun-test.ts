#!/usr/bin/env bun
// Per-file bun test runner. bun:test's mock.module is process-global with
// no per-file isolation, so files that mock $app/state, #lib/paraglide/runtime,
// #lib/server/db, etc. leak their overrides into every subsequent file in
// the same process. Vitest got per-file isolation for free. We get it by
// spawning a fresh bun process per file.
//
// Cost on 2026-12-07: 93 files took 22 s this way. One process with the same
// flags is faster, but there 12 tests failed and two files did not load, on
// a module or a mock that an earlier file had loaded.
//
// Usage:
//   bun scripts/bun-test.ts                    # run all tests under src/ and scripts/
//   bun scripts/bun-test.ts src/lib/utils       # subset path

import { readdirSync, statSync, writeSync } from 'node:fs';
import path from 'node:path';

// Write the full dump even if the reader starts late (#683). A call to
// process.exit can drop pending writes from process.stderr.write. On a
// nonblocking pipe writeSync can return a partial count or throw EAGAIN.
// Retry until all bytes are written.
function writeStderr(text: string): void {
  const bytes = Buffer.from(text);
  for (let offset = 0; offset < bytes.length;) {
    try {
      offset += writeSync(2, bytes, offset, bytes.length - offset);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EAGAIN') throw error;
      Bun.sleepSync(10);
    }
  }
}

const withNewline = (text: string): string => (text.endsWith('\n') ? text : `${text}\n`);

// A failed file's dump: the file's output without its (pass) lines, which
// keeps every line that names the fail (each (fail) line and the reason line
// under it, the error block, bun's counts), then the full output. In CI a file
// prints one (pass) line per passing case. With no (pass) line to leave out,
// the full output alone.
function dumpFailedFile(file: string, out: string, problem: string | null): void {
  const withoutPass = out
    .split('\n')
    .filter((line) => !line.startsWith('(pass) '))
    .join('\n');
  writeStderr(
    (problem ? `!! ${file}: ${problem}\n` : '') +
      (withoutPass === out
        ? ''
        : `== ${file}: output without its (pass) lines ==\n${withNewline(withoutPass)}`) +
      `== ${file}: full output ==\n${withNewline(out)}`
  );
}

function collectFiles(roots: string[]): string[] {
  const files: string[] = [];
  function walk(p: string): void {
    const stat = statSync(p);
    if (stat.isDirectory()) {
      for (const entry of readdirSync(p)) {
        if (entry === 'node_modules' || entry.startsWith('.')) continue;
        walk(path.join(p, entry));
      }
    } else if (/\.(test|spec)\.[jt]sx?$/.test(p)) {
      files.push(p);
    }
  }
  for (const root of roots) walk(root);
  return files.sort();
}

const args = process.argv.slice(2);
const passthroughFlags = args.filter((a) => a.startsWith('-'));
const paths = args.filter((a) => !a.startsWith('-'));
// scripts/ holds the repo's shell and Bun scripts.
const roots = paths.length > 0 ? paths : ['src', 'scripts'];

const files = collectFiles(roots);
if (files.length === 0) {
  console.error(`No test files found under ${roots.join(', ')}`);
  process.exit(1);
}

console.log(`Running ${files.length} test files (isolated processes)...\n`);

// Under CI a skipped test fails its file: a test that skips where a tool is
// missing, or a stray .skip, would leave the job green on code it never ran
// (#732). CI counts when it is non-empty, as playwright.config.ts reads it. A
// run without CI still skips.
const ci = Boolean(process.env.CI);

let totalPass = 0;
let totalFail = 0;
let totalSkip = 0;
const failedFiles: string[] = [];
const startWall = Date.now();

const children = new Set<Bun.Subprocess>();
let interrupted = 0;

function killChildren(): void {
  for (const child of children) {
    if (child.exitCode == null && child.signalCode == null) child.kill('SIGKILL');
  }
}

function stop(code: number): void {
  interrupted = code;
  process.exitCode = code;
  killChildren();
}

process.once('SIGINT', () => stop(130));
process.once('SIGTERM', () => stop(143));

async function runFile(file: string) {
  const child = Bun.spawn({
    cmd: ['bun', '--conditions=browser', 'test', '--timeout=5000', ...passthroughFlags, file],
    cwd: process.cwd(),
    stdout: 'pipe',
    stderr: 'pipe'
  });
  children.add(child);
  // Drain both streams while bun runs. Either can fill its pipe.
  const [stdout, stderr, exitCode] = await Promise.all([
    Bun.readableStreamToText(child.stdout),
    Bun.readableStreamToText(child.stderr),
    child.exited
  ]);
  return { file, out: stdout + stderr, exitCode, signal: child.signalCode };
}

async function runBatch(batch: string[], start: number): Promise<void> {
  const pending = batch.map(runFile);
  try {
    await Promise.all(pending);
  } catch (error) {
    // If a launch or a read fails, stop and reap the remaining children.
    killChildren();
    await Promise.allSettled(Array.from(children, (child) => child.exited));
    throw error;
  } finally {
    children.clear();
    // A sibling can fail before cancellation or a broken pipe ends this batch.
    const results = await Promise.allSettled(pending);
    results.forEach((result, offset) => {
      if (result.status === 'fulfilled') reportFile(start + offset, result.value);
    });
  }
}

function testCounts(out: string) {
  // Anchor the counters to bun's summary lines (" 10 pass", " 0 fail"), not
  // loose substrings. A bare /(\d+) fail/ also matches prose inside a printed
  // test name — e.g. a test named "returns ok:false with a 400 failure …"
  // yields a phantom "400 fail" — but only when bun emits per-test (pass)
  // lines (it does in CI), which is why this slipped through locally. The
  // leading `^\s*` + trailing `\b` pin the match to the real summary row.
  const passMatch = out.match(/^\s*(\d+) pass\b/m);
  const failMatch = out.match(/^\s*(\d+) fail\b/m);
  const skipMatch = out.match(/^\s*(\d+) skip\b/m);
  // Guard against bun changing its output format: if none of the counters
  // match, we have no signal at all — treat the file as a failure rather
  // than silently summing 0+0+0 and claiming green.
  const parsedNothing = passMatch == null && failMatch == null && skipMatch == null;
  const pass = passMatch ? Number(passMatch[1]) : 0;
  const fail = failMatch ? Number(failMatch[1]) : 0;
  const skip = skipMatch ? Number(skipMatch[1]) : 0;
  return { pass, fail, skip, parsedNothing };
}

type FileResult = Awaited<ReturnType<typeof runFile>>;

function failureReason(result: FileResult, counts: ReturnType<typeof testCounts>): string | null {
  const { signal, exitCode } = result;
  const { parsedNothing, pass, fail, skip } = counts;
  if (signal != null) return `runner: bun stopped by ${signal}`;
  if (parsedNothing) return "runner: couldn't parse bun test output";
  // Trust passing counts even on a nonzero exit so warnings can stay advisory.
  if (exitCode !== 0 && pass + fail + skip === 0) {
    return `runner: bun exited ${exitCode} with no parsed counts`;
  }
  // A file that also failed a test keeps its (fail) lines as the reason.
  if (ci && skip > 0 && fail === 0)
    return `${skip} skipped test(s) under CI, where every test must run`;
  return null;
}

function reportFile(i: number, result: FileResult): void {
  const { file, out } = result;
  const parsed = testCounts(out);
  const { pass, fail, skip } = parsed;
  totalPass += pass;
  totalFail += fail;
  totalSkip += skip;
  const reason = failureReason(result, parsed);
  const failed = fail > 0 || reason !== null;
  const status = failed ? 'FAIL' : 'pass';
  const counts = [pass && `${pass}p`, fail && `${fail}f`, skip && `${skip}s`]
    .filter(Boolean)
    .join(' ');
  console.log(`[${i + 1}/${files.length}] ${status.padEnd(4)} ${counts.padEnd(15)} ${file}`);
  if (failed) {
    failedFiles.push(file);
    dumpFailedFile(file, out, reason);
  }
}

// Only pair files on a full CI run. A custom reporter can write to one shared file.
// Finish each pair before writing a failure dump to a potentially slow reader.
const width = ci && args.length === 0 ? 2 : 1;
for (let i = 0; i < files.length; i += width) {
  await runBatch(files.slice(i, i + width), i);
  // Let Bun deliver signals queued while we wrote the last batch of results.
  await new Promise<void>((resolve) => setImmediate(resolve));
  if (interrupted) process.exit(interrupted);
}

const elapsedSec = ((Date.now() - startWall) / 1000).toFixed(1);
console.log(
  `\n${files.length} files | ${totalPass} pass | ${totalFail} fail | ${totalSkip} skip | ${elapsedSec}s`
);

// Whole-run sanity check: if we walked the tree and found test files but
// parsed zero of every counter, the regex contract with bun is broken.
// Don't let that masquerade as a clean run.
if (totalPass + totalFail + totalSkip === 0) {
  console.error(
    `\n!! Runner self-check failed: found ${files.length} test file(s) but parsed 0p/0f/0s overall.\n!! The bun test output format may have changed — counter regexes need updating.`
  );
  process.exit(2);
}

if (failedFiles.length > 0) {
  console.log(`\nFailed files:`);
  for (const f of failedFiles) console.log(`  ${f}`);
  process.exit(1);
}
