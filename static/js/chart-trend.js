const COLORS = {
  cee: "#2563eb",
  china: "#f97316",
  share: "#16a34a",
  period1: "#2563eb",
  period2: "#f97316",
  highlight: "#16a34a",
  muted: "#cbd5e1",
  grid: "#e5e7eb",
  text: "#0f172a",
  subtext: "#64748b",
  bg: "#f8fafc"
};

const COUNTRY_TYPE_COLORS = {
  "核心合作国": "#2563eb",
  "增长追赶国": "#16a34a",
  "稳定增长国": "#f97316",
  "长尾国家": "#cbd5e1"
};

const CEE_COUNTRIES = new Set([
  "ALBANIA",
  "BOSNIA & HERZEGOVINA",
  "MACEDONIA",
  "LATVIA",
  "ESTONIA",
  "BULGARIA",
  "SLOVAKIA",
  "CROATIA",
  "SLOVENIA",
  "SERBIA",
  "ROMANIA",
  "GREECE",
  "CZECH REPUBLIC",
  "POLAND",
  "MONTENEGRO",
  "HUNGARY"
]);

let trendData = [];
let countryData = [];
let topNPeriod1 = [];
let topNPeriod2 = [];
let playTimer = null;

const state = {
  scene: "trend",

  trendStartYear: 2011,
  trendEndYear: 2020,
  selectedYear: null,
  showCee: true,
  showChina: true,
  showShare: true,

  countrySort: "period2",
  countryFilter: "all",
  selectedCountry: null,
  searchText: "",

  concentrationMode: "both",
  focusMode: "main",
  focusRank: 5,
  selectedRank: null
};

document.addEventListener("DOMContentLoaded", async function () {
  const root = d3.select("#trend-chart");

  root.html(renderStoryShell());

  try {
    const [areaRaw, countryRaw] = await Promise.all([
      loadCsvWithEncoding("static/data/area.csv"),
      loadCsvWithEncoding("static/data/country.csv")
    ]);

    trendData = prepareTrendData(areaRaw);
    countryData = prepareCountryData(countryRaw);
    topNPeriod1 = prepareTopNData("period1");
    topNPeriod2 = prepareTopNData("period2");

    if (!trendData.length) {
      throw new Error("area.csv 没有读取到有效数据");
    }

    if (!countryData.length) {
      throw new Error("country.csv 没有读取到有效数据");
    }

    initStoryInteractions();
    initTrendControls();
    initCountryControls();
    initConcentrationControls();

    updateAllViews();

    window.addEventListener("resize", function () {
      updateAllViews();
    });
  } catch (error) {
    console.error(error);
    d3.select("#story-error").html(`
      <p style="color:#dc2626;margin:16px 0;">
        数据读取或绘图失败，请打开 Console 查看具体报错。
      </p>
    `);
  }
});

async function loadCsvWithEncoding(path) {
  const response = await fetch(path);

  if (!response.ok) {
    throw new Error(`无法读取文件：${path}`);
  }

  const buffer = await response.arrayBuffer();
  let text = new TextDecoder("utf-8").decode(buffer);

  if (text.includes("�")) {
    text = new TextDecoder("gbk").decode(buffer);
  }

  return d3.csvParse(text);
}

function cleanNumber(value) {
  return Number(String(value).replace(/,/g, "").trim());
}

