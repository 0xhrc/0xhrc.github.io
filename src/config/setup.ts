export type SetupGroup = 'peripherals' | 'pc';

export type SetupIconId =
  | 'monitor'
  | 'mouse'
  | 'keyboard'
  | 'headset'
  | 'mousepad'
  | 'cpu'
  | 'gpu'
  | 'ram'
  | 'motherboard'
  | 'storage'
  | 'cooling';

export interface SetupItem {
  id: string;
  category: string;
  group: SetupGroup;
  icon: SetupIconId;
  /** Verified hardware model name, or null while pending confirmation. */
  model: string | null;
  /** Verified technical specifications list. Leave empty until confirmed. */
  specs: string[];
  /** Relative path under /public (e.g. "assets/setup/mouse.webp"), or null. */
  image: string | null;
  /** Optional custom alt text for product image. */
  imageAlt?: string | null;
  /** Optional official manufacturer product page URL, or null. */
  officialUrl: string | null;
  officialLabel?: string;
  /** Optional verified affiliate URL, or null. Never publish fictional URLs. */
  affiliateUrl: string | null;
  affiliateLabel?: string;
  /** Personal observations or usage notes about the gear. */
  notes: string | null;
}

export interface SetupSectionMeta {
  id: SetupGroup;
  title: string;
  eyebrow: string;
  description: string;
}

export const SETUP_SECTIONS: SetupSectionMeta[] = [
  {
    id: 'peripherals',
    eyebrow: '01 / INPUT & DISPLAY',
    title: 'Gaming Peripherals',
    description: 'Primary display, aiming hardware, tactile input, and audio monitoring.',
  },
  {
    id: 'pc',
    eyebrow: '02 / CORE RIG',
    title: 'PC Specifications',
    description: 'Core compute, rendering, memory, storage, and thermal hardware.',
  },
];

/**
 * Hardware inventory schema.
 * Keep unverified values as null / [] — never publish fabricated models or affiliate URLs.
 */
export const SETUP_ITEMS: SetupItem[] = [
  // Gaming Peripherals
  {
    id: 'monitor',
    category: 'Monitor',
    group: 'peripherals',
    icon: 'monitor',
    model: null,
    specs: [],
    image: null,
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'mouse',
    category: 'Mouse',
    group: 'peripherals',
    icon: 'mouse',
    model: null,
    specs: [],
    image: null,
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'keyboard',
    category: 'Keyboard',
    group: 'peripherals',
    icon: 'keyboard',
    model: null,
    specs: [],
    image: null,
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'headset',
    category: 'Headset',
    group: 'peripherals',
    icon: 'headset',
    model: null,
    specs: [],
    image: null,
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'mousepad',
    category: 'Mousepad',
    group: 'peripherals',
    icon: 'mousepad',
    model: null,
    specs: [],
    image: null,
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },

  // PC Specifications
  {
    id: 'cpu',
    category: 'CPU',
    group: 'pc',
    icon: 'cpu',
    model: null,
    specs: [],
    image: null,
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'gpu',
    category: 'GPU',
    group: 'pc',
    icon: 'gpu',
    model: null,
    specs: [],
    image: null,
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'ram',
    category: 'RAM',
    group: 'pc',
    icon: 'ram',
    model: null,
    specs: [],
    image: null,
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'motherboard',
    category: 'Motherboard',
    group: 'pc',
    icon: 'motherboard',
    model: null,
    specs: [],
    image: null,
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'storage',
    category: 'Storage',
    group: 'pc',
    icon: 'storage',
    model: null,
    specs: [],
    image: null,
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'cooling',
    category: 'Cooling',
    group: 'pc',
    icon: 'cooling',
    model: null,
    specs: [],
    image: null,
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },
];
