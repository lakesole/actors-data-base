import { useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Badge } from "../shared/components/Badge";
import { Button } from "../shared/components/Button";
import { Popover, popoverStyles as pop } from "../shared/components/Popover";
import { useAuth } from "./AuthContext";
import styles from "./Layout.module.css";

const ROLE_LABELS = { admin: "관리자", staff: "스태프", teacher: "선생님" } as const;

/** 상단바(브랜드, 검색, 메뉴, 사용자)와 본문 */
export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();

  // 목록 화면의 검색어를 상단 입력칸에 보여준다
  const onList = location.pathname === "/";
  const [q, setQ] = useState("");
  const [m, setM] = useState("");
  const [aiQuery, setAiQuery] = useState("");

  useEffect(() => {
    if (!onList) return;
    setQ(params.get("q") ?? "");
    setM(params.get("m") ?? "");
    setAiQuery(params.get("ai_query") ?? "");
  }, [onList, params]);

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const next = new URLSearchParams();
    const values: Record<string, string> = { q, m, ai_query: aiQuery };
    // 필터와 정렬은 유지하고 페이지는 처음으로
    for (const key of ["gender", "height_group", "birth_group", "sort", "per_page", "view", "status_filter"]) {
      if (onList && params.get(key)) values[key] = params.get(key)!;
    }
    for (const [key, value] of Object.entries(values)) if (value.trim()) next.set(key, value.trim());
    navigate(`/?${next.toString()}`);
  }

  async function onLogout() {
    // 먼저 목록으로 이동한다. 로그인이 필요한 화면에서 로그아웃하면 로그인 화면으로 튕기지 않게.
    navigate("/");
    await logout();
  }

  const navCls = ({ isActive }: { isActive: boolean }) => `${styles.navLink} ${isActive ? styles.navActive : ""}`;

  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main">본문으로 건너뛰기</a>
      <header className={styles.topbar}>
        <div className={styles.inner}>
          <Link className={styles.brand} to="/" aria-label="Damactors 배우 DB 처음으로">
            <span className={styles.logo} aria-hidden="true">D</span>
            <span className={styles.brandName}>Damactors</span>
            <span className={styles.brandSub}>배우 DB</span>
          </Link>

          <form className={styles.search} onSubmit={onSearch} role="search">
            <input className={styles.searchInput} type="text" aria-label="배우 이름" placeholder="배우 이름 검색" value={q} onChange={(e) => setQ(e.target.value)} />
            <span className={styles.divider} aria-hidden="true" />
            <input className={styles.searchInput} type="text" aria-label="담당 매니저" placeholder="담당 매니저 검색" value={m} onChange={(e) => setM(e.target.value)} />
            <span className={styles.divider} aria-hidden="true" />
            <input
              className={`${styles.searchInput} ${styles.aiInput}`}
              type="text"
              aria-label="AI 검색"
              placeholder="AI 검색 예: 헬스하는 남자 리스트"
              value={aiQuery}
              onChange={(e) => setAiQuery(e.target.value)}
            />
            <Button type="submit" variant="ink" size="sm" className={styles.searchButton}>검색</Button>
          </form>

          <nav className={styles.nav} aria-label="주 메뉴">
            <NavLink className={navCls} to="/" end>배우</NavLink>
            {user && <NavLink className={navCls} to="/attendance" end>출결</NavLink>}
            {user?.role === "admin" && <NavLink className={navCls} to="/attendance/kiosk">태블릿출결</NavLink>}
            {user?.role === "admin" && <NavLink className={navCls} to="/admin/users">계정관리</NavLink>}
          </nav>

          <div className={styles.user}>
            {user ? (
              <Popover
                align="right"
                width="sm"
                triggerClassName={styles.userButton}
                triggerLabel={`${user.display_name} 메뉴`}
                trigger={
                  <>
                    <span className={styles.avatar} aria-hidden="true">{user.display_name.slice(0, 1)}</span>
                    <span className={styles.userName}>{user.display_name}</span>
                  </>
                }
              >
                {(close) => (
                  <div className={pop.menu}>
                    <div className={pop.menuHeader}>
                      {user.username} · <Badge>{ROLE_LABELS[user.role]}</Badge>
                    </div>
                    <div className={pop.menuDivider} />
                    <Link className={pop.menuItem} to="/account/password" onClick={close}>비밀번호 변경</Link>
                    <button type="button" className={pop.menuItem} onClick={() => { close(); onLogout(); }}>로그아웃</button>
                  </div>
                )}
              </Popover>
            ) : user === null ? (
              <>
                <span className={styles.viewOnly}>보기 전용</span>
                <Button to="/login" variant="ink" size="sm">로그인</Button>
              </>
            ) : null}
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
