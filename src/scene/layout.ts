// Single source of truth for world anchors used by StorySets.tsx and shots.ts.
// Keep all room/prop/character positions here; never duplicate these numbers.

export type Vec3 = [number, number, number];

// Set 1 - Night House & Hallway
export const HOUSE_ORIGIN: Vec3 = [0, 0, -8];
export const HALLWAY_FLOOR_POS: Vec3 = [0, 0, -9.5];
export const FRIDGE_POS: Vec3 = [0.9, 1.0, -8.6];
export const PORCH_LIGHT_POS: Vec3 = [0, 2.8, -7.8];
export const HALLWAY_RUG_PRINTS_POS: Vec3 = [0, 0.01, -6.0];
export const NERVOUS_RESIDENT_POS: Vec3 = [-1.6, 0, -7.0];

// Set 6 - Porch
export const PORCH_CENTER: Vec3 = [0, 1.0, -3.5];
export const PORCH_BOOT_PRINT: Vec3 = [0, 0.02, -1.0];
export const PORCH_JETT_POS: Vec3 = [0, 0.3, -4.6];
export const CONCRETE_STEP_POS: Vec3 = [0, 0.0, -0.6];
export const PORCH_LIGHT_FIXTURE: Vec3 = [0, 3.0, -5.8];

// Set 2 - Mr. Vance flashback
export const VANCE_POS: Vec3 = [-1.5, 0, -1];
export const VANCE_HEAD_Y: number = 1.35;
export const VANCE_BROOM_POS: Vec3 = [-1.2, 1.6, -0.5];
export const SNAPPED_BROOM_POS: Vec3 = [1.0, 0.05, -14.0];
export const SNOW_WINDOW_POS: Vec3 = [3.5, 0, -4.9];

// Set 3/4/5 - Bedroom
export const BED_POS: Vec3 = [0, 0, -3.5];
export const JETT_BED_HEAD_POS: Vec3 = [0, 1.2, -4.0];
export const BEDROOM_DOOR_POS: Vec3 = [3.6, 0, -1.5];
export const DOORKNOB_POS: Vec3 = [3.4, 1.18, -1.5];
export const JETT_SAD_POS: Vec3 = [0, 0.8, -4.0];
export const PHOTO_PROP_POS: Vec3 = [0.6, 0.95, -3.6];
export const DOOR_GAP_POS: Vec3 = [3.0, 0.1, -1.5];

// Prints
export const CARPET_BOOT_PRINTS_POS: Vec3 = [1.0, 0, -2.2];
export const HALLWAY_WET_PRINTS_POS: Vec3 = [3.5, 0, -1.8];
export const THRESHOLD_STOMP_POS: Vec3 = [2.7, 0, -1.5];
export const TOPDOWN_PRINTS_POS: Vec3 = [0, 0.02, -2.5];
export const STAIRS_POS: Vec3 = [5.5, 0, -3.0];
export const FRONT_DOOR_POS: Vec3 = [0, 0, -7.8];
export const LINEN_CLOSET_POS: Vec3 = [1.5, 1.0, -3.3];