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
})();