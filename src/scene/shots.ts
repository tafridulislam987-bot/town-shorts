import { TIMING_WORDS, TIMING_START_FRAMES } from "../timings.generated";
import { DURATION_FRAMES } from "../duration.generated";

export type Vec3 = [number, number, number];

export type Expression =
  | "smile"
  | "worried"
  | "shocked"
  | "neutral"
  | "soft_smile"
  | "angry"
  | "scared"
  | "sad"
  | "dread"
  | "eyes-closed";

export type Framing = "CU" | "MS" | "WS" | "DETAIL" | "AERIAL";

export type SceneId =
  | "town_swoop"
  | "hallway_intro"
  | "kitchen_fridge"
  | "porch_night"
  | "hallway_resident"
  | "vance_room"
  | "vance_yard_broom"
  | "vance_window_snow"
  | "bedroom"
  | "doorknob"
  | "mom_room"
  | "hallway_wet"
  | "hallway_morning"
  | "porch_morning";

export type Shot = {
  id: string;
  index: number;
  name: string;
  scene: SceneId;
  beat: string;
  framing: Framing;
  startFrame: number;
  endFrame: number;
  from: Vec3;
  to: Vec3;
  lookFrom: Vec3;
  lookTo: Vec3;
  fov: number;
  shake: number;
  expression: Expression;
  // Head-centre height of the main character in this shot (when one is on camera).
  charHeadY?: number;
  // Only the approved doorknob beat may sit closer than 1.5 units.
  allowClose?: boolean;
};

type ShotSpec = {
  id: string;
  scene: SceneId;
  beat: string;
  name: string;
  framing: Framing;
  // Voice line (0..32) this shot belongs to, and where the shot starts inside it (0..1).
  line: number;
  at: number;
  // Optional spoken word that anchors the cut exactly (overrides `at` when real word timings exist).
  word?: string;
  from: Vec3;
  to: Vec3;
  look: Vec3;
  lookTo?: Vec3;
  fov: number;
  shake?: number;
  expression: Expression;
  headY?: number;
  allowClose?: boolean;
};

