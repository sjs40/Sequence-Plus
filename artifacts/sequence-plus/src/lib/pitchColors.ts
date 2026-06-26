export const PITCH_COLOR_MAP: Record<string, string> = {
  FF: "hsl(210 100% 60%)",
  SL: "hsl(40 100% 55%)",
  CH: "hsl(140 70% 50%)",
  CU: "hsl(280 80% 65%)",
  SI: "hsl(190 90% 50%)",
  KC: "hsl(170 80% 45%)",
  FS: "hsl(10 90% 60%)",
  FC: "hsl(250 80% 60%)",
  ST: "hsl(60 90% 55%)",
  SV: "hsl(320 70% 60%)",
  EP: "hsl(0 60% 55%)",
  CS: "hsl(200 60% 50%)",
  FO: "hsl(30 80% 55%)",
};

export function getPitchColor(pitchType: string): string {
  return PITCH_COLOR_MAP[pitchType] ?? "hsl(0 0% 50%)";
}
