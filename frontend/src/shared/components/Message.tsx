import { useEffect, useState } from "react";
import styles from "./Message.module.css";

type Props = {
  error?: string;
  success?: string;
};

/** 성공은 잠시 뒤 사라지고, 에러는 남아 있는 알림 */
export function Message({ error, success }: Props) {
  const [visibleSuccess, setVisibleSuccess] = useState(success);

  useEffect(() => {
    setVisibleSuccess(success);
    if (!success) return;
    const timer = setTimeout(() => setVisibleSuccess(undefined), 3000);
    return () => clearTimeout(timer);
  }, [success]);

  if (error) {
    return <div className={`${styles.message} ${styles.error}`} role="alert">{error}</div>;
  }
  if (visibleSuccess) {
    return <div className={`${styles.message} ${styles.success}`} role="status">{visibleSuccess}</div>;
  }
  return null;
}

export function Loading() {
  return <p className={styles.loading} role="status">불러오는 중...</p>;
}
