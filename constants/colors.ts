const RAIL_BLUE = "#1A3C8F";
const RAIL_BLUE_DARK = "#0A2463";
const RAIL_BLUE_LIGHT = "#2E5FD6";
const ACCENT_ORANGE = "#E8721A";
const ACCENT_TEAL = "#00B4D8";

export const Colors = {
  primary: RAIL_BLUE,
  primaryDark: RAIL_BLUE_DARK,
  primaryLight: RAIL_BLUE_LIGHT,
  accent: ACCENT_ORANGE,
  accentTeal: ACCENT_TEAL,

  background: "#F4F7FF",
  surface: "#FFFFFF",
  surfaceAlt: "#EDF2FF",

  text: "#0D1B40",
  textSecondary: "#5A6A8A",
  textMuted: "#9BAAC8",
  textInverse: "#FFFFFF",

  success: "#16A34A",
  warning: "#D97706",
  error: "#DC2626",
  info: "#0284C7",

  border: "#D4DCF0",
  borderLight: "#E8EEF8",

  tabBarBg: "#FFFFFF",
  tabActive: RAIL_BLUE,
  tabInactive: "#9BAAC8",

  cardShadow: "rgba(26, 60, 143, 0.12)",

  gradientStart: RAIL_BLUE_DARK,
  gradientEnd: RAIL_BLUE_LIGHT,

  available: "#16A34A",
  waitlisted: "#D97706",
  notAvailable: "#DC2626",
};

export default {
  light: {
    text: Colors.text,
    background: Colors.background,
    tint: Colors.primary,
    tabIconDefault: Colors.tabInactive,
    tabIconSelected: Colors.tabActive,
  },
};