// One opening swoop shot + 67 unique cuts = 68 shots. Every camera tuple is used once.
// `line` / `at` anchor each cut to the spoken narration in out/timings.json.
const SHOT_SPECS: ShotSpec[] = [
  // ---------------- Line 0: opening one-take aerial swoop -> glowing porch prints
  { id: "swoop_town", scene: "town_swoop", beat: "swoop", name: "Opening aerial town swoop to glowing prints", framing: "AERIAL", line: 0, at: 0, from: [26, 30, 30], to: [1.1, 2.0, 4.9], look: [0, 3, -2], lookTo: [0.1, 0.35, 1.6], fov: 42, expression: "neutral" },

  // ---------------- Line 1: You never see a ghost.
  { id: "hall_wide", scene: "hallway_intro", beat: "hall_wide", name: "Night hallway wide, prints ahead", framing: "WS", line: 1, at: 0, from: [0, 1.35, 2.6], to: [0, 1.28, 1.7], look: [0, 1.05, -4.4], fov: 42, expression: "neutral" },

  // ---------------- Line 2: hear them moving through the house, repeating every step
  { id: "hall_prints_low", scene: "hallway_intro", beat: "hall_low", name: "Rug prints low tracking", framing: "MS", line: 2, at: 0, from: [0.05, 0.34, 0.9], to: [0.05, 0.3, 0.1], look: [0, 0.26, -3.6], fov: 40, expression: "neutral" },
  { id: "hall_side", scene: "hallway_intro", beat: "hall_side", name: "Hall side angle to framed door", framing: "MS", line: 2, at: 0.5, from: [0.95, 1.1, -0.4], to: [0.8, 1.02, -1.0], look: [-0.2, 0.62, -3.4], fov: 40, expression: "neutral" },

  // ---------------- Line 3: Opening the fridge. Checking the porch light. Walking down the hall to bed.
  { id: "kitchen_swing", scene: "kitchen_fridge", beat: "kitchen_swing", name: "Fridge door swings open, warm spill", framing: "WS", line: 3, at: 0, from: [2.5, 1.95, 3.95], to: [1.95, 1.72, 3.2], look: [0.4, 0.88, -1.45], fov: 56, expression: "neutral" },
  { id: "kitchen_spill_prints", scene: "kitchen_fridge", beat: "kitchen_prints", name: "Open fridge, counter and two boot prints in spill", framing: "MS", line: 3, at: 0.25, word: "fridge", from: [1.95, 1.38, 2.7], to: [1.6, 1.22, 2.05], look: [-0.4, 0.62, -1.6], fov: 42, expression: "neutral" },
  { id: "porch_light_on", scene: "porch_night", beat: "porch_on", name: "Bracketed lantern clicks on over porch and street", framing: "WS", line: 3, at: 0.5, word: "checking", from: [2.5, 1.65, 6.2], to: [1.95, 1.5, 5.4], look: [0.15, 1.15, -1.8], fov: 40, expression: "neutral" },
  { id: "resident_hall", scene: "hallway_resident", beat: "resident_pressed", name: "Nervous resident pressed to hallway wall, empty hands", framing: "MS", line: 3, at: 0.75, word: "walking", from: [0.95, 1.36, 1.8], to: [0.7, 1.24, 1.1], look: [-0.55, 1.14, -1.25], fov: 40, expression: "worried", headY: 1.39 },

  // ---------------- Line 4: rule is simple... seventh night fade away
  { id: "resident_prints_fade", scene: "hallway_resident", beat: "resident_door", name: "Prints fade through open doorway", framing: "WS", line: 4, at: 0, from: [0.65, 1.25, 0.7], to: [0.5, 1.12, 0.1], look: [0.0, 0.8, -4.4], fov: 40, expression: "worried", headY: 1.39 },
  { id: "resident_worried", scene: "hallway_resident", beat: "resident_cu", name: "Resident worried close-up", framing: "CU", line: 4, at: 0.5, word: "seventh", from: [0.62, 1.5, 0.2], to: [0.45, 1.45, -0.15], look: [-0.92, 1.38, -1.15], fov: 28, expression: "worried", headY: 1.39 },

  // ---------------- Line 5: Last winter, Mr. Vance got angry on Day Three...
  { id: "vance_sweeping", scene: "vance_room", beat: "vance_sweep", name: "Vance angry, sweeping prints", framing: "MS", line: 5, at: 0, from: [0.65, 1.32, 1.95], to: [0.45, 1.22, 1.35], look: [0.0, 1.06, -0.9], fov: 40, expression: "angry", headY: 1.54 },
  { id: "vance_side_sweep", scene: "vance_room", beat: "vance_side", name: "Vance side profile broom sweep at the glowing prints", framing: "MS", line: 5, at: 0.34, word: "three", from: [2.2, 1.25, 0.75], to: [1.9, 1.15, 0.45], look: [0.0, 1.15, -0.85], fov: 40, expression: "angry", headY: 1.54 },
  { id: "vance_angry_cu", scene: "vance_room", beat: "vance_cu", name: "Vance angry in brown sweater, both hands on the sweeping broom", framing: "MS", line: 5, at: 0.68, word: "sweep", from: [1.25, 1.52, 2.7], to: [0.95, 1.4, 2.1], look: [-0.12, 1.02, -0.85], fov: 36, expression: "angry", headY: 1.54 },

  // ---------------- Line 6: By morning, broom snapped in half in the yard... boots around window
  { id: "yard_snapped_broom", scene: "vance_yard_broom", beat: "yard_wide", name: "Morning yard: snapped broom grounded on the grass", framing: "WS", line: 6, at: 0, from: [2.4, 1.0, 3.4], to: [2.0, 0.85, 2.95], look: [0.15, 0.12, 0.42], fov: 40, expression: "neutral" },
  { id: "yard_broom_close", scene: "vance_yard_broom", beat: "yard_close", name: "Snapped 0.72 m and 0.62 m broom halves and straw on the grass", framing: "DETAIL", line: 6, at: 0.17, word: "broom", from: [-1.45, 0.5, 2.35], to: [-1.1, 0.38, 1.8], look: [0.32, 0.06, 0.46], fov: 36, expression: "neutral" },
  { id: "yard_fence_tree", scene: "vance_yard_broom", beat: "yard_fence", name: "Splatted yard, fence and branching tree", framing: "MS", line: 6, at: 0.34, from: [3.4, 1.1, 2.3], to: [2.7, 0.95, 1.6], look: [-0.9, 0.8, -3.0], fov: 40, expression: "neutral" },
  { id: "window_snow_wide", scene: "vance_window_snow", beat: "window_wide", name: "Out the bedroom window: amber prints across moonlit snow", framing: "WS", line: 6, at: 0.5, word: "heavy", from: [0.05, 1.52, 1.55], to: [0.0, 1.45, 1.15], look: [0.0, 0.5, -2.6], fov: 46, expression: "neutral" },
  { id: "window_snow_prints", scene: "vance_window_snow", beat: "window_prints", name: "Glowing amber boot prints pacing in the snow, final pair facing the glass", framing: "DETAIL", line: 6, at: 0.7, word: "window", from: [0.4, 1.45, 1.5], to: [0.35, 1.38, 1.2], look: [0.1, 0.2, -2.75], fov: 30, expression: "neutral" },

  // ---------------- Line 7: My name is Jett. I'm eleven... grandpa passed away in his sleep.
  { id: "bed_sad", scene: "bedroom", beat: "bed_sad", name: "Jett sad in bed holding framed photo", framing: "MS", line: 7, at: 0, from: [1.05, 1.42, 1.1], to: [0.85, 1.32, 0.6], look: [-0.6, 1.1, -1.75], fov: 38, expression: "sad", headY: 1.496 },
  { id: "bed_sad_cu", scene: "bedroom", beat: "bed_sad_cu", name: "OTS past the framed photo at Jett's face", framing: "MS", line: 7, at: 0.36, from: [-0.15, 1.42, 0.05], to: [-0.3, 1.35, -0.25], look: [-0.82, 1.34, -1.72], fov: 34, expression: "sad", headY: 1.496 },
  { id: "photo_detail", scene: "bedroom", beat: "photo", name: "Framed photo of Jett and Grandpa", framing: "DETAIL", line: 7, at: 0.68, from: [-0.28, 1.16, 0.4], to: [-0.33, 1.13, 0.25], look: [-0.75, 1.1, -1.3], fov: 20, expression: "sad" },

  // ---------------- Line 8: For the first three nights, the house felt weirdly familiar.
  { id: "door_gap", scene: "bedroom", beat: "door_gap", name: "Low angle behind closed door, prints pause outside", framing: "DETAIL", line: 8, at: 0, from: [0.5, 0.3, 0.75], to: [0.5, 0.26, 0.3], look: [2.2, 0.14, -0.9], fov: 36, expression: "worried" },
  { id: "bed_familiar", scene: "bedroom", beat: "bed_familiar", name: "Jett tucked under raised blanket, soft smile", framing: "MS", line: 8, at: 0.5, from: [0.1, 1.32, 0.75], to: [-0.05, 1.26, 0.35], look: [-0.75, 1.12, -1.6], fov: 38, expression: "soft_smile", headY: 1.496 },

  // ---------------- Line 9: At midnight... heavy thump... walk down hallway... pause outside my door
  { id: "blanket_listen", scene: "bedroom", beat: "bed_listen", name: "Jett listening from the window side of the bed", framing: "MS", line: 9, at: 0, from: [-1.6, 1.38, 0.3], to: [-1.45, 1.3, 0.0], look: [-0.65, 1.26, -1.58], fov: 36, expression: "worried", headY: 1.496 },
  { id: "door_walk", scene: "bedroom", beat: "door_pass", name: "Boot prints pass the doorway", framing: "MS", line: 9, at: 0.35, from: [0.15, 1.35, 0.9], to: [0.0, 1.28, 0.5], look: [1.65, 1.0, -1.0], fov: 40, expression: "worried" },
  { id: "floor_pause", scene: "bedroom", beat: "door_pause", name: "Prints stall behind the under-door gap, warm light slivers", framing: "DETAIL", line: 9, at: 0.7, from: [0.35, 0.2, 0.45], to: [0.3, 0.16, 0.1], look: [2.3, 0.05, -0.9], fov: 34, expression: "worried" },

  // ---------------- Line 10: I wasn't even scared. I just lay under my blanket and smiled in the dark.
  { id: "bed_smile", scene: "bedroom", beat: "bed_smile", name: "Jett tucked under folded blanket, smiling", framing: "CU", line: 10, at: 0, from: [0.15, 1.52, 0.35], to: [0.0, 1.47, 0.0], look: [-0.75, 1.4, -1.55], fov: 30, expression: "smile", headY: 1.496 },
  { id: "room_wide", scene: "bedroom", beat: "room_wide", name: "Wide bedroom: bed, nightstand, warm lamp and closed door", framing: "WS", line: 10, at: 0.5, from: [1.9, 2.0, 3.6], to: [1.7, 1.88, 3.1], look: [0.65, 0.9, -1.5], fov: 64, expression: "soft_smile", headY: 1.496 },

  // ---------------- Line 11: Then on Day Five, the footsteps didn't pause outside my door.
  { id: "hall_peek", scene: "bedroom", beat: "door_pass_fast", name: "Prints keep walking past the door", framing: "MS", line: 11, at: 0, from: [1.5, 1.15, 0.5], to: [1.3, 1.02, 0.15], look: [2.0, 0.55, -1.2], fov: 40, expression: "worried" },
  { id: "worried_cu", scene: "bedroom", beat: "bed_worried_cu", name: "Jett side profile against the moonlit window", framing: "MS", line: 11, at: 0.5, from: [0.6, 1.5, -0.55], to: [0.5, 1.44, -0.85], look: [-1.3, 1.36, -1.95], fov: 32, expression: "worried", headY: 1.496 },

  // ---------------- Line 12: The brass knob turned slowly. The door creaked open.
  { id: "doorknob_turn", scene: "doorknob", beat: "doorknob", name: "Warm satin brass doorknob at (0.35, 0.95, -1.14) turns 0 to +45 deg", framing: "DETAIL", line: 12, at: 0, from: [0.62, 1.18, 0.75], to: [0.52, 1.1, 0.45], look: [0.35, 0.95, -1.14], fov: 28, expression: "worried", allowClose: true },
  { id: "door_creak", scene: "bedroom", beat: "door_creak", name: "Bedroom door swings inward to 75 deg, seen cleanly from inside the room", framing: "MS", line: 12, at: 0.5, word: "door", from: [-0.7, 1.15, 1.9], to: [-0.55, 1.1, 1.5], look: [1.6, 0.95, -0.9], fov: 46, expression: "worried" },

  // ---------------- Line 13: deep indentations pressing across the carpet toward my bed
  { id: "dents_low", scene: "bedroom", beat: "dents_low", name: "Low floor: dark boot dents press across carpet", framing: "MS", line: 13, at: 0, from: [1.35, 0.7, 1.3], to: [1.15, 0.6, 0.75], look: [0.62, 0.18, -0.8], fov: 38, expression: "worried" },
  { id: "dents_close", scene: "bedroom", beat: "dents_close", name: "True-size glowing boot print pressing into the carpet", framing: "DETAIL", line: 13, at: 0.5, word: "one", from: [1.0, 0.95, 1.0], to: [0.9, 0.8, 0.55], look: [0.62, 0.06, -0.85], fov: 28, expression: "scared" },

  // ---------------- Line 14: My heart froze.
  { id: "shocked_cu", scene: "bedroom", beat: "bed_shocked", name: "Jett shocked close-up", framing: "CU", line: 14, at: 0, from: [0.2, 1.58, 0.25], to: [0.05, 1.5, -0.1], look: [-0.75, 1.4, -1.55], fov: 30, expression: "shocked", headY: 1.496 },

  // ---------------- Line 15: I pulled the blanket up to my chin and stared at the empty air beside my pillow.
  { id: "blanket_cu", scene: "bedroom", beat: "blanket_up", name: "Jett pulls the blanket up at a low side angle", framing: "MS", line: 15, at: 0, from: [0.55, 1.18, 1.1], to: [0.35, 1.1, 0.7], look: [-0.72, 1.12, -1.55], fov: 38, expression: "scared", headY: 1.496 },
  { id: "bedside_air", scene: "bedroom", beat: "empty_air", name: "Staring at the empty air beside the pillow", framing: "MS", line: 15, at: 0.5, from: [0.75, 1.32, 0.45], to: [0.55, 1.24, 0.0], look: [-0.05, 1.22, -1.75], fov: 40, expression: "dread", headY: 1.496 },

  // ---------------- Line 16: The footsteps stopped right next to my mattress, the floorboards groaning...
  { id: "mattress_groan", scene: "bedroom", beat: "mattress_groan", name: "Prints beside the mattress, floorboards groaning", framing: "MS", line: 16, at: 0, from: [1.7, 1.15, 0.7], to: [1.4, 1.05, 0.15], look: [0.0, 1.05, -1.5], fov: 40, expression: "dread", headY: 1.496 },
  { id: "boards_creak", scene: "bedroom", beat: "boards_creak", name: "Floorboards creak beside the boot prints", framing: "DETAIL", line: 16, at: 0.5, from: [0.2, 0.62, 1.45], to: [0.2, 0.52, 0.85], look: [0.62, 0.12, -0.85], fov: 32, expression: "dread" },

  // ---------------- Line 17: Except the footprints weren't pointing at me.
  { id: "topdown_prints", scene: "bedroom", beat: "topdown_1", name: "Top-down reveal: bed edge and boot prints", framing: "DETAIL", line: 17, at: 0, from: [0.65, 2.35, -0.8], to: [0.6, 2.05, -0.85], look: [0.4, 0.0, -0.9], fov: 46, expression: "shocked" },

  // ---------------- Line 18: turned away, heels against my bedframe, toes facing toward the open doorway.
  { id: "topdown_prints_2", scene: "bedroom", beat: "topdown_2", name: "Top-down push-in on two parallel prints, heels at the bedframe", framing: "DETAIL", line: 18, at: 0, from: [0.55, 2.15, -1.12], to: [0.5, 1.85, -1.05], look: [0.4, 0.0, -0.9], fov: 44, expression: "shocked" },
  { id: "topdown_wide", scene: "bedroom", beat: "topdown_wide", name: "High 3/4: both prints point at the open doorway", framing: "MS", line: 18, at: 0.5, from: [1.7, 2.5, 0.55], to: [1.5, 2.25, 0.25], look: [0.5, 0.3, -0.95], fov: 42, expression: "shocked" },

  // ---------------- Line 19: That's when I heard it.
  { id: "listen_cu", scene: "bedroom", beat: "bed_listen_cu", name: "Jett frozen, seen from the doorway side", framing: "MS", line: 19, at: 0, from: [1.45, 1.42, 0.45], to: [1.2, 1.34, 0.1], look: [-0.62, 1.3, -1.45], fov: 38, expression: "dread", headY: 1.496 },

  // ---------------- Line 20: Squelch.
  { id: "squelch_print", scene: "hallway_wet", beat: "wet_close", name: "Glossy wet bare print close-up", framing: "DETAIL", line: 20, at: 0, from: [0.8, 0.5, -1.0], to: [0.75, 0.42, -1.35], look: [-0.08, 0.06, -2.55], fov: 22, expression: "shocked" },

  // ---------------- Line 21: Out in the dark hallway, a second pair... wet bare feet... toward my room
  { id: "wet_hall_ms", scene: "hallway_wet", beat: "wet_hall", name: "Linen closet hallway, pale wet bare prints", framing: "MS", line: 21, at: 0, from: [0.55, 1.15, 1.4], to: [0.3, 1.05, 0.7], look: [-0.45, 0.95, -2.2], fov: 40, expression: "shocked" },
  { id: "wet_prints_low", scene: "hallway_wet", beat: "wet_low", name: "Low track of icy-blue wet bare prints with flat organic toes", framing: "MS", line: 21, at: 0.34, word: "started", from: [0.25, 0.55, -0.5], to: [0.2, 0.45, -1.2], look: [-0.1, 0.2, -3.0], fov: 40, expression: "shocked" },
  { id: "wet_doorway", scene: "hallway_wet", beat: "wet_door", name: "Wet prints creep toward bedroom doorway", framing: "MS", line: 21, at: 0.68, word: "dragging", from: [-0.65, 1.0, -0.15], to: [-0.5, 0.9, -0.7], look: [0.75, 0.75, -3.5], fov: 40, expression: "scared" },

  // ---------------- Line 22: Nobody else lived in our house.
  { id: "wet_hall_empty", scene: "hallway_wet", beat: "wet_wide", name: "Empty dark hallway wide", framing: "WS", line: 22, at: 0, from: [0.0, 1.4, 2.5], to: [0.0, 1.3, 1.7], look: [0, 1.0, -3.6], fov: 42, expression: "worried" },

  // ---------------- Line 23: My mom was asleep downstairs. And those bare footprints were already past the linen closet.
  { id: "mom_asleep", scene: "mom_room", beat: "mom", name: "Mom asleep under dark covers downstairs, eyes peacefully shut", framing: "MS", line: 23, at: 0, from: [0.42, 1.42, 1.55], to: [0.3, 1.32, 1.25], look: [0.02, 0.62, -0.85], fov: 42, expression: "eyes-closed" },
  { id: "linen_closet", scene: "hallway_wet", beat: "linen", name: "Clean flat paneled white linen closet door, wet prints already past it", framing: "MS", line: 23, at: 0.5, word: "those", from: [1.0, 1.3, 0.5], to: [0.85, 1.22, -0.1], look: [-1.15, 1.08, -1.9], fov: 42, expression: "shocked" },
  { id: "stairs_down", scene: "hallway_wet", beat: "stairs", name: "Stairs and front door at hall end", framing: "MS", line: 23, at: 0.8, word: "linen", from: [0.85, 1.2, -2.2], to: [0.65, 1.25, -3.0], look: [-0.25, 0.1, -5.8], fov: 42, expression: "shocked" },

  // ---------------- Line 24: The moment they reached my doorway, a cold gust of wind slammed through the room.
  { id: "gust_ots", scene: "bedroom", beat: "gust_ots", name: "OTS past blanket as gust sweeps room", framing: "MS", line: 24, at: 0, from: [-0.15, 1.42, 0.35], to: [-0.15, 1.36, 0.05], look: [1.9, 1.05, -1.3], fov: 40, expression: "scared", headY: 1.496 },
  { id: "gust_curtains", scene: "bedroom", beat: "gust_curtains", name: "Bedroom curtains swing sideways up to 28 degrees in the gust", framing: "MS", line: 24, at: 0.5, word: "gust", from: [0.9, 1.25, 0.5], to: [0.6, 1.2, 0.15], look: [-1.4, 1.45, -2.55], fov: 40, expression: "scared" },

  // ---------------- Line 25: Grandpa's invisible boots shifted half a step forward...
  { id: "shift_step", scene: "bedroom", beat: "shift_step", name: "Boot prints shift half a step toward door", framing: "MS", line: 25, at: 0, from: [1.85, 1.05, 0.85], to: [1.6, 0.95, 0.45], look: [0.35, 0.55, -1.0], fov: 40, expression: "scared" },
  { id: "gust_jett", scene: "bedroom", beat: "gust_jett", name: "Jett clutching blanket in the gust", framing: "MS", line: 25, at: 0.5, word: "standing", from: [-0.35, 1.5, 0.6], to: [-0.45, 1.42, 0.3], look: [-0.75, 1.25, -1.55], fov: 34, expression: "shocked", headY: 1.496 },

  // ---------------- Line 26: The floorboards shook as a heavy stomp echoed right across the threshold.
  { id: "stomp_threshold", scene: "hallway_wet", beat: "stomp", name: "Clear threshold: amber boots snap to the wet prints, dust ring and 3-frame floor shake", framing: "DETAIL", line: 26, at: 0, from: [-1.18, 0.6, -1.95], to: [-1.0, 0.48, -2.2], look: [0.32, 0.08, -2.9], fov: 40, shake: 1, expression: "shocked" },
  { id: "stomp_boards", scene: "hallway_wet", beat: "stomp_after", name: "Floorboards and both print pairs after the stomp", framing: "MS", line: 26, at: 0.5, word: "echoed", from: [1.0, 0.7, -1.1], to: [0.85, 0.58, -1.6], look: [0.2, 0.08, -2.95], fov: 40, expression: "shocked" },

  // ---------------- Line 27: Then the wet footprints stopped dead.
  { id: "wet_halted", scene: "hallway_wet", beat: "wet_halted", name: "Wet prints stopped dead", framing: "DETAIL", line: 27, at: 0, from: [-0.85, 0.55, -1.5], to: [-0.78, 0.45, -2.0], look: [0.1, 0.08, -3.75], fov: 22, expression: "shocked" },

  // ---------------- Line 28: Slowly, one hesitant drag at a time, they backed down the hallway, down the stairs, out the front door into the yard.
  { id: "retreat_pullback", scene: "hallway_wet", beat: "retreat_hall", name: "Pullback as wet prints drag away", framing: "MS", line: 28, at: 0, from: [0.0, 1.2, -1.5], to: [0.0, 1.5, 1.6], look: [0.1, 0.75, -3.9], fov: 42, expression: "worried" },
  { id: "retreat_stairs", scene: "hallway_wet", beat: "retreat_stairs", name: "Wet prints step cleanly down the stair treads, no riser clipping", framing: "MS", line: 28, at: 0.34, word: "stairs", from: [0.6, 1.15, -3.0], to: [0.4, 1.3, -2.2], look: [-0.2, -0.1, -6.2], fov: 42, expression: "worried" },
  { id: "retreat_door", scene: "hallway_wet", beat: "retreat_door", name: "Prints vanish out the front door into the night yard, no glare", framing: "MS", line: 28, at: 0.68, word: "front", from: [0.0, 0.55, -4.7], to: [0.0, 0.6, -5.2], look: [0, -0.25, -7.6], fov: 44, expression: "worried" },

  // ---------------- Line 29: On Day Seven, the house went completely silent.
  { id: "morning_hall_wide", scene: "hallway_morning", beat: "morning_wide", name: "Day Seven: exact opening hallway framing, golden light, zero prints", framing: "WS", line: 29, at: 0, from: [0.0, 1.35, 2.6], to: [0.0, 1.28, 1.7], look: [0, 1.05, -4.4], fov: 42, expression: "soft_smile" },
  { id: "morning_sunbeams", scene: "hallway_morning", beat: "morning_beams", name: "Sunbeams across spotless floorboards", framing: "MS", line: 29, at: 0.5, from: [-0.75, 1.0, -1.4], to: [-0.6, 0.85, -2.0], look: [0.3, 0.18, -3.6], fov: 32, expression: "soft_smile" },

  // ---------------- Line 30: I never heard Grandpa's boots again.
  { id: "morning_floor_empty", scene: "hallway_morning", beat: "morning_floor", name: "Spotless empty floor, zero footprints", framing: "DETAIL", line: 30, at: 0, from: [0.5, 0.4, -3.3], to: [0.45, 0.35, -3.9], look: [-0.1, 0.08, -5.6], fov: 34, expression: "soft_smile" },

  // ---------------- Line 31: next morning... unlock the porch... one last boot print pressed into wet concrete, turned away from our door, watching the street.
  { id: "porch_jett_grounded", scene: "porch_morning", beat: "porch_ms", name: "Jett grounded on sunlit concrete porch", framing: "MS", line: 31, at: 0, from: [0.95, 1.34, 4.4], to: [0.65, 1.24, 3.6], look: [-0.1, 1.06, 0.6], fov: 38, expression: "soft_smile", headY: 1.536 },
  { id: "porch_jett_smile", scene: "porch_morning", beat: "porch_cu", name: "Jett in pajamas, gentle grateful smile toward the street", framing: "CU", line: 31, at: 0.28, word: "downstairs", from: [0.5, 1.52, 2.8], to: [0.35, 1.48, 2.35], look: [-0.15, 1.42, 0.75], fov: 30, expression: "soft_smile", headY: 1.536 },
  { id: "porch_boot_print", scene: "porch_morning", beat: "porch_print", name: "Over Jett's right shoulder: one muddy-amber print and the sunlit street", framing: "MS", line: 31, at: 0.62, word: "there", from: [1.02, 1.78, -2.8], to: [0.88, 1.66, -2.4], look: [-2.3, 0.57, 8.9], fov: 50, expression: "soft_smile" },
  { id: "porch_wide", scene: "porch_morning", beat: "porch_wide", name: "Tilt down and pull back centred squarely on the ONE last boot print", framing: "DETAIL", line: 31, at: 0.84, word: "boot", from: [0.3, 0.95, 3.1], to: [0.3, 1.32, 3.5], look: [0.3, 0.1, 1.74], fov: 36, expression: "soft_smile" },

  // ---------------- Line 32: Even after he was gone, he stayed past midnight just to make sure nothing followed me home.
  { id: "porch_final", scene: "porch_morning", beat: "porch_final", name: "Final golden wide of porch and street", framing: "WS", line: 32, at: 0, word: "midnight", from: [-1.9, 2.25, 7.6], to: [-1.6, 2.65, 8.9], look: [0.2, 1.05, 0.1], fov: 42, expression: "smile", headY: 1.536 },
];

