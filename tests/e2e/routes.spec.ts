import { expect, test } from "@playwright/test";

const fallbackRoutes = ["/edit/anime/demo-id", "/create/anime"];
const realAnimeDetailPath = "/detail/anime/79ccacb6-88eb-47f3-951d-6df75aa10599";
const gotoOptions = { waitUntil: "domcontentloaded" as const };
const backendBaseUrl = "http://127.0.0.1:4000/api/v1";
const devUserId = "11111111-1111-4111-8111-111111111111";

test("root redirects to dashboard", async ({ page }) => {
  await page.goto("/", gotoOptions);
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("dashboard renders module sections", async ({ page }) => {
  await page.goto("/dashboard", gotoOptions);
  await expect(page.getByRole("heading", { name: "今天继续哪一部？" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "继续看", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "今日更新", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "最近感想", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "记录摘要", exact: true })).toBeVisible();
  await expect(page.getByText("本周进度")).toBeVisible();
  await expect(page.getByText("本月高分")).toBeVisible();
  await expect(page.getByRole("heading", { name: "下一步观看候选", exact: true })).toBeVisible();
  await expect(page.getByText("只根据今日更新和最近在看生成，不是 AI 推荐或猜你喜欢。")).toBeVisible();
  await expect(page.getByText(/今日更新 \+ 最近在看|最近在看|今日更新/).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "本月 ACGN 报告", exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "年度 ACGN 回顾预览", exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "收藏分区", exact: true })).toBeVisible();
});

test("global navigation follows audit four-entry IA", async ({ page }) => {
  await page.goto("/dashboard", gotoOptions);
  const desktopMainNav = page.getByRole("navigation", { name: "主导航" });
  for (const label of ["首页", "生涯记录", "追番动态", "个人名片"]) {
    await expect(desktopMainNav.getByRole("link", { name: label, exact: true })).toBeVisible();
  }
  await expect(desktopMainNav.getByRole("link", { name: "首页", exact: true })).toHaveAttribute("aria-current", "page");
  for (const label of ["内容库", "发现", "日历", "朋友圈", "相册", "我的"]) {
    await expect(desktopMainNav.getByRole("link", { name: label, exact: true })).toHaveCount(0);
  }
  await expect(page.getByRole("link", { name: "设置", exact: true })).toBeVisible();

  await page.goto("/discover/anime", gotoOptions);
  await expect(desktopMainNav.getByRole("link", { name: "生涯记录", exact: true })).toHaveAttribute("aria-current", "page");
  await page.goto("/album", gotoOptions);
  await expect(desktopMainNav.getByRole("link", { name: "个人名片", exact: true })).toHaveAttribute("aria-current", "page");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard", gotoOptions);
  const mobileNav = page.locator("nav.mobile-nav-surface");
  for (const label of ["首页", "生涯记录", "追番动态", "个人名片"]) {
    await expect(mobileNav.getByRole("link", { name: label, exact: true })).toBeVisible();
  }
  await expect(mobileNav.getByRole("link", { name: "首页", exact: true })).toHaveAttribute("aria-current", "page");
  for (const label of ["内容库", "发现", "日历", "朋友圈", "相册", "我的"]) {
    await expect(mobileNav.getByRole("link", { name: label, exact: true })).toHaveCount(0);
  }
});

