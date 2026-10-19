import { useEffect, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { Card } from "../../shared/components/Card";
import { Field, FormGrid } from "../../shared/components/Field";
import { Loading, Message } from "../../shared/components/Message";
import { PageHeader } from "../../shared/components/PageHeader";
import { defaultContractEndDate, digitsOnly, formatDateTyping } from "../../shared/format";
import { useAsync } from "../../shared/hooks/useAsync";
import { teachersApi } from "../teachers/api";
import { actorsApi, fieldsFromActor } from "./api";
import styles from "./ActorFormPage.module.css";
import { readListParams, toSearch } from "./listParams";
import type { ActorFields } from "./types";

const EMPTY: ActorFields = {
  name: "", manager_name: "", teacher_user_id: "", phone_last4: "", gender: "", birth_year: "",
  height_cm: "", weight_kg: "", school: "", hobby: "", specialty: "", contract_date: "", contract_end_date: "", bio: "",
};

/** 배우 추가(/actors/new)와 수정(/actors/:actorId/edit) */
export function ActorFormPage() {
  const navigate = useNavigate();
  const params = useParams();
  const [search] = useSearchParams();
  const actorId = params.actorId ? Number(params.actorId) : null;
  const isNew = actorId === null;
  const listSearch = toSearch(readListParams(search));

  const teachers = useAsync(() => teachersApi.choices(), []);
  const [fields, setFields] = useState<ActorFields>(EMPTY);
  const [photo, setPhoto] = useState<File[]>([]);
  const [compcard, setCompcard] = useState<File[]>([]);
  const [videos, setVideos] = useState<File[]>([]);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (actorId === null) return;
    actorsApi
      .get(actorId)
      .then((actor) => setFields(fieldsFromActor(actor)))
      .catch((e) => setError(e instanceof Error ? e.message : "배우 정보를 불러오지 못했습니다."))
      .finally(() => setLoading(false));
  }, [actorId]);

  const set = (key: keyof ActorFields) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setFields((f) => ({ ...f, [key]: e.target.value }));

  const setDigits = (key: keyof ActorFields, max: number) => (e: ChangeEvent<HTMLInputElement>) =>
    setFields((f) => ({ ...f, [key]: digitsOnly(e.target.value, max) }));

  function onContractDate(e: ChangeEvent<HTMLInputElement>) {
    const value = formatDateTyping(e.target.value);
    // 새로 등록할 때는 계약 만료일을 1년 뒤로 자동으로 채운다
    setFields((f) => ({ ...f, contract_date: value, ...(isNew ? { contract_end_date: defaultContractEndDate(value) } : {}) }));
  }

  const detailUrl = actorId ? `/actors/${actorId}${listSearch}` : "/";

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const files = { photo: photo[0] ?? null, compcard: compcard[0] ?? null, acting_videos: videos };
      if (actorId === null) {
        const { id } = await actorsApi.create(fields, files);
        navigate(`/actors/${id}`);
      } else {
        await actorsApi.update(actorId, fields, files);
        navigate(detailUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "저장하지 못했습니다.");
      setSaving(false);
    }
  }

  if (loading) return <Loading />;

  return (
    <form onSubmit={onSubmit} className={styles.page}>
      <PageHeader
        back={{ to: detailUrl, label: isNew ? "목록으로" : "상세페이지" }}
        title={isNew ? "배우 추가" : "배우정보 수정"}
        subtitle={isNew ? <><strong>이름</strong>만 필수입니다. 나머지는 나중에 채워도 됩니다.</> : fields.name}
      />

      <Message error={error || teachers.error} />

      <Card title="기본 정보">
        <FormGrid columns={4}>
          <Field label="이름 *">
            <input type="text" required placeholder="예: 김철수" value={fields.name} onChange={set("name")} />
          </Field>
          <Field label="성별">
            <select value={fields.gender} onChange={set("gender")}>
              <option value="">선택</option>
              <option value="남자">남자</option>
              <option value="여자">여자</option>
            </select>
          </Field>
          <Field label="년생">
            <input type="text" inputMode="numeric" maxLength={4} minLength={4} pattern="[0-9]{4}" placeholder="예: 1998" value={fields.birth_year} onChange={setDigits("birth_year", 4)} />
          </Field>
          <Field label="전화번호 뒤 4자리" hint="태블릿 출결에 씁니다">
            <input type="text" inputMode="numeric" maxLength={4} placeholder="예: 1234" value={fields.phone_last4} onChange={setDigits("phone_last4", 4)} />
          </Field>

          <Field label="키(cm)">
            <input type="number" step="0.1" placeholder="예: 178" value={fields.height_cm} onChange={set("height_cm")} />
          </Field>
          <Field label="몸무게(kg)">
            <input type="number" step="0.1" placeholder="예: 70" value={fields.weight_kg} onChange={set("weight_kg")} />
          </Field>
          <Field label="담당 매니저">
            <input type="text" placeholder="예: 곽다윗" value={fields.manager_name} onChange={set("manager_name")} />
          </Field>
          <Field label="담당 선생님">
            <select value={fields.teacher_user_id} onChange={set("teacher_user_id")}>
              <option value="">미지정</option>
              {(teachers.data ?? []).map((t) => (
                <option key={t.id} value={String(t.id)}>
                  {t.display_name}
                  {t.lesson_subject ? ` · ${t.lesson_subject}` : ""}
                  {t.lesson_days ? ` (${t.lesson_days})` : ""}
                </option>
              ))}
            </select>
          </Field>
        </FormGrid>

        <div className={styles.divider} />

        <FormGrid columns={4}>
          <Field label="학교">
            <input type="text" placeholder="예: 한예종 연기과" value={fields.school} onChange={set("school")} />
          </Field>
          <Field label="취미">
            <input type="text" placeholder="예: 헬스, 농구" value={fields.hobby} onChange={set("hobby")} />
          </Field>
          <Field label="계약 시작일" hint={isNew ? "입력하면 만료일이 1년 뒤로 채워집니다" : undefined}>
            <input type="text" inputMode="numeric" maxLength={10} placeholder="YYYY-MM-DD" value={fields.contract_date} onChange={onContractDate} />
          </Field>
          <Field label="계약 만료일">
            <input
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="YYYY-MM-DD"
              value={fields.contract_end_date}
              onChange={(e) => setFields((f) => ({ ...f, contract_end_date: formatDateTyping(e.target.value) }))}
            />
          </Field>
          <Field label="특기" full>
            <input type="text" placeholder="예: 액션, 노래, 중국어" value={fields.specialty} onChange={set("specialty")} />
          </Field>
          <Field label="메모" full>
            <textarea rows={4} placeholder="메모를 입력하세요" value={fields.bio} onChange={set("bio")} />
          </Field>
        </FormGrid>
      </Card>

      <Card title="파일" subtitle={isNew ? "선택 사항입니다" : <>사진과 컴카드는 <strong>올리면 교체</strong>, 연기영상은 <strong>누적</strong>됩니다</>}>
        <div className={styles.drops}>
          <FileDrop label="프로필 사진" hint="jpg / png / webp" accept="image/*" files={photo} onFiles={setPhoto} />
          <FileDrop label="컴카드" hint="pdf / 이미지 / ppt / pptx" accept=".pdf,image/*,.ppt,.pptx" files={compcard} onFiles={setCompcard} />
          <FileDrop label="연기영상" hint="여러 개 선택 가능" accept="video/*" multiple files={videos} onFiles={setVideos} />
        </div>
      </Card>

      <div className={styles.actions}>
        <Button to={detailUrl} variant="soft" size="lg">취소</Button>
        <Button type="submit" variant="ink" size="lg" disabled={saving}>{saving ? "저장 중..." : "저장"}</Button>
      </div>
    </form>
  );
}

type FileDropProps = {
  label: string;
  hint: string;
  accept: string;
  multiple?: boolean;
  files: File[];
  onFiles: (files: File[]) => void;
};

/** 회색 패널 안의 파일 드롭 영역. 눌러서 고르거나 끌어다 놓는다. */
function FileDrop({ label, hint, accept, multiple, files, onFiles }: FileDropProps) {
  const [over, setOver] = useState(false);

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setOver(false);
    const dropped = Array.from(e.dataTransfer.files);
    onFiles(multiple ? dropped : dropped.slice(0, 1));
  }

  return (
    <label
      className={`${styles.drop} ${over ? styles.dropOver : ""} ${files.length ? styles.dropFilled : ""}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <input
        className="sr-only"
        type="file"
        aria-label={label}
        accept={accept}
        multiple={multiple}
        onChange={(e) => onFiles(Array.from(e.target.files ?? []))}
      />
      <span className={styles.dropIcon} aria-hidden="true">+</span>
      <span className={styles.dropLabel}>{label}</span>
      <span className={styles.dropHint}>
        {files.length ? files.map((f) => f.name).join(", ") : `${hint} · 눌러서 고르거나 끌어다 놓기`}
      </span>
    </label>
  );
}
