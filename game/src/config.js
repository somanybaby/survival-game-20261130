// Emberwild tuning constants. Every number the world and renderer share
// lives here so a balance change is one edit, not a hunt.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2600;
export const WORLD_H = 1800;

export const DAY_SECONDS = 120; // one full day/night cycle
export const PLAYER_SPEED = 215; // px per second
export const PLAYER_RADIUS = 16;

export const AXE_RANGE = 62;
export const AXE_DAMAGE = 14;
export const AXE_COOLDOWN = 0.34; // seconds between swings
export const AXE_ARC = 1.9; // radians of swing

export const TREE_HITS = 3;
export const TREE_WOOD = 4;
export const ROCK_HITS = 3;
export const ROCK_STONE = 3;
export const BUSH_BERRIES = 2;
export const BUSH_REGROW = 45; // seconds until a picked bush bears again

export const FIRE_WOOD = 5;
export const FIRE_STONE = 3;
export const FIRE_LIGHT = 230; // px of light at night
export const FIRE_WARD = 110; // wolves keep this far from a fire
export const WALL_WOOD = 3;
export const WALL_RADIUS = 26;

export const HUNGER_DRAIN = 0.55; // per second
export const STARVE_DAMAGE = 3; // hp per second at zero hunger
export const BERRY_FOOD = 30;
export const MEAT_FOOD = 40;
export const FIRE_HEAL = 0.6; // hp per second while resting by a fire

export const WOLF_HP = 30;
export const WOLF_SPEED = 178;
export const WOLF_DAMAGE = 8;
export const WOLF_ATTACK_COOLDOWN = 1.0;
export const WOLF_MEAT = 2;
export const WOLF_SPAWN_BASE = 2; // wolves on night 1, +1 each night
export const WOLF_SPAWN_MAX = 6;

export const CAMERA_SMOOTH = 6; // lerp rate toward the player
