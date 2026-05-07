export type ThemeId = "light" | "dark" | "green" | "yellow" | "pink";

export type Theme = {
  id: ThemeId;
  name: string;
  blurb: string;
  // Subtle gameplay tweaks per theme
  gravity: number;
  flap: number;
  pipeSpeed: number;
  pipeGap: number;
  // Visuals
  sky: [string, string]; // gradient stops top → bottom
  ground: string;
  groundDetail: string;
  pipe: string;
  pipeShadow: string;
  pipeCap: string;
  bird: string;
  birdAccent: string;
  birdEye: string;
  beak: string;
  text: string;
  glow?: string;
  ambient: "clouds" | "stars" | "leaves" | "sun" | "hearts";
};

export const themes: Record<ThemeId, Theme> = {
  light: {
    id: "light",
    name: "Light",
    blurb: "Crisp daytime sky. Soft drifting clouds. Classic feel.",
    gravity: 0.45,
    flap: -7.2,
    pipeSpeed: 2.4,
    pipeGap: 150,
    sky: ["#bfe7ff", "#eaf6ff"],
    ground: "#ded895",
    groundDetail: "#c3bd6f",
    pipe: "#74c476",
    pipeShadow: "#3f8c47",
    pipeCap: "#5aa15c",
    bird: "#ffd84d",
    birdAccent: "#f5a623",
    birdEye: "#1f1f1f",
    beak: "#ff6f3c",
    text: "#1a1a1a",
    ambient: "clouds",
  },
  dark: {
    id: "dark",
    name: "Dark",
    blurb: "Night flight. Twinkling stars and a gentle moon. Slower fall.",
    gravity: 0.36,
    flap: -6.6,
    pipeSpeed: 2.2,
    pipeGap: 160,
    sky: ["#0b1026", "#1a1d3a"],
    ground: "#161a2e",
    groundDetail: "#0c0f1f",
    pipe: "#2a3358",
    pipeShadow: "#161a33",
    pipeCap: "#3a4570",
    bird: "#9b8bff",
    birdAccent: "#c8bcff",
    birdEye: "#ffffff",
    beak: "#ffb84d",
    text: "#e9ecff",
    glow: "#9b8bff",
    ambient: "stars",
  },
  green: {
    id: "green",
    name: "Green",
    blurb: "Deep jungle. Bamboo pipes, falling leaves, heavier wings.",
    gravity: 0.52,
    flap: -7.6,
    pipeSpeed: 2.6,
    pipeGap: 158,
    sky: ["#1f6f4a", "#74c08a"],
    ground: "#3b5d3a",
    groundDetail: "#28401e",
    pipe: "#a6d96a",
    pipeShadow: "#5b8a3a",
    pipeCap: "#7cb854",
    bird: "#34c759",
    birdAccent: "#1f8a3b",
    birdEye: "#0f1a0f",
    beak: "#ffb020",
    text: "#0f2114",
    ambient: "leaves",
  },
  yellow: {
    id: "yellow",
    name: "Yellow",
    blurb: "Sun-baked desert. Warm air gives a softer flap.",
    gravity: 0.4,
    flap: -6.4,
    pipeSpeed: 2.5,
    pipeGap: 152,
    sky: ["#ffd45a", "#ffe9a0"],
    ground: "#e0a85a",
    groundDetail: "#b67c2f",
    pipe: "#7bb24a",
    pipeShadow: "#4f7a30",
    pipeCap: "#9bd06a",
    bird: "#ffe35c",
    birdAccent: "#f4a92b",
    birdEye: "#1f1f1f",
    beak: "#ff8c2b",
    text: "#3a2400",
    ambient: "sun",
  },
  pink: {
    id: "pink",
    name: "Pink",
    blurb: "Cotton-candy sunset. Drifting hearts, dreamy pace.",
    gravity: 0.42,
    flap: -7.0,
    pipeSpeed: 2.1,
    pipeGap: 156,
    sky: ["#ffb6d3", "#ffe0ec"],
    ground: "#ffc8de",
    groundDetail: "#e88fb4",
    pipe: "#ff7eb6",
    pipeShadow: "#c25088",
    pipeCap: "#ffa3c8",
    bird: "#ff9ec7",
    birdAccent: "#e36ea6",
    birdEye: "#3a0f24",
    beak: "#ff5e8a",
    text: "#5b1d3a",
    ambient: "hearts",
  },
};

export const themeOrder: ThemeId[] = ["light", "dark", "green", "yellow", "pink"];
