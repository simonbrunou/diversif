import { describe, expect, it } from 'bun:test';
import { defaultTextureForAgeMonths, isTextureKey } from './textures';

describe('textures', () => {
  it('isTextureKey accepts known keys and rejects unknown', () => {
    expect(isTextureKey('lisse')).toBe(true);
    expect(isTextureKey('finger')).toBe(true);
    expect(isTextureKey('foo')).toBe(false);
    expect(isTextureKey(null)).toBe(false);
  });

  it('defaultTextureForAgeMonths maps ranges deterministically', () => {
    expect(defaultTextureForAgeMonths(3)).toBe('lisse');
    expect(defaultTextureForAgeMonths(4)).toBe('lisse');
    expect(defaultTextureForAgeMonths(5.9)).toBe('lisse');
    expect(defaultTextureForAgeMonths(6)).toBe('moulinee');
    expect(defaultTextureForAgeMonths(6.9)).toBe('moulinee');
    expect(defaultTextureForAgeMonths(7)).toBe('ecrasee');
    expect(defaultTextureForAgeMonths(7.9)).toBe('ecrasee');
    expect(defaultTextureForAgeMonths(8)).toBe('petits-morceaux');
    expect(defaultTextureForAgeMonths(9)).toBe('petits-morceaux');
    expect(defaultTextureForAgeMonths(9.9)).toBe('petits-morceaux');
    expect(defaultTextureForAgeMonths(10)).toBe('morceaux');
    expect(defaultTextureForAgeMonths(36)).toBe('morceaux');
  });

  it('defaultTextureForAgeMonths never returns finger (finger is opt-in)', () => {
    for (let m = 0; m <= 48; m += 0.5) {
      expect(defaultTextureForAgeMonths(m)).not.toBe('finger');
    }
  });
});
