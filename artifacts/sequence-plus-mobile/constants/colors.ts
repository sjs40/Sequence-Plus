const darkTheme = {
  text: "#e3e5e8",
  tint: "#4775d1",
  background: "#0e0f11",
  foreground: "#e3e5e8",
  card: "#151619",
  cardForeground: "#e3e5e8",
  primary: "#4775d1",
  primaryForeground: "#ffffff",
  secondary: "#22252a",
  secondaryForeground: "#e3e5e8",
  muted: "#1c1e22",
  mutedForeground: "#8f96a3",
  accent: "#22252a",
  accentForeground: "#f0f2f5",
  destructive: "#a32929",
  destructiveForeground: "#ffffff",
  border: "#22252a",
  input: "#22252a",
};

const colors = {
  light: darkTheme,
  dark: darkTheme,
  radius: 5,

  pitch: {
    FF: "#3399ff",
    SL: "#ff9f0a",
    CH: "#30d158",
    CU: "#bf5af2",
    SI: "#32ade6",
    KC: "#25c4a8",
    FS: "#ff6340",
    FC: "#5e5ce6",
    other: "#7d7d7d",
  } as Record<string, string>,
};

export default colors;