function renderStoryShell() {
  return `
    <style>
      .story-dashboard {
        max-width: 1440px;
        margin: 0 auto;
        padding: 20px 24px 48px 24px;
      }

      .story-layout {
        display: grid;
        grid-template-columns: 330px minmax(0, 1fr);
        gap: 24px;
        align-items: start;
      }

      .story-sidebar {
        position: sticky;
        top: 18px;
        border: 1px solid #e5e7eb;
        border-radius: 20px;
        background: #ffffff;
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
        overflow: hidden;
      }

      .story-sidebar-header {
        padding: 20px 20px 14px 20px;
        border-bottom: 1px solid #e5e7eb;
        background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%);
      }

      .story-sidebar-title {
        margin: 0 0 8px 0;
        font-size: 22px;
        line-height: 1.35;
        font-weight: 800;
        color: #0f172a;
      }

      .story-sidebar-subtitle {
        margin: 0;
        font-size: 13px;
        color: #64748b;
        line-height: 1.7;
      }

      .story-step-list {
        padding: 12px;
      }

      .story-step {
        display: grid;
        grid-template-columns: 28px 1fr;
        gap: 10px;
        padding: 14px 12px;
        border: 1px solid transparent;
        border-radius: 14px;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .story-step:hover {
        background: #f8fafc;
        border-color: #e5e7eb;
      }

      .story-step.active {
        background: #eff6ff;
        border-color: #93c5fd;
      }

      .story-step-number {
        width: 26px;
        height: 26px;
        border-radius: 999px;
        background: #e5e7eb;
        color: #475569;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        font-weight: 750;
      }

      .story-step.active .story-step-number {
        background: #2563eb;
        color: #ffffff;
      }

      .story-step-title {
        font-size: 15px;
        font-weight: 750;
        color: #0f172a;
        margin-bottom: 5px;
      }

      .story-step-text {
        font-size: 13px;
        color: #64748b;
        line-height: 1.55;
      }

      .story-mini-note {
        padding: 14px 18px 18px 18px;
        border-top: 1px solid #e5e7eb;
        font-size: 12px;
        line-height: 1.7;
        color: #64748b;
        background: #f8fafc;
      }

      .story-main {
        min-width: 0;
      }

      .story-hero {
        padding: 24px 26px;
        border: 1px solid #e5e7eb;
        border-radius: 20px;
        background: #ffffff;
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
        margin-bottom: 20px;
      }

      .story-hero-title {
        margin: 0 0 8px 0;
        font-size: 28px;
        font-weight: 850;
        color: #0f172a;
        letter-spacing: -0.03em;
      }

      .story-hero-subtitle {
        margin: 0;
        max-width: 950px;
        font-size: 14px;
        color: #64748b;
        line-height: 1.8;
      }

      .story-hud {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(165px, 1fr));
        gap: 12px;
        margin-top: 20px;
      }

      .story-hud-card {
        padding: 14px 16px;
        border: 1px solid #e5e7eb;
        border-radius: 14px;
        background: linear-gradient(180deg, #f8fafc 0%, #ffffff 100%);
      }

      .story-hud-label {
        font-size: 12px;
        color: #64748b;
        margin-bottom: 6px;
      }

      .story-hud-value {
        font-size: 22px;
        font-weight: 820;
        color: #0f172a;
      }

      .story-hud-note {
        margin-top: 4px;
        font-size: 12px;
        color: #94a3b8;
      }

      .story-insight {
        margin-top: 16px;
        padding: 13px 15px;
        border-left: 4px solid #2563eb;
        border-radius: 12px;
        background: #f8fafc;
        color: #475569;
        font-size: 14px;
        line-height: 1.8;
      }

      .chart-panel {
        padding: 24px 26px;
        border: 1px solid #e5e7eb;
        border-radius: 20px;
        background: #ffffff;
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06);
        margin-bottom: 22px;
        transition: all 0.25s ease;
      }

      .chart-panel.dimmed {
        opacity: 0.42;
      }

      .chart-panel.focused {
        border-color: #93c5fd;
        box-shadow: 0 14px 35px rgba(37, 99, 235, 0.13);
      }

      .panel-title-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 20px;
        margin-bottom: 16px;
      }

      .panel-title {
        margin: 0 0 8px 0;
        font-size: 22px;
        font-weight: 800;
        color: #0f172a;
      }

      .panel-subtitle {
        margin: 0;
        font-size: 13px;
        color: #64748b;
        line-height: 1.75;
        max-width: 820px;
      }

      .control-block {
        display: flex;
        flex-direction: column;
        gap: 8px;
        align-items: flex-end;
        min-width: 280px;
      }

      .control-row {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        justify-content: flex-end;
        align-items: center;
      }

      .control-row span {
        font-size: 12px;
        color: #64748b;
      }

      .control-row button,
      .control-row select {
        height: 33px;
        padding: 0 11px;
        border: 1px solid #dbe3ef;
        border-radius: 999px;
        background: #ffffff;
        color: #334155;
        font-size: 12px;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .control-row button:hover,
      .control-row select:hover {
        background: #f8fafc;
      }

      .control-row button.active {
        background: #2563eb;
        border-color: #2563eb;
        color: #ffffff;
        font-weight: 700;
      }

      .control-row input[type="text"] {
        height: 33px;
        width: 180px;
        padding: 0 12px;
        border: 1px solid #dbe3ef;
        border-radius: 999px;
        color: #334155;
        font-size: 12px;
        outline: none;
      }

      .control-row input[type="text"]:focus {
        border-color: #2563eb;
        box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
      }

      .slider-row {
        display: grid;
        grid-template-columns: 44px minmax(120px, 220px) 54px;
        gap: 8px;
        align-items: center;
      }

      .slider-row span {
        font-size: 12px;
        color: #64748b;
      }

      .slider-row strong {
        font-size: 12px;
        color: #0f172a;
        text-align: right;
      }

      #topn-slider {
        width: 100%;
        accent-color: #2563eb;
      }

      .inline-legend {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        align-items: center;
        margin: 8px 0 14px 0;
      }

      .legend-item {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 6px 10px;
        border: 1px solid #e5e7eb;
        border-radius: 999px;
        background: #f8fafc;
        font-size: 12px;
        color: #475569;
        cursor: pointer;
        user-select: none;
      }

      .legend-line {
        width: 22px;
        height: 3px;
        border-radius: 999px;
      }

      .story-tooltip {
        position: absolute;
        padding: 12px 14px;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.97);
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.15);
        font-size: 13px;
        line-height: 1.7;
        color: #0f172a;
        pointer-events: none;
        opacity: 0;
        z-index: 9999;
      }

      .linked-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 9px;
        border-radius: 999px;
        background: #ecfdf5;
        color: #166534;
        font-size: 12px;
        font-weight: 700;
      }

      .small-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12px;
        color: #475569;
      }

      .small-table th,
      .small-table td {
        padding: 8px 6px;
        border-bottom: 1px solid #e5e7eb;
        text-align: left;
      }

      .small-table th {
        color: #64748b;
        font-weight: 700;
      }

      .small-table tr {
        cursor: pointer;
      }

      .small-table tr:hover {
        background: #f8fafc;
      }

      .small-table tr.active {
        background: #eff6ff;
      }

      #story-error {
        margin-top: 12px;
      }

      @media (max-width: 980px) {
        .story-layout {
          grid-template-columns: 1fr;
        }

        .story-sidebar {
          position: static;
        }

        .panel-title-row {
          flex-direction: column;
        }

        .control-block {
          align-items: flex-start;
          min-width: 0;
        }

        .control-row {
          justify-content: flex-start;
        }
      }
    </style>

    <div class="story-dashboard">
      <div class="story-layout">
        <aside class="story-sidebar">
          <div class="story-sidebar-header">
            <h2 class="story-sidebar-title">中国-中东欧合作的三步解释</h2>
            <p class="story-sidebar-subtitle">
              
            </p>
          </div>

          <div class="story-step-list">
            <div class="story-step active" data-scene="trend">
              <div class="story-step-number">1</div>
              <div>
                <div class="story-step-title">合作有没有增长？</div>
                <div class="story-step-text">
                  看总量趋势和占中国国际合作的比例变化。
                </div>
              </div>
            </div>

            <div class="story-step" data-scene="country">
              <div class="story-step-number">2</div>
              <div>
                <div class="story-step-title">增长集中在哪些国家？</div>
                <div class="story-step-text">
                  看各国两个阶段的变化、类型和增长贡献。
                </div>
              </div>
            </div>

            <div class="story-step" data-scene="concentration">
              <div class="story-step-number">3</div>
              <div>
                <div class="story-step-title">结构是否更均衡？</div>
                <div class="story-step-text">
                  看TopN累计贡献和长尾国家占比变化。
                </div>
              </div>
            </div>
          </div>

          <div class="story-mini-note">
           
          </div>
        </aside>

        <main class="story-main">
          <section class="story-hero">
            <h2 class="story-hero-title" id="story-title">合作有没有增长？</h2>
            <p class="story-hero-subtitle" id="story-subtitle">
              第一张图用于判断中国-中东欧合作论文量是否增长，以及其在中国国际合作中的占比是否上升。
            </p>

            <div id="story-hud" class="story-hud"></div>
            <div id="story-insight" class="story-insight"></div>
            <div id="story-error"></div>
          </section>

          <section id="trend-panel" class="chart-panel focused">
            <div class="panel-title-row">
              <div>
                <h3 class="panel-title">1. 中国-中东欧合作总量趋势</h3>
                <p class="panel-subtitle">
                  上图展示合作论文量与中国国际合作总量，下图展示中东欧合作占比。
                  hover 某一年时，两张图同步高亮；click 可以锁定年份说明。
                </p>
              </div>

              <div class="control-block">
                <div class="control-row">
                  <span>年份范围</span>
                  <select id="trend-start-year"></select>
                  <span>—</span>
                  <select id="trend-end-year"></select>
                  <button id="trend-reset">重置</button>
                </div>

                <div class="control-row">
                  <button data-range="all" class="trend-range-btn active">全部</button>
                  <button data-range="early" class="trend-range-btn">2011–2015</button>
                  <button data-range="late" class="trend-range-btn">2016–2020</button>
                </div>
              </div>
            </div>

            <div id="trend-legend" class="inline-legend"></div>
            <div id="trend-chart-main"></div>
          </section>

          <section id="country-panel" class="chart-panel">
            <div class="panel-title-row">
              <div>
                <h3 class="panel-title">2. 中东欧16国阶段对比</h3>
                <p class="panel-subtitle">
                  每个国家一行，左点是2011–2015，右点是2016–2020。线越粗表示增长量越大。
                  hover 国家会更新上方 HUD；click 可以锁定国家解释。
                </p>
              </div>

              <div class="control-block">
                <div class="control-row">
                  <button data-sort="period2" class="country-sort-btn active">后期发文量</button>
                  <button data-sort="growth" class="country-sort-btn">增长率</button>
                  <button data-sort="change" class="country-sort-btn">增长量</button>
                  <button data-sort="share" class="country-sort-btn">后期占比</button>
                </div>

                <div class="control-row">
                  <button data-filter="all" class="country-filter-btn active">全部</button>
                  <button data-filter="top5" class="country-filter-btn">Top5</button>
                  <button data-filter="核心合作国" class="country-filter-btn">核心合作国</button>
                  <button data-filter="增长追赶国" class="country-filter-btn">增长追赶国</button>
                  <button data-filter="长尾国家" class="country-filter-btn">长尾国家</button>
                </div>

                <div class="control-row">
                  <input id="country-search" type="text" placeholder="搜索国家">
                  <button id="country-clear">清除</button>
                </div>
              </div>
            </div>

            <div class="inline-legend">
              <div class="legend-item"><span class="legend-line" style="background:#2563eb;"></span>核心合作国</div>
              <div class="legend-item"><span class="legend-line" style="background:#16a34a;"></span>增长追赶国</div>
              <div class="legend-item"><span class="legend-line" style="background:#f97316;"></span>稳定增长国</div>
              <div class="legend-item"><span class="legend-line" style="background:#cbd5e1;"></span>长尾国家</div>
            </div>

            <div id="country-dumbbell-chart"></div>
          </section>

          <section id="concentration-panel" class="chart-panel">
            <div class="panel-title-row">
              <div>
                <h3 class="panel-title">3. 国家集中度：TopN累计贡献</h3>
                <p class="panel-subtitle">
                  这张图不是看单个国家，而是看“排名前N个国家合计占多少”。
                  曲线前段越陡，说明越集中；长尾区域贡献越高，说明结构越均衡。
                </p>
              </div>

              <div class="control-block">
                <div class="control-row">
                  <button data-mode="both" class="concentration-mode-btn active">两阶段对比</button>
                  <button data-mode="period1" class="concentration-mode-btn">2011–2015</button>
                  <button data-mode="period2" class="concentration-mode-btn">2016–2020</button>
                </div>

                <div class="control-row">
                  <button data-focus="core" class="concentration-focus-btn">核心国家 Top3</button>
                  <button data-focus="main" class="concentration-focus-btn active">主要合作圈 Top5</button>
                  <button data-focus="tail" class="concentration-focus-btn">长尾扩散</button>
                </div>

                <div class="slider-row">
                  <span>Top1</span>
                  <input id="topn-slider" type="range" min="1" max="16" value="5" step="1">
                  <strong id="topn-value">Top5</strong>
                </div>

                <div class="control-row">
                  <button id="topn-play">播放累计过程</button>
                  <button id="topn-clear">清除锁定</button>
                </div>
              </div>
            </div>

            <div class="inline-legend">
              <div class="legend-item"><span class="legend-line" style="background:#cbd5e1;"></span>均衡参考线</div>
              <div class="legend-item"><span class="legend-line" style="background:#2563eb;"></span>2011–2015</div>
              <div class="legend-item"><span class="legend-line" style="background:#f97316;"></span>2016–2020</div>
              <div class="legend-item"><span class="legend-line" style="background:#16a34a;"></span>当前高亮 / 锁定</div>
            </div>

            <div id="country-concentration-chart"></div>
            <div id="topn-country-list"></div>
          </section>
        </main>
      </div>
    </div>
  `;
}

function prepareTrendData(rawData) {
  return rawData
    .map(d => ({
      year: cleanNumber(d.year),
      cee: cleanNumber(d.cee_china_cooperation),
      china: cleanNumber(d.china_cooperation),
      share: cleanNumber(d.proportion)
    }))
    .filter(d =>
      d.year >= 2011 &&
      d.year <= 2020 &&
      Number.isFinite(d.year) &&
      Number.isFinite(d.cee) &&
      Number.isFinite(d.china) &&
      Number.isFinite(d.share)
    )
    .sort((a, b) => d3.ascending(a.year, b.year));
}

