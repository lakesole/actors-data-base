import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { useConfirm } from "../../shared/components/ConfirmDialog";
import { attendanceApi } from "./api";
import styles from "./KioskPage.module.css";
import type { KioskInfo } from "./types";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

type Result = { text: string; ok: boolean } | null;

/** 태블릿 출결. 상단바 없이 전체 화면으로 띄운다. 이 화면을 열면 세션이 키오스크 모드가 된다. */
export function KioskPage() {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const [info, setInfo] = useState<KioskInfo | null>(null);
  const [digits, setDigits] = useState("");
  const [result, setResult] = useState<Result>(null);
  const submitting = useRef(false);

  useEffect(() => {
    attendanceApi.kioskInfo().then(setInfo).catch((e) => setResult({ text: e.message, ok: false }));
  }, []);

  function reset() {
    setDigits("");
    setResult(null);
    submitting.current = false;
  }

  async function submit(value: string) {
    if (submitting.current) return;
    submitting.current = true;
    try {
      const res = await attendanceApi.kioskCheck(value);
      setResult({ text: res.message || (res.ok ? "출석 완료" : "처리 실패"), ok: res.ok });
    } catch {
      setResult({ text: "저장 중 오류가 발생했습니다.", ok: false });
    }
    setTimeout(reset, 1800);
  }

  function press(d: string) {
    if (submitting.current || digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    setResult(null);
    if (next.length === 4) submit(next);
  }

  function backspace() {
    if (!submitting.current) setDigits(digits.slice(0, -1));
  }

  function submitManual() {
    if (digits.length !== 4) {
      setResult({ text: "4자리를 입력해주세요.", ok: false });
      return;
    }
    submit(digits);
  }

  async function exitKiosk() {
    if (!(await confirm("태블릿 출결을 종료하고 출결 관리 화면으로 돌아갈까요?", { title: "태블릿 출결 종료", confirmLabel: "종료" }))) return;
    await attendanceApi.kioskExit();
    navigate("/attendance");
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <header className={styles.header}>
          <div className={styles.date}>
            <span className={styles.dateLabel}>오늘</span>
            <span className={styles.dateValue}>{info?.today_str ?? ""}{info ? ` (${info.today_short})` : ""}</span>
          </div>
          <p className={styles.headerText}>
            전화번호 뒤 4자리를 누르면 <strong>자동으로 출석</strong>됩니다
            {info && <> · 오늘 대상 <strong>{info.today_candidates_count}명</strong></>}
          </p>
          <Button variant="ghost" size="sm" onClick={exitKiosk}>종료</Button>
        </header>

        <div className={styles.body}>
          <section className={styles.screen} aria-live="polite">
            <h1 className={styles.guide}>출결번호를 입력해주세요.</h1>
            <div className={styles.digits} aria-label={`입력한 번호 ${digits.length}자리`}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={`${styles.digit} ${digits[i] ? styles.digitFilled : ""}`}>{digits[i] ?? ""}</div>
              ))}
            </div>
            <div className={`${styles.result} ${result ? (result.ok ? styles.resultOk : styles.resultError) : ""}`} role="status">
              {result?.text ?? ""}
            </div>
          </section>

          <section className={styles.pad} aria-label="숫자 키패드">
            {KEYS.map((k) => (
              <button key={k} type="button" className={styles.key} onClick={() => press(k)}>{k}</button>
            ))}
            <button type="button" className={`${styles.key} ${styles.keySub}`} onClick={reset}>다시입력</button>
            <button type="button" className={styles.key} onClick={() => press("0")}>0</button>
            <button type="button" className={`${styles.key} ${styles.keySub}`} onClick={backspace}>지우기</button>
            <button type="button" className={`${styles.key} ${styles.keyConfirm}`} onClick={submitManual}>출석</button>
          </section>
        </div>
      </div>
    </div>
  );
}
