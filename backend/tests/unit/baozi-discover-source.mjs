import test from "node:test";
import assert from "node:assert/strict";
import { VeneraComicSearchAdapter } from "../../dist/modules/discover/adapters/venera-comic-search-adapter.js";

const baoziCards = `
<a href="/comic/silingfashiwojishitianzai-man" class="comics-card__poster" title="死灵法师！我即是天灾">
  <amp-img src="/cover-one.jpg"></amp-img>
</a>
<a href="/comic/silingfashiwojishitianzai-man" class="comics-card__info">
  <h3>死灵法师！我即是天灾</h3>
  <small>热门奇幻漫画</small>
  <span>奇幻</span>
</a>
<a href="/comic/silingfashiwojishitianzai-man" class="comics-card__poster" title="死灵法师！我即是天灾">
  <amp-img src="/cover-one.jpg"></amp-img>
</a>
<a href="/comic/silingfashiwojishitianzai-man" class="comics-card__info">
  <h3>死灵法师！我即是天灾</h3>
  <small>重复推荐块</small>
  <span>奇幻</span>
</a>
<a href="/comic/rementuijian-man" class="comics-card__poster" title="热门推荐">
  <amp-img src="/cover-two.jpg"></amp-img>
</a>
<a href="/comic/rementuijian-man" class="comics-card__info">
  <h3>热门推荐</h3>
  <small>首页推荐</small>
  <span>冒险</span>
</a>`;

const baoziDetailHtml = `
<html>
  <head>
    <meta property="og:novel:book_name" content="武炼巅峰">
    <meta property="og:novel:author" content="噼咔噼">
    <meta property="og:novel:status" content="连载中">
    <meta property="og:novel:category" content="冒险,热血">
    <meta property="og:image" content="https://static-tw.baozimh.com/cover/wuliandianfeng-pikapi.jpg?w=285&amp;h=375&amp;q=100">
    <meta property="og:description" content="《武炼巅峰》3877寻找救援,《武炼巅峰》全集,武之巅峰，是孤独，是寂寞。">
    <meta property="og:novel:latest_chapter_name" content="3877 寻找救援">
    <meta property="og:novel:latest_chapter_url" content="https://www.baozimh.com/comic/chapter/wuliandianfeng-pikapi/0_3873.html">
  </head>
  <body>
    <h1 class="comics-detail__title">武炼巅峰</h1>
    <h2 class="comics-detail__author">噼咔噼</h2>
    <div class="tag-list">
      <span class="tag">连载中</span>
      <span class="tag">国漫</span>
      <span class="tag">冒险</span>
      <span class="tag">热血</span>
    </div>
    <span>最新：<a href="/user/page_direct?comic_id=wuliandianfeng-pikapi_lav8od&section_slot=0&chapter_slot=3873">3877 寻找救援</a><em> (2025年12月22日 更新)</em></span>
    <p class="comics-detail__desc overflow-hidden">武之巅峰，是孤独，是寂寞，是漫漫求索。</p>
    <div id="chapter-items">
      <a href="/user/page_direct?comic_id=wuliandianfeng-pikapi_lav8od&amp;section_slot=0&amp;chapter_slot=1" class="comics-chapters__item"><span>2 初入凌霄阁</span></a>
      <a href="/user/page_direct?comic_id=wuliandianfeng-pikapi_lav8od&amp;section_slot=0&amp;chapter_slot=0" class="comics-chapters__item"><span>1 扫地小厮</span></a>
      <a href="/user/page_direct?comic_id=wuliandianfeng-pikapi_lav8od&amp;section_slot=0&amp;chapter_slot=0" class="comics-chapters__item"><span>1 扫地小厮</span></a>
    </div>
  </body>
</html>`;

function createAdapter() {
  return new VeneraComicSearchAdapter(
    {
      async getComicSourceAccount() {
        return null;
      }
    },
    "baozi"
  );
}

