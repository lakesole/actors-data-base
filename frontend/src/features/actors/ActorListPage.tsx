import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type MouseEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../app/AuthContext";
import { StatusDot, contractTone } from "../../shared/components/Badge";
import { Button } from "../../shared/components/Button";
import { Card, EmptyState, Panel } from "../../shared/components/Card";
import { DataTable, tableStyles } from "../../shared/components/DataTable";
import { Field } from "../../shared/components/Field";
import { Loading, Message } from "../../shared/components/Message";
import { PageHeader } from "../../shared/components/PageHeader";
import { Pagination } from "../../shared/components/Pagination";
import { Popover, popoverStyles as pop } from "../../shared/components/Popover";
import { SegmentedTabs } from "../../shared/components/SegmentedTabs";
import { NO_PROFILE_IMAGE, dash, round0 } from "../../shared/format";
import { useAsync } from "../../shared/hooks/useAsync";
import { compcardsApi } from "../compcards/api";
import { actorsApi } from "./api";
import styles from "./ActorListPage.module.css";
import {
  FILTER_KEYS, SORT_LABELS, STATUS_LABELS, pick, readListParams, toSearch,
  type ListKey, type ListParams,
} from "./listParams";
import type { Actor, AiParsed, LessonBrief } from "./types";

export function ActorListPage() {
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const p = readListParams(search);
  const queryKey = search.toString();

  const { data, error, loading } = useAsync(
    () => actorsApi.list(pick(p, ["q", "m", "ai_query", "gender", "height_group", "birth_group", "sort", "status_filter", "lesson_id", "page", "per_page"])),
    [queryKey]
  );

  const [selected, setSelected] = useState<number[]>([]);
  const [downloadError, setDownloadError] = useState("");
  useEffect(() => setSelected([]), [queryKey]);

  /** 조건을 바꾼 목록 주소. page를 따로 주지 않으면 1페이지로 돌아간다. */
  const hrefWith = (changes: Partial<ListParams>) => `/${toSearch({ ...p, page: "1", ...changes })}`;
  const go = (changes: Partial<ListParams>) => navigate(hrefWith(changes));

  const detailSearch = toSearch(p);
  const items = data?.items ?? [];
  const allSelected = items.length > 0 && selected.length === items.length;
  const filterCount = [p.gender, p.height_group, p.birth_group, p.lesson_id].filter(Boolean).length;

  async function downloadSelected() {
    setDownloadError("");
    if (selected.length === 0) {
      setDownloadError("다운로드할 배우를 먼저 선택해 주세요.");
      return;
    }
    try {
      await compcardsApi.downloadSelected(selected);
    } catch (e) {
      setDownloadError(e instanceof Error ? e.message : "다운로드에 실패했습니다.");
    }
  }

  return (
    <>
      <PageHeader
        title="소속 배우"
        subtitle={<>현재 조건 <strong>{data?.total_count ?? 0}명</strong> · Damactors 내부 전용</>}
        actions={hasRole("admin", "staff") && <Button to="/actors/new" variant="ink">+ 배우 추가</Button>}
      />

      <Card padding="md">
        <Panel className={styles.toolbar}>
          <div className={styles.toolGroup}>
            <SegmentedTabs
              label="계약 상태"
              value={p.status_filter}
              items={[
                { key: "", label: "전체", to: hrefWith({ status_filter: "" }) },
                { key: "active", label: "활동중", to: hrefWith({ status_filter: "active" }) },
                { key: "expired", label: "계약만료", to: hrefWith({ status_filter: "expired" }) },
              ]}
            />
            <FilterPopover params={p} filterCount={filterCount} isTeacher={user?.role === "teacher"} lessons={data?.teacher_lessons ?? []} onApply={go} />
            <SortPopover sort={p.sort} hrefFor={(sort) => hrefWith({ sort })} />
          </div>

          <div className={styles.toolGroup}>
            <SegmentedTabs
              label="보기 방식"
              size="sm"
              value={p.view}
              items={[
                { key: "card", label: "카드형", to: hrefWith({ view: "card", page: p.page }) },
                { key: "list", label: "리스트형", to: hrefWith({ view: "list", page: p.page }) },
              ]}
            />
          </div>
        </Panel>

        <div className={styles.selectionBar}>
          <label className={styles.selectAll}>
            <input type="checkbox" checked={allSelected} onChange={(e) => setSelected(e.target.checked ? items.map((a) => a.id) : [])} />
            <span>전체선택</span>
          </label>
          <span className={styles.selectedCount}>선택 <strong>{selected.length}</strong>명</span>
          <div className={styles.selectionActions}>
            <Button variant="soft" size="sm" onClick={downloadSelected} badge={selected.length || undefined}>선택 PDF</Button>
            <Button variant="ink" size="sm" href={compcardsApi.mergedUrl(pick(p, FILTER_KEYS))}>통합 PDF</Button>
          </div>
        </div>

        <ActiveFilters params={p} removeHref={(key) => hrefWith({ [key]: "" })} clearAllHref={`/${toSearch({ view: p.view, per_page: p.per_page })}`} />

        <Message error={error || downloadError} />
        {loading && !data && <Loading />}

        {data && p.ai_query && <AiResultBox query={p.ai_query} parsed={data.ai_parsed} />}

        {data && items.length === 0 && <EmptyState>조건에 맞는 배우가 없습니다.</EmptyState>}

        {data && items.length > 0 && (p.view === "card" ? (
          <div className={styles.grid}>
            {items.map((actor) => (
              <ActorCard key={actor.id} actor={actor} href={`/actors/${actor.id}${detailSearch}`} selected={selected} setSelected={setSelected} items={items} />
            ))}
          </div>
        ) : (
          <ActorTable items={items} detailSearch={detailSearch} selected={selected} setSelected={setSelected} />
        ))}

        {data && <Pagination page={data.page} totalPages={data.total_pages} hrefFor={(page) => hrefWith({ page: String(page) })} />}
      </Card>
    </>
  );
}