function prepareCountryData(rawData) {
  const allCountries = rawData
    .map(d => ({
      country: String(d.country || "").trim(),
      countryCn: String(d.country_cn || "").trim(),
      period1: cleanNumber(d["2011_2015_papers"]),
      period2: cleanNumber(d["2016_2020_papers"]),
      rank2: cleanNumber(d["2016_2020_rank"])
    }))
    .filter(d =>
      d.country &&
      Number.isFinite(d.period1) &&
      Number.isFinite(d.period2)
    );

  const rank1Map = new Map(
    [...allCountries]
      .sort((a, b) => d3.descending(a.period1, b.period1))
      .map((d, i) => [d.country, i + 1])
  );

  const ceeData = allCountries
    .filter(d => CEE_COUNTRIES.has(d.country))
    .map(d => ({
      ...d,
      displayName: d.countryCn || d.country,
      rank1: rank1Map.get(d.country),
      change: d.period2 - d.period1,
      growthRate: d.period1 === 0 ? 0 : (d.period2 - d.period1) / d.period1 * 100
    }));

  const totalPeriod2 = d3.sum(ceeData, d => d.period2);
  const totalChange = d3.sum(ceeData, d => Math.max(d.change, 0));

  const ceeRankMap = new Map(
    [...ceeData]
      .sort((a, b) => d3.descending(a.period2, b.period2))
      .map((d, i) => [d.country, i + 1])
  );

  return ceeData
    .map(d => ({
      ...d,
      ceeRank2: ceeRankMap.get(d.country),
      share: totalPeriod2 === 0 ? 0 : d.period2 / totalPeriod2 * 100,
      growthContribution: totalChange === 0 ? 0 : Math.max(d.change, 0) / totalChange * 100
    }))
    .map(d => ({
      ...d,
      type: getCountryType(d)
    }));
}

function getCountryType(d) {
  if (d.ceeRank2 <= 5 || d.period2 >= 3000) {
    return "核心合作国";
  }

  if (d.growthRate >= 300) {
    return "增长追赶国";
  }

  if (d.period2 < 300) {
    return "长尾国家";
  }

  return "稳定增长国";
}

function prepareTopNData(stage) {
  const total = d3.sum(countryData, d => d[stage]);
  const stageText = stage === "period1" ? "2011–2015" : "2016–2020";

  let cumulative = 0;

  const sorted = [...countryData]
    .sort((a, b) => d3.descending(a[stage], b[stage]));

  const points = [
    {
      stage,
      stageText,
      rank: 0,
      label: "起点",
      value: 0,
      share: 0,
      cumulativeShare: 0,
      countryNames: [],
      currentCountry: ""
    }
  ];

  sorted.forEach((d, i) => {
    const value = d[stage];
    const share = total === 0 ? 0 : value / total * 100;
    cumulative += share;

    points.push({
      ...d,
      stage,
      stageText,
      rank: i + 1,
      label: `Top${i + 1}`,
      value,
      share,
      cumulativeShare: cumulative,
      countryNames: sorted.slice(0, i + 1).map(item => item.displayName),
      currentCountry: d.displayName
    });
  });

  return points;
}

function initStoryInteractions() {
  d3.selectAll(".story-step").on("click", function () {
    const scene = d3.select(this).attr("data-scene");
    setScene(scene, true);
  });
}

function initTrendControls() {
  const years = trendData.map(d => d.year);

  d3.select("#trend-start-year")
    .selectAll("option")
    .data(years)
    .join("option")
    .attr("value", d => d)
    .text(d => d);

  d3.select("#trend-end-year")
    .selectAll("option")
    .data(years)
    .join("option")
    .attr("value", d => d)
    .text(d => d);

  d3.select("#trend-start-year").property("value", state.trendStartYear);
  d3.select("#trend-end-year").property("value", state.trendEndYear);

  d3.select("#trend-start-year").on("change", function () {
    state.trendStartYear = cleanNumber(this.value);
    state.selectedYear = null;
    setScene("trend", false);
    updateAllViews();
  });

  d3.select("#trend-end-year").on("change", function () {
    state.trendEndYear = cleanNumber(this.value);
    state.selectedYear = null;
    setScene("trend", false);
    updateAllViews();
  });

  d3.select("#trend-reset").on("click", function () {
    state.trendStartYear = 2011;
    state.trendEndYear = 2020;
    state.selectedYear = null;
    state.showCee = true;
    state.showChina = true;
    state.showShare = true;

    d3.select("#trend-start-year").property("value", 2011);
    d3.select("#trend-end-year").property("value", 2020);

    d3.selectAll(".trend-range-btn").classed("active", false);
    d3.select('.trend-range-btn[data-range="all"]').classed("active", true);

    setScene("trend", false);
    updateAllViews();
  });

  d3.selectAll(".trend-range-btn").on("click", function () {
    const range = d3.select(this).attr("data-range");

    if (range === "all") {
      state.trendStartYear = 2011;
      state.trendEndYear = 2020;
    }

    if (range === "early") {
      state.trendStartYear = 2011;
      state.trendEndYear = 2015;
    }

    if (range === "late") {
      state.trendStartYear = 2016;
      state.trendEndYear = 2020;
    }

    state.selectedYear = null;

    d3.select("#trend-start-year").property("value", state.trendStartYear);
    d3.select("#trend-end-year").property("value", state.trendEndYear);

    d3.selectAll(".trend-range-btn").classed("active", false);
    d3.select(this).classed("active", true);

    setScene("trend", false);
    updateAllViews();
  });
}

function initCountryControls() {
  d3.selectAll(".country-sort-btn").on("click", function () {
    state.countrySort = d3.select(this).attr("data-sort");

    d3.selectAll(".country-sort-btn").classed("active", false);
    d3.select(this).classed("active", true);

    setScene("country", false);
    updateAllViews();
  });

  d3.selectAll(".country-filter-btn").on("click", function () {
    state.countryFilter = d3.select(this).attr("data-filter");
    state.selectedCountry = null;
    state.searchText = "";

    d3.select("#country-search").property("value", "");
    d3.selectAll(".country-filter-btn").classed("active", false);
    d3.select(this).classed("active", true);

    setScene("country", false);
    updateAllViews();
  });

  d3.select("#country-search").on("input", function () {
    state.searchText = String(this.value || "").trim().toLowerCase();
    state.selectedCountry = null;

    setScene("country", false);
    updateAllViews();
  });

  d3.select("#country-clear").on("click", function () {
    state.countryFilter = "all";
    state.searchText = "";
    state.selectedCountry = null;

    d3.select("#country-search").property("value", "");
    d3.selectAll(".country-filter-btn").classed("active", false);
    d3.select('.country-filter-btn[data-filter="all"]').classed("active", true);

    setScene("country", false);
    updateAllViews();
  });
}

function initConcentrationControls() {
  d3.select("#topn-slider")
    .attr("max", countryData.length)
    .property("value", state.focusRank);

  d3.select("#topn-value").text(`Top${state.focusRank}`);

  d3.selectAll(".concentration-mode-btn").on("click", function () {
    state.concentrationMode = d3.select(this).attr("data-mode");
    state.selectedRank = null;

    d3.selectAll(".concentration-mode-btn").classed("active", false);
    d3.select(this).classed("active", true);

    stopTopNAnimation();
    setScene("concentration", false);
    updateAllViews();
  });

  d3.selectAll(".concentration-focus-btn").on("click", function () {
    state.focusMode = d3.select(this).attr("data-focus");
    state.selectedRank = null;

    if (state.focusMode === "core") {
      state.focusRank = 3;
    }

    if (state.focusMode === "main" || state.focusMode === "tail") {
      state.focusRank = 5;
    }

    d3.select("#topn-slider").property("value", state.focusRank);
    d3.select("#topn-value").text(`Top${state.focusRank}`);

    d3.selectAll(".concentration-focus-btn").classed("active", false);
    d3.select(this).classed("active", true);

    stopTopNAnimation();
    setScene("concentration", false);
    updateAllViews();
  });

  d3.select("#topn-slider").on("input", function () {
    state.focusMode = "custom";
    state.focusRank = Number(this.value);
    state.selectedRank = null;

    d3.select("#topn-value").text(`Top${state.focusRank}`);
    d3.selectAll(".concentration-focus-btn").classed("active", false);

    stopTopNAnimation();
    setScene("concentration", false);
    updateAllViews();
  });

  d3.select("#topn-play").on("click", function () {
    playTopNAnimation();
  });

  d3.select("#topn-clear").on("click", function () {
    state.selectedRank = null;
    stopTopNAnimation();
    setScene("concentration", false);
    updateAllViews();
  });
}