async function withFetchStub(run) {
  const urls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return {
      ok: true,
      status: 200,
      async text() {
        return baoziCards;
      }
    };
  };
  try {
    await run(urls);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

async function withDetailFetchStub(run) {
  const urls = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return {
      ok: true,
      status: 200,
      async text() {
        return baoziDetailHtml;
      }
    };
  };
  try {
    await run(urls);
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test("Baozi discover returns home recommendations without keyword and dedupes cards", async () => {
  await withFetchStub(async (urls) => {
    const result = await createAdapter().search({
      ownerUserId: "user-1",
      module: "comic",
      page: 1,
      pageSize: 24
    });

    assert.equal(result.healthy, true);
    assert.equal(urls[0], "https://cn.baozimh.com/classify?type=all&region=all&state=all&filter=*&page=1");
    assert.equal(result.hits.length, 2);
    assert.equal(result.hits[0].sourceItemId, "baozi-silingfashiwojishitianzai-man");
    assert.equal(result.hits[0].title, "死灵法师！我即是天灾");
  });
});

test("Baozi discover sends real page number to upstream classify listing", async () => {
  await withFetchStub(async (urls) => {
    const result = await createAdapter().search({
      ownerUserId: "user-1",
      module: "comic",
      page: 3,
      pageSize: 24
    });

    assert.equal(result.healthy, true);
    assert.equal(urls[0], "https://cn.baozimh.com/classify?type=all&region=all&state=all&filter=*&page=3");
    assert.equal(result.hits.length, 2);
  });
});

test("Baozi keyword search filters unrelated recommendation cards", async () => {
  await withFetchStub(async (urls) => {
    const result = await createAdapter().search({
      ownerUserId: "user-1",
      module: "comic",
      q: "死灵法师",
      page: 1,
      pageSize: 24
    });

    assert.equal(result.healthy, true);
    assert.ok(urls[0].includes("/search?q=%E6%AD%BB%E7%81%B5%E6%B3%95%E5%B8%88&page=1"));
    assert.deepEqual(result.hits.map((hit) => hit.sourceItemId), ["baozi-silingfashiwojishitianzai-man"]);
  });
});

test("Baozi detail preview maps summary tags and latest chapter metadata", async () => {
  await withDetailFetchStub(async (urls) => {
    const hit = await createAdapter().getBySourceItemId({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "baozi-wuliandianfeng-pikapi_lav8od"
    });

    assert.equal(urls[0], "https://cn.baozimh.com/comic/wuliandianfeng-pikapi_lav8od");
    assert.equal(hit?.title, "武炼巅峰");
    assert.equal(hit?.subtitle, "噼咔噼");
    assert.equal(hit?.summary, "武之巅峰，是孤独，是寂寞，是漫漫求索。");
    assert.deepEqual(hit?.tags, ["国漫", "冒险", "热血"]);
    assert.equal(hit?.releaseDate, "2025-12-22");
    assert.equal(hit?.meta?.status, "连载中");
    assert.equal(hit?.meta?.latestChapterName, "3877 寻找救援");
  });
});

test("Baozi chapter sync parses page_direct chapters and dedupes slots", async () => {
  await withDetailFetchStub(async () => {
    const chapters = await createAdapter().listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "baozi-wuliandianfeng-pikapi_lav8od"
    });

    assert.equal(chapters.length, 2);
    assert.deepEqual(chapters.map((chapter) => chapter.title), ["1 扫地小厮", "2 初入凌霄阁"]);
    assert.deepEqual(chapters.map((chapter) => chapter.number), ["1", "2"]);
    assert.ok(chapters[0].externalUrl?.includes("chapter_slot=0"));
  });
});

test("Baozi chapter sync supports 500-sized pages", async () => {
  await withDetailFetchStub(async () => {
    const chapters = await createAdapter().listChapters({
      ownerUserId: "user-1",
      module: "comic",
      sourceItemId: "baozi-wuliandianfeng-pikapi_lav8od",
      page: 2,
      pageSize: 1
    });

    assert.equal(chapters.length, 1);
    assert.equal(chapters[0].title, "2 初入凌霄阁");
  });
});