test("library overview and category page render", async ({ page }) => {
  await page.goto("/library", gotoOptions);
  await expect(page).toHaveURL(/\/library\/anime$/);
  const main = page.getByRole("main");
  await expect(main.getByText("生涯记录", { exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "动画", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "漫画", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "小说", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "游戏", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "周边", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "发现动画", exact: true })).toHaveAttribute("href", "/discover/anime");
  await expect(page.getByRole("heading", { name: "动画书架" })).toBeVisible();
  await expect(page.getByRole("link", { name: "本地记录", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "来源收藏", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "追番中", exact: true })).toBeVisible();
  await expect(page.locator("details").filter({ hasText: "整理" })).toBeVisible();
  await expect(page.getByText(/当前筛选 \d+ \/ 总计 \d+/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /高分回看|评分排行/ }).first()).toBeVisible();
  await page.getByRole("link", { name: "来源收藏", exact: true }).click();
  await expect(page).toHaveURL(/tab=cloud/);
  await expect(page.getByRole("heading", { name: "来源收藏", exact: true })).toBeVisible();
  await expect(page.getByText("来源账号", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /全部来源/ }).first()).toBeVisible();
  await expect(page.getByText("Cloud", { exact: true })).toHaveCount(0);
  await expect(page.getByText("All sources", { exact: true })).toHaveCount(0);

  await page.goto("/library/comic?tab=cloud&source=baozi", gotoOptions);
  await expect(page.getByRole("heading", { name: "漫画书架" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "来源收藏", exact: true })).toBeVisible();
  await expect(page.getByText("登录后读取来源收藏").or(page.getByText("可读取来源收藏")).first()).toBeVisible();
  await expect(page.getByText("metadata-search", { exact: true })).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/library/anime", gotoOptions);
  const mobileFilters = page.locator("details").filter({ hasText: "筛选与排序" });
  await expect(mobileFilters).toBeVisible();
  await mobileFilters.getByText("筛选与排序").click();
  await expect(mobileFilters.getByText("状态", { exact: true })).toBeVisible();
  await expect(mobileFilters.getByText("排序", { exact: true })).toBeVisible();
});

test("library folder page exposes safe delete boundary", async ({ page, request }) => {
  const folderName = `e2e-delete-boundary-${Date.now()}`;
  let createResponse;
  try {
    createResponse = await request.post(`${backendBaseUrl}/library/anime/folders`, {
      headers: { "x-user-id": devUserId },
      data: { name: folderName }
    });
  } catch (error) {
    test.skip(true, `Backend library API unavailable: ${error instanceof Error ? error.message : "unknown error"}`);
    return;
  }
  test.skip(!createResponse.ok(), `Backend library API unavailable: ${createResponse.status()}`);
  expect(createResponse.ok()).toBeTruthy();
  const created = (await createResponse.json()) as { data: { id: string } };
  const folderId = created.data.id;

  await page.goto(`/library/anime/folder/${folderId}`, gotoOptions);
  await expect(page.getByRole("heading", { name: folderName })).toBeVisible();
  await page.getByRole("button", { name: "删除目录" }).click();
  await expect(page.getByText("内容库里的作品本身不会被删除")).toBeVisible();
  await page.getByRole("button", { name: "确认删除" }).click();
  await expect(page).toHaveURL(/\/library\/anime$/);
  await expect(page.getByRole("link", { name: new RegExp(folderName) })).toHaveCount(0);
});

test("detail page renders shared frame and module semantics", async ({ page }) => {
  await page.goto(realAnimeDetailPath, gotoOptions);
  if (await page.getByRole("heading", { name: "这条内容暂时打不开" }).isVisible()) {
    await expect(page.getByRole("heading", { name: "这条内容暂时打不开" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "关联素材", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "查看系统相册" })).toHaveCount(0);
    return;
  }
  await expect(page.getByRole("heading", { name: "航海王 埃鲁巴夫篇" })).toBeVisible();
  const summaryRegion = page.getByRole("region", { name: "作品简介" });
  await expect(summaryRegion.getByRole("heading", { name: "简介", exact: true })).toBeVisible();
  await expect(summaryRegion).toContainText("从艾格赫德惊险逃脱后");
  await expect(summaryRegion).toContainText("简介原文");
  await expect(page.getByRole("heading", { name: "当前状态", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "我的评分", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "私人感想", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "关联素材", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "查看系统相册" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "这一刻的感想", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "添加感想" })).toBeVisible();
  await expect(page.getByRole("link", { name: "取消收藏" })).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate((path) => {
        const raw = window.localStorage.getItem("detail:offline-snapshots");
        const snapshots = raw ? (JSON.parse(raw) as Array<{ id?: string; module?: string; title?: string; progressSummary?: string }>) : [];
        return snapshots.some((snapshot) => snapshot.module === "anime" && path.endsWith(String(snapshot.id)) && Boolean(snapshot.title) && Boolean(snapshot.progressSummary));
      }, realAnimeDetailPath)
    )
    .toBe(true);
});

