import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import styles from "./SegmentedTabs.module.css";

export type SegmentItem = {
  key: string;
  label: ReactNode;
  /** 주면 링크(URL에 상태를 두는 경우), 없으면 버튼(onChange) */
  to?: string;
};

type Props = {
  items: SegmentItem[];
  value: string;
  onChange?: (key: string) => void;
  /** 화면 읽기 프로그램용 이름 */
  label: string;
  size?: "sm" | "md";
  /** 칸이 많을 때 가로 스크롤 */
  scroll?: boolean;
};

/**
 * 회색 알약 안에서 선택된 칸만 흰색인 탭.
 * 링크 항목은 내비게이션(aria-current), 버튼 항목은 탭(role=tab)으로 표시한다.
 */
export function SegmentedTabs({ items, value, onChange, label, size = "md", scroll }: Props) {
  const isNav = items.some((item) => item.to !== undefined);
  const cls = [styles.tabs, styles[size], scroll ? styles.scroll : ""].join(" ");

  const children = items.map((item) => {
    const active = item.key === value;
    const itemCls = `${styles.tab} ${active ? styles.active : ""}`;
    return item.to !== undefined ? (
      <Link key={item.key} className={itemCls} to={item.to} aria-current={active ? "page" : undefined}>
        {item.label}
      </Link>
    ) : (
      <button key={item.key} type="button" className={itemCls} role="tab" aria-selected={active} onClick={() => onChange?.(item.key)}>
        {item.label}
      </button>
    );
  });

  return isNav ? (
    <nav className={cls} aria-label={label}>{children}</nav>
  ) : (
    <div className={cls} role="tablist" aria-label={label}>{children}</div>
  );
}
