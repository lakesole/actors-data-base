/**
 * 화면별 스크린샷을 찍는다. 디자인 변경 전후 비교용.
 * 목업 데이터(scripts/seed_sample_data.py)가 들어간 DB로 백엔드와 `npm run dev`를 띄운 뒤 실행한다.
 *
 *   node e2e/screens.mjs before        → e2e/shots/before/*.png
 *   node e2e/screens.mjs after         → e2e/shots/after/*.png
 *   BASE=http://localhost:5199 node e2e/screens.mjs after
 *
 * 데이터를 바꾸지 않는다 (조회 화면만 연다).
 */
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = process.env.BASE ?? "http://localhost:5173";
const name = process.argv[2] ?? "current";
const OUT = new URL(`./shots/${name}/`, import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();

async function shoot(page, file, fullPage = true) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
  await page.screenshot({ path: OUT + file, fullPage });
  console.log("saved", name + "/" + file);
}

async function session(width, height) {
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  page.on("dialog", (d) => d.dismiss());
  return page;
}

async function login(page, username, password) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel("아이디").or(page.locator(".field", { hasText: "아이디" }).locator("input")).first().fill(username);
  await page.getByLabel("비밀번호").or(page.locator(".field", { hasText: "비밀번호" }).locator("input")).first().fill(password);
  await page.getByRole("button", { name: "로그인" }).click();
  await page.waitForURL(`${BASE}/`);
}

async function firstActorId(page) {
  const res = await page.request.get(`${BASE}/api/actors?per_page=1`);
  return (await res.json()).items[0].id;
}

// ---------- 데스크톱 ----------
const page = await session(1440, 1000);
await page.goto(`${BASE}/login`);
await shoot(page, "01-login.png");

await login(page, "admin", "1234");
await shoot(page, "02-list-card.png");
await page.goto(`${BASE}/?view=list&ai_query=${encodeURIComponent("승마하는 여자")}`);
await shoot(page, "03-list-table-ai.png");

const id = await firstActorId(page);
await page.goto(`${BASE}/actors/${id}`);
await shoot(page, "04-detail-compcard.png");
await page.goto(`${BASE}/actors/${id}?tab=classlog`);
await shoot(page, "05-detail-classlog.png");
await page.goto(`${BASE}/actors/${id}/edit`);
await shoot(page, "06-actor-form.png");
await page.goto(`${BASE}/actors/${id}/records/casting-meetings/new`);
await shoot(page, "07-record-form.png");
await page.goto(`${BASE}/attendance`);
await shoot(page, "08-attendance.png");
await page.goto(`${BASE}/admin/users`);
await shoot(page, "09-admin-accounts.png");
await page.getByRole("button", { name: "선생님 관리" }).click();
await shoot(page, "10-admin-teachers.png");
await page.goto(`${BASE}/account/password`);
await shoot(page, "11-password.png");

// 키오스크는 세션을 키오스크 모드로 바꾸므로 마지막에, 태블릿 크기로
const tablet = await session(1024, 768);
await login(tablet, "admin", "1234");
await tablet.goto(`${BASE}/attendance/kiosk`);
await shoot(tablet, "12-kiosk-tablet.png", false);
await tablet.request.post(`${BASE}/api/attendance/kiosk/exit`);

// ---------- 휴대폰 ----------
const phone = await session(390, 844);
await login(phone, "admin", "1234");
await shoot(phone, "13-mobile-list.png", false);
await phone.goto(`${BASE}/actors/${id}`);
await shoot(phone, "14-mobile-detail.png", false);

await browser.close();
