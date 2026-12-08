import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import styles from "./PageHeader.module.css";

type Props = {
  title: ReactNode;
  /** 두 톤 문장. 강조할 부분만 <strong>으로 감싼다 */
  subtitle?: ReactNode;
  actions?: ReactNode;
  /** 왼쪽 위 "← 목록으로" 같은 돌아가기 링크 */
  back?: { to: string; label: string };
};

/** 화면 맨 위 제목 영역 (배경 위, 카드 밖) */
export function PageHeader({ title, subtitle, actions, back }: Props) {
  return (
    <div className={styles.header}>
      {back && <Link className={styles.back} to={back.to}>← {back.label}</Link>}
      <div className={styles.row}>
        <div className={styles.headings}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </div>
  );
}
