
/* chart-discipline.js */
(function () {
  const CONTAINER_ID = '#discipline-chart';
  const CSV_PATH = 'static/data/all_discipline_with_category.csv';

  const CATEGORY_ORDER = [
    '哲学', '经济学', '法学', '教育学', '文学', '历史学',
    '理学', '工学', '农学', '医学', '军事学', '管理学', '艺术学'
  ];

  const CATEGORY_COLORS = [
    '#8AA6A3', '#B8A29A', '#7C91A7', '#B8B2D0', '#A5B48A', '#C2A69A',
    '#90A2B3', '#ACA87E', '#B78E9F', '#8A9C8A', '#A48D84', '#7F8EA6', '#B7AD87'
  ];

  const PERIODS = [
    { id: '2011-2015', field: 'papers_11_15' },
    { id: '2016-2020', field: 'papers_16_20' }
  ];

  const MARGIN = { top: 76, right: 36, bottom: 112, left: 84 };
  const TRANSITION_DURATION = 450;

  const state = {
    currentPeriod: '2011-2015',
    data: [],
    svg: null,
    gridGroup: null,
    axisGroup: null,
    nodesGroup: null,
    tooltip: null,
    detailPopup: null,
    controlsContainer: null,
    legendContainer: null,
    width: 0,
    height: 0,
    innerWidth: 0,
    innerHeight: 0,
    xScale: null,
    yScale: null,
    rScale: null,
    colorScale: null
  };

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    const container = d3.select(CONTAINER_ID);
    if (container.empty()) {
      console.warn('容器 #discipline-chart 未找到');
      return;
    }

    injectStyles();
    createDOM(container);
    loadData();
    window.addEventListener('resize', debounce(onResize, 180));
  }

  function injectStyles() {
    const css = `
      #discipline-chart { width:100%; position:relative; background:#ffffff; color:#0f172a; }
      .discipline-title { margin:0 auto 1rem auto; text-align:center; font-size:1.28rem; font-weight:700; color:#0f172a; }
      .discipline-controls { display:flex; justify-content:center; gap:0.75rem; flex-wrap:wrap; margin-bottom:1rem; }
      .discipline-btn { border:1.4px solid #cbd5e1; border-radius:999px; background:#ffffff; color:#334155; padding:0.65rem 1.1rem; font-size:0.95rem; cursor:pointer; transition:all 180ms ease; }
      .discipline-btn.active { background:#17a697; color:#ffffff; border-color:#17a697; }
      .discipline-svg { width:100%; height:auto; display:block; overflow:visible; }
      .discipline-grid-line { stroke:rgba(148,163,184,0.24); stroke-width:1; }
      .discipline-axis-line { stroke:rgba(148,163,184,0.36); stroke-width:1; }
      .discipline-x-label, .discipline-y-label { fill:#475569; font-size:0.88rem; font-weight:600; }
      .discipline-x-label { text-anchor:middle; }
      .discipline-y-label { text-anchor:end; }
      .discipline-bubble { stroke:#ffffff; stroke-width:1.2px; opacity:0.88; cursor:pointer; transition:transform 160ms ease, opacity 160ms ease; }
      .discipline-bubble:hover { opacity:1; }
      .discipline-tooltip { position:fixed; pointer-events:none; z-index:9999; background:rgba(15,23,42,0.92); color:#f8fafc; padding:0.82rem 1rem; border-radius:0.85rem; font-size:0.92rem; line-height:1.5; opacity:0; transition:opacity 140ms ease; box-shadow:0 18px 36px rgba(15,23,42,0.16); max-width:280px; }
      .discipline-detail-popup { position:fixed; pointer-events:auto; z-index:10000; background:#ffffff; color:#0f172a; border:1px solid rgba(148,163,184,0.28); border-radius:0.95rem; padding:1rem 1.1rem; box-shadow:0 20px 40px rgba(15,23,42,0.12); font-size:0.92rem; line-height:1.6; opacity:0; transition:opacity 160ms ease; max-width:280px; }
      .discipline-detail-popup.visible { opacity:1; }
      .discipline-detail-popup strong { color:#0f172a; }
      .discipline-legend { display:flex; justify-content:center; flex-wrap:wrap; gap:0.75rem; padding-top:1rem; }
      .discipline-legend-item { display:flex; align-items:center; gap:0.45rem; padding:0.28rem 0.35rem; font-size:0.87rem; color:#334155; }
      .discipline-legend-swatch { width:14px; height:14px; border-radius:4px; border:1px solid rgba(15,23,42,0.1); flex-shrink:0; }
    `;
    d3.select('head').append('style').html(css);
  }

  function createDOM(container) {
    container.append('div')
      .attr('class', 'discipline-title')
      .text('Discipline Paper Distribution | 2011-2015 & 2016-2020 Bubble Chart');

    state.controlsContainer = container.append('div').attr('class', 'discipline-controls');
    buildControls();

    state.svg = container.append('svg').attr('class', 'discipline-svg');
    state.gridGroup = state.svg.append('g').attr('class', 'discipline-grid-group');
    state.axisGroup = state.svg.append('g').attr('class', 'discipline-axis-group');
    state.nodesGroup = state.svg.append('g').attr('class', 'discipline-nodes-group');

    const legendWrapper = container.append('div').attr('class', 'discipline-legend');
    state.legendContainer = legendWrapper;
    state.tooltip = d3.select('body').append('div').attr('class', 'discipline-tooltip');
    state.detailPopup = d3.select('body').append('div').attr('class', 'discipline-detail-popup');
    document.addEventListener('click', () => state.detailPopup.classed('visible', false));
  }

  function buildControls() {
    const buttons = state.controlsContainer.selectAll('button').data(PERIODS, d => d.id);

    buttons.enter()
      .append('button')
      .attr('class', 'discipline-btn')
      .classed('active', d => d.id === state.currentPeriod)
      .text(d => d.id)
      .on('click', (event, d) => {
        if (state.currentPeriod === d.id) return;
        state.currentPeriod = d.id;
        state.controlsContainer.selectAll('button').classed('active', button => button.id === d.id);
        updateChart(true);
      });

    buttons.exit().remove();
  }

  function buildLegend() {
    state.legendContainer.selectAll('.discipline-legend-item').remove();
    const legendItems = state.legendContainer.selectAll('.discipline-legend-item')
      .data(CATEGORY_ORDER);

    const legendEnter = legendItems.enter()
      .append('div')
      .attr('class', 'discipline-legend-item');

    legendEnter.append('span')
      .attr('class', 'discipline-legend-swatch')
      .style('background-color', d => state.colorScale(d));

    legendEnter.append('span')
      .text(d => d);
  }

  async function loadData() {
    try {
      const raw = await d3.csv(CSV_PATH, d => ({
        discipline: d.discipline?.trim() || '',
        discipline_cn: d.discipline_cn?.trim() || '',
        category: d.discipline_category?.trim() || '',
        papers_11_15: +d['2011_2015_papers'] || 0,
        papers_16_20: +d['2016_2020_papers'] || 0
      }));

      state.data = raw
        .filter(d => d.discipline && CATEGORY_ORDER.includes(d.category))
        .sort((a, b) => {
          const ai = CATEGORY_ORDER.indexOf(a.category);
          const bi = CATEGORY_ORDER.indexOf(b.category);
          if (ai !== bi) return ai - bi;
          return d3.descending(a.papers_16_20 + a.papers_11_15, b.papers_16_20 + b.papers_11_15);
        });

      state.colorScale = d3.scaleOrdinal()
        .domain(CATEGORY_ORDER)
        .range(CATEGORY_COLORS);

      buildLegend();
      updateChart(false);
    } catch (error) {
      console.error('学科数据加载失败：', error);
    }
  }

  function computeScales() {
    const containerWidth = Math.max(760, document.querySelector(CONTAINER_ID).clientWidth);
    const containerHeight = Math.max(520, Math.floor(containerWidth * 0.72));

    state.width = containerWidth;
    state.height = containerHeight;
    state.innerWidth = state.width - MARGIN.left - MARGIN.right;
    state.innerHeight = state.height - MARGIN.top - MARGIN.bottom;

    state.svg
      .attr('viewBox', `0 0 ${state.width} ${state.height}`)
      .style('height', `${state.height}px`);

    state.xScale = d3.scalePoint()
      .domain(CATEGORY_ORDER)
      .range([MARGIN.left, state.width - MARGIN.right])
      .padding(0.4);

    state.yScale = d3.scalePoint()
      .domain(PERIODS.map(d => d.id))
      .range([MARGIN.top + 20, state.height - MARGIN.bottom + 10])
      .padding(0.25);

    const valueField = PERIODS.find(d => d.id === state.currentPeriod).field;
    const maxValue = d3.max(state.data, d => d[valueField]) || 10;
    state.rScale = d3.scaleSqrt()
      .domain([0, maxValue])
      .range([4, 30]);
  }

  function computeRanks(valueField) {
    const validRows = state.data.filter(d => d[valueField] > 0);
    const totalOverall = validRows.length;
    const sortedOverall = [...validRows].sort((a, b) => d3.descending(a[valueField], b[valueField]));

    const overallRankMap = new Map();
    sortedOverall.forEach((row, index) => {
      const rank = index === 0 || row[valueField] !== sortedOverall[index - 1][valueField]
        ? index + 1
        : overallRankMap.get(sortedOverall[index - 1].discipline);
      overallRankMap.set(row.discipline, rank);
    });

    const categoryRankMap = new Map();
    const categoryCounts = new Map();
    CATEGORY_ORDER.forEach(category => {
      const categoryRows = sortedOverall.filter(row => row.category === category);
      categoryCounts.set(category, categoryRows.length);
      categoryRows.forEach((row, index) => {
        const rank = index === 0 || row[valueField] !== categoryRows[index - 1][valueField]
          ? index + 1
          : categoryRankMap.get(`${category}|${categoryRows[index - 1].discipline}`);
        categoryRankMap.set(`${category}|${row.discipline}`, rank);
      });
    });

    return { overallRankMap, categoryRankMap, totalOverall, categoryCounts };
  }

  function createNodes() {
    const currentField = PERIODS.find(d => d.id === state.currentPeriod).field;
    const ranks = computeRanks(currentField);

    const nodes = state.data.map(d => ({
      ...d,
      value: d[currentField],
      xTarget: state.xScale(d.category),
      yTarget: state.yScale(state.currentPeriod),
      radius: state.rScale(d[currentField]),
      overallRank: ranks.overallRankMap.get(d.discipline) || '-',
      categoryRank: ranks.categoryRankMap.get(`${d.category}|${d.discipline}`) || '-',
      overallTotal: ranks.totalOverall,
      categoryTotal: ranks.categoryCounts.get(d.category) || 0
    }));

    const layoutNodes = nodes.filter(d => d.value > 0);
    const simulation = d3.forceSimulation(layoutNodes)
      .force('x', d3.forceX(d => d.xTarget).strength(0.16))
      .force('y', d3.forceY(d => d.yTarget).strength(0.28))
      .force('collide', d3.forceCollide(d => d.radius + 2).strength(1))
      .stop();

    for (let i = 0; i < 160; i += 1) {
      simulation.tick();
    }

    return layoutNodes;
  }

  function updateChart(useTransition = true) {
    if (!state.data.length) return;

    computeScales();
    const nodes = createNodes();

    renderGrid();
    renderAxes();
    renderNodes(nodes, useTransition);
  }

  function renderGrid() {
    const vertical = state.gridGroup.selectAll('line.vertical').data(CATEGORY_ORDER);
    vertical.enter()
      .append('line')
      .attr('class', 'discipline-grid-line vertical')
      .merge(vertical)
      .attr('x1', d => state.xScale(d))
      .attr('x2', d => state.xScale(d))
      .attr('y1', MARGIN.top - 8)
      .attr('y2', state.height - MARGIN.bottom + 16);
    vertical.exit().remove();

    const horizontal = state.gridGroup.selectAll('line.horizontal').data(PERIODS.map(d => d.id));
    horizontal.enter()
      .append('line')
      .attr('class', 'discipline-grid-line horizontal')
      .merge(horizontal)
      .attr('x1', MARGIN.left - 16)
      .attr('x2', state.width - MARGIN.right + 12)
      .attr('y1', d => state.yScale(d))
      .attr('y2', d => state.yScale(d));
    horizontal.exit().remove();
  }

  function renderAxes() {
    const xLabel = state.axisGroup.selectAll('text.x-label').data(CATEGORY_ORDER);
    xLabel.enter()
      .append('text')
      .attr('class', 'discipline-x-label x-label')
      .merge(xLabel)
      .attr('x', d => state.xScale(d))
      .attr('y', state.height - MARGIN.bottom + 42)
      .attr('dy', '0.24rem')
      .text(d => d);
    xLabel.exit().remove();

    const yLabel = state.axisGroup.selectAll('text.y-label').data(PERIODS.map(d => d.id));
    yLabel.enter()
      .append('text')
      .attr('class', 'discipline-y-label y-label')
      .merge(yLabel)
      .attr('x', MARGIN.left - 12)
      .attr('y', d => state.yScale(d) + 2)
      .text(d => d);
    yLabel.exit().remove();

    const yAxisLine = state.axisGroup.selectAll('line.axis-left').data([null]);
    yAxisLine.enter()
      .append('line')
      .attr('class', 'discipline-axis-line axis-left')
      .merge(yAxisLine)
      .attr('x1', MARGIN.left - 26)
      .attr('x2', MARGIN.left - 26)
      .attr('y1', state.yScale(PERIODS[0].id) - 28)
      .attr('y2', state.yScale(PERIODS[PERIODS.length - 1].id) + 28);
    yAxisLine.exit().remove();
  }

  function renderNodes(nodes, useTransition) {
    const circles = state.nodesGroup.selectAll('circle').data(nodes, d => d.discipline);

    const enter = circles.enter()
      .append('circle')
      .attr('class', 'discipline-bubble')
      .attr('cx', d => d.xTarget)
      .attr('cy', d => d.yTarget)
      .attr('r', 0)
      .style('fill', d => state.colorScale(d.category))
      .style('stroke', '#ffffff')
      .style('stroke-width', '1.2px')
      .style('opacity', 0.88)
      .on('mouseenter', (event, d) => {
        d3.select(event.currentTarget)
          .transition().duration(160)
          .attr('r', d.radius * 1.08)
          .style('opacity', 1);

        const countryInfo = d.country_cn ? `<div style="margin-top:0.35rem;"><strong>国家：</strong>${d.country_cn}</div>` : '';

        state.tooltip.html(`
          <div><strong>学科：</strong>${d.discipline_cn}</div>
          ${countryInfo}
          <div style="margin-top:0.35rem;"><strong>学科大类：</strong>${d.category}</div>
          <div style="margin-top:0.35rem;"><strong>${state.currentPeriod} 论文数：</strong>${d.value}</div>
        `)
          .style('opacity', 1)
          .style('left', `${event.pageX + 14}px`)
          .style('top', `${event.pageY + 14}px`);
      })
      .on('mousemove', (event) => {
        state.tooltip
          .style('left', `${event.pageX + 14}px`)
          .style('top', `${event.pageY + 14}px`);
      })
      .on('mouseleave', (event, d) => {
        d3.select(event.currentTarget)
          .transition().duration(160)
          .attr('r', d.radius)
          .style('opacity', 0.88);

        state.tooltip.style('opacity', 0);
      })
      .on('click', (event, d) => {
        event.stopPropagation();
        showDetailPopup(event, d);
      });

    const merged = enter.merge(circles);
    if (useTransition) {
      merged.transition()
        .duration(TRANSITION_DURATION)
        .ease(d3.easeCubicOut)
        .attr('cx', d => d.x)
        .attr('cy', d => d.y)
        .attr('r', d => d.radius)
        .style('fill', d => state.colorScale(d.category));
    } else {
      merged
        .attr('cx', d => d.x)
        .attr('cy', d => d.y)
        .attr('r', d => d.radius)
        .style('fill', d => state.colorScale(d.category));
    }

    circles.exit()
      .transition()
      .duration(TRANSITION_DURATION)
      .attr('r', 0)
      .remove();
  }

  function showDetailPopup(event, d) {
    const code = d.discipline.slice(0, 4).trim();
    const valueField = PERIODS.find(item => item.id === state.currentPeriod).field;
    const paperText = d[valueField] ?? d.value;
    const left = Math.min(event.clientX + 14, window.innerWidth - 296);
    const top = Math.min(event.clientY + 14, window.innerHeight - 180);

    state.detailPopup.html(`
      <div><strong>学科代码：</strong>${code}</div>
      <div style="margin-top:0.5rem;"><strong>学科名称：</strong>${d.discipline_cn}</div>
      <div style="margin-top:0.5rem;"><strong>${state.currentPeriod} 论文数量：</strong>${paperText}</div>
      <div style="margin-top:0.5rem;"><strong>学科大类内排名：</strong>${d.categoryRank}/${d.categoryTotal}</div>
      <div style="margin-top:0.35rem;"><strong>全部学科子类排名：</strong>${d.overallRank}/${d.overallTotal}</div>
    `)
      .style('left', `${left}px`)
      .style('top', `${top}px`)
      .classed('visible', true);
  }

  function onResize() {
    updateChart(false);
  }

  function debounce(fn, delay) {
    let timer = null;
    return function () {
      const args = arguments;
      clearTimeout(timer);
      timer = window.setTimeout(() => fn.apply(this, args), delay);
    };
  }
=======
/**
 * Discipline Structure Comparison
 * Target: <div id="discipline-chart"></div>
 * Framework: D3.js v7
 * Fix: HTML for Headers/Legends, SVG strictly for geometry
 */

(function() {
    const DISC_DATA = [
        {"disc": "物理学", "p11": 3047, "p16": 4958}, 
        {"disc": "化学", "p11": 936, "p16": 2240}, 
        {"disc": "材料科学与工程", "p11": 671, "p16": 1976}, 
        {"disc": "生物学", "p11": 959, "p16": 1893}, 
        {"disc": "天文学", "p11": 1136, "p16": 1833}, 
        {"disc": "临床医学", "p11": 735, "p16": 1796}, 
        {"disc": "数学", "p11": 786, "p16": 1519}, 
        {"disc": "计算机科学与技术", "p11": 662, "p16": 1307}, 
        {"disc": "环境科学与工程", "p11": 386, "p16": 1305}, 
        {"disc": "基础医学", "p11": 545, "p16": 1137}
    ];

    let resizeTimer;
    const formatVal = d3.format(',');

    function injectHTML() {
        const container = document.getElementById('discipline-chart');
        if (!container) return;

        // HTML 负责防御性极强的标题和图例排版，SVG 外壳干净清爽
        container.innerHTML = `
            <div class="box">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; flex-wrap:wrap; gap:12px;">
                    <div>
                        <h3 style="font-size:1.25rem; font-weight:700; color:#363636; margin:0; line-height:1.2;">
                            学科领域 Top10 对比
                        </h3>
                        <p style="margin:4px 0 0 0; font-size:0.9rem; color:#7a7a7a; line-height:1.5;">
                            2011–2015 vs 2016–2020 发文量分布
                        </p>
                    </div>

                    <div style="display:flex; align-items:center; gap:16px; font-size:0.9rem; color:#666;">
                        <span style="display:flex; align-items:center;">
                            <span style="width:12px; height:12px; background:#93c5fd; display:inline-block; margin-right:6px; border-radius:2px;"></span>
                            2011–2015
                        </span>
                        <span style="display:flex; align-items:center;">
                            <span style="width:12px; height:12px; background:#1e40af; display:inline-block; margin-right:6px; border-radius:2px;"></span>
                            2016–2020
                        </span>
                    </div>
                </div>

                <div id="disc-wrap" style="width: 100%;">
                    <svg id="disc-svg" style="display:block; width:100%;"></svg>
                </div>
            </div>
        `;
    }

    function drawChart() {
        const wrap = document.getElementById('disc-wrap');
        if (!wrap) return;

        const W = wrap.clientWidth;
        const ROW_H = 46; 
        
        // 顶部边距缩小，左侧留出足够空间给中文学科名
        const margin = { top: 20, right: 40, bottom: 40, left: 180 };
        // 稳定高度计算
        const H = DISC_DATA.length * ROW_H + 80;

        const svg = d3.select('#disc-svg').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
        svg.selectAll('*').remove();

        const innerW = W - margin.left - margin.right;
        const innerH = H - margin.top - margin.bottom;
        const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

        const maxV = d3.max(DISC_DATA, d => Math.max(d.p11, d.p16));
        const x = d3.scaleLinear().domain([0, maxV * 1.05]).range([0, innerW]);
        const y = d3.scaleBand().domain(DISC_DATA.map(d => d.disc)).range([0, innerH]).padding(0.2);
        const subY = d3.scaleBand().domain(['p11', 'p16']).range([0, y.bandwidth()]).padding(0.1);

        const groups = g.selectAll('g.dg').data(DISC_DATA).join('g')
            .attr('transform', d => `translate(0,${y(d.disc)})`);

        // 2011-2015 柱子与数值
        groups.append('rect')
            .attr('y', subY('p11')).attr('height', subY.bandwidth()).attr('fill', '#93c5fd').attr('rx', 2)
            .transition().duration(800).attr('width', d => x(d.p11));
        groups.append('text')
            .attr('x', d => x(d.p11) + 6).attr('y', subY('p11') + subY.bandwidth() / 2 + 4)
            .attr('font-size', 13).attr('fill', '#64748b').text(d => formatVal(d.p11)); // 调大字体

        // 2016-2020 柱子与数值
        groups.append('rect')
            .attr('y', subY('p16')).attr('height', subY.bandwidth()).attr('fill', '#1e40af').attr('rx', 2)
            .transition().duration(800).delay(100).attr('width', d => x(d.p16));
        groups.append('text')
            .attr('x', d => x(d.p16) + 6).attr('y', subY('p16') + subY.bandwidth() / 2 + 4)
            .attr('font-size', 13).attr('fill', '#64748b').text(d => formatVal(d.p16)); // 调大字体

        // Y轴：加粗加大学科名
        g.append('g').call(d3.axisLeft(y).tickSizeOuter(0)).select('.domain').remove();
        g.selectAll('.tick text')
            .attr('font-size', 14).attr('font-weight', 500).attr('fill', '#475569');

        // X轴
        g.append('g').attr('transform', `translate(0,${innerH})`)
            .call(d3.axisBottom(x).ticks(5).tickSizeOuter(0).tickFormat(d => d >= 1000 ? d3.format('.0s')(d) : d))
            .select('.domain').attr('stroke', '#e2e8f0');
        g.selectAll('.tick text').attr('font-size', 13).attr('fill', '#64748b');
    }

    document.addEventListener('DOMContentLoaded', () => {
        injectHTML();
        setTimeout(drawChart, 50);

        const resizeObserver = new ResizeObserver(() => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(drawChart, 150);
        });
        const wrap = document.getElementById('discipline-chart');
        if (wrap) resizeObserver.observe(wrap);
    });
>>>>>>> 885a85ca69a2bf3ce593e1aabce2e1e9e56acc42
})();