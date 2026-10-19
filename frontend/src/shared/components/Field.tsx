import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";
import styles from "./Field.module.css";

type Props = {
  label: ReactNode;
  /** 입력칸 아래 회색 안내 */
  hint?: ReactNode;
  /** 폼 그리드에서 한 줄 전체를 쓴다 */
  full?: boolean;
  className?: string;
  /** input / select / textarea 하나. id가 없으면 자동으로 붙여서 라벨과 연결한다 */
  children: ReactElement<{ id?: string; "aria-describedby"?: string }>;
};

/** 라벨 + 입력칸. 라벨을 누르면 입력칸으로 이동하고, 화면 읽기 프로그램과 테스트에서 라벨로 찾을 수 있다. */
export function Field({ label, hint, full, className, children }: Props) {
  const autoId = useId();
  const id = (isValidElement(children) && children.props.id) || autoId;
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div className={[styles.field, full ? styles.full : "", className ?? ""].join(" ")}>
      <label className={styles.label} htmlFor={id}>{label}</label>
      {cloneElement(children, { id, "aria-describedby": hintId })}
      {hint && <div id={hintId} className={styles.hint}>{hint}</div>}
    </div>
  );
}

/** 폼 칸 배치: 넓으면 여러 열, 좁으면 한 열 */
export function FormGrid({ columns = 2, children }: { columns?: 1 | 2 | 3 | 4; children: ReactNode }) {
  return <div className={`${styles.grid} ${styles[`cols${columns}`]}`}>{children}</div>;
}
