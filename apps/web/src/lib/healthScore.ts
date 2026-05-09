import type { SensorReading, Horse } from '@/types';

export function computeHealthScore(horse: Horse, readings: SensorReading[]): number {
  const horseReadings = readings.filter((r) => r.horseId === horse.id);
  if (horseReadings.length === 0) return 0;
  if (!horse.baselineStepsPerDay) return 50;

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const recent = horseReadings.filter((r) => new Date(r.recordedAt) >= sevenDaysAgo);
  const relevant = recent.length > 0 ? recent : horseReadings.slice(-7);

  if (relevant.length === 0) return 50;

  const avg = relevant.reduce((sum, r) => sum + r.stepsCount, 0) / relevant.length;
  const deviation = (avg - horse.baselineStepsPerDay) / horse.baselineStepsPerDay;

  // Score: 100 at baseline, drops proportionally
  const score = Math.max(0, Math.min(100, Math.round(100 - Math.abs(deviation) * 150)));
  return score;
}

export function computeDeviationPct(horse: Horse, readings: SensorReading[]): number {
  const horseReadings = readings.filter((r) => r.horseId === horse.id);
  if (horseReadings.length === 0) return 0;
  if (!horse.baselineStepsPerDay) return 0;

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const recent = horseReadings.filter((r) => new Date(r.recordedAt) >= sevenDaysAgo);
  const relevant = recent.length > 0 ? recent : horseReadings.slice(-7);

  if (relevant.length === 0) return 0;

  const avg = relevant.reduce((sum, r) => sum + r.stepsCount, 0) / relevant.length;
  const deviation = (avg - horse.baselineStepsPerDay) / horse.baselineStepsPerDay;
  return Math.round(deviation * 100);
}

export function getScoreColor(score: number): string {
  if (score >= 70) return 'var(--health-good)';
  if (score >= 40) return 'var(--health-warning)';
  return 'var(--health-danger)';
}
