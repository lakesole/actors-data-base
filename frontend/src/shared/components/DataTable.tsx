import type { ReactNode, TableHTMLAttributes } from "react";
import styles from "./DataTable.module.css";

type Props = TableHTMLAttributes<HTMLTableElement> & {
  /** 표가 이 폭보다 좁아지면 표만 가로로 스크롤한다 */
  minWidth?: number;
  children: ReactNode;
};

/** 표: 머리글 #F5F5F7, 구분선만, 행 hover. 카드 안에서 쓴다. */
export function DataTable({ minWidth, className, children, ...rest }: Props) {
  return (
    <div className={styles.wrap}>
      <table className={[styles.table, className ?? ""].join(" ")} style={minWidth ? { minWidth } : undefined} {...rest}>
        {children}
      </table>
    </div>
  );
}

export const tableStyles = styles;
