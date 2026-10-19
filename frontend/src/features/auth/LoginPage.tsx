import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../app/AuthContext";
import { Button } from "../../shared/components/Button";
import { Field } from "../../shared/components/Field";
import { Message } from "../../shared/components/Message";
import styles from "./auth.module.css";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(username, password);
      const next = params.get("next");
      navigate(next && next.startsWith("/") && !next.startsWith("/login") ? next : "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인에 실패했습니다.");
      setBusy(false);
    }
  }

  return (
    <div className={styles.center}>
      <div className={styles.card}>
        <span className={styles.icon} aria-hidden="true">D</span>
        <h1 className={styles.title}>로그인</h1>
        <p className={styles.subtitle}>Damactors 배우 DB · 내부 전용</p>

        <form className={styles.form} onSubmit={onSubmit}>
          <Message error={error} />
          <Field label="아이디">
            <input type="text" required autoComplete="username" placeholder="아이디 입력" value={username} onChange={(e) => setUsername(e.target.value)} />
          </Field>
          <Field label="비밀번호">
            <input type="password" required autoComplete="current-password" placeholder="비밀번호 입력" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Button type="submit" variant="ink" size="lg" block disabled={busy}>로그인</Button>
          <Button to="/" variant="ghost" size="lg" block>보기 전용으로 둘러보기</Button>
        </form>
      </div>
    </div>
  );
}