// Narration lines (mirror of voice_lines.json) and a distinctive anchor word per
// line. In real timings the anchor word is located, then we step back by the
// anchor's word offset to land the cut on the first spoken word of the line.
// Line 0 always starts at frame 0.
const LINE_TEXTS: string[] = [
  "In this town, when someone dies, their footsteps stay behind for seven days.",
  "You never see a ghost.",
  "You just hear them moving through the house at night, repeating every single step they took when they were alive.",
  "Opening the fridge. Checking the porch light. Walking down the hall to bed.",
  "The rule is simple: step out of their way, leave the doors unblocked, and on the seventh night, they fade away for good.",
  "Last winter, Mr. Vance got angry on Day Three and tried to sweep his brother's footprints off the wooden floor.",
  "By morning, the broom was snapped in half in the yard—and for the rest of the month, heavy boots paced around the outside of his bedroom window every single night.",
  "My name is Jett. I'm eleven, and four days ago, my grandpa passed away in his sleep.",
  "For the first three nights, the house felt weirdly familiar.",
  "At midnight, I'd hear the heavy thump of his work boots leave his bedroom, walk slowly down the hallway, and pause outside my door for exactly five seconds—just like he always did to make sure I was asleep.",
  "I wasn't even scared. I just lay under my blanket and smiled in the dark.",
  "Then on Day Five, the footsteps didn't pause outside my door.",
  "The brass knob turned slowly. The door creaked open.",
  "And deep indentations began pressing straight into the carpet across my bedroom floor—one heavy boot print at a time—coming directly toward my bed.",
  "My heart froze.",
  "I pulled the blanket up to my chin and stared at the empty air beside my pillow.",
  "The footsteps stopped right next to my mattress, the floorboards groaning under a weight nobody could see.",
  "Except the footprints weren't pointing at me.",
  "They were turned away, heels against my bedframe, toes facing straight toward the open doorway.",
  "That's when I heard it.",
  "Squelch.",
  "Out in the dark hallway, a second pair of footprints started appearing on the wood—small, pale, wet bare feet, dragging slowly toward my room.",
  "Nobody else lived in our house.",
  "My mom was asleep downstairs. And those bare footprints were already past the linen closet.",
  "The moment they reached my doorway, a cold gust of wind slammed through the room.",
  "Grandpa's invisible boots shifted half a step forward—standing directly between my bed and whatever was creeping in from the hall.",
  "The floorboards shook as a heavy stomp echoed right across the threshold.",
  "Then the wet footprints stopped dead.",
  "Slowly, one hesitant drag at a time, they backed all the way down the hallway, down the stairs, and vanished straight out the front door into the yard.",
  "On Day Seven, the house went completely silent.",
  "I never heard Grandpa's boots again.",
  "Except the next morning, when I walked downstairs to unlock the porch, there was one last boot print pressed into the wet concrete—turned away from our door, watching the street.",
  "Even after he was gone, he stayed past midnight just to make sure nothing followed me home.",
];

