import { Link } from "react-router-dom";
import styles from "./Pagination.module.css";

type Props = {
  page: number;
  totalPages: number;
  /** 해당 페이지로 가는 링크 주소 */
  hrefFor: (page: number) => string;
};

const BLOCK_SIZE = 10;

/** 10페이지 단위 블록 페이지네이션. 알약형 숫자 버튼 */
export function Pagination({ page, totalPages, hrefFor }: Props) {
  if (totalPages <= 1) return null;

  const start = Math.floor((page - 1) / BLOCK_SIZE) * BLOCK_SIZE + 1;
  const end = Math.min(start + BLOCK_SIZE - 1, totalPages);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  const arrow = (label: string, ariaLabel: string, target: number, enabled: boolean) =>
    enabled ? (
      <Link className={styles.item} to={hrefFor(target)} aria-label={ariaLabel}>{label}</Link>
    ) : (
      <span className={`${styles.item} ${styles.disabled}`} aria-hidden="true">{label}</span>
    );

  return (
    <nav className={styles.pagination} aria-label="페이지">
      {arrow("«", "첫 페이지", 1, page > 1)}
      {arrow("‹", "이전 10페이지", Math.max(1, start - 1), start > 1)}
      {pages.map((p) =>
        p === page ? (
          <span key={p} className={`${styles.item} ${styles.active}`} aria-current="page">{p}</span>
        ) : (
          <Link key={p} className={styles.item} to={hrefFor(p)}>{p}</Link>
        )
      )}
      {arrow("›", "다음 10페이지", Math.min(totalPages, end + 1), end < totalPages)}
      {arrow("»", "마지막 페이지", totalPages, page < totalPages)}
    </nav>
  );
}
