// How much the device can carry. The game starts from a guess and steps down if it runs slowly.
// hd: how large the pictures of ground and walls are (0: 512, 1: 1024, 2: 2048 points); gtex: same for the weapons.
export const LEVELS = {
  low: { tex: 256, hd: 0, gtex: 0, aniso: 1, shadow: 1024, shR: 38, trees: .55, lod: .6, grass: 9000, grassR: 36, fx: 0, pr: .8, bots: .8 },
  mid: { tex: 512, hd: 1, gtex: 1, aniso: 2, shadow: 1536, shR: 52, trees: .8, lod: .85, grass: 26000, grassR: 48, fx: 1, pr: 1.15, bots: 1 },
  high: { tex: 512, hd: 2, gtex: 1, aniso: 4, shadow: 2048, shR: 66, trees: 1, lod: 1.15, grass: 60000, grassR: 64, fx: 1, pr: 1.6, bots: 1 },
  ultra: { tex: 512, hd: 2, gtex: 1, aniso: 8, shadow: 3072, shR: 84, trees: 1, lod: 1.7, grass: 95000, grassR: 82, fx: 1, pr: 2, bots: 1 },
};
export function guess() { const m = navigator.deviceMemory || 4, c = navigator.hardwareConcurrency || 4, t = matchMedia('(pointer:coarse)').matches; return t ? (m >= 8 && c >= 8 ? 'mid' : 'low') : m >= 8 && c >= 6 ? 'high' : 'mid'; }
