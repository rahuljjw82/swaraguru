import { assetUrl } from '../utils/assetUrl';

export interface SketchArtwork {
  id: string;
  src: string;
  title: string;
  caption: string;
  badge: string;
}

export interface MemoryPhoto {
  id: string;
  src: string;
  title: string;
  caption: string;
  tag: string;
}

export const CUSTOM_SKETCHES: SketchArtwork[] = [
  {
    id: 'guitar-hero',
    src: assetUrl('sketches/guitar-hero-sketch.jpg'),
    title: 'Swara Guitar Hero',
    caption: 'Every great guitarist starts with pure Sa Re Ga Ma & daily Riyaaz!',
    badge: 'Signature Sketch',
  },
  {
    id: 'studio-jam',
    src: assetUrl('sketches/studio-jam-sketch.jpg'),
    title: 'CT-X9000IN & Guitar Studio',
    caption: 'Mastering both 61 keys and 6 strings like a true multi-instrumentalist.',
    badge: 'Dual Instrument',
  },
  {
    id: 'stage-rockstar',
    src: assetUrl('sketches/stage-rockstar-sketch.jpg'),
    title: 'Stadium Concert Dream',
    caption: 'From bedroom practice to lights, spotlights, and cheering crowds!',
    badge: '3-Star Milestone',
  },
  {
    id: 'chord-master',
    src: assetUrl('sketches/chord-master-sketch.jpg'),
    title: 'Chord Master Jam',
    caption: 'Unlocking C, G, Am, F and every Bollywood & pop progression effortlessly.',
    badge: 'Chords Academy',
  },
  {
    id: 'classical-raag',
    src: assetUrl('sketches/classical-raag-sketch.jpg'),
    title: 'Moonlit Raag & Golden Ears',
    caption: 'Calm focus, deep listening, and feeling every Swara from the heart.',
    badge: 'Ear Lab Sketch',
  },
];

export const PERSONAL_MEMORIES: MemoryPhoto[] = [
  {
    id: 'home-sunburst',
    src: assetUrl('memories/home-sunburst-guitar.jpg'),
    title: 'Home Sunburst Jam',
    caption: 'Where every daily guitar riff begins',
    tag: 'Guitar',
  },
  {
    id: 'shop-blue-sit',
    src: assetUrl('memories/shop-blue-guitar-sit.jpg'),
    title: 'Blue Cutaway Groove',
    caption: 'Testing chords at the music store',
    tag: 'Guitar',
  },
  {
    id: 'shop-blue-stand',
    src: assetUrl('memories/shop-blue-guitar-stand.jpg'),
    title: 'Stage-Ready Stance',
    caption: 'Standing tall with rockstar confidence',
    tag: 'Stage',
  },
  {
    id: 'astro-rock',
    src: assetUrl('memories/astro-rock.jpg'),
    title: 'Astro Rock Energy',
    caption: 'Out-of-this-world musical ambition',
    tag: 'Vibe',
  },
  {
    id: 'stadium-dream',
    src: assetUrl('memories/stadium-dream.jpg'),
    title: 'Fearless Stadium Vibes',
    caption: 'Dream big — play loud and fearless!',
    tag: 'Dream',
  },
  {
    id: 'shillong-vibes',
    src: assetUrl('memories/shillong-vibes.jpg'),
    title: 'Shillong Music Capital',
    caption: 'Inspired by India’s rock & acoustic capital',
    tag: 'Inspiration',
  },
  {
    id: 'lily-pond',
    src: assetUrl('memories/lily-pond.jpg'),
    title: 'Peaceful Lily Pond',
    caption: 'Calm focus for soulful Ragas like Yaman & Bhupali',
    tag: 'Calm',
  },
  {
    id: 'bamboo-pavilion',
    src: assetUrl('memories/bamboo-pavilion.jpg'),
    title: 'Bamboo Unplugged',
    caption: 'Acoustic chill under natural vibes',
    tag: 'Unplugged',
  },
  {
    id: 'beach-shades',
    src: assetUrl('memories/beach-shades.jpg'),
    title: 'Ocean Rhythm',
    caption: 'Keep your tempo flowing smooth like waves',
    tag: 'Flow',
  },
  {
    id: 'galaxy-hero',
    src: assetUrl('memories/galaxy-hero.jpg'),
    title: 'Cosmic Explorer',
    caption: 'Exploring all 12 Swaras across the universe',
    tag: 'Focus',
  },
  {
    id: 'winter-smile',
    src: assetUrl('memories/winter-smile.jpg'),
    title: 'Cool Musician Smile',
    caption: 'Music should always feel joyful and fun',
    tag: 'Joy',
  },
  {
    id: 'express-train',
    src: assetUrl('memories/express-train.jpg'),
    title: 'Tempo Express',
    caption: 'Full steam ahead on Alankars & speed drills!',
    tag: 'Speed',
  },
  {
    id: 'festive-coffee',
    src: assetUrl('memories/festive-coffee.jpg'),
    title: 'Warm Practice Break',
    caption: 'Celebrate every small milestone along the way',
    tag: 'Break',
  },
];
