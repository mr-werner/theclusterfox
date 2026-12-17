// Each player's ball (and name) colour, by their place in the game.
export const COLORS = ["#ff3fa4", "#2fd3ff", "#ffd23f", "#7cff6b", "#b48cff", "#ff8a3a", "#ff5c5c", "#3fffc2", "#f4f4f4", "#9fb4ff"];
export const colorOf = (seat) => COLORS[(seat ?? 0) % COLORS.length];
