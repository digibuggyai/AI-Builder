import type { UseCaseId } from "@pcb/shared";
import {
  Box,
  BrainCircuit,
  Briefcase,
  Clapperboard,
  Code,
  Crosshair,
  Gamepad2,
  MonitorPlay,
  Radio,
  Tv,
  type LucideIcon,
} from "lucide-react";

export const USE_CASE_ICONS: Record<UseCaseId, LucideIcon> = {
  esports: Crosshair,
  "gaming-1080p": Gamepad2,
  "gaming-1440p": MonitorPlay,
  "gaming-4k": Tv,
  streaming: Radio,
  "video-editing": Clapperboard,
  "3d-design": Box,
  "ai-ml": BrainCircuit,
  coding: Code,
  office: Briefcase,
};

export const DEFAULT_BUDGET: Record<UseCaseId, number> = {
  esports: 110_000,
  "gaming-1080p": 125_000,
  "gaming-1440p": 160_000,
  "gaming-4k": 280_000,
  streaming: 150_000,
  "video-editing": 140_000,
  "3d-design": 170_000,
  "ai-ml": 230_000,
  coding: 110_000,
  office: 110_000,
};

export const BUDGET_PRESETS = [110_000, 150_000, 200_000, 250_000, 300_000, 400_000];
export const BUDGET_MIN = 110_000;
export const BUDGET_MAX = 400_000;

const round5k = (n: number) => Math.round(n / 5_000) * 5_000;

export function suggestedRange(useCase: UseCaseId): { min: number; max: number } {
  const mid = DEFAULT_BUDGET[useCase];
  return {
    min: Math.max(BUDGET_MIN, round5k(mid * 0.85)),
    max: Math.min(BUDGET_MAX, Math.max(round5k(mid * 1.15), BUDGET_MIN + 20_000)),
  };
}
