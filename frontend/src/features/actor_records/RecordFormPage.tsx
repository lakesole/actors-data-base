import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { Card, EmptyState } from "../../shared/components/Card";
import { Field, FormGrid } from "../../shared/components/Field";
import { Loading, Message } from "../../shared/components/Message";
import { PageHeader } from "../../shared/components/PageHeader";
import { recordsApi } from "./api";
import { recordTypeByPath } from "./recordTypes";
import styles from "./records.module.css";

/** 기록 추가/수정. /actors/:actorId/records/:path/new, /actors/:actorId/records/:path/:itemId/edit */
export function RecordFormPage() {
  const params = useParams();
  const navigate = useNavigate();
  const actorId = Number(params.actorId);
  const itemId = params.itemId ? Number(params.itemId) : null;
  const type = recordTypeByPath(params.path ?? "");

  const [date, setDate] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(itemId !== null);

  useEffect(() => {
    if (!type || itemId === null) return;
    recordsApi
      .get(actorId, type.path, itemId)
      .then((item) => {
        setDate(item.date);
        setContent(item.content);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "기록을 불러오지 못했습니다."))
      .finally(() => setLoading(false));
  }, [actorId, itemId, type]);

  if (!type) return <Card><EmptyState>알 수 없는 기록 종류입니다.</EmptyState></Card>;

  const backUrl = `/actors/${actorId}?tab=${type.tab}`;
  const isNew = itemId === null;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!type) return;
    setError("");
    try {
      if (isNew) await recordsApi.create(actorId, type.path, { date, content });
      else await recordsApi.update(actorId, type.path, itemId, { date, content });
      navigate(backUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장하지 못했습니다.");
    }
  }

  return (
    <div className={styles.formWrap}>
      <PageHeader back={{ to: backUrl, label: "뒤로" }} title={`${type.formTitle} ${isNew ? "추가" : "수정"}`} />

      <Card>
        <Message error={error} />
        {loading ? (
          <Loading />
        ) : (
          <form onSubmit={onSubmit}>
            <FormGrid columns={1}>
              <Field label="날짜">
                <input type="date" required min="1900-01-01" max="2099-12-31" value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
              <Field label="내용">
                {type.multiline ? (
                  <textarea rows={6} required value={content} onChange={(e) => setContent(e.target.value)} />
                ) : (
                  <input type="text" required placeholder={type.placeholder} value={content} onChange={(e) => setContent(e.target.value)} />
                )}
              </Field>
            </FormGrid>

            <div className={styles.formActions}>
              <Button to={backUrl} variant="soft">취소</Button>
              <Button type="submit" variant="ink">{isNew ? "추가" : "저장"}</Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}
