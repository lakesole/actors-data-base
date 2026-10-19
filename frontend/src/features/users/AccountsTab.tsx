import { Fragment, useState, type ChangeEvent, type FormEvent } from "react";
import { useAuth } from "../../app/AuthContext";
import { Badge, StatusDot } from "../../shared/components/Badge";
import { Button } from "../../shared/components/Button";
import { Card, Panel } from "../../shared/components/Card";
import { useConfirm } from "../../shared/components/ConfirmDialog";
import { DataTable, tableStyles } from "../../shared/components/DataTable";
import { Field, FormGrid } from "../../shared/components/Field";
import { Loading, Message } from "../../shared/components/Message";
import { useAsync } from "../../shared/hooks/useAsync";
import type { Role } from "../auth/types";
import { usersApi } from "./api";
import styles from "./admin.module.css";
import { ROLES, type User } from "./types";

const EMPTY_FORM = { display_name: "", username: "", password: "", password_confirm: "", role: "teacher" as Role };

type Run = (action: () => Promise<unknown>, success: string) => Promise<boolean>;

export function AccountsTab() {
  const { user: me } = useAuth();
  const confirm = useConfirm();
  const { data: users, error, loading, reload } = useAsync(() => usersApi.list(), []);
  const [form, setForm] = useState(EMPTY_FORM);
  const [openId, setOpenId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ error?: string; success?: string }>({});

  /** 요청을 실행하고 성공/실패 메시지를 보여준 뒤 목록을 다시 불러온다 */
  const run: Run = async (action, success) => {
    setMessage({});
    try {
      await action();
      setMessage({ success });
      reload();
      return true;
    } catch (e) {
      setMessage({ error: e instanceof Error ? e.message : "처리하지 못했습니다." });
      return false;
    }
  };

  const set = (key: keyof typeof form) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    if (await run(() => usersApi.create(form), "계정이 생성되었습니다.")) setForm(EMPTY_FORM);
  }

  async function onToggleActive(u: User) {
    if (u.is_active && !(await confirm(`${u.display_name}(${u.username}) 계정은 로그인할 수 없게 됩니다.`, { title: "계정 비활성화", confirmLabel: "비활성화", danger: true }))) return;
    await run(() => usersApi.update(u.id, { is_active: !u.is_active }), "계정 상태가 변경되었습니다.");
  }

  return (
    <>
      <Message error={message.error || error} success={message.success} />

      <div className={styles.twoCol}>
        <Card title="새 계정 만들기" padding="md">
          <form onSubmit={onCreate}>
            <FormGrid columns={1}>
              <Field label="이름"><input type="text" required placeholder="예: 김선생" value={form.display_name} onChange={set("display_name")} /></Field>
              <Field label="아이디"><input type="text" required autoComplete="off" placeholder="예: teacher_kim" value={form.username} onChange={set("username")} /></Field>
              <Field label="비밀번호"><input type="password" required autoComplete="new-password" placeholder="4자 이상" value={form.password} onChange={set("password")} /></Field>
              <Field label="비밀번호 확인"><input type="password" required autoComplete="new-password" placeholder="비밀번호 다시 입력" value={form.password_confirm} onChange={set("password_confirm")} /></Field>
              <Field label="권한">
                <select required value={form.role} onChange={set("role")}>
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </Field>
            </FormGrid>
            <div className={styles.formActions}>
              <Button type="submit" variant="ink" block>계정 생성</Button>
            </div>
          </form>
        </Card>

        <Card title="전체 계정" subtitle={users ? <><strong>{users.length}개</strong> · 본인 계정은 바꿀 수 없습니다</> : undefined} padding="md">
          {loading && !users && <Loading />}
          <DataTable minWidth={760}>
            <thead>
              <tr><th>ID</th><th>이름</th><th>아이디</th><th>권한</th><th>상태</th><th>생성일</th><th>관리</th></tr>
            </thead>
            <tbody>
              {(users ?? []).map((u) => {
                const isMe = me?.id === u.id;
                const open = openId === u.id && !isMe;
                return (
                  <Fragment key={u.id}>
                    <tr>
                      <td className={tableStyles.muted}>{u.id}</td>
                      <td><strong>{u.display_name}</strong></td>
                      <td>{u.username}</td>
                      <td><Badge tone={u.role === "admin" ? "ink" : "soft"}>{u.role}</Badge></td>
                      <td><StatusDot tone={u.is_active ? "on" : "off"}>{u.is_active ? "활성" : "비활성"}</StatusDot></td>
                      <td className={`${tableStyles.muted} ${tableStyles.num} ${tableStyles.nowrap}`}>{u.created_at}</td>
                      <td>
                        <div className={styles.rowActions}>
                          {isMe ? (
                            <Badge tone="outline">본인 계정</Badge>
                          ) : (
                            <>
                              <Button variant={u.is_active ? "danger" : "ink"} size="sm" onClick={() => onToggleActive(u)}>
                                {u.is_active ? "비활성화" : "활성화"}
                              </Button>
                              <Button variant={open ? "ink" : "soft"} size="sm" onClick={() => setOpenId(open ? null : u.id)} aria-expanded={open}>
                                관리
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                    {open && (
                      <tr className={styles.detailRow}>
                        <td colSpan={7}>
                          <AccountActions user={u} run={run} onDeleted={() => setOpenId(null)} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </DataTable>
        </Card>
      </div>
    </>
  );
}

/** 계정별 관리 패널: 권한 변경, 비밀번호 재설정, 삭제 */
function AccountActions({ user, run, onDeleted }: { user: User; run: Run; onDeleted: () => void }) {
  const confirm = useConfirm();
  const [role, setRole] = useState<Role>(user.role);
  const [pw, setPw] = useState({ new_password: "", new_password_confirm: "" });

  async function onResetPassword(e: FormEvent) {
    e.preventDefault();
    if (await run(() => usersApi.resetPassword(user.id, pw), "비밀번호가 재설정되었습니다.")) {
      setPw({ new_password: "", new_password_confirm: "" });
    }
  }

  async function onDelete() {
    if (!(await confirm(`${user.display_name}(${user.username}) 계정을 삭제합니다. 되돌릴 수 없습니다.`, { title: "계정 삭제", confirmLabel: "삭제", danger: true }))) return;
    if (await run(() => usersApi.remove(user.id), "계정이 삭제되었습니다.")) onDeleted();
  }

  return (
    <Panel className={styles.accountPanel}>
      <form className={styles.actionBlock} onSubmit={(e) => { e.preventDefault(); run(() => usersApi.update(user.id, { role }), "권한이 변경되었습니다."); }}>
        <div className={styles.actionTitle}>권한 변경</div>
        <div className={styles.inline}>
          <select aria-label={`${user.username} 권한`} required value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <Button type="submit" variant="ink" size="sm">권한 저장</Button>
        </div>
      </form>

      <form className={styles.actionBlock} onSubmit={onResetPassword}>
        <div className={styles.actionTitle}>비밀번호 재설정</div>
        <div className={styles.inline}>
          <input type="password" aria-label="새 비밀번호" placeholder="새 비밀번호" required autoComplete="new-password" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} />
          <input type="password" aria-label="새 비밀번호 확인" placeholder="새 비밀번호 확인" required autoComplete="new-password" value={pw.new_password_confirm} onChange={(e) => setPw({ ...pw, new_password_confirm: e.target.value })} />
          <Button type="submit" variant="ink" size="sm">재설정</Button>
        </div>
      </form>

      <div className={styles.actionBlock}>
        <div className={styles.actionTitle}>계정 삭제</div>
        <Button variant="danger" size="sm" onClick={onDelete}>계정 삭제</Button>
      </div>
    </Panel>
  );
}
