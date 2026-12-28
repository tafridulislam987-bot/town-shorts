// Single source of truth for world anchors used by StorySets.tsx and shots.ts.
// Keep all room/prop/character positions here; never duplicate these numbers.

export type Vec3 = [number, number, number];

// Set 1 - Night House & Hallway
export const HOUSE_ORIGIN: Vec3 = [0, 0, -8];

// Set 6 - Porch
export const PORCH_CENTER: Vec3 = [0, 1.0, -3.5];
export const PORCH_BOOT_PRINT: Vec3 = [0, 0.02, -1.0];
export const PORCH_JETT_POS: Vec3 = [0, 0.3, -4.6];

// Set 2 - Mr. Vance flashback
export const VANCE_POS: Vec3 = [-1.5, 0, -1];
export const VANCE_HEAD_Y: number = 1.35;
export const VANCE_BROOM_POS: Vec3 = [-1.2, 1.6, -0.5];

// Set 3/4/5 - Bedroom
export const BED_POS: Vec3 = [0, 0, -3.5];
export const JETT_BED_HEAD_POS: Vec3 = [0, 1.2, -4.0];
export const BEDROOM_DOOR_POS: Vec3 = [3.6, 0, -1.5];
export const DOORKNOB_POS: Vec3 = [3.4, 1.18, -1.5];

// Prints
export const CARPET_BOOT_PRINTS_POS: Vec3 = [1.0, 0, -2.2];
export const HALLWAY_WET_PRINTS_POS: Vec3 = [3.5, 0, -1.8];
export const THRESHOLD_STOMP_POS: Vec3 = [2.7, 0, -1.5];