import { useState, type FormEvent } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../../app/AuthContext";
import { StatusDot, contractTone } from "../../shared/components/Badge";
import { Button } from "../../shared/components/Button";
import { Card, EmptyState, Panel, WidgetCard } from "../../shared/components/Card";
import { useConfirm } from "../../shared/components/ConfirmDialog";
import { Loading, Message } from "../../shared/components/Message";
import { PageHeader } from "../../shared/components/PageHeader";
import { SegmentedTabs } from "../../shared/components/SegmentedTabs";
import { NO_PROFILE_IMAGE, dash, round0, todayString } from "../../shared/format";
import { useAsync } from "../../shared/hooks/useAsync";
import { recordsApi } from "../actor_records/api";
import { RecordPanel } from "../actor_records/RecordPanel";
import { recordTypeByTab } from "../actor_records/recordTypes";
import { actorsApi, fieldsFromActor } from "./api";
import styles from "./ActorDetailPage.module.css";
import { readListParams, toSearch } from "./listParams";
import type { Actor, ActorFiles } from "./types";

const TABS: { tab: string; label: string }[] = [
  { tab: "compcard", label: "컴카드" },
  { tab: "classlog", label: "트레이닝 피드백" },
  { tab: "auditions", label: "오디션" },
  { tab: "video", label: "연기영상" },
  { tab: "first_meeting", label: "방향성 및 특이사항" },
  { tab: "casting_management", label: "캐스팅관리" },
  { tab: "casting_meetings", label: "캐스팅 미팅" },
];

export function ActorDetailPage() {
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const confirm = useConfirm();
  const actorId = Number(useParams().actorId);
  const [search] = useSearchParams();

  // 목록 검색 조건은 그대로 들고 다닌다 (목록으로 돌아갈 때 복원)
  const listSearch = toSearch(readListParams(search));
  const isTeacher = user?.role === "teacher";
  const tab = isTeacher ? "classlog" : search.get("tab") || "compcard";
  const tabHref = (t: string) => {
    const params = new URLSearchParams(listSearch);
    params.set("tab", t);
    return `/actors/${actorId}?${params.toString()}`;
  };

  const { data: actor, error, reload } = useAsync(() => actorsApi.get(actorId), [actorId]);
  const [actionError, setActionError] = useState("");

  async function onDelete() {
    const ok = await confirm("삭제하면 사진, 컴카드, 영상 파일도 함께 지워지고 복구할 수 없습니다.", {
      title: `${actor?.name ?? "배우"} 삭제`,
      confirmLabel: "삭제",
      danger: true,
    });
    if (!ok) return;
    try {
      await actorsApi.remove(actorId);
      navigate(`/${listSearch}`);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "삭제하지 못했습니다.");
    }
  }

  if (error) return <Message error={error} />;
  if (!actor) return <Loading />;

  const canEdit = hasRole("admin", "staff");
  const recordType = recordTypeByTab(tab);
  const tabs = isTeacher ? TABS.filter((t) => t.tab === "classlog") : TABS;

  return (
    <>
      <PageHeader
        back={{ to: `/${listSearch}`, label: "목록으로" }}
        title={<span className={styles.titleRow}><span data-testid="actor-detail-name">{actor.name}</span><StatusDot tone={contractTone(actor.contract_status)}>{actor.contract_status_label}</StatusDot></span>}
        subtitle={<><strong>{summaryLine(actor)}</strong> · 담당 매니저 {actor.manager_name || "미지정"} · 담당 선생님 {actor.teacher_user_name || "미지정"}</>}
        actions={
          <>
            {canEdit && <Button to={`/actors/${actorId}/edit${listSearch}`} variant="ghost">배우정보 수정</Button>}
            {hasRole("admin") && <Button variant="danger" onClick={onDelete}>배우 삭제</Button>}
          </>
        }
      />

      <Message error={actionError} />

      <div className={styles.layout}>
        <aside className={styles.side}>
          <Card padding="md" className={styles.photoCard}>
            <div className={styles.photo}>
              <img data-testid="actor-photo" src={actor.photo_path || NO_PROFILE_IMAGE} alt={actor.photo_path ? actor.name : "사진 없음"} decoding="async" />
            </div>
            {canEdit && (
              <QuickUpload
                actor={actor}
                title="프로필 사진 바꾸기"
                accept="image/*"
                buttonLabel="업로드"
                hint="jpg / png / webp"
                toFiles={(files) => ({ photo: files[0] })}
                onDone={reload}
              />
            )}
          </Card>

          <ProfileCard actor={actor} />
        </aside>

        <div className={styles.main}>
          <SummaryWidgets actor={actor} />

          <SegmentedTabs label="배우 정보 탭" scroll value={tab} items={tabs.map((t) => ({ key: t.tab, label: t.label, to: tabHref(t.tab) }))} />

          {tab === "compcard" && <CompcardPanel actor={actor} canEdit={canEdit} onChanged={reload} />}
          {tab === "video" && <VideoPanel actor={actor} canEdit={canEdit} />}
          {recordType && <RecordPanel actorId={actorId} type={recordType} />}
          {!recordType && !["compcard", "video"].includes(tab) && <Card><EmptyState>알 수 없는 탭입니다.</EmptyState></Card>}
        </div>
      </div>
    </>
  );
}

