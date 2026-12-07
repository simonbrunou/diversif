import * as m from '#lib/paraglide/messages.js';
import type { TextureKey } from './textures';

const LABEL_FNS: Record<TextureKey, () => string> = {
  lisse: m.textureLisse,
  moulinee: m.textureMoulinee,
  ecrasee: m.textureEcrasee,
  'petits-morceaux': m.texturePetitsMorceaux,
  morceaux: m.textureMorceaux,
  finger: m.textureFinger
};

export function getTextureLabel(key: TextureKey): string {
  return LABEL_FNS[key]();
}

export type { TextureKey };
