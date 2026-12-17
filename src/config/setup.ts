export type SetupGroup = 'peripherals' | 'pc';

export type SetupIconId =
  | 'monitor'
  | 'mouse'
  | 'keyboard'
  | 'keypad'
  | 'headset'
  | 'mousepad'
  | 'cpu'
  | 'gpu'
  | 'ram'
  | 'motherboard'
  | 'storage'
  | 'cooling'
  | 'case';

export interface SetupItem {
  id: string;
  category: string;
  group: SetupGroup;
  icon: SetupIconId;
  brand: string;
  /** Verified hardware model name. */
  model: string | null;
  /** Verified technical specifications list. */
  specs: string[];
  /** Relative path under /public (single optimized transparent WebP), or null for SVG fallback. */
  image: string | null;
  /** Optional custom alt text for product image. */
  imageAlt?: string | null;
  /** Optional official manufacturer product page URL. */
  officialUrl: string | null;
  officialLabel?: string;
  /** Optional affiliate URL (e.g. Amazon Associates). Hidden in UI while null. */
  affiliateUrl: string | null;
  affiliateLabel?: string;
  /** Optional personal observations or notes about the gear. */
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
    description: 'Displays, aiming hardware, keyboards, audio monitoring, and desk surface.',
  },
  {
    id: 'pc',
    eyebrow: '02 / CORE RIG',
    title: 'PC Specifications',
    description: 'Compute, graphics, memory, storage, liquid cooling, and chassis.',
  },
];

/**
 * Owner-verified hardware inventory with exact confirmed SKUs (15 items).
 * Visual product assets restored by owner authorization; third-party provenance and
 * rights notes remain documented in local manifests without claiming third-party copyright.
 */