const LINE_ANCHORS: string[] = [
  "in", "ghost", "hear", "opening", "rule", "winter", "morning", "jett", "first", "midnight", "scared",
  "then", "brass", "indentations", "heart", "pulled", "mattress", "werent", "heels", "heard", "squelch",
  "second", "nobody", "mom", "moment", "grandpas", "shook", "dead", "hesitant", "silent", "again", "unlock", "stayed",
];

// Fallback line weights (characters + pause) for when real word timings are absent.
const LINE_WEIGHTS: number[] = [
  86, 28, 120, 84, 130, 118, 174, 94, 66, 214, 84, 71, 62, 156, 26, 86, 116, 57, 105, 31, 22,
  151, 39, 100, 88, 140, 85, 47, 163, 57, 47, 190, 109,
];

const normToken = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]/g, "");

function computeLineBounds(): Array<[number, number]> {
  const total = DURATION_FRAMES;
  const cum: number[] = [0];
  for (let i = 0; i < LINE_WEIGHTS.length; i++) cum.push(cum[i] + LINE_WEIGHTS[i]);
  // The opening one-take swoop always gets a full ~6 s even without real timings.
  const openingFrames = Math.min(240, Math.max(180, Math.round(total * 0.05)));
  const restSum = Math.max(1, cum[cum.length - 1] - cum[1]);
  const fallbackStart = (i: number): number => {
    if (i <= 0) return 0;
    const idx = Math.min(i, LINE_WEIGHTS.length - 1);
    return openingFrames + Math.round(((cum[idx] - cum[1]) / restSum) * Math.max(1, total - openingFrames));
  };

  const hasTimings = TIMING_WORDS.length >= 50 && TIMING_START_FRAMES.length === TIMING_WORDS.length;
  const starts: number[] = [];
  if (!hasTimings) {
    for (let i = 0; i < LINE_TEXTS.length; i++) starts.push(fallbackStart(i));
  } else {
    const words = TIMING_WORDS.map(normToken);
    let ptr = 0;
    starts.push(0);
    for (let i = 1; i < LINE_TEXTS.length; i++) {
      const toks = LINE_TEXTS[i].split(/\s+/).map(normToken).filter(Boolean);
      const anchor = normToken(LINE_ANCHORS[i] ?? "");
      const k = Math.max(0, toks.indexOf(anchor));
      const limit = Math.min(words.length, ptr + 74);
      let found = -1;
      // pass 1: exact anchor match
      for (let j = ptr; j < limit; j++) {
        if (words[j] === anchor) {
          found = j;
          break;
        }
      }
      // pass 2: tolerant prefix match (whisper may inflect or split a word)
      if (found < 0 && anchor.length >= 3) {
        const stem = anchor.slice(0, Math.min(5, anchor.length));
        for (let j = ptr; j < limit; j++) {
          const w = words[j];
          if (w && w.length >= 3 && (w.startsWith(stem) || stem.startsWith(w.slice(0, Math.min(5, w.length))))) {
            found = j;
            break;
          }
        }
      }
      const prev = starts[i - 1] ?? -1;
      let frame: number;
      if (found >= 0) {
        const lineIdx = Math.max(ptr, found - k);
        frame = TIMING_START_FRAMES[Math.min(found, lineIdx)];
        ptr = found + 1;
      } else {
        frame = fallbackStart(i);
        ptr = Math.max(ptr, Math.round((frame / total) * words.length) - 2);
      }
      if (frame <= prev) frame = Math.max(fallbackStart(i), prev + 1);
      starts.push(Math.min(total - 1, frame));
    }
  }
  const bounds: Array<[number, number]> = [];
  for (let i = 0; i < starts.length; i++) {
    bounds.push([starts[i], i + 1 < starts.length ? starts[i + 1] : total]);
  }
  return bounds;
}

