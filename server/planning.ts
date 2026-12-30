import type { Planning } from "../shared/types";
export function validatePlanning(value: unknown): Planning {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("Invalid planning details.");
  const p = value as Record<string, unknown>;
  const date = p.serviceTargetDate;
  if (
    date !== null &&
    (typeof date !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(new Date(`${date}T00:00:00Z`).valueOf()) ||
      new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date)
  )
    throw Error("Enter a valid service target date.");
  if (!["unknown", "actionable", "waiting"].includes(String(p.actionability)))
    throw Error("Choose an actionability status.");
  if (
    p.estimatedMinutes !== null &&
    (!Number.isInteger(p.estimatedMinutes) ||
      (p.estimatedMinutes as number) < 1 ||
      (p.estimatedMinutes as number) > 10000)
  )
    throw Error("Estimated minutes must be between 1 and 10000.");
  for (const key of ["owner", "skill", "overrideReason"])
    if (
      typeof p[key] !== "string" ||
      (p[key] as string).length > (key === "overrideReason" ? 500 : 100)
    )
      throw Error("A planning field is too long or invalid.");
  if (typeof p.followUpCounts !== "boolean")
    throw Error("Choose whether the follow-up counts.");
  return {
    serviceTargetDate: date as string | null,
    actionability: p.actionability as Planning["actionability"],
    estimatedMinutes: p.estimatedMinutes as number | null,
    owner: (p.owner as string).trim(),
    skill: (p.skill as string).trim(),
    overrideReason: (p.overrideReason as string).trim(),
    followUpCounts: p.followUpCounts,
  };
}