// ---------- 선택 (Shift 클릭으로 범위 선택) ----------

type SelectionProps = {
  items: Actor[];
  selected: number[];
  setSelected: (ids: number[]) => void;
};

function useRangeSelect({ items, selected, setSelected }: SelectionProps) {
  const last = useRef<number | null>(null);

  return (actorId: number, checked: boolean, shiftKey: boolean) => {
    const ids = new Set(selected);
    const index = items.findIndex((a) => a.id === actorId);
    const lastIndex = last.current === null ? -1 : items.findIndex((a) => a.id === last.current);

    if (shiftKey && lastIndex >= 0) {
      const [from, to] = [index, lastIndex].sort((a, b) => a - b);
      for (const a of items.slice(from, to + 1)) {
        if (checked) ids.add(a.id);
        else ids.delete(a.id);
      }
    } else if (checked) {
      ids.add(actorId);
    } else {
      ids.delete(actorId);
    }

    last.current = actorId;
    setSelected(items.filter((a) => ids.has(a.id)).map((a) => a.id));
  };
}

function profileLine(actor: Actor): string {
  const parts = [
    actor.gender,
    actor.birth_year ? `${actor.birth_year}년생` : null,
    actor.height_cm ? `${round0(actor.height_cm)}cm` : null,
    actor.weight_kg ? `${round0(actor.weight_kg)}kg` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "-";
}

// ---------- 카드형 ----------

function ActorCard({ actor, href, ...selection }: { actor: Actor; href: string } & SelectionProps) {
  const toggle = useRangeSelect(selection);
  const photo = actor.photo_thumb_path || actor.photo_path;
  const checked = selection.selected.includes(actor.id);

  return (
    <div className={`${styles.tile} ${checked ? styles.tileSelected : ""}`}>
      <label className={styles.check} onClick={(e) => e.stopPropagation()}>
        <input
          type="checkbox"
          aria-label={`${actor.name} 선택`}
          checked={checked}
          onClick={(e: MouseEvent<HTMLInputElement>) => toggle(actor.id, e.currentTarget.checked, e.shiftKey)}
          readOnly
        />
      </label>

      <Link className={styles.tileLink} to={href} data-testid="actor-card">
        <div className={styles.photo}>
          <img src={photo || NO_PROFILE_IMAGE} alt={photo ? actor.name : "사진 없음"} loading="lazy" decoding="async" />
        </div>

        <div className={styles.tileBody}>
          <div className={styles.nameRow}>
            <span className={styles.name} data-testid="actor-name">{actor.name}</span>
            {actor.manager_name && <span className={styles.manager}>{actor.manager_name}</span>}
          </div>
          <div className={styles.meta}>{profileLine(actor)}</div>

          <dl className={styles.facts}>
            <div><dt>학교</dt><dd>{dash(actor.school)}</dd></div>
            <div><dt>취미</dt><dd>{dash(actor.hobby)}</dd></div>
            <div><dt>특기</dt><dd>{dash(actor.specialty)}</dd></div>
          </dl>

          <div className={styles.tileFoot}>
            <StatusDot tone={contractTone(actor.contract_status)}>{actor.contract_status_label}</StatusDot>
            <span className={styles.contract}>{actor.contract_end_date ? `~ ${actor.contract_end_date}` : "계약일 없음"}</span>
          </div>
        </div>
      </Link>
    </div>
  );
}

// ---------- 리스트형 ----------

function ActorTable({ items, detailSearch, ...selection }: { items: Actor[]; detailSearch: string } & Omit<SelectionProps, "items">) {
  const navigate = useNavigate();
  const toggle = useRangeSelect({ items, ...selection });

  return (
    <DataTable minWidth={1100} className={tableStyles.clickable} data-testid="actor-table">
      <thead>
        <tr>
          <th><span className="sr-only">선택</span></th><th>상태</th><th>사진</th><th>No.</th><th>이름</th><th>담당 매니저</th>
          <th>성별</th><th>년생</th><th>키</th><th>몸무게</th><th>학교</th><th>계약 시작일</th><th>계약 만료일</th><th></th>
        </tr>
      </thead>
      <tbody>
        {items.map((actor) => {
          const href = `/actors/${actor.id}${detailSearch}`;
          const photo = actor.photo_thumb_path || actor.photo_path;
          return (
            <tr
              key={actor.id}
              onClick={(e) => {
                if (!(e.target as HTMLElement).closest("input, button, a")) navigate(href);
              }}
            >
              <td>
                <input
                  type="checkbox"
                  aria-label={`${actor.name} 선택`}
                  checked={selection.selected.includes(actor.id)}
                  onClick={(e: MouseEvent<HTMLInputElement>) => toggle(actor.id, e.currentTarget.checked, e.shiftKey)}
                  readOnly
                />
              </td>
              <td><StatusDot tone={contractTone(actor.contract_status)}>{actor.contract_status_label}</StatusDot></td>
              <td><img src={photo || NO_PROFILE_IMAGE} className={styles.thumb} alt={photo ? actor.name : "사진 없음"} loading="lazy" decoding="async" /></td>
              <td className={tableStyles.muted}>{actor.id}</td>
              <td><strong>{actor.name}</strong></td>
              <td>{dash(actor.manager_name)}</td>
              <td>{dash(actor.gender)}</td>
              <td className={tableStyles.num}>{dash(actor.birth_year)}</td>
              <td className={tableStyles.num}>{round0(actor.height_cm)}</td>
              <td className={tableStyles.num}>{round0(actor.weight_kg)}</td>
              <td>{dash(actor.school)}</td>
              <td className={tableStyles.num}>{dash(actor.contract_date)}</td>
              <td className={tableStyles.num}>{dash(actor.contract_end_date)}</td>
              <td><Button to={href} variant="soft" size="sm">보기</Button></td>
            </tr>
          );
        })}
      </tbody>
    </DataTable>
  );
}

// ---------- AI 검색 결과 설명 ----------

function AiResultBox({ query, parsed }: { query: string; parsed: AiParsed | null }) {
  return (
    <div className={styles.ai}>
      <div className={styles.aiTitle}>AI 추천 검색 결과</div>
      <p className={styles.aiText}>"{query}" 기준으로 취미, 특기, 소개, 학교 정보를 분석해 관련 배우를 정렬했어요.</p>
      {parsed && (
        <div className={styles.aiTags}>
          {parsed.gender && <span className={styles.aiTag}>성별 · {parsed.gender}</span>}
          {parsed.birth_group && <span className={styles.aiTag}>년대생 · {parsed.birth_group.slice(2)}년대</span>}
          {parsed.height_group && <span className={styles.aiTag}>키 · {parsed.height_group}대</span>}
          {parsed.keywords.slice(0, 8).map((kw) => <span key={kw} className={styles.aiTag}>{kw}</span>)}
        </div>
      )}
    </div>
  );
}

// ---------- 필터 / 정렬 ----------

type FilterProps = {
  params: ListParams;
  filterCount: number;
  isTeacher: boolean;
  lessons: LessonBrief[];
  onApply: (changes: Partial<ListParams>) => void;
};

const FILTER_FIELDS = ["gender", "height_group", "birth_group", "lesson_id"] as const;

function FilterPopover({ params, filterCount, isTeacher, lessons, onApply }: FilterProps) {
  return (
    <Popover
      width="md"
      triggerClassName={styles.toolButton}
      trigger={<>필터{filterCount > 0 && <span className={styles.toolCount}>{filterCount}</span>}</>}
    >
      {(close) => <FilterForm params={params} isTeacher={isTeacher} lessons={lessons} onApply={(c) => { onApply(c); close(); }} onClose={close} />}
    </Popover>
  );
}

function FilterForm({ params, isTeacher, lessons, onApply, onClose }: Omit<FilterProps, "filterCount"> & { onClose: () => void }) {
  const [draft, setDraft] = useState(pick(params, [...FILTER_FIELDS]));
  const select = (key: string) => (e: ChangeEvent<HTMLSelectElement>) => setDraft({ ...draft, [key]: e.target.value });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    onApply(draft);
  }

  return (
    <form className={styles.filterForm} onSubmit={onSubmit}>
      <div className={styles.filterTitle}>필터 설정</div>
      <Field label="성별">
        <select value={draft.gender} onChange={select("gender")}>
          <option value="">전체</option>
          <option value="남자">남자</option>
          <option value="여자">여자</option>
        </select>
      </Field>
      <Field label="키">
        <select value={draft.height_group} onChange={select("height_group")}>
          <option value="">전체</option>
          {["150", "160", "170", "180"].map((h) => <option key={h} value={h}>{h}대</option>)}
        </select>
      </Field>
      <Field label="년대생">
        <select value={draft.birth_group} onChange={select("birth_group")}>
          <option value="">전체</option>
          {["1980", "1990", "2000", "2010"].map((b) => <option key={b} value={b}>{b.slice(2)}년대생</option>)}
        </select>
      </Field>
      {isTeacher && (
        <Field label="수업">
          <select value={draft.lesson_id} onChange={select("lesson_id")}>
            <option value="">전체 수업</option>
            {lessons.map((l) => (
              <option key={l.id} value={String(l.id)}>{l.lesson_name}{l.lesson_days ? ` · ${l.lesson_days}` : ""}</option>
            ))}
          </select>
        </Field>
      )}
      <div className={styles.filterActions}>
        <Button variant="ghost" size="sm" onClick={() => onApply({ gender: "", height_group: "", birth_group: "", lesson_id: "" })}>초기화</Button>
        <Button variant="soft" size="sm" onClick={onClose}>닫기</Button>
        <Button type="submit" variant="ink" size="sm">적용</Button>
      </div>
    </form>
  );
}