export const LINE_BOUNDS: Array<[number, number]> = computeLineBounds();

function buildShots(): Shot[] {
  const bounds = LINE_BOUNDS;
  const raw: Array<Omit<Shot, "index">> = [];
  const hasWordTimings = TIMING_WORDS.length >= 50 && TIMING_START_FRAMES.length === TIMING_WORDS.length;
  for (const spec of SHOT_SPECS) {
    const [ls, le] = bounds[spec.line] ?? [0, DURATION_FRAMES];
    let start = Math.round(ls + spec.at * Math.max(0, le - ls));
    // Word-anchored cuts: land exactly on the spoken word the action belongs to,
    // so captions and picture cuts never drift apart.
    if (spec.word && hasWordTimings) {
      const target = normToken(spec.word);
      for (let j = ls; j < le && j < TIMING_WORDS.length; j++) {
        const w = normToken(TIMING_WORDS[j]);
        if (w === target || (target.length >= 3 && w.startsWith(target))) {
          start = TIMING_START_FRAMES[j];
          break;
        }
      }
    }
    raw.push({
      id: spec.id,
      name: spec.name,
      scene: spec.scene,
      beat: spec.beat,
      framing: spec.framing,
      startFrame: start,
      endFrame: 0,
      from: spec.from,
      to: spec.to,
      lookFrom: spec.look,
      lookTo: spec.lookTo ?? spec.look,
      fov: spec.fov,
      shake: spec.shake ?? 0,
      expression: spec.expression,
      charHeadY: spec.headY,
      allowClose: spec.allowClose,
    });
  }
  // Strictly increasing cuts, clamped to the composition length.
  let prev = -1;
  for (const shot of raw) {
    if (shot.startFrame <= prev) shot.startFrame = prev + 1;
    shot.startFrame = Math.max(0, Math.min(DURATION_FRAMES - 1, shot.startFrame));
    prev = shot.startFrame;
  }
  const shots: Shot[] = [];
  for (let i = 0; i < raw.length; i++) {
    const end = i + 1 < raw.length ? raw[i + 1].startFrame : DURATION_FRAMES;
    if (end <= raw[i].startFrame) continue;
    shots.push({ ...raw[i], index: shots.length + 1, startFrame: raw[i].startFrame, endFrame: end });
  }
  return shots;
}

