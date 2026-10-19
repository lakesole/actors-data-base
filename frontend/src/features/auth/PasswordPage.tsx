import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "../../shared/components/Button";
import { Field } from "../../shared/components/Field";
import { Message } from "../../shared/components/Message";
import { authApi } from "./api";
import styles from "./auth.module.css";

const EMPTY = { current_password: "", new_password: "", new_password_confirm: "" };

export function PasswordPage() {
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      await authApi.changePassword(form);
      setSuccess("비밀번호가 변경되었습니다.");
      setForm(EMPTY);
    } catch (err) {
      setError(err instanceof Error ? err.message : "비밀번호를 바꾸지 못했습니다.");
    }
  }

  return (
    <div className={styles.center}>
      <div className={styles.card}>
        <span className={styles.icon} aria-hidden="true">●●</span>
        <h1 className={styles.title}>비밀번호 변경</h1>
        <p className={styles.subtitle}>새 비밀번호는 4자 이상</p>

        <form className={styles.form} onSubmit={onSubmit}>
          <Message error={error} success={success} />
          <Field label="현재 비밀번호">
            <input type="password" required autoComplete="current-password" value={form.current_password} onChange={set("current_password")} />
          </Field>
          <Field label="새 비밀번호">
            <input type="password" required autoComplete="new-password" value={form.new_password} onChange={set("new_password")} />
          </Field>
          <Field label="새 비밀번호 확인">
            <input type="password" required autoComplete="new-password" value={form.new_password_confirm} onChange={set("new_password_confirm")} />
          </Field>
          <Button type="submit" variant="ink" size="lg" block>비밀번호 저장</Button>
          <Button to="/" variant="ghost" size="lg" block>취소</Button>
        </form>
      </div>
    </div>
  );
}