function SortPopover({ sort, hrefFor }: { sort: string; hrefFor: (sort: string) => string }) {
  return (
    <Popover width="sm" triggerClassName={styles.toolButton} trigger={<>정렬: {SORT_LABELS[sort] ?? "기본순"} <span aria-hidden="true">▾</span></>}>
      {(close) => (
        <div className={pop.menu}>
          {Object.entries(SORT_LABELS).map(([value, label]) => (
            <Link key={value} className={`${pop.menuItem} ${sort === value ? pop.menuItemActive : ""}`} to={hrefFor(value)} onClick={close}>
              {label}
            </Link>
          ))}
        </div>
      )}
    </Popover>
  );
}

// ---------- 적용된 필터 칩 ----------

function ActiveFilters({ params, removeHref, clearAllHref }: { params: ListParams; removeHref: (key: ListKey) => string; clearAllHref: string }) {
  const chips: [ListKey, string][] = [];
  if (params.q) chips.push(["q", `이름: ${params.q}`]);
  if (params.m) chips.push(["m", `매니저: ${params.m}`]);
  if (params.ai_query) chips.push(["ai_query", `AI검색: ${params.ai_query}`]);
  if (params.gender) chips.push(["gender", `성별: ${params.gender}`]);
  if (params.height_group) chips.push(["height_group", `키: ${params.height_group}대`]);
  if (params.birth_group) chips.push(["birth_group", `년대생: ${params.birth_group.slice(2)}년대`]);
  if (params.sort) chips.push(["sort", `정렬: ${SORT_LABELS[params.sort] ?? "기본순"}`]);
  if (params.status_filter) chips.push(["status_filter", `상태: ${STATUS_LABELS[params.status_filter] ?? params.status_filter}`]);

  if (chips.length === 0) return null;

  return (
    <div className={styles.chips}>
      {chips.map(([key, label]) => (
        <Link key={key} className={styles.chip} to={removeHref(key)} aria-label={`${label} 조건 지우기`}>
          {label}
          <span className={styles.chipRemove} aria-hidden="true">×</span>
        </Link>
      ))}
      <Link className={styles.clearAll} to={clearAllHref}>전체 해제</Link>
    </div>
  );
}
