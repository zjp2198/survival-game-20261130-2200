// Emberfall Hollow — tuning constants and shared enums.
// One clear job: every number the simulation and the renderer agree on lives here.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1900;

export const STEP = 1 / 60;
export const DAY_SECONDS = 110;
export const NIGHT_SECONDS = 75;
export const CYCLE_SECONDS = DAY_SECONDS + NIGHT_SECONDS;

export const PLAYER_RADIUS = 16;
export const PLAYER_WALK_SPEED = 175;
export const PLAYER_SPRINT_SPEED = 265;
export const PLAYER_AXE_RANGE = 78;
export const PLAYER_AXE_ARC = 1.9;

export const WOLF_SPEED = 132;
export const WOLF_LUNGE_SPEED = 235;
export const WOLF_ATTACK_RANGE = 34;
export const WOLF_HEALTH = 3;
export const WOLF_BITE_DAMAGE = 9;

export const FIRE_LIGHT_RADIUS = 260;
export const FIRE_MAX_FUEL = 100;
export const FIRE_FUEL_BURN_PER_SECOND = 1.6;
export const FIRE_RAIN_BURN_MULTIPLIER = 2.2;

export const HUNGER_DRAIN_PER_SECOND = 0.55;
export const HEALTH_REGEN_PER_SECOND = 1.6;
export const STARVING_DAMAGE_PER_SECOND = 2.5;
export const STAMINA_MAX = 100;
export const STAMINA_SPRINT_DRAIN = 26;
export const STAMINA_CHOP_COST = 9;
export const STAMINA_REGEN_PER_SECOND = 15;

export const RECIPE_CAMPFIRE = { wood: 5, stone: 3 };
export const RECIPE_TORCH = { wood: 2, berries: 1 };
export const RECIPE_SPEAR = { wood: 4, stone: 2 };
export const RECIPE_COOKED_MEAL = { berries: 3 };
export const RECIPE_BANDAGE = { berries: 2, wood: 1 };

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_MUSHROOM = 'mushroom';
export const KIND_FLOWER = 'flower';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const DAY_PHASE = 'day';
export const NIGHT_PHASE = 'night';

export const GAME_TITLE = 'Emberfall Hollow';
export const GAME_TAGLINE = 'Gather by day. Keep the fire alive. Survive the wolves.';