function setScene(scene, shouldScroll) {
  state.scene = scene;

  d3.selectAll(".story-step")
    .classed("active", function () {
      return d3.select(this).attr("data-scene") === scene;
    });

  d3.selectAll(".chart-panel")
    .classed("focused", false)
    .classed("dimmed", true);

  d3.select(`#${scene}-panel`)
    .classed("focused", true)
    .classed("dimmed", false);

  updateStoryHeader();
  updateStoryDefault();

  if (shouldScroll) {
    const target = document.getElementById(`${scene}-panel`);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
}

function updateStoryHeader() {
  const copy = {
    trend: {
      title: "合作有没有增长？",
      subtitle: "第一步关注整体趋势：合作论文量是否增长，中东欧合作在中国国际合作中的占比是否上升。"
    },
    country: {
      title: "增长集中在哪些国家？",
      subtitle: "第二步关注国家结构：哪些国家是核心合作国，哪些国家增长明显，哪些国家仍处在长尾位置。"
    },
    concentration: {
      title: "合作结构是否更均衡？",
      subtitle: "第三步关注集中度：Top3、Top5和长尾国家分别贡献了多少，后期是否比前期更均衡。"
    }
  };

  d3.select("#story-title").text(copy[state.scene].title);
  d3.select("#story-subtitle").text(copy[state.scene].subtitle);
}

function updateAllViews() {
  updateSceneVisualState();
  drawTrendLegend();
  drawTrendChart(getTrendFilteredData());
  drawCountryDumbbell(getSortedCountryData());
  drawTopNConcentrationChart();
  updateStoryDefault();
}

function updateSceneVisualState() {
  d3.selectAll(".story-step")
    .classed("active", function () {
      return d3.select(this).attr("data-scene") === state.scene;
    });

  d3.selectAll(".chart-panel")
    .classed("focused", false)
    .classed("dimmed", true);

  d3.select(`#${state.scene}-panel`)
    .classed("focused", true)
    .classed("dimmed", false);

  updateStoryHeader();
}

function updateStoryDefault() {
  if (state.scene === "trend") {
    const data = getTrendFilteredData();
    const current = state.selectedYear
      ? data.find(d => d.year === state.selectedYear)
      : data[data.length - 1];

    updateStoryForTrend(current, state.selectedYear !== null);
  }

  if (state.scene === "country") {
    const data = getSortedCountryData();
    const current = state.selectedCountry
      ? data.find(d => d.country === state.selectedCountry)
      : data.find(d => shouldShowCountry(d)) || data[0];

    updateStoryForCountry(current, state.selectedCountry !== null);
  }

  if (state.scene === "concentration") {
    const rank = state.selectedRank || state.focusRank;
    updateStoryForTopN(rank, state.selectedRank !== null);
  }
}

function renderHudCards(cards) {
  d3.select("#story-hud")
    .selectAll(".story-hud-card")
    .data(cards)
    .join("div")
    .attr("class", "story-hud-card")
    .html(d => `
      <div class="story-hud-label">${d.label}</div>
      <div class="story-hud-value">${d.value}</div>
      <div class="story-hud-note">${d.note}</div>
    `);
}

function updateInsight(html) {
  d3.select("#story-insight").html(html);
}

function formatChange(value) {
  return `${value >= 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function getTrendFilteredData() {
  if (state.trendStartYear > state.trendEndYear) {
    const temp = state.trendStartYear;
    state.trendStartYear = state.trendEndYear;
    state.trendEndYear = temp;

    d3.select("#trend-start-year").property("value", state.trendStartYear);
    d3.select("#trend-end-year").property("value", state.trendEndYear);
  }

  return trendData.filter(d =>
    d.year >= state.trendStartYear &&
    d.year <= state.trendEndYear
  );
}

function getTrendRangeSummary(data) {
  const first = data[0];
  const last = data[data.length - 1];

  const ceeGrowth = (last.cee - first.cee) / first.cee * 100;
  const chinaGrowth = (last.china - first.china) / first.china * 100;
  const shareChange = last.share - first.share;
  const maxShare = data.reduce((a, b) => a.share > b.share ? a : b);

  return {
    first,
    last,
    ceeGrowth,
    chinaGrowth,
    shareChange,
    maxShare
  };
}

function updateStoryForTrend(d, selected) {
  const data = getTrendFilteredData();
  const summary = getTrendRangeSummary(data);

  renderHudCards([
    {
      label: selected ? "锁定年份" : "当前年份",
      value: `${d.year} 年`,
      note: selected ? "点击图中同一年可取消锁定" : "默认显示所选范围末年"
    },
    {
      label: "中东欧合作论文量",
      value: `${d.cee.toLocaleString()} 篇`,
      note: "当年合作规模"
    },
    {
      label: "中国国际合作总量",
      value: `${d.china.toLocaleString()} 篇`,
      note: "右轴指标"
    },
    {
      label: "中东欧合作占比",
      value: `${d.share.toFixed(2)}%`,
      note: "占中国国际合作比例"
    },
    {
      label: "所选范围增长",
      value: `${summary.ceeGrowth.toFixed(1)}%`,
      note: `${summary.first.year}–${summary.last.year}`
    }
  ]);

  let yearSentence = "";

  const index = data.findIndex(item => item.year === d.year);
  if (index > 0) {
    const prev = data[index - 1];
    const ceeChange = d.cee - prev.cee;
    const shareChange = d.share - prev.share;
    yearSentence = `
      ${d.year} 年相比上一年，中东欧合作论文量增加
      <strong>${ceeChange.toLocaleString()}</strong> 篇，占比变化为
      <strong>${shareChange >= 0 ? "上升" : "下降"} ${Math.abs(shareChange).toFixed(2)}%</strong>。
    `;
  } else {
    yearSentence = `${d.year} 年是当前选择范围的起点年份，用作后续趋势比较的基准。`;
  }

  updateInsight(`
    <strong>${selected ? "锁定年份说明：" : "当前解释："}</strong>
    从 ${summary.first.year} 到 ${summary.last.year}，中国-中东欧合作论文量增长
    <strong>${summary.ceeGrowth.toFixed(1)}%</strong>，同期中国国际合作总量增长
    <strong>${summary.chinaGrowth.toFixed(1)}%</strong>。
    中东欧合作占比变化为 <strong>${summary.shareChange.toFixed(2)}%</strong>。
    ${yearSentence}
  `);
}

function drawTrendLegend() {
  const legendData = [
    { key: "showCee", name: "中东欧合作论文量", color: COLORS.cee },
    { key: "showChina", name: "中国国际合作总量", color: COLORS.china },
    { key: "showShare", name: "中东欧合作占比", color: COLORS.share }
  ];

  d3.select("#trend-legend")
    .selectAll(".legend-item")
    .data(legendData)
    .join("div")
    .attr("class", "legend-item")
    .style("opacity", d => state[d.key] ? 1 : 0.35)
    .on("click", function (event, d) {
      state[d.key] = !state[d.key];
      state.scene = "trend";
      updateAllViews();
    })
    .html(d => `
      <span class="legend-line" style="background:${d.color};"></span>
      ${d.name}
    `);
}

function drawTrendChart(data) {
  const container = d3.select("#trend-chart-main");
  container.selectAll("*").remove();

  if (!data.length) return;

  const width = container.node().clientWidth || 1000;

  const margin = {
    top: 44,
    right: 98,
    bottom: 52,
    left: 78
  };

  const topHeight = 300;
  const bottomHeight = 175;
  const gap = 78;

  const height = margin.top + topHeight + gap + bottomHeight + margin.bottom;
  const innerWidth = width - margin.left - margin.right;
  const bottomY = topHeight + gap;

  const svg = container
    .append("svg")
    .attr("width", width)
    .attr("height", height)
    .style("max-width", "100%")
    .style("font-family", "Inter, Arial, sans-serif");

  const g = svg
    .append("g")
    .attr("transform", `translate(${margin.left}, ${margin.top})`);

  const yearKeys = data.map(d => String(d.year));

  const x = d3.scalePoint()
    .domain(yearKeys)
    .range([0, innerWidth])
    .padding(data.length === 1 ? 0.5 : 0.04);

  const yCee = d3.scaleLinear()
    .domain([0, d3.max(data, d => d.cee) * 1.15])
    .nice()
    .range([topHeight, 0]);

  const yChina = d3.scaleLinear()
    .domain([0, d3.max(data, d => d.china) * 1.15])
    .nice()
    .range([topHeight, 0]);

  const minShare = d3.min(data, d => d.share);
  const maxShare = d3.max(data, d => d.share);
  const sharePadding = Math.max((maxShare - minShare) * 0.3, 0.15);

  const yShare = d3.scaleLinear()
    .domain([minShare - sharePadding, maxShare + sharePadding])
    .nice()
    .range([bottomHeight, 0]);

  g.append("g")
    .call(d3.axisLeft(yCee).ticks(5).tickSize(-innerWidth).tickFormat(""))
    .selectAll("line")
    .attr("stroke", COLORS.grid)
    .attr("stroke-dasharray", "3 3");

  g.append("g")
    .attr("transform", `translate(0, ${bottomY})`)
    .call(d3.axisLeft(yShare).ticks(4).tickSize(-innerWidth).tickFormat(""))
    .selectAll("line")
    .attr("stroke", COLORS.grid)
    .attr("stroke-dasharray", "3 3");

  g.append("g")
    .attr("transform", `translate(0, ${topHeight})`)
    .call(d3.axisBottom(x))
    .call(g => g.select(".domain").attr("stroke", "#cbd5e1"))
    .call(g => g.selectAll("text").attr("fill", COLORS.subtext).attr("font-size", 11));

  g.append("g")
    .call(d3.axisLeft(yCee).ticks(5).tickFormat(d3.format(",")))
    .call(g => g.select(".domain").attr("stroke", "#cbd5e1"))
    .call(g => g.selectAll("text").attr("fill", COLORS.subtext).attr("font-size", 11));

  g.append("g")
    .attr("transform", `translate(${innerWidth}, 0)`)
    .call(d3.axisRight(yChina).ticks(5).tickFormat(d3.format(",")))
    .call(g => g.select(".domain").attr("stroke", "#cbd5e1"))
    .call(g => g.selectAll("text").attr("fill", COLORS.subtext).attr("font-size", 11));

  g.append("g")
    .attr("transform", `translate(0, ${bottomY + bottomHeight})`)
    .call(d3.axisBottom(x))
    .call(g => g.select(".domain").attr("stroke", "#cbd5e1"))
    .call(g => g.selectAll("text").attr("fill", COLORS.subtext).attr("font-size", 11));

  g.append("g")
    .attr("transform", `translate(0, ${bottomY})`)
    .call(d3.axisLeft(yShare).ticks(4).tickFormat(d => `${d.toFixed(1)}%`))
    .call(g => g.select(".domain").attr("stroke", "#cbd5e1"))
    .call(g => g.selectAll("text").attr("fill", COLORS.subtext).attr("font-size", 11));

  g.append("text")
    .attr("x", 0)
    .attr("y", -18)
    .attr("font-size", 14)
    .attr("font-weight", 750)
    .attr("fill", COLORS.text)
    .text("合作论文量变化");

  g.append("text")
    .attr("x", innerWidth)
    .attr("y", -18)
    .attr("text-anchor", "end")
    .attr("font-size", 12)
    .attr("font-weight", 650)
    .attr("fill", COLORS.china)
    .text("右轴：中国国际合作总量");

  g.append("text")
    .attr("x", 0)
    .attr("y", bottomY - 24)
    .attr("font-size", 14)
    .attr("font-weight", 750)
    .attr("fill", COLORS.text)
    .text("中东欧合作占比变化");

  const lineCee = d3.line()
    .x(d => x(String(d.year)))
    .y(d => yCee(d.cee))
    .curve(d3.curveMonotoneX);

  const lineChina = d3.line()
    .x(d => x(String(d.year)))
    .y(d => yChina(d.china))
    .curve(d3.curveMonotoneX);

  const lineShare = d3.line()
    .x(d => x(String(d.year)))
    .y(d => bottomY + yShare(d.share))
    .curve(d3.curveMonotoneX);

  drawTrendLine(g, data, lineCee, COLORS.cee, state.showCee);
  drawTrendLine(g, data, lineChina, COLORS.china, state.showChina);
  drawTrendLine(g, data, lineShare, COLORS.share, state.showShare);

  drawTrendDots(g, data, x, yCee, 0, COLORS.cee, state.showCee, d => d.cee, "cee");
  drawTrendDots(g, data, x, yChina, 0, COLORS.china, state.showChina, d => d.china, "china");
  drawTrendDots(g, data, x, yShare, bottomY, COLORS.share, state.showShare, d => d.share, "share");

  drawTrendHoverLayer(g, data, x, yCee, yChina, yShare, bottomY, topHeight, bottomHeight, gap, innerWidth);
}

function drawTrendLine(g, data, lineGenerator, color, visible) {
  const path = g.append("path")
    .datum(data)
    .attr("fill", "none")
    .attr("stroke", color)
    .attr("stroke-width", 3)
    .attr("stroke-linecap", "round")
    .attr("stroke-linejoin", "round")
    .attr("opacity", visible ? 1 : 0.08)
    .attr("d", lineGenerator);

  if (data.length > 1 && visible) {
    const length = path.node().getTotalLength();

    path
      .attr("stroke-dasharray", `${length} ${length}`)
      .attr("stroke-dashoffset", length)
      .transition()
      .duration(700)
      .ease(d3.easeCubicOut)
      .attr("stroke-dashoffset", 0);
  }
}

function drawTrendDots(g, data, x, y, yOffset, color, visible, accessor, className) {
  g.selectAll(`.dot-${className}`)
    .data(data)
    .join("circle")
    .attr("class", `dot-${className}`)
    .attr("cx", d => x(String(d.year)))
    .attr("cy", d => yOffset + y(accessor(d)))
    .attr("r", 4.2)
    .attr("fill", color)
    .attr("stroke", "#ffffff")
    .attr("stroke-width", 1.6)
    .attr("opacity", visible ? 1 : 0.08);
}

function drawTrendHoverLayer(g, data, x, yCee, yChina, yShare, bottomY, topHeight, bottomHeight, gap, innerWidth) {
  const step = data.length > 1
    ? Math.abs(x(String(data[1].year)) - x(String(data[0].year)))
    : 80;

  const bandWidth = Math.min(64, step * 0.72);

  const hoverBandTop = g.append("rect")
    .attr("y", 0)
    .attr("width", bandWidth)
    .attr("height", topHeight)
    .attr("fill", "#f1f5f9")
    .attr("opacity", 0);

  const hoverBandBottom = g.append("rect")
    .attr("y", bottomY)
    .attr("width", bandWidth)
    .attr("height", bottomHeight)
    .attr("fill", "#f1f5f9")
    .attr("opacity", 0);

  const hoverLineTop = g.append("line")
    .attr("y1", 0)
    .attr("y2", topHeight)
    .attr("stroke", "#334155")
    .attr("stroke-width", 1)
    .attr("stroke-dasharray", "4 4")
    .style("opacity", 0);

  const hoverLineBottom = g.append("line")
    .attr("y1", bottomY)
    .attr("y2", bottomY + bottomHeight)
    .attr("stroke", "#334155")
    .attr("stroke-width", 1)
    .attr("stroke-dasharray", "4 4")
    .style("opacity", 0);

  const hoverCee = makeHoverDot(g, COLORS.cee);
  const hoverChina = makeHoverDot(g, COLORS.china);
  const hoverShare = makeHoverDot(g, COLORS.share);

  const tooltip = d3.select("body")
    .selectAll(".story-tooltip")
    .data([null])
    .join("div")
    .attr("class", "story-tooltip");

  function nearestYear(mx) {
    return data.reduce((a, b) =>
      Math.abs(x(String(b.year)) - mx) < Math.abs(x(String(a.year)) - mx) ? b : a
    );
  }

  function showFocus(d, event, selected) {
    const px = x(String(d.year));

    hoverBandTop.attr("x", px - bandWidth / 2).attr("opacity", 0.75);
    hoverBandBottom.attr("x", px - bandWidth / 2).attr("opacity", 0.75);

    hoverLineTop.attr("x1", px).attr("x2", px).style("opacity", 1);
    hoverLineBottom.attr("x1", px).attr("x2", px).style("opacity", 1);

    hoverCee
      .attr("cx", px)
      .attr("cy", yCee(d.cee))
      .style("opacity", state.showCee ? 1 : 0);

    hoverChina
      .attr("cx", px)
      .attr("cy", yChina(d.china))
      .style("opacity", state.showChina ? 1 : 0);

    hoverShare
      .attr("cx", px)
      .attr("cy", bottomY + yShare(d.share))
      .style("opacity", state.showShare ? 1 : 0);

    if (state.selectedYear === null || selected) {
      state.scene = "trend";
      updateSceneVisualState();
      updateStoryForTrend(d, selected);
    }

    if (event) {
      tooltip
        .style("opacity", 1)
        .style("left", `${event.pageX + 16}px`)
        .style("top", `${event.pageY - 24}px`)
        .html(`
          <div style="font-weight:750;margin-bottom:4px;">${d.year} 年${selected ? " 已锁定" : ""}</div>
          <div><span style="color:${COLORS.cee};">●</span> 中东欧合作论文量：${d.cee.toLocaleString()} 篇</div>
          <div><span style="color:${COLORS.china};">●</span> 中国国际合作总量：${d.china.toLocaleString()} 篇</div>
          <div><span style="color:${COLORS.share};">●</span> 中东欧合作占比：${d.share.toFixed(2)}%</div>
          <div style="color:#94a3b8;margin-top:4px;">点击该年份可以锁定解释</div>
        `);
    }
  }

  function hideFocus() {
    if (state.selectedYear !== null) {
      const selected = data.find(d => d.year === state.selectedYear);
      if (selected) {
        showFocus(selected, null, true);
      }

      tooltip.style("opacity", 0);
      return;
    }

    hoverBandTop.attr("opacity", 0);
    hoverBandBottom.attr("opacity", 0);
    hoverLineTop.style("opacity", 0);
    hoverLineBottom.style("opacity", 0);
    hoverCee.style("opacity", 0);
    hoverChina.style("opacity", 0);
    hoverShare.style("opacity", 0);
    tooltip.style("opacity", 0);

    if (state.scene === "trend") {
      updateStoryDefault();
    }
  }

  if (state.selectedYear !== null) {
    const selected = data.find(d => d.year === state.selectedYear);
    if (selected) {
      showFocus(selected, null, true);
    }
  }

  g.append("rect")
    .attr("width", innerWidth)
    .attr("height", topHeight + gap + bottomHeight)
    .attr("fill", "transparent")
    .style("cursor", "crosshair")
    .on("mousemove", function (event) {
      const [mx] = d3.pointer(event, this);
      const d = nearestYear(mx);
      showFocus(d, event, state.selectedYear === d.year);
    })
    .on("click", function (event) {
      const [mx] = d3.pointer(event, this);
      const d = nearestYear(mx);

      state.selectedYear = state.selectedYear === d.year ? null : d.year;
      state.scene = "trend";
      updateAllViews();
    })
    .on("mouseleave", hideFocus);
}

function makeHoverDot(g, color) {
  return g.append("circle")
    .attr("r", 7)
    .attr("fill", color)
    .attr("stroke", "#ffffff")
    .attr("stroke-width", 2)
    .style("opacity", 0);
}

function getCountryTypeColor(type) {
  return COUNTRY_TYPE_COLORS[type] || COLORS.muted;
}

function getSortedCountryData() {
  const data = [...countryData];

  if (state.countrySort === "period2") {
    data.sort((a, b) => d3.descending(a.period2, b.period2));
  }

  if (state.countrySort === "growth") {
    data.sort((a, b) => d3.descending(a.growthRate, b.growthRate));
  }

  if (state.countrySort === "change") {
    data.sort((a, b) => d3.descending(a.change, b.change));
  }

  if (state.countrySort === "share") {
    data.sort((a, b) => d3.descending(a.share, b.share));
  }

  return data;
}

function shouldShowCountry(d) {
  if (state.selectedCountry === d.country) {
    return true;
  }

  if (state.searchText) {
    return d.country.toLowerCase().includes(state.searchText) ||
      d.displayName.toLowerCase().includes(state.searchText);
  }

  if (state.countryFilter === "all") {
    return true;
  }

  if (state.countryFilter === "top5") {
    return d.ceeRank2 <= 5;
  }

  return d.type === state.countryFilter;
}

function updateStoryForCountry(d, selected) {
  if (!d) return;

  const totalPeriod2 = d3.sum(countryData, item => item.period2);
  const top5 = [...countryData]
    .sort((a, b) => d3.descending(a.period2, b.period2))
    .slice(0, 5);

  const top5Share = d3.sum(top5, item => item.period2) / totalPeriod2 * 100;
  const rankChangeText = Number.isFinite(d.rank1) && Number.isFinite(d.rank2)
    ? `第 ${d.rank1} 位 → 第 ${d.rank2} 位`
    : `第 ${d.rank2} 位`;

  renderHudCards([
    {
      label: selected ? "锁定国家" : "当前国家",
      value: d.displayName,
      note: selected ? "再次点击该国家可取消锁定" : "hover 国家可更新"
    },
    {
      label: "2011–2015",
      value: `${d.period1.toLocaleString()} 篇`,
      note: "前期合作量"
    },
    {
      label: "2016–2020",
      value: `${d.period2.toLocaleString()} 篇`,
      note: "后期合作量"
    },
    {
      label: "增长率",
      value: `${d.growthRate.toFixed(1)}%`,
      note: `增长量 +${d.change.toLocaleString()} 篇`
    },
    {
      label: "后期占比",
      value: `${d.share.toFixed(1)}%`,
      note: `Top5 总占比 ${top5Share.toFixed(1)}%`
    }
  ]);

  let typeSentence = "";

  if (d.type === "核心合作国") {
    typeSentence = `${d.displayName} 后期发文量较高，是中东欧合作中的核心国家。`;
  } else if (d.type === "增长追赶国") {
    typeSentence = `${d.displayName} 前期基数较低，但后期增长率明显，属于追赶型国家。`;
  } else if (d.type === "长尾国家") {
    typeSentence = `${d.displayName} 后期规模仍然较小，位于合作结构的长尾部分。`;
  } else {
    typeSentence = `${d.displayName} 呈现稳定增长，但规模和增长率没有进入最突出区间。`;
  }

  updateInsight(`
    <strong>${selected ? "锁定国家说明：" : "当前解释："}</strong>
    ${typeSentence}
    它在2016–2020阶段占中东欧16国合作总量的
    <strong>${d.share.toFixed(1)}%</strong>，全球排名变化为
    <strong>${rankChangeText}</strong>。
    <span class="linked-chip">联动提示：选择国家后，可回到第三步观察核心国家集中度</span>
  `);
}

function drawCountryDumbbell(data) {
  const container = d3.select("#country-dumbbell-chart");
  container.selectAll("*").remove();

  if (!data.length) return;

  const width = container.node().clientWidth || 1000;

  const margin = {
    top: 50,
    right: 160,
    bottom: 50,
    left: 120
  };

  const rowHeight = 36;
  const height = margin.top + margin.bottom + data.length * rowHeight;
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const svg = container
    .append("svg")
    .attr("width", width)
    .attr("height", height)
    .style("max-width", "100%")
    .style("font-family", "Inter, Arial, sans-serif");

  const g = svg.append("g")
    .attr("transform", `translate(${margin.left}, ${margin.top})`);

  const x = d3.scaleLinear()
    .domain([0, d3.max(data, d => Math.max(d.period1, d.period2)) * 1.12])
    .nice()
    .range([0, innerWidth]);

  const y = d3.scaleBand()
    .domain(data.map(d => d.displayName))
    .range([0, innerHeight])
    .padding(0.34);

  const lineWidth = d3.scaleSqrt()
    .domain(d3.extent(data, d => Math.max(d.change, 1)))
    .range([2.2, 7]);

  g.append("g")
    .call(d3.axisTop(x).ticks(5).tickFormat(d3.format(",")))
    .call(g => g.select(".domain").attr("stroke", "#cbd5e1"))
    .call(g => g.selectAll("text").attr("fill", COLORS.subtext).attr("font-size", 11));

  g.append("g")
    .call(d3.axisTop(x).ticks(5).tickSize(-innerHeight).tickFormat(""))
    .selectAll("line")
    .attr("stroke", COLORS.grid)
    .attr("stroke-dasharray", "3 3");

  g.append("g")
    .call(d3.axisLeft(y))
    .call(g => g.select(".domain").remove())
    .call(g => g.selectAll("text")
      .attr("fill", "#475569")
      .attr("font-size", 12)
      .attr("font-weight", label => {
        const item = data.find(row => row.displayName === label);
        return item && shouldShowCountry(item) ? 650 : 400;
      }));

  g.append("text")
    .attr("x", 0)
    .attr("y", -32)
    .attr("font-size", 14)
    .attr("font-weight", 750)
    .attr("fill", COLORS.text)
    .text("两个阶段合作论文量对比");

  g.append("text")
    .attr("x", innerWidth)
    .attr("y", -32)
    .attr("text-anchor", "end")
    .attr("font-size", 12)
    .attr("fill", COLORS.subtext)
    .text("连线越粗表示增长量越大");

  const rows = g.selectAll(".country-row")
    .data(data, d => d.country)
    .join("g")
    .attr("class", "country-row")
    .attr("transform", d => `translate(0, ${y(d.displayName) + y.bandwidth() / 2})`)
    .style("cursor", "pointer")
    .attr("opacity", d => shouldShowCountry(d) ? 1 : 0.14);

  rows.append("rect")
    .attr("x", 0)
    .attr("y", -rowHeight / 2 + 2)
    .attr("width", innerWidth)
    .attr("height", rowHeight - 4)
    .attr("rx", 8)
    .attr("fill", "#f8fafc")
    .attr("opacity", d => d.country === state.selectedCountry ? 0.95 : 0);

  rows.append("line")
    .attr("x1", d => x(d.period1))
    .attr("x2", d => x(d.period2))
    .attr("y1", 0)
    .attr("y2", 0)
    .attr("stroke", d => getCountryTypeColor(d.type))
    .attr("stroke-width", d =>
      d.country === state.selectedCountry
        ? lineWidth(d.change) + 2
        : lineWidth(d.change)
    )
    .attr("stroke-linecap", "round");

  rows.append("circle")
    .attr("cx", d => x(d.period1))
    .attr("cy", 0)
    .attr("r", 5)
    .attr("fill", "#e2e8f0")
    .attr("stroke", "#ffffff")
    .attr("stroke-width", 1.5);

  rows.append("circle")
    .attr("cx", d => x(d.period2))
    .attr("cy", 0)
    .attr("r", d => d.country === state.selectedCountry ? 8 : 6)
    .attr("fill", d => getCountryTypeColor(d.type))
    .attr("stroke", "#ffffff")
    .attr("stroke-width", 1.5);

  rows.append("text")
    .attr("x", d => x(d.period2) + 10)
    .attr("y", 4)
    .attr("font-size", 11)
    .attr("fill", COLORS.subtext)
    .text(d => `+${d.change.toLocaleString()}`);

  const tooltip = d3.select("body")
    .selectAll(".story-tooltip")
    .data([null])
    .join("div")
    .attr("class", "story-tooltip");

  rows
    .on("mousemove", function (event, d) {
      d3.select(this).attr("opacity", 1);

      d3.select(this).select("rect")
        .attr("opacity", 0.95);

      d3.select(this).select("line")
        .attr("stroke-width", lineWidth(d.change) + 2);

      d3.select(this).selectAll("circle")
        .attr("r", 8);

      if (state.selectedCountry === null || state.selectedCountry === d.country) {
        state.scene = "country";
        updateSceneVisualState();
        updateStoryForCountry(d, state.selectedCountry === d.country);
      }

      const rankChangeText = Number.isFinite(d.rank1) && Number.isFinite(d.rank2)
        ? `第 ${d.rank1} 位 → 第 ${d.rank2} 位`
        : `第 ${d.rank2} 位`;

      tooltip
        .style("opacity", 1)
        .style("left", `${event.pageX + 16}px`)
        .style("top", `${event.pageY - 24}px`)
        .html(`
          <div style="font-weight:750;margin-bottom:4px;">
            ${d.displayName}${state.selectedCountry === d.country ? " 已锁定" : ""}
          </div>
          <div>2011–2015：${d.period1.toLocaleString()} 篇</div>
          <div>2016–2020：${d.period2.toLocaleString()} 篇</div>
          <div>增长量：+${d.change.toLocaleString()} 篇</div>
          <div>增长率：${d.growthRate.toFixed(1)}%</div>
          <div>后期占16国总量：${d.share.toFixed(1)}%</div>
          <div>增长贡献：${d.growthContribution.toFixed(1)}%</div>
          <div>全球排名变化：${rankChangeText}</div>
          <div>国家类型：<span style="color:${getCountryTypeColor(d.type)};font-weight:750;">${d.type}</span></div>
          <div style="color:#94a3b8;margin-top:4px;">点击国家可以锁定解释</div>
        `);
    })
    .on("mouseleave", function (event, d) {
      d3.select(this)
        .attr("opacity", shouldShowCountry(d) ? 1 : 0.14);

      d3.select(this).select("rect")
        .attr("opacity", d.country === state.selectedCountry ? 0.95 : 0);

      d3.select(this).select("line")
        .attr("stroke-width", d.country === state.selectedCountry
          ? lineWidth(d.change) + 2
          : lineWidth(d.change));

      d3.select(this).selectAll("circle")
        .attr("r", d.country === state.selectedCountry ? 8 : 6);

      tooltip.style("opacity", 0);

      if (state.scene === "country") {
        updateStoryDefault();
      }
    })
    .on("click", function (event, d) {
      state.selectedCountry = state.selectedCountry === d.country ? null : d.country;
      state.scene = "country";
      updateAllViews();
    });
}

function getTopNVisibleSeries() {
  if (state.concentrationMode === "period1") {
    return [topNPeriod1];
  }

  if (state.concentrationMode === "period2") {
    return [topNPeriod2];
  }

  return [topNPeriod1, topNPeriod2];
}

function stopTopNAnimation() {
  if (playTimer) {
    clearInterval(playTimer);
    playTimer = null;
  }

  d3.select("#topn-play").text("播放累计过程");
}

function playTopNAnimation() {
  const maxRank = countryData.length;

  if (playTimer) {
    stopTopNAnimation();
    return;
  }

  state.focusMode = "custom";
  state.selectedRank = null;
  state.focusRank = 1;
  state.scene = "concentration";

  d3.selectAll(".concentration-focus-btn").classed("active", false);
  d3.select("#topn-play").text("暂停播放");

  playTimer = setInterval(() => {
    d3.select("#topn-slider").property("value", state.focusRank);
    d3.select("#topn-value").text(`Top${state.focusRank}`);

    updateAllViews();

    if (state.focusRank >= maxRank) {
      stopTopNAnimation();
      return;
    }

    state.focusRank += 1;
  }, 650);
}

function updateStoryForTopN(rank, selected) {
  const p1 = topNPeriod1.find(d => d.rank === rank);
  const p2 = topNPeriod2.find(d => d.rank === rank);

  if (!p1 || !p2) return;

  const change = p2.cumulativeShare - p1.cumulativeShare;
  const p1Tail = 100 - p1.cumulativeShare;
  const p2Tail = 100 - p2.cumulativeShare;
  const tailChange = p2Tail - p1Tail;

  const p2Names = p2.countryNames.slice(0, 8).join("、");

  renderHudCards([
    {
      label: selected ? "锁定位置" : "当前关注",
      value: state.focusMode === "tail" && rank === 5 ? "Top5之后" : `Top${rank}`,
      note: selected ? "再次点击该列可取消锁定" : "hover 或拖动滑块可更新"
    },
    {
      label: "2011–2015累计",
      value: `${p1.cumulativeShare.toFixed(1)}%`,
      note: `Top${rank} 国家合计`
    },
    {
      label: "2016–2020累计",
      value: `${p2.cumulativeShare.toFixed(1)}%`,
      note: `Top${rank} 国家合计`
    },
    {
      label: "累计占比变化",
      value: formatChange(change),
      note: "后期减前期"
    },
    {
      label: "后期长尾占比",
      value: `${p2Tail.toFixed(1)}%`,
      note: `Top${rank}之后`
    }
  ]);

  if (state.focusMode === "tail") {
    updateInsight(`
      <strong>${selected ? "锁定位置说明：" : "当前解释："}</strong>
      Top${rank}之后代表长尾国家。2011–2015阶段长尾占比为
      <strong>${p1Tail.toFixed(1)}%</strong>，2016–2020阶段为
      <strong>${p2Tail.toFixed(1)}%</strong>，变化为
      <strong>${formatChange(tailChange)}</strong>。
      长尾占比上升说明更多非核心国家参与进来，结构更均衡。
    `);
    return;
  }

  let conclusion = "变化较小";
  if (change > 0.5) {
    conclusion = "后期更集中在头部国家";
  } else if (change < -0.5) {
    conclusion = "后期略微更均衡";
  }

  updateInsight(`
    <strong>${selected ? "锁定位置说明：" : "当前解释："}</strong>
    Top${rank} 国家在2016–2020阶段累计贡献
    <strong>${p2.cumulativeShare.toFixed(1)}%</strong>，
    相比2011–2015阶段变化 <strong>${formatChange(change)}</strong>。
    这说明 <strong>${conclusion}</strong>。
    后期Top${rank}国家包括：<strong>${p2Names}</strong>。
  `);

  drawTopNCountryList(rank);
}

function drawTopNCountryList(rank) {
  const p1 = topNPeriod1.find(d => d.rank === rank);
  const p2 = topNPeriod2.find(d => d.rank === rank);

  if (!p1 || !p2) return;

  const p1Names = p1.countryNames.slice(0, rank);
  const p2Names = p2.countryNames.slice(0, rank);

  const maxRows = Math.max(p1Names.length, p2Names.length);

  const rows = d3.range(maxRows).map(i => ({
    rank: i + 1,
    p1: p1Names[i] || "",
    p2: p2Names[i] || ""
  }));

  d3.select("#topn-country-list").html(`
    <table class="small-table">
      <thead>
        <tr>
          <th>排名</th>
          <th>2011–2015 Top${rank}</th>
          <th>2016–2020 Top${rank}</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(row => `
          <tr>
            <td>${row.rank}</td>
            <td>${row.p1}</td>
            <td>${row.p2}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `);
}

function drawTopNConcentrationChart() {
  const container = d3.select("#country-concentration-chart");
  container.selectAll("*").remove();

  const seriesList = getTopNVisibleSeries();
  const focusRank = state.selectedRank || state.focusRank;
  const maxRank = countryData.length;

  const width = container.node().clientWidth || 1000;

  const margin = {
    top: 52,
    right: 76,
    bottom: 76,
    left: 76
  };

  const height = 520;
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  const svg = container
    .append("svg")
    .attr("width", width)
    .attr("height", height)
    .style("max-width", "100%")
    .style("font-family", "Inter, Arial, sans-serif");

  const g = svg.append("g")
    .attr("transform", `translate(${margin.left}, ${margin.top})`);

  const x = d3.scaleLinear()
    .domain([0, maxRank])
    .range([0, innerWidth]);

  const y = d3.scaleLinear()
    .domain([0, 100])
    .range([innerHeight, 0]);

  const ranks = d3.range(1, maxRank + 1);

  g.append("g")
    .call(d3.axisLeft(y).ticks(5).tickSize(-innerWidth).tickFormat(""))
    .selectAll("line")
    .attr("stroke", COLORS.grid)
    .attr("stroke-dasharray", "3 3");

  g.append("g")
    .attr("transform", `translate(0, ${innerHeight})`)
    .call(
      d3.axisBottom(x)
        .tickValues(ranks)
        .tickFormat(d => `Top${d}`)
    )
    .call(g => g.select(".domain").attr("stroke", "#cbd5e1"))
    .call(g => g.selectAll("text")
      .attr("fill", COLORS.subtext)
      .attr("font-size", 10)
      .attr("text-anchor", "end")
      .attr("transform", "rotate(-35)")
      .attr("dx", "-0.6em")
      .attr("dy", "0.2em"));

  g.append("g")
    .call(d3.axisLeft(y).ticks(5).tickFormat(d => `${d}%`))
    .call(g => g.select(".domain").attr("stroke", "#cbd5e1"))
    .call(g => g.selectAll("text").attr("fill", COLORS.subtext).attr("font-size", 11));

  g.append("text")
    .attr("x", innerWidth / 2)
    .attr("y", innerHeight + 58)
    .attr("text-anchor", "middle")
    .attr("font-size", 12)
    .attr("fill", COLORS.subtext)
    .text("TopN 国家");

  g.append("text")
    .attr("x", -innerHeight / 2)
    .attr("y", -50)
    .attr("transform", "rotate(-90)")
    .attr("text-anchor", "middle")
    .attr("font-size", 12)
    .attr("fill", COLORS.subtext)
    .text("累计合作论文占比");

  g.append("text")
    .attr("x", 0)
    .attr("y", -26)
    .attr("font-size", 14)
    .attr("font-weight", 750)
    .attr("fill", COLORS.text)
    .text("TopN 累计贡献曲线");

  const line = d3.line()
    .x(d => x(d.rank))
    .y(d => y(d.cumulativeShare))
    .curve(d3.curveMonotoneX);

  const equalData = d3.range(0, maxRank + 1).map(rank => ({
    rank,
    cumulativeShare: rank / maxRank * 100
  }));

  g.append("path")
    .datum(equalData)
    .attr("fill", "none")
    .attr("stroke", COLORS.muted)
    .attr("stroke-width", 2)
    .attr("stroke-dasharray", "6 6")
    .attr("d", line);

  g.append("text")
    .attr("x", x(maxRank * 0.68))
    .attr("y", y(70))
    .attr("font-size", 11)
    .attr("fill", "#94a3b8")
    .text("均衡参考线");

  if (state.focusMode === "tail") {
    g.append("rect")
      .attr("x", x(5))
      .attr("y", 0)
      .attr("width", Math.max(0, x(maxRank) - x(5)))
      .attr("height", innerHeight)
      .attr("fill", "#dcfce7")
      .attr("opacity", 0.4);

    g.append("text")
      .attr("x", x(5) + 10)
      .attr("y", 18)
      .attr("font-size", 11)
      .attr("fill", "#166534")
      .attr("font-weight", 750)
      .text("长尾国家区域：Top5 之后");
  }

  const areaData = d3.range(0, maxRank + 1).map(rank => {
    const p1 = topNPeriod1.find(d => d.rank === rank);
    const p2 = topNPeriod2.find(d => d.rank === rank);

    return {
      rank,
      lower: Math.min(p1 ? p1.cumulativeShare : 0, p2 ? p2.cumulativeShare : 0),
      upper: Math.max(p1 ? p1.cumulativeShare : 0, p2 ? p2.cumulativeShare : 0)
    };
  });

  const diffArea = d3.area()
    .x(d => x(d.rank))
    .y0(d => y(d.lower))
    .y1(d => y(d.upper))
    .curve(d3.curveMonotoneX);

  if (state.concentrationMode === "both") {
    g.append("path")
      .datum(areaData)
      .attr("fill", "#e0f2fe")
      .attr("opacity", 0.45)
      .attr("d", diffArea);

    g.append("text")
      .attr("x", x(Math.min(maxRank - 2, 8)))
      .attr("y", y(88))
      .attr("font-size", 11)
      .attr("fill", "#64748b")
      .text("蓝橙差距表示两阶段集中度变化");
  }

  seriesList.forEach(series => {
    const color = series[0].stage === "period1"
      ? COLORS.period1
      : COLORS.period2;

    const path = g.append("path")
      .datum(series)
      .attr("fill", "none")
      .attr("stroke", color)
      .attr("stroke-width", 3.2)
      .attr("stroke-linecap", "round")
      .attr("stroke-linejoin", "round")
      .attr("d", line);

    const length = path.node().getTotalLength();

    path
      .attr("stroke-dasharray", `${length} ${length}`)
      .attr("stroke-dashoffset", length)
      .transition()
      .duration(700)
      .ease(d3.easeCubicOut)
      .attr("stroke-dashoffset", 0);
  });

  const allPoints = seriesList.flat().filter(d => d.rank > 0);

  const hoverColumn = g.append("rect")
    .attr("y", 0)
    .attr("width", innerWidth / maxRank)
    .attr("height", innerHeight)
    .attr("rx", 8)
    .attr("fill", "#f1f5f9")
    .attr("opacity", 0);

  const hoverLine = g.append("line")
    .attr("y1", 0)
    .attr("y2", innerHeight)
    .attr("stroke", "#334155")
    .attr("stroke-width", 1)
    .attr("stroke-dasharray", "4 4")
    .style("opacity", 0);

  const points = g.selectAll(".topn-point")
    .data(allPoints, d => `${d.stage}-${d.rank}`)
    .join("circle")
    .attr("class", "topn-point")
    .attr("cx", d => x(d.rank))
    .attr("cy", d => y(d.cumulativeShare))
    .attr("r", d => {
      if (state.selectedRank === d.rank) return 8;
      if (d.rank === focusRank) return 7;
      return 4.5;
    })
    .attr("fill", d => {
      if (state.selectedRank === d.rank) return COLORS.highlight;
      if (d.rank === focusRank) return COLORS.highlight;
      return d.stage === "period1" ? COLORS.period1 : COLORS.period2;
    })
    .attr("stroke", "#ffffff")
    .attr("stroke-width", 1.7)
    .attr("opacity", d => d.rank === focusRank || state.selectedRank === d.rank ? 1 : 0.78);

  drawTopNFocusLabel(g, x, y, focusRank);

  const tooltip = d3.select("body")
    .selectAll(".story-tooltip")
    .data([null])
    .join("div")
    .attr("class", "story-tooltip");

      drawTopNCountryList(focusRank);

  const columnWidth = innerWidth / maxRank;

  const hitLayer = g.selectAll(".topn-hit")
    .data(ranks)
    .join("rect")
    .attr("class", "topn-hit")
    .attr("x", d => Math.max(0, Math.min(innerWidth - columnWidth, x(d) - columnWidth / 2)))
    .attr("y", 0)
    .attr("width", columnWidth)
    .attr("height", innerHeight)
    .attr("fill", "transparent")
    .style("cursor", "pointer");

  hitLayer
    .on("mousemove", function (event, rank) {
      const p1 = topNPeriod1.find(d => d.rank === rank);
      const p2 = topNPeriod2.find(d => d.rank === rank);

      if (!p1 || !p2) return;

      const columnX = Math.max(0, Math.min(innerWidth - columnWidth, x(rank) - columnWidth / 2));

      hoverColumn
        .attr("x", columnX)
        .attr("opacity", 0.85);

      hoverLine
        .attr("x1", x(rank))
        .attr("x2", x(rank))
        .style("opacity", 1);

      points
        .attr("r", d => {
          if (d.rank === rank) return 9;
          if (state.selectedRank === d.rank) return 8;
          if (d.rank === focusRank) return 7;
          return 4.5;
        })
        .attr("fill", d => {
          if (d.rank === rank) return COLORS.highlight;
          if (state.selectedRank === d.rank) return COLORS.highlight;
          if (d.rank === focusRank) return COLORS.highlight;
          return d.stage === "period1" ? COLORS.period1 : COLORS.period2;
        })
        .attr("opacity", d => d.rank === rank || d.rank === focusRank || state.selectedRank === d.rank ? 1 : 0.5);

      if (state.selectedRank === null || state.selectedRank === rank) {
        state.scene = "concentration";
        updateSceneVisualState();
        updateStoryForTopN(rank, state.selectedRank === rank);
      }

      const change = p2.cumulativeShare - p1.cumulativeShare;
      const p2Names = p2.countryNames.slice(0, 8).join("、");

      tooltip
        .style("opacity", 1)
        .style("left", `${event.pageX + 16}px`)
        .style("top", `${event.pageY - 24}px`)
        .html(`
          <div style="font-weight:750;margin-bottom:4px;">
            Top${rank} 累计贡献${state.selectedRank === rank ? " 已锁定" : ""}
          </div>
          <div><span style="color:${COLORS.period1};">●</span> 2011–2015：${p1.cumulativeShare.toFixed(1)}%</div>
          <div><span style="color:${COLORS.period2};">●</span> 2016–2020：${p2.cumulativeShare.toFixed(1)}%</div>
          <div>变化：${formatChange(change)}</div>
          <div>后期当前进入国家：${p2.currentCountry}</div>
          <div>后期累计国家：${p2Names}</div>
          <div style="color:#94a3b8;margin-top:4px;">点击该列可以锁定解释</div>
        `);
    })
    .on("mouseleave", function () {
      hoverColumn.attr("opacity", 0);
      hoverLine.style("opacity", 0);
      tooltip.style("opacity", 0);

      points
        .attr("r", d => {
          if (state.selectedRank === d.rank) return 8;
          if (d.rank === focusRank) return 7;
          return 4.5;
        })
        .attr("fill", d => {
          if (state.selectedRank === d.rank) return COLORS.highlight;
          if (d.rank === focusRank) return COLORS.highlight;
          return d.stage === "period1" ? COLORS.period1 : COLORS.period2;
        })
        .attr("opacity", d => d.rank === focusRank || state.selectedRank === d.rank ? 1 : 0.78);

      if (state.scene === "concentration") {
        updateStoryDefault();
      }
    })
    .on("click", function (event, rank) {
      state.selectedRank = state.selectedRank === rank ? null : rank;
      state.scene = "concentration";

      stopTopNAnimation();
      updateAllViews();
    });
}

function drawTopNFocusLabel(g, x, y, focusRank) {
  const p1 = topNPeriod1.find(d => d.rank === focusRank);
  const p2 = topNPeriod2.find(d => d.rank === focusRank);

  if (!p1 || !p2) return;

  const change = p2.cumulativeShare - p1.cumulativeShare;
  const maxValue = Math.max(p1.cumulativeShare, p2.cumulativeShare);

  let label = `Top${focusRank}: ${p2.cumulativeShare.toFixed(1)}%，变化 ${formatChange(change)}`;

  if (state.focusMode === "tail") {
    const p1Tail = 100 - p1.cumulativeShare;
    const p2Tail = 100 - p2.cumulativeShare;
    const tailChange = p2Tail - p1Tail;

    label = `长尾: ${p2Tail.toFixed(1)}%，变化 ${formatChange(tailChange)}`;
  }

  g.append("line")
    .attr("x1", x(focusRank))
    .attr("x2", x(focusRank))
    .attr("y1", y(0))
    .attr("y2", y(maxValue))
    .attr("stroke", COLORS.highlight)
    .attr("stroke-dasharray", "4 4")
    .attr("opacity", 0.55);

  g.append("circle")
    .attr("cx", x(focusRank))
    .attr("cy", y(p2.cumulativeShare))
    .attr("r", 8)
    .attr("fill", COLORS.highlight)
    .attr("stroke", "#ffffff")
    .attr("stroke-width", 2);

  g.append("text")
    .attr("x", x(focusRank) + 8)
    .attr("y", y(maxValue) - 10)
    .attr("font-size", 11)
    .attr("fill", COLORS.highlight)
    .attr("font-weight", 750)
    .text(label);
}