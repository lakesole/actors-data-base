import { useState } from "react";
import { useAuth } from "../../app/AuthContext";
import { Button } from "../../shared/components/Button";
import { Card, EmptyState } from "../../shared/components/Card";
import { useConfirm } from "../../shared/components/ConfirmDialog";
import { Loading, Message } from "../../shared/components/Message";
import { useAsync } from "../../shared/hooks/useAsync";
import { recordsApi } from "./api";
import styles from "./records.module.css";
import type { RecordType } from "./types";

/** 배우 상세 화면의 기록 탭 내용 (목록 + 추가/수정/삭제) */
export function RecordPanel({ actorId, type }: { actorId: number; type: RecordType }) {
  const { user, hasRole } = useAuth();
  const confirm = useConfirm();
  const { data, error, loading, reload } = useAsync(() => recordsApi.list(actorId, type.path), [actorId, type.path]);
  const [actionError, setActionError] = useState("");

  async function onDelete(id: number, date: string) {
    if (!(await confirm(`${date} 기록을 삭제할까요?`, { title: `${type.formTitle} 삭제`, confirmLabel: "삭제", danger: true }))) return;
    setActionError("");
    try {
      await recordsApi.remove(actorId, type.path, id);
      reload();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "삭제하지 못했습니다.");
    }
  }

  const base = `/actors/${actorId}/records/${type.path}`;

  return (
    <Card
      title={type.panelTitle}
      subtitle={data ? <><strong>{data.length}건</strong> · 최근 날짜순</> : undefined}
      actions={user && <Button to={`${base}/new`} variant="ink" size="sm">+ 추가</Button>}
    >
      <Message error={error || actionError} />
      {loading && !data && <Loading />}

      {data && data.length > 0 && (
        <ul className={styles.items}>
          {data.map((it) => (
            <li className={styles.item} key={it.id}>
              <time className={styles.date} dateTime={it.date}>{it.date}</time>
              <p className={styles.content}>{it.content}</p>
              <div className={styles.actions}>
                {user && <Button to={`${base}/${it.id}/edit`} variant="ghost" size="sm">수정</Button>}
                {hasRole("admin", "staff") && <Button variant="danger" size="sm" onClick={() => onDelete(it.id, it.date)}>삭제</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {data && data.length === 0 && <EmptyState>{type.emptyText}</EmptyState>}
    </Card>
  );
}
