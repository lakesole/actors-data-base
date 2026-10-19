import { useState, type FormEvent } from "react";
import { Badge, StatusDot } from "../../shared/components/Badge";
import { Button } from "../../shared/components/Button";
import { Card, EmptyState, Panel } from "../../shared/components/Card";
import { useConfirm } from "../../shared/components/ConfirmDialog";
import { Loading, Message } from "../../shared/components/Message";
import { useAsync } from "../../shared/hooks/useAsync";
import { actorsApi } from "../actors/api";
import { teachersApi } from "./api";
import styles from "./TeachersTab.module.css";
import type { ActorBrief, Lesson, Teacher } from "./types";

type Run = (action: () => Promise<unknown>) => Promise<boolean>;

export function TeachersTab() {
  const teachers = useAsync(() => teachersApi.list(), []);
  const allActors = useAsync(() => actorsApi.simple(), []);
  const [openId, setOpenId] = useState<number | null>(null);
  const [message, setMessage] = useState<{ error?: string; success?: string }>({});

  const run: Run = async (action) => {
    setMessage({});
    try {
      await action();
      setMessage({ success: "저장되었습니다." });
      teachers.reload();
      return true;
    } catch (e) {
      setMessage({ error: e instanceof Error ? e.message : "처리하지 못했습니다." });
      return false;
    }
  };

  return (
    <>
      <Message error={message.error || teachers.error || allActors.error} success={message.success} />

      {teachers.loading && !teachers.data && <Loading />}
      {teachers.data && teachers.data.length === 0 && <Card><EmptyState>등록된 teacher 계정이 없습니다.</EmptyState></Card>}

      <div className={styles.list}>
        {(teachers.data ?? []).map((t) => (
          <TeacherCard
            key={t.id}
            teacher={t}
            open={openId === t.id}
            onToggle={() => setOpenId(openId === t.id ? null : t.id)}
            allActors={allActors.data ?? []}
            run={run}
          />
        ))}
      </div>
    </>
  );
}

type CardProps = {
  teacher: Teacher;
  open: boolean;
  onToggle: () => void;
  allActors: ActorBrief[];
  run: Run;
};

function TeacherCard({ teacher, open, onToggle, allActors, run }: CardProps) {
  const [lesson, setLesson] = useState({ lesson_name: "", lesson_days: "" });

  async function onAddLesson(e: FormEvent) {
    e.preventDefault();
    if (await run(() => teachersApi.addLesson(teacher.id, lesson))) setLesson({ lesson_name: "", lesson_days: "" });
  }

  return (
    <Card
      padding="md"
      title={teacher.display_name}
      subtitle={<>{teacher.username} · <StatusDot tone={teacher.is_active ? "on" : "off"}>{teacher.is_active ? "활성" : "비활성"}</StatusDot></>}
      actions={<Button variant={open ? "ink" : "soft"} size="sm" onClick={onToggle} aria-expanded={open}>{open ? "수업 관리 닫기" : "수업 관리 열기"}</Button>}
    >
      <div className={styles.summary}>
        <Badge>수업 {teacher.lessons.length}개</Badge>
        <Badge>전체 배정 배우 {teacher.assigned_actors.length}명</Badge>
      </div>
      <div className={styles.assigned}>
        <span className={styles.assignedLabel}>배정 배우</span>
        <ActorChips actors={teacher.assigned_actors} />
      </div>

      {open && (
        <div className={styles.manage}>
          {teacher.lessons.length > 0 ? (
            <div className={styles.lessons}>
              {teacher.lessons.map((l) => <LessonEditor key={l.id} lesson={l} allActors={allActors} run={run} />)}
            </div>
          ) : (
            <EmptyState>등록된 수업이 없습니다.</EmptyState>
          )}

          <form className={styles.addLesson} onSubmit={onAddLesson}>
            <input type="text" aria-label="수업 이름" placeholder="예: 카메라연기" required value={lesson.lesson_name} onChange={(e) => setLesson({ ...lesson, lesson_name: e.target.value })} />
            <input type="text" aria-label="수업 요일" placeholder="예: 화/목" value={lesson.lesson_days} onChange={(e) => setLesson({ ...lesson, lesson_days: e.target.value })} />
            <Button type="submit" variant="ink">수업 추가</Button>
          </form>
        </div>
      )}
    </Card>
  );
}

/** 수업 하나: 삭제, 배우 검색 후 체크해서 배정 저장 */
function LessonEditor({ lesson, allActors, run }: { lesson: Lesson; allActors: ActorBrief[]; run: Run }) {
  const confirm = useConfirm();
  const [checked, setChecked] = useState<Set<number>>(() => new Set(lesson.actors.map((a) => a.id)));
  const [keyword, setKeyword] = useState("");

  const k = keyword.trim().toLowerCase();
  const matches = k ? allActors.filter((a) => a.name.toLowerCase().includes(k)) : [];

  function toggle(id: number) {
    const next = new Set(checked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setChecked(next);
  }

  async function onDelete() {
    if (!(await confirm(`"${lesson.lesson_name}" 수업과 배우 배정이 함께 삭제됩니다.`, { title: "수업 삭제", confirmLabel: "삭제", danger: true }))) return;
    await run(() => teachersApi.deleteLesson(lesson.id));
  }

  return (
    <Panel
      title={<>{lesson.lesson_name}{lesson.lesson_days && <span className={styles.days}> · {lesson.lesson_days}</span>} <Badge tone="outline">배우 {lesson.actor_count}명</Badge></>}
      actions={<Button variant="danger" size="sm" onClick={onDelete}>수업 삭제</Button>}
    >
      <form onSubmit={(e) => { e.preventDefault(); run(() => teachersApi.setLessonActors(lesson.id, [...checked])); }}>
        <input type="search" aria-label={`${lesson.lesson_name} 배우 검색`} placeholder="이 수업 배우 검색..." value={keyword} onChange={(e) => setKeyword(e.target.value)} />

        <div className={styles.picker}>
          {matches.length === 0 ? (
            <div className={styles.pickerEmpty}>{k ? "검색 결과가 없습니다." : "배우 이름을 검색하면 결과가 표시됩니다."}</div>
          ) : (
            <div className={styles.pickerGrid}>
              {matches.map((a) => (
                <label key={a.id} className={`${styles.pick} ${checked.has(a.id) ? styles.pickOn : ""}`}>
                  <input type="checkbox" checked={checked.has(a.id)} onChange={() => toggle(a.id)} />
                  <span>{a.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className={styles.lessonFoot}>
          <div className={styles.assigned}>
            <span className={styles.assignedLabel}>현재 수업 배우</span>
            <ActorChips actors={lesson.actors} />
          </div>
          <Button type="submit" variant="ink" size="sm">이 수업 배우 저장</Button>
        </div>
      </form>
    </Panel>
  );
}

function ActorChips({ actors }: { actors: ActorBrief[] }) {
  if (actors.length === 0) return <span className={styles.none}>없음</span>;
  return (
    <span className={styles.chips}>
      {actors.map((a) => <Badge key={a.id}>{a.name}</Badge>)}
    </span>
  );
}