test("discover module/source controls render", async ({ page }) => {
  await page.goto("/discover/anime", gotoOptions);
  await expect(page.getByRole("heading", { name: "动画发现" })).toBeVisible();
  await expect(page.getByRole("link", { name: "返回生涯记录", exact: true })).toHaveAttribute("href", "/library/anime");
  await expect(page.getByText("推荐来源")).toBeVisible();
  await expect(page.getByRole("link", { name: "AniList" })).toHaveAttribute("href", /source=anilist/);
  await expect(page.getByPlaceholder("搜一部想看的动画")).toBeVisible();
  await expect(page.getByRole("button", { name: "搜索" })).toBeVisible();
  await expect(page.getByText("先挑一部感兴趣的，再决定是收藏起来还是直接收进内容库。")).toHaveCount(0);

  await page.goto("/discover/comic", gotoOptions);
  for (const sourceName of ["拷贝漫画", "MangaDex", "包子漫画", "E-Hentai", "nHentai", "Picacg", "JM"]) {
    await expect(page.getByRole("link", { name: sourceName, exact: true })).toBeVisible();
  }
});

test("calendar week-grid landing renders module tab + week nav + legacy redirect", async ({ page }) => {
  await page.goto("/calendar", gotoOptions);
  await expect(page.getByRole("heading", { name: "追番动态" })).toBeVisible();
  await expect(page.getByRole("link", { name: "发现当季新番", exact: true })).toHaveAttribute("href", "/calendar/seasonal");
  await expect(page.getByRole("region", { name: "目前追更表" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "目前追更表", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: "动画" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "漫画" })).toBeVisible();
  await expect(page.getByTestId("week-nav-prev")).toBeVisible();
  await expect(page.getByTestId("week-nav-next")).toBeVisible();

  // Legacy ?axis= URL must redirect, not 500
  await page.goto("/calendar?axis=future&date=2026-05-14", gotoOptions);
  await expect(page).toHaveURL(/\/calendar\?module=anime$/);
});

test("seasonal anime page is a standalone collection surface", async ({ page }) => {
  await page.goto("/calendar/seasonal", gotoOptions);
  await expect(page.getByRole("heading", { name: "发现当季新番", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "返回追番动态", exact: true })).toHaveAttribute("href", "/calendar");
  await expect(page.getByRole("link", { name: "查看动画记录", exact: true })).toHaveAttribute("href", "/library/anime");
  await expect(page.getByText("当前源")).toBeVisible();
  await expect(page.getByText("bgmlist", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "收进生涯记录", exact: true })).toHaveCount(0);
  await expect(page.getByText("fake", { exact: true })).toHaveCount(0);
});