export const SETUP_ITEMS: SetupItem[] = [
  // Gaming Peripherals
  {
    id: 'monitor-primary',
    category: 'Primary Monitor',
    group: 'peripherals',
    icon: 'monitor',
    brand: 'MSI',
    model: 'MSI MAG 276CXF',
    specs: ['1920×1080', '280 Hz', '27" Rapid VA'],
    image: 'assets/hardware/monitor-primary.webp',
    officialUrl: 'https://www.msi.com/Monitor/MAG-276CXF',
    officialLabel: 'MSI Official',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'monitor-secondary',
    category: 'Secondary Monitor',
    group: 'peripherals',
    icon: 'monitor',
    brand: 'Samsung',
    model: 'Samsung Odyssey G5 32" Curved',
    specs: ['LS32CG552ELMZD', '2560×1440 QHD', '165 Hz', 'HDR10 · FreeSync'],
    image: 'assets/hardware/monitor-secondary.webp',
    officialUrl: 'https://www.samsung.com/us/monitors/gaming/',
    officialLabel: 'Samsung',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'mouse',
    category: 'Mouse',
    group: 'peripherals',
    icon: 'mouse',
    brand: 'Logitech',
    model: 'Logitech G502 HERO',
    specs: ['400 DPI', 'HERO 25K Sensor'],
    image: 'assets/hardware/mouse.webp',
    officialUrl: 'https://www.logitechg.com/en-us/shop/p/g502-hero-gaming-mouse',
    officialLabel: 'Logitech G',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'keyboard-primary',
    category: 'Primary Keyboard',
    group: 'peripherals',
    icon: 'keyboard',
    brand: 'Redragon',
    model: 'Redragon Kumara Pro',
    specs: ['K552RGB-BRS-B', 'Brown Switch · ABNT2', 'Wireless · Bluetooth', 'RGB · Black'],
    image: 'assets/hardware/keyboard-primary.webp',
    officialUrl: 'https://www.redragon.com.br/',
    officialLabel: 'Redragon',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'keypad-secondary',
    category: 'Secondary Keypad',
    group: 'peripherals',
    icon: 'keypad',
    brand: 'SayoDevice',
    model: 'SayoDevice O3C White',
    specs: ['3-Key Hall Effect', 'OLED Display', 'Rotary Knob', 'RGB · White'],
    image: 'assets/hardware/keypad-secondary.webp',
    officialUrl: null,
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'headset',
    category: 'Headset',
    group: 'peripherals',
    icon: 'headset',
    brand: 'Havit',
    model: 'Havit HV-H2002D Black',
    specs: ['53 mm Drivers', '3.5 mm Analog', 'Black'],
    image: 'assets/hardware/headset.webp',
    officialUrl: 'https://havitsmart.com/products/havit-gaming-headphones-h2002d-3-5mm',
    officialLabel: 'Havit',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'mousepad',
    category: 'Mousepad',
    group: 'peripherals',
    icon: 'mousepad',
    brand: 'HyperX',
    model: 'HyperX Pulsefire Mat XL',
    specs: ['HMPM1-XL', 'PN: 4Z7X5AA', '900×420×3 mm', 'Cloth · Stitched Edges'],
    image: 'assets/hardware/mousepad.webp',
    officialUrl: 'https://row.hyperx.com/collections/mouse-pads/products/hyperx-pulsefire-mat-cloth-gaming-mouse-pad',
    officialLabel: 'HyperX',
    affiliateUrl: null,
    notes: null,
  },

  // PC Specifications
  {
    id: 'cpu',
    category: 'CPU',
    group: 'pc',
    icon: 'cpu',
    brand: 'AMD',
    model: 'AMD Ryzen 7 5700G',
    specs: ['8 Cores / 16 Threads', 'AM4 · Zen 3'],
    image: 'assets/hardware/cpu.webp',
    officialUrl: 'https://www.amd.com/en/support/downloads/drivers.html/processors/ryzen/ryzen-5000-series/amd-ryzen-7-5700g.html',
    officialLabel: 'AMD',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'gpu',
    category: 'GPU',
    group: 'pc',
    icon: 'gpu',
    brand: 'XFX',
    model: 'XFX AMD Radeon RX 7600',
    specs: ['RX-76PMBABFY', '8 GB GDDR6', 'RDNA 3'],
    image: 'assets/hardware/gpu.webp',
    officialUrl: 'https://www.amd.com/en/products/graphics/desktops/radeon/7000-series/amd-radeon-rx-7600.html',
    officialLabel: 'AMD RX 7600',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'motherboard',
    category: 'Motherboard',
    group: 'pc',
    icon: 'motherboard',
    brand: 'ASUS',
    model: 'ASUS PRIME B450M-GAMING II',
    specs: ['AM4 · B450 Chipset', 'Micro-ATX'],
    image: 'assets/hardware/motherboard.webp',
    officialUrl: 'https://www.asus.com/br/motherboards-components/motherboards/prime/prime-b450m-gaming-ii/',
    officialLabel: 'ASUS',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'ram',
    category: 'RAM',
    group: 'pc',
    icon: 'ram',
    brand: 'Corsair',
    model: 'Corsair Vengeance LPX Black 32 GB',
    specs: ['CMK32GX4M2E3200C16', '2×16 GB', 'DDR4 3200 MHz CL16'],
    image: 'assets/hardware/ram.webp',
    officialUrl: 'https://www.corsair.com/us/en/p/memory/cmk32gx4m2e3200c16/vengeance-lpx-32gb-2-x-16gb-ddr4-dram-3200mhz-c16-memory-kit-black-cmk32gx4m2e3200c16',
    officialLabel: 'Corsair',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'storage-primary',
    category: 'Primary SSD',
    group: 'pc',
    icon: 'storage',
    brand: 'Kingston',
    model: 'Kingston NV3 1 TB',
    specs: ['SNV3S/1000G', '1 TB', 'M.2 NVMe PCIe 4.0'],
    image: 'assets/hardware/storage-primary.webp',
    officialUrl: 'https://www.kingston.com/en/ssd/nv3-pcie-4-0-nvme-ssd',
    officialLabel: 'Kingston',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'storage-secondary',
    category: 'Secondary SSD',
    group: 'pc',
    icon: 'storage',
    brand: 'Kingston',
    model: 'Kingston A400 240 GB',
    specs: ['240 GB', 'SATA III'],
    image: 'assets/hardware/storage-secondary.webp',
    officialUrl: 'https://www.kingston.com/en/ssd/a400-solid-state-drive',
    officialLabel: 'Kingston',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'cooling',
    category: 'Cooling',
    group: 'pc',
    icon: 'cooling',
    brand: 'Rise Mode',
    model: 'Rise Mode Gamer Black RGB 240 mm',
    specs: ['RM-WCB-02-RGB', '240 mm AIO', 'RGB'],
    image: 'assets/hardware/cooling.webp',
    officialUrl: 'https://risemode.com/water-cooler',
    officialLabel: 'Rise Mode',
    affiliateUrl: null,
    notes: null,
  },
  {
    id: 'case',
    category: 'Case',
    group: 'pc',
    icon: 'case',
    brand: 'T-Dagger',
    model: 'T-Dagger Cube White',
    specs: ['T-TGC305W', 'Mid Tower', 'White'],
    image: 'assets/hardware/case.webp',
    officialUrl: 'https://www.t-dagger.com/products/t-dagger-t-tgc305w-gaming-case-cube-w',
    officialLabel: 'T-Dagger',
    affiliateUrl: null,
    notes: null,
  },
];
