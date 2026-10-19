import type { ReactNode } from "react";
import styles from "./Badge.module.css";

/** 작은 알약 배지 (역할, 개수, 레벨) */
export function Badge({ children, tone = "soft" }: { children: ReactNode; tone?: "soft" | "ink" | "outline" }) {
  return <span className={`${styles.badge} ${styles[tone]}`}>{children}</span>;
}

export type StatusTone = "on" | "warn" | "off" | "danger";

/** 상태 표시: 색 배경 없이 점(●) + 글자색 */
export function StatusDot({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return <span className={`${styles.status} ${styles[tone]}`}>{children}</span>;
}

/** 계약 상태 → 점 색 */
export function contractTone(status: string | null | undefined): StatusTone {
  return status === "expired" ? "off" : "on";
}

/** 출결 상태 → 점 색 */
export function attendanceTone(status: string | null | undefined): StatusTone {
  if (status === "출석") return "on";
  if (status === "지각" || status === "보강") return "warn";
  if (status === "결석") return "danger";
  return "off";
}