function summaryLine(actor: Actor): string {
  const parts = [
    actor.gender,
    actor.birth_year ? `${actor.birth_year}년생` : null,
    actor.height_cm ? `${round0(actor.height_cm)}cm` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "프로필 미입력";
}

// ---------- 요약 위젯 ----------

function daysBetween(from: string, to: string): number {
  return Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86_400_000);
}

function SummaryWidgets({ actor }: { actor: Actor }) {
  // 수업일지는 teacher도 볼 수 있는 탭이라 모든 역할에서 조회된다
  const logs = useAsync(() => recordsApi.list(actor.id, "class-logs"), [actor.id]);
  const today = todayString();

  const end = actor.contract_end_date;
  const contract = end
    ? daysBetween(today, end) >= 0
      ? { value: `D-${daysBetween(today, end)}`, hint: `${end} 만료` }
      : { value: "만료", hint: `${end} (${-daysBetween(today, end)}일 지남)` }
    : { value: "-", hint: "계약일 미입력" };

  const age = actor.birth_year ? new Date().getFullYear() - actor.birth_year : null;

  return (
    <div className={styles.widgets}>
      <WidgetCard badge="계약" value={contract.value} label="계약 만료까지" hint={contract.hint} />
      <WidgetCard
        badge="수업"
        value={logs.data ? `${logs.data.length}건` : "…"}
        label="트레이닝 피드백"
        hint={logs.data?.[0] ? `최근 ${logs.data[0].date}` : "기록 없음"}
      />
      <WidgetCard badge="나이" value={age !== null ? `${age}세` : "-"} label="올해 나이" hint={actor.birth_year ? `${actor.birth_year}년생` : "출생연도 미입력"} />
    </div>
  );
}

// ---------- 프로필 ----------

