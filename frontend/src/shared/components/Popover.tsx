import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import styles from "./Popover.module.css";

type Props = {
  /** 여는 버튼 안의 내용 */
  trigger: ReactNode;
  triggerClassName?: string;
  /** 화면 읽기 프로그램용 이름 (trigger가 아이콘뿐일 때) */
  triggerLabel?: string;
  align?: "left" | "right";
  width?: "auto" | "sm" | "md";
  /** close를 받아서 항목을 누르면 닫을 수 있다 */
  children: (close: () => void) => ReactNode;
};

/** 버튼을 누르면 아래에 뜨는 작은 창. 밖을 누르거나 Esc로 닫힌다. (필터, 정렬, 사용자 메뉴) */
export function Popover({ trigger, triggerClassName, triggerLabel, align = "left", width = "auto", children }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className={styles.wrap} ref={ref}>
      <button
        type="button"
        className={triggerClassName}
        aria-expanded={open}
        aria-controls={id}
        aria-label={triggerLabel}
        onClick={() => setOpen(!open)}
      >
        {trigger}
      </button>
      {open && (
        <div id={id} className={`${styles.pop} ${styles[align]} ${styles[width]}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/** Popover 안의 메뉴 항목 목록 스타일 */
export const popoverStyles = styles;