test("mine private/share views", async ({ page }) => {
  await page.goto("/mine", gotoOptions);
  await expect(page.getByRole("heading", { name: "测试结果橱窗" })).toBeVisible();
  await expect(page.getByRole("button", { name: "选择头像文件" })).toBeVisible();
  await expect(page.getByText("同步到朋友圈身份")).toBeVisible();
  await expect(page.getByRole("heading", { name: "公开身份预览" })).toBeVisible();
  const identityPreview = page.locator("aside, [role=complementary]").filter({ hasText: "公开身份预览" });
  await expect(identityPreview.getByRole("link", { name: "身份素材 进入相册整理" })).toHaveAttribute("href", "/album");
  await expect(identityPreview.getByRole("link", { name: "公开动态 进入朋友圈" })).toHaveAttribute("href", "/circle");
  await expect(identityPreview.getByRole("heading", { name: "偏好与备份" })).toBeVisible();
  await expect(identityPreview.getByRole("link", { name: "打开设置" })).toHaveAttribute("href", "/settings");
  await page.goto("/mine/share", gotoOptions);
  const publicShareHeading = page.getByRole("heading", { name: /公开身份页/ });
  const unavailableHeading = page.getByRole("heading", { name: "这页可能已经失效，或者还没有对外开放" });
  await expect(publicShareHeading.or(unavailableHeading)).toBeVisible();
  if (await unavailableHeading.isVisible()) {
    await expect(page.getByText("可以回到首页继续看最近更新，或者去生涯记录重新进入。")).toBeVisible();
    return;
  }
  await expect(publicShareHeading).toBeVisible();
  await expect(page.getByText("只展示已公开模块，不展示账号、存储路径或编辑状态。")).toBeVisible();
  await expect(page.getByRole("heading", { name: "公开资料完整度", exact: true })).toBeVisible();
  await expect(page.getByText(/已通过 \d+\/\d+ 项分享前检查/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "公开口味摘要素材", exact: true })).toBeVisible();
  await expect(page.getByText("身份标签：", { exact: false })).toBeVisible();
  await expect(page.getByText("身份资料", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Characters / 角色")).toBeVisible();
  await expect(page.getByText("IP / 作品")).toBeVisible();
});

test("settings renders seven categories", async ({ page }) => {
  await page.goto("/settings", gotoOptions);
  await expect(page.getByRole("heading", { name: "设置", exact: true })).toBeVisible();
  await expect(page.getByText("发现来源")).toBeVisible();
  await expect(page.getByText("云存储")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pro 能力边界", exact: true })).toBeVisible();
  await expect(page.getByText("高级同步")).toBeVisible();
  await expect(page.getByText("更多模板")).toBeVisible();
});

test("settings data backup tab deep-link renders backup controls", async ({ page }) => {
  await page.goto("/settings?tab=dataBackup", gotoOptions);
  await expect(page.getByRole("heading", { name: "备份与导入", exact: true })).toBeVisible();
  await expect(page.getByText("浏览器本机", { exact: true })).toBeVisible();
  await expect(page.getByText("后端主记录", { exact: true })).toBeVisible();
  await expect(page.getByText("用户备份", { exact: true })).toBeVisible();
  await expect(page.getByText("离线与恢复边界", { exact: true })).toBeVisible();
  await expect(page.getByText("迁移前检查", { exact: true })).toBeVisible();
  await expect(page.getByText(/已完成 \d+\/\d+ 项迁移准备/)).toBeVisible();
  await expect(page.getByText("恢复演练", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("浏览器本机临时状态", { exact: true })).toBeVisible();
  await expect(page.getByText("离线详情快照", { exact: true })).toBeVisible();
  await expect(page.getByText("当前浏览器还没有保存可展示的临时状态。", { exact: true })).toBeVisible();
  await expect(page.getByText("备份文件只包含记录，不内嵌图片原文件", { exact: false })).toBeVisible();
  await expect(page.getByText(/metadata|storageKey|内容库 JSON|导出的 JSON|JSON 不内嵌图片文件/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "导出备份" })).toBeVisible();
  await expect(page.getByRole("button", { name: "导出内容库" })).toBeVisible();
});

test("settings notifications tab renders report push cadence", async ({ page }) => {
  await page.goto("/settings?tab=notifications", gotoOptions);
  await expect(page.getByRole("heading", { name: "通知", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "报告推送", exact: true })).toBeVisible();
  await expect(page.getByText("月度记录")).toBeVisible();
  await expect(page.getByText("每月 1 日")).toBeVisible();
  await expect(page.getByText("年度记录")).toBeVisible();
  await expect(page.getByText("每年 1 月 1 日")).toBeVisible();
  await expect(page.getByText("不作为首页常驻内容卡展示")).toBeVisible();
});

test("album page renders assets and folder entries", async ({ page }) => {
  await page.goto("/album", gotoOptions);
  await expect(page.getByRole("heading", { name: "相册", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "素材从记录里来", exact: true })).toBeVisible();
  await expect(page.getByLabel("目录名称")).toBeVisible();
  await expect(page.getByRole("button", { name: "创建目录" })).toBeVisible();
  await page.getByRole("button", { name: "操作菜单" }).click();
  await expect(page.getByRole("link", { name: "新建目录" })).toHaveAttribute("href", "/album#album-folder-form");
  await expect(page.getByRole("link", { name: "素材来源" })).toHaveAttribute("href", "/album#album-source-guide");
  await expect(page.locator('a[href*="create-demo-asset"]')).toHaveCount(0);
  await expect(page.locator('a[href*="create-folder-demo"]')).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "置顶相册", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "系统相册", exact: true })).toBeVisible();
});

test("circle page and share landing flow", async ({ page }) => {
  await page.goto("/circle", gotoOptions);
  const emptyState = page.getByText("当前还没有动态哦", { exact: true });
  const postList = page.getByRole("region", { name: "朋友圈动态列表" });
  await expect(emptyState.or(postList)).toBeVisible();

  if (await emptyState.isVisible()) {
    await expect(emptyState).toBeVisible();
    await expect(page.getByRole("button", { name: "打开发布菜单" })).toBeVisible();
    return;
  }
  await expect(postList).toBeVisible();
  await page.getByRole("button", { name: "更多操作" }).first().click();
  await expect(page.getByRole("button", { name: "删除动态" })).toBeVisible();
  await expect(page.getByText("表单删除")).toHaveCount(0);
  await page.getByRole("link", { name: "生成公开分享链接" }).first().click();
  await expect(page).toHaveURL(/\/circle\?action=share-post&id=/);
  await expect(page.getByText(/公开分享链接已生成|操作失败|mock/).first()).toBeVisible();
});

