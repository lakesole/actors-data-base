import type { HTMLAttributes, ReactNode } from "react";
import styles from "./Card.module.css";

type CardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  title?: ReactNode;
  /** 제목 아래 한 줄. 두 톤 문장은 <strong>으로 강조할 부분만 감싼다 */
  subtitle?: ReactNode;
  /** 제목 오른쪽 버튼 자리 */
  actions?: ReactNode;
  padding?: "md" | "lg";
  as?: "section" | "div" | "article";
};

/** 흰 카드: 화면의 큰 구역 (radius 28, 그림자 거의 없음) */
export function Card({ title, subtitle, actions, padding = "lg", as: Tag = "section", className, children, ...rest }: CardProps) {
  return (
    <Tag className={[styles.card, styles[padding], className ?? ""].join(" ")} {...rest}>
      {(title || actions) && (
        <header className={styles.header}>
          <div className={styles.headings}>
            {title && <h2 className={styles.title}>{title}</h2>}
            {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </header>
      )}
      {children}
    </Tag>
  );
}

type PanelProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & { title?: ReactNode; actions?: ReactNode };

/** 회색 패널: 흰 카드 안의 구역 (#F5F5F7, radius 20) */
export function Panel({ title, actions, className, children, ...rest }: PanelProps) {
  return (
    <div className={[styles.panel, className ?? ""].join(" ")} {...rest}>
      {(title || actions) && (
        <div className={styles.panelHeader}>
          {title && <h3 className={styles.panelTitle}>{title}</h3>}
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

type WidgetProps = {
  /** 왼쪽 위 작은 원형 배지 (레퍼런스의 "A1") */
  badge?: ReactNode;
  value: ReactNode;
  label: ReactNode;
  hint?: ReactNode;
  className?: string;
};

/** 검정 위젯 카드: 큰 숫자 하나와 설명 */
export function WidgetCard({ badge, value, label, hint, className }: WidgetProps) {
  return (
    <div className={[styles.widget, className ?? ""].join(" ")}>
      {badge && <span className={styles.widgetBadge}>{badge}</span>}
      <div className={styles.widgetValue}>{value}</div>
      <div className={styles.widgetLabel}>{label}</div>
      {hint && <div className={styles.widgetHint}>{hint}</div>}
    </div>
  );
}

/** 빈 목록 안내 */
export function EmptyState({ children }: { children: ReactNode }) {
  return <p className={styles.empty}>{children}</p>;
}