export const SHOTS: Shot[] = buildShots();

// 16-panel 4x4 preview contact sheet (shot id + progress inside the shot).
export const PREVIEW_STILLS: Array<{ shotId: string; at: number }> = [
  { shotId: "swoop_town", at: 0.05 },
  { shotId: "kitchen_spill_prints", at: 0.6 },
  { shotId: "porch_light_on", at: 0.75 },
  { shotId: "resident_hall", at: 0.5 },
  { shotId: "vance_angry_cu", at: 0.5 },
  { shotId: "yard_broom_close", at: 0.5 },
  { shotId: "window_snow_wide", at: 0.6 },
  { shotId: "mom_asleep", at: 0.5 },
  { shotId: "room_wide", at: 0.5 },
  { shotId: "bed_smile", at: 0.5 },
  { shotId: "doorknob_turn", at: 0.55 },
  { shotId: "topdown_prints_2", at: 0.55 },
  { shotId: "wet_hall_ms", at: 0.6 },
  { shotId: "stomp_threshold", at: 0.3 },
  { shotId: "morning_hall_wide", at: 0.4 },
  { shotId: "porch_boot_print", at: 0.5 },
];

export function getPreviewFrame(entry: { shotId: string; at: number }): { shot: Shot; frame: number } {
  const shot = SHOTS.find((s) => s.id === entry.shotId);
  if (!shot) throw new Error("missing preview shot " + entry.shotId);
  const span = shot.endFrame - shot.startFrame;
  const frame = Math.max(shot.startFrame, Math.min(shot.endFrame - 1, shot.startFrame + Math.floor(span * entry.at)));
  return { shot, frame };
}

export function getShotIndex(frame: number): number {
  for (let i = 0; i < SHOTS.length; i++) {
    if (frame >= SHOTS[i].startFrame && frame < SHOTS[i].endFrame) return i;
  }
  return Math.max(0, SHOTS.length - 1);
}

export function getShot(frame: number): Shot {
  return SHOTS[getShotIndex(frame)];
}

export function getShotAtFrame(frame: number): Shot {
  return getShot(frame);
}

export function getShotProgress(frame: number): number {
  const s = getShot(frame);
  const span = Math.max(1, s.endFrame - s.startFrame);
  return Math.min(1, Math.max(0, (frame - s.startFrame) / (span - 1)));
}
