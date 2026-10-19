import { useState } from "react";
import { PageHeader } from "../../shared/components/PageHeader";
import { SegmentedTabs } from "../../shared/components/SegmentedTabs";
import { TeachersTab } from "../teachers/TeachersTab";
import { AccountsTab } from "./AccountsTab";
import styles from "./admin.module.css";

/** 계정 / 선생님 관리 (관리자 전용) */
export function AdminPage() {
  const [tab, setTab] = useState<"accounts" | "teachers">("accounts");

  return (
    <>
      <PageHeader
        title="계정 / 선생님 관리"
        subtitle={<><strong>관리자 전용</strong> · 계정 권한과 선생님 수업 배정을 관리합니다</>}
        actions={
          <SegmentedTabs
            label="관리 메뉴"
            value={tab}
            onChange={(key) => setTab(key as "accounts" | "teachers")}
            items={[
              { key: "accounts", label: "계정 관리" },
              { key: "teachers", label: "선생님 관리" },
            ]}
          />
        }
      />
      <div className={styles.tabBody}>{tab === "accounts" ? <AccountsTab /> : <TeachersTab />}</div>
    </>
  );
}
