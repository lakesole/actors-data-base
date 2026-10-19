import { useState } from "react";
import { Badge, StatusDot } from "../shared/components/Badge";
import { Button } from "../shared/components/Button";
import { Card, EmptyState, Panel, WidgetCard } from "../shared/components/Card";
import { useConfirm } from "../shared/components/ConfirmDialog";
import { DataTable } from "../shared/components/DataTable";
import { Field, FormGrid } from "../shared/components/Field";
import { Message } from "../shared/components/Message";
import { PageHeader } from "../shared/components/PageHeader";
import { Pagination } from "../shared/components/Pagination";
import { Popover, popoverStyles as pop } from "../shared/components/Popover";
import { SegmentedTabs } from "../shared/components/SegmentedTabs";
import styles from "./DevUiPage.module.css";

/** 공용 컴포넌트 미리보기. 개발 모드에서만 /dev/ui 로 열린다. */
export function DevUiPage() {
  const confirm = useConfirm();
  const [tab, setTab] = useState("a");
  const [confirmed, setConfirmed] = useState("");

  return (
    <>
      <PageHeader
        title="UI 컴포넌트"
        subtitle={<><strong>색감과 카드</strong>만 가져온 디자인 시스템 미리보기</>}
        back={{ to: "/", label: "목록으로" }}
        actions={<Button variant="ink" badge="12명">통합 PDF</Button>}
      />

      <div className={styles.stack}>
        <Card title="버튼" subtitle={<>주요 행동은 <strong>검정 알약</strong>, 보조 행동은 회색 알약</>}>
          <div className={styles.row}>
            <Button variant="ink">저장</Button>
            <Button variant="ink" badge="8명">출결 저장</Button>
            <Button variant="soft">취소</Button>
            <Button variant="soft" badge="3">선택 PDF</Button>
            <Button variant="ghost">수정</Button>
            <Button variant="danger">삭제</Button>
            <Button variant="ink" disabled>비활성</Button>
          </div>
          <div className={styles.row}>
            <Button variant="ink" size="sm">작게</Button>
            <Button variant="ink" size="md">보통</Button>
            <Button variant="ink" size="lg">크게</Button>
          </div>
        </Card>

        <div className={styles.widgets}>
          <WidgetCard badge="A1" value="175" label="수업일지" hint="최근 6개월" />
          <WidgetCard value="92%" label="최근 출석률" hint="2주 기준" />
          <WidgetCard value="D-128" label="계약 만료까지" hint="2027-02-28" />
        </div>

        <Card title="카드 안의 회색 패널" actions={<Button variant="soft" size="sm">더보기</Button>}>
          <Panel title="필터" actions={<Button variant="ghost" size="sm">초기화</Button>}>
            <div className={styles.row}>
              <SegmentedTabs label="상태" value={tab} onChange={setTab} items={[
                { key: "a", label: "전체" }, { key: "b", label: "활동중" }, { key: "c", label: "계약만료" },
              ]} />
              <SegmentedTabs label="작게" size="sm" value={tab} onChange={setTab} items={[
                { key: "a", label: "카드" }, { key: "b", label: "리스트" },
              ]} />
              <Popover trigger="정렬: 기본순 ▾" triggerClassName={styles.triggerDemo}>
                {(close) => (
                  <div className={pop.menu}>
                    <button type="button" className={`${pop.menuItem} ${pop.menuItemActive}`} onClick={close}>기본순</button>
                    <button type="button" className={pop.menuItem} onClick={close}>어린순</button>
                  </div>
                )}
              </Popover>
            </div>
          </Panel>
          <div className={styles.row}>
            <Badge>teacher</Badge>
            <Badge tone="ink">admin</Badge>
            <Badge tone="outline">수업 2개</Badge>
            <StatusDot tone="on">활동중</StatusDot>
            <StatusDot tone="off">계약만료</StatusDot>
            <StatusDot tone="warn">지각</StatusDot>
            <StatusDot tone="danger">결석</StatusDot>
          </div>
        </Card>

        <Card title="입력">
          <FormGrid columns={3}>
            <Field label="이름 *"><input placeholder="예: 김철수" /></Field>
            <Field label="성별"><select><option>선택</option></select></Field>
            <Field label="전화번호 뒤 4자리" hint="숫자 4자리"><input inputMode="numeric" /></Field>
            <Field label="메모" full><textarea placeholder="메모를 입력하세요" /></Field>
          </FormGrid>
        </Card>

        <Card title="표와 알림">
          <Message success="저장되었습니다." />
          <Message error="입력값을 확인해주세요." />
          <DataTable>
            <thead><tr><th>이름</th><th>상태</th><th>계약 만료일</th></tr></thead>
            <tbody>
              <tr><td>김배우</td><td><StatusDot tone="on">활동중</StatusDot></td><td>2027-02-28</td></tr>
              <tr><td>이배우</td><td><StatusDot tone="off">계약만료</StatusDot></td><td>2025-02-28</td></tr>
            </tbody>
          </DataTable>
          <Pagination page={3} totalPages={14} hrefFor={(p) => `/dev/ui?page=${p}`} />
          <EmptyState>아직 기록이 없습니다.</EmptyState>
          <div className={styles.row}>
            <Button variant="danger" onClick={async () => setConfirmed(String(await confirm("정말 삭제할까요?", { title: "배우 삭제", confirmLabel: "삭제", danger: true })))}>
              확인 창 열기
            </Button>
            {confirmed && <span>결과: {confirmed}</span>}
          </div>
        </Card>
      </div>
    </>
  );
}
