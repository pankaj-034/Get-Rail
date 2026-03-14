// GetRail — Classic Light Blue & White Railway Theme
const RAIL_ROYAL_BLUE = "#1565C0";
const RAIL_SKY_BLUE = "#42A5F5";
const RAIL_DEEP_BLUE = "#0D47A1";
const WHITE = "#FFFFFF";
const LIGHT_BLUE_BG = "#F0F7FF";
const LIGHT_SURFACE = "#E3F2FD";

export const Colors = {
  primary: RAIL_ROYAL_BLUE,
  primaryDark: RAIL_DEEP_BLUE,
  primaryLight: RAIL_SKY_BLUE,
  accent: "#00ACC1",
  accentTeal: "#0097A7",

  background: LIGHT_BLUE_BG,
  surface: WHITE,
  surfaceAlt: "#EBF5FF",

  text: "#1A237E",
  textSecondary: "#3949AB",
  textMuted: "#6384B4",
  textInverse: WHITE,

  success: "#2E7D32",
  warning: "#E65100",
  error: "#C62828",
  info: "#01579B",

  border: "#BBDEFB",
  borderLight: "#E3F2FD",

  tabBarBg: WHITE,
  tabActive: RAIL_ROYAL_BLUE,
  tabInactive: "#90A4AE",

  cardShadow: "rgba(21, 101, 192, 0.12)",

  gradientStart: RAIL_DEEP_BLUE,
  gradientEnd: RAIL_SKY_BLUE,

  available: "#2E7D32",
  waitlisted: "#E65100",
  notAvailable: "#C62828",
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