test("circle demo query action is not exposed as a write path", async ({ page }) => {
  await page.goto("/circle?action=create-demo-post", gotoOptions);
  await expect(page.getByTestId("circle-action-feedback")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "打开发布菜单" })).toBeVisible();
});

test("circle delete query action is not exposed as a write path", async ({ page }) => {
  await page.goto("/circle?action=delete-post&id=00000000-0000-4000-8000-000000000000", gotoOptions);
  await expect(page.getByTestId("circle-action-feedback")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "打开发布菜单" })).toBeVisible();
});

test("share page supports card and raw public projections", async ({ page }) => {
  await page.goto("/share/circle/share-11111111-1111-4111-8111-111111111199?reset=1", gotoOptions);
  await expect(page.getByRole("link", { name: "分享卡" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Raw 数据" })).toBeVisible();
  await expect(page.getByRole("button", { name: "系统分享" })).toBeVisible();
  await expect(page.getByRole("button", { name: "复制链接" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "分享有效期", exact: true })).toBeVisible();
  await expect(page.getByText("公开链接到期或撤销后会停止访问")).toBeVisible();
  await expect(page.getByText("有效期至")).toBeVisible();
  await expect(page.getByRole("heading", { name: "分享文案变体", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "复制文案" }).first()).toBeVisible();
  await expect(page.getByText("短句文案")).toBeVisible();
  await expect(page.getByText("长文文案")).toBeVisible();
  await expect(page.getByRole("heading", { name: "跨 App 编辑素材", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "复制素材" }).first()).toBeVisible();
  await expect(page.getByText("微信 / QQ")).toBeVisible();
  await expect(page.getByText("抖音 / 小红书")).toBeVisible();
  await expect(page.getByText("浏览器可复制素材或打开系统分享面板", { exact: false })).toBeVisible();
  await expect(page.getByRole("heading", { name: "分享卡模板预设", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "海报" })).toBeVisible();
  await expect(page.getByRole("link", { name: "纯文" })).toBeVisible();
  await expect(page.getByText("公开白名单：正文、标签、作品标题和公开图片", { exact: true })).toBeVisible();
  await expect(page.getByText("Nizigen Share Card")).toBeVisible();
  await page.getByRole("link", { name: "纯文" }).click();
  await expect(page).toHaveURL(/template=text/);
  await expect(page.getByText("版式：纯文")).toBeVisible();

  await page.getByRole("link", { name: "Raw 数据" }).click();
  await expect(page).toHaveURL(/mode=raw/);
  await expect(page.getByRole("heading", { name: "公开 Raw 数据" })).toBeVisible();
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).toContain("nizigen.publicCircleShare.v1");
  expect(bodyText).toContain("expiresAt");
  expect(bodyText).not.toContain("shareId");
  expect(bodyText).not.toContain("ownerUserId");
  expect(bodyText).not.toContain("postId");
  expect(bodyText).not.toContain("itemId");
});

test("share page handles revoked or missing token", async ({ page }) => {
  await page.goto("/share/circle/not-found-token", gotoOptions);
  await expect(page.getByText("这条分享已经看不到了")).toBeVisible();
});

test("not found page uses simplified IA wording", async ({ page }) => {
  await page.goto("/not-a-real-route", gotoOptions);
  await expect(page.getByRole("heading", { name: "这页可能已经失效，或者还没有对外开放" })).toBeVisible();
  await expect(page.getByText("可以回到首页继续看最近更新，或者去生涯记录重新进入。")).toBeVisible();
  await expect(page.getByText("内容库、发现页")).toHaveCount(0);
});

for (const route of fallbackRoutes) {
  test(`route renders fallback content: ${route}`, async ({ page }) => {
    await page.goto(route, gotoOptions);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByText("这条路径暂时还没开放完整操作")).toBeVisible();
  });
}
