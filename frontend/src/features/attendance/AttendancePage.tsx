import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { Card, EmptyState, Panel, WidgetCard } from "../../shared/components/Card";
import { DataTable, tableStyles } from "../../shared/components/DataTable";
import { Field } from "../../shared/components/Field";
import { Loading, Message } from "../../shared/components/Message";
import { PageHeader } from "../../shared/components/PageHeader";
import { digitsOnly } from "../../shared/format";
import { useAsync } from "../../shared/hooks/useAsync";
import { attendanceApi } from "./api";
import styles from "./AttendancePage.module.css";
import { STATUS_OPTIONS, type AttendanceActor, type AttendanceEntry } from "./types";

export function AttendancePage() {
  const [search, setSearch] = useSearchParams();
  const lessonId = search.get("lesson_id") ?? "";
  const date = search.get("attendance_date") ?? "";

  const { data, error, loading, reload } = useAsync(() => attendanceApi.get(lessonId, date), [lessonId, date]);
  const [entries, setEntries] = useState<Record<number, AttendanceEntry>>({});
  const [message, setMessage] = useState<{ error?: string; success?: string }>({});
  const [saving, setSaving] = useState(false);

  // 불러온 출결 값으로 입력칸을 채운다
  useEffect(() => {
    if (!data) return;
    const next: Record<number, AttendanceEntry> = {};
    for (const a of data.actors) {
      next[a.id] = {
        actor_id: a.id,
        phone_input: a.phone_input ?? "",
        status: !a.status || a.status === "미체크" ? "" : a.status,
        feedback: a.feedback ?? "",
      };
    }
    setEntries(next);
  }, [data]);

  function select(changes: { lesson_id?: string; attendance_date?: string }) {
    setMessage({});
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    setSearch(next);
  }

  const update = (actorId: number, changes: Partial<AttendanceEntry>) =>
    setEntries((prev) => ({ ...prev, [actorId]: { ...prev[actorId], ...changes } }));

  async function onSave(e: FormEvent) {
    e.preventDefault();
    if (!data?.selected_lesson) return;
    setMessage({});
    setSaving(true);
    try {
      await attendanceApi.save({
        lesson_id: data.selected_lesson.id,
        attendance_date: data.attendance_date,
        entries: Object.values(entries),
      });
      setMessage({ success: "출결이 저장되었습니다." });
      reload();
    } catch (err) {
      setMessage({ error: err instanceof Error ? err.message : "저장하지 못했습니다." });
    } finally {
      setSaving(false);
    }
  }

  const lesson = data?.selected_lesson;

  return (
    <>
      <PageHeader title="출결 관리" subtitle={<><strong>수업별</strong> 출결 체크와 피드백 저장 · 피드백은 수업일지에도 기록됩니다</>} />

      <Message error={message.error || error} success={message.success} />

      <Card padding="md" className={styles.pickerCard}>
        <Panel>
          <div className={styles.picker}>
            <Field label="수업 선택">
              <select value={data?.lesson_id ?? lessonId} onChange={(e) => select({ lesson_id: e.target.value })}>
                <option value="">수업 선택</option>
                {(data?.lessons ?? []).map((l) => (
                  <option key={l.id} value={String(l.id)}>
                    {l.lesson_name || "이름 없는 수업"}
                    {l.lesson_days ? ` · ${l.lesson_days}` : ""}
                    {l.teacher_name ? ` · ${l.teacher_name}` : ""}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="날짜">
              <input type="date" min="1900-01-01" max="2099-12-31" value={data?.attendance_date ?? date} onChange={(e) => select({ attendance_date: e.target.value })} />
            </Field>
            <Button variant="soft" onClick={() => reload()} className={styles.pickerButton}>조회</Button>
          </div>
        </Panel>
      </Card>

      {loading && !data && <Loading />}

      {data && !lesson && (
        <Card><EmptyState>수업을 선택하면 배우 출결 목록이 표시됩니다.</EmptyState></Card>
      )}

      {data && lesson && (
        <>
          <Summary actors={data.actors} />

          <Card
            title={lesson.lesson_name || "이름 없는 수업"}
            subtitle={<><strong>{data.attendance_date}</strong>{lesson.lesson_days ? ` · ${lesson.lesson_days}` : ""} · 상태를 비워 두면 입력한 번호로 자동 판별합니다</>}
            actions={<Button variant="soft" size="sm" onClick={() => reload()}>새로고침</Button>}
          >
            {data.actors.length === 0 ? (
              <EmptyState>이 수업에 배정된 배우가 없습니다.</EmptyState>
            ) : (
              <form onSubmit={onSave}>
                <DataTable minWidth={980}>
                  <thead>
                    <tr>
                      <th>번호</th><th>이름</th><th>등록 뒷번호</th><th>입력</th><th>출결 상태</th><th>피드백</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.actors.map((a, i) => {
                      const entry = entries[a.id];
                      if (!entry) return null;
                      return (
                        <tr key={a.id}>
                          <td className={tableStyles.muted}>{i + 1}</td>
                          <td>
                            <strong>{a.name}</strong>
                            {a.birth_year && <div className={styles.sub}>{a.birth_year}년생</div>}
                          </td>
                          <td>{a.phone_last4 ? <span className={styles.phone}>{a.phone_last4}</span> : <span className={tableStyles.muted}>미등록</span>}</td>
                          <td className={styles.inputCell}>
                            <input type="text" inputMode="numeric" maxLength={4} placeholder="1234" aria-label={`${a.name} 입력 번호`} value={entry.phone_input}
                              onChange={(e) => update(a.id, { phone_input: digitsOnly(e.target.value, 4) })} />
                          </td>
                          <td className={styles.statusCell}>
                            <select aria-label={`${a.name} 출결 상태`} value={entry.status} onChange={(e) => update(a.id, { status: e.target.value })}>
                              {STATUS_OPTIONS.map(([value, label]) => <option key={label} value={value}>{label}</option>)}
                            </select>
                          </td>
                          <td>
                            <input type="text" aria-label={`${a.name} 피드백`} placeholder="예: 발성 좋음 / 집중도 보통 / 감정선 좋음" value={entry.feedback}
                              onChange={(e) => update(a.id, { feedback: e.target.value })} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </DataTable>

                <div className={styles.saveBar}>
                  <Button type="submit" variant="ink" size="lg" badge={`${data.actors.length}명`} disabled={saving}>
                    {saving ? "저장 중..." : "출결 저장"}
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </>
      )}
    </>
  );
}

/** 저장된 출결 기준 인원 요약 */
function Summary({ actors }: { actors: AttendanceActor[] }) {
  const count = (pred: (status: string | null) => boolean) => actors.filter((a) => pred(a.status)).length;
  const present = count((s) => s === "출석");
  const lateOrAbsent = count((s) => s === "지각" || s === "결석");
  const unchecked = count((s) => !s || s === "미체크");
  const makeup = count((s) => s === "보강");

  return (
    <div className={styles.widgets}>
      <WidgetCard value={`${present}명`} label="출석" hint={`전체 ${actors.length}명`} />
      <WidgetCard value={`${lateOrAbsent}명`} label="지각 · 결석" hint={makeup ? `보강 ${makeup}명` : "저장된 기록 기준"} />
      <WidgetCard value={`${unchecked}명`} label="미체크" hint="아직 저장 안 됨 포함" />
    </div>
  );
}