function ProfileCard({ actor }: { actor: Actor }) {
  const facts: [string, string | number, string?][] = [
    ["성별", dash(actor.gender), "profile-gender"],
    ["년생", actor.birth_year ? `${actor.birth_year}년생` : "-"],
    ["키", actor.height_cm ? `${round0(actor.height_cm)}cm` : "-"],
    ["몸무게", actor.weight_kg ? `${round0(actor.weight_kg)}kg` : "-"],
    ["학교", dash(actor.school)],
    ["취미", dash(actor.hobby)],
    ["특기", dash(actor.specialty)],
    ["계약 시작", dash(actor.contract_date)],
    ["계약 만료", dash(actor.contract_end_date)],
  ];

  return (
    <Card padding="md" title="프로필" className={styles.profileCard}>
      <dl className={styles.facts}>
        {facts.map(([label, value, testId]) => (
          <div key={label} className={styles.fact} data-testid={testId}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.memoLabel}>메모</div>
      {actor.bio ? <blockquote className={styles.memo}>{actor.bio}</blockquote> : <p className={styles.memoEmpty}>내용 없음</p>}
    </Card>
  );
}

// ---------- 빠른 업로드 (나머지 정보는 그대로 두고 파일만 바꾼다) ----------

type QuickUploadProps = {
  actor: Actor;
  title: string;
  accept: string;
  multiple?: boolean;
  buttonLabel: string;
  hint: string;
  toFiles: (files: File[]) => ActorFiles;
  onDone: () => void;
};

function QuickUpload({ actor, title, accept, multiple, buttonLabel, hint, toFiles, onDone }: QuickUploadProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (files.length === 0) return;
    setBusy(true);
    setError("");
    const form = e.currentTarget;
    try {
      await actorsApi.update(actor.id, fieldsFromActor(actor), toFiles(files));
      setFiles([]);
      form.reset();
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "업로드하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel className={styles.upload}>
      <form onSubmit={onSubmit}>
        <div className={styles.uploadTitle}>{title}</div>
        <div className={styles.uploadRow}>
          <input type="file" accept={accept} multiple={multiple} required aria-label={title} onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
          <Button type="submit" variant="ink" size="sm" disabled={busy}>{busy ? "업로드 중..." : buttonLabel}</Button>
        </div>
        <div className={styles.uploadHint}>{hint}</div>
        {error && <div className={styles.uploadError}>{error}</div>}
      </form>
    </Panel>
  );
}

// ---------- 컴카드 ----------

function CompcardPanel({ actor, canEdit, onChanged }: { actor: Actor; canEdit: boolean; onChanged: () => void }) {
  const path = actor.compcard_path;
  return (
    <Card title="컴카드" actions={path && <Button href={path} download variant="soft" size="sm">다운로드</Button>}>
      {path ? (
        <div className={styles.preview}>
          {path.toLowerCase().endsWith(".pdf") ? (
            <iframe className={styles.pdf} src={`${path}#toolbar=1&navpanes=0&view=FitH`} title="컴카드" />
          ) : (
            <img className={styles.previewImg} src={actor.compcard_preview_path || path} alt="컴카드 미리보기" />
          )}
        </div>
      ) : (
        <EmptyState>업로드된 컴카드가 없습니다.</EmptyState>
      )}

      {canEdit && (
        <QuickUpload
          actor={actor}
          title="컴카드 업로드"
          accept=".pdf,image/*,.ppt,.pptx"
          buttonLabel="업로드"
          hint="pdf / 이미지 / ppt / pptx (ppt는 첫 장 미리보기 자동 생성)"
          toFiles={(files) => ({ compcard: files[0] })}
          onDone={onChanged}
        />
      )}
    </Card>
  );
}

// ---------- 연기영상 ----------

function VideoPanel({ actor, canEdit }: { actor: Actor; canEdit: boolean }) {
  const confirm = useConfirm();
  const { data: videos, error, reload } = useAsync(() => actorsApi.videos(actor.id), [actor.id]);
  const [actionError, setActionError] = useState("");

  async function onDelete(videoId: number, name: string) {
    if (!(await confirm(`"${name}" 영상을 삭제할까요?`, { title: "영상 삭제", confirmLabel: "삭제", danger: true }))) return;
    try {
      await actorsApi.removeVideo(actor.id, videoId);
      reload();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "삭제하지 못했습니다.");
    }
  }

  return (
    <Card title="연기영상" subtitle="올릴 때마다 누적됩니다">
      <Message error={error || actionError} />

      {videos && videos.length > 0 && (
        <div className={styles.videos}>
          {videos.map((v) => (
            <div className={styles.video} key={v.id}>
              <video controls src={v.video_path} />
              <div className={styles.videoHead}>
                <span className={styles.videoName}>{v.original_name || "video"}</span>
                {canEdit && <Button variant="danger" size="sm" onClick={() => onDelete(v.id, v.original_name || "video")}>삭제</Button>}
              </div>
            </div>
          ))}
        </div>
      )}
      {videos && videos.length === 0 && <EmptyState>업로드된 연기영상이 없습니다.</EmptyState>}

      {canEdit && (
        <QuickUpload
          actor={actor}
          title="연기영상 업로드"
          accept="video/*"
          multiple
          buttonLabel="업로드"
          hint="여러 개 선택 가능 / 기존 영상은 지워지지 않습니다"
          toFiles={(files) => ({ acting_videos: files })}
          onDone={reload}
        />
      )}
    </Card>
  );
}
