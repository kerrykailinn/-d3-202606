/**
 * Global Academic Collaboration Ranking Chart
 * Target: <div id="ranking-chart"></div>
 * Framework: D3.js v7 + Bulma CSS
 * 特性：完全独立，自带数据，不依赖全局变量
 */

(function() {
    // 1. 将排名所需的数据直接写在模块内部，确保绝对安全
    const COUNTRIES_DATA = [
        {"country": "USA", "cn": "美国", "iso3": "USA", "p11": 137380, "p16": 264560, "r16": 1, "region": "北美", "cee": false, "r11": 1}, 
        {"country": "UNITED KINGDOM", "cn": "英国", "iso3": "GBR", "p11": 29966, "p16": 71470, "r16": 2, "region": "西欧", "cee": false, "r11": 2}, 
        {"country": "AUSTRALIA", "cn": "澳大利亚", "iso3": "AUS", "p11": 25829, "p16": 62277, "r16": 3, "region": "大洋洲", "cee": false, "r11": 3}, 
        {"country": "CANADA", "cn": "加拿大", "iso3": "CAN", "p11": 22117, "p16": 45150, "r16": 4, "region": "北美", "cee": false, "r11": 5}, 
        {"country": "GERMANY (FED REP GER)", "cn": "德国", "iso3": "DEU", "p11": 20930, "p16": 41267, "r16": 5, "region": "西欧", "cee": false, "r11": 6}, 
        {"country": "JAPAN", "cn": "日本", "iso3": "JPN", "p11": 25308, "p16": 38773, "r16": 6, "region": "东亚", "cee": false, "r11": 4}, 
        {"country": "SINGAPORE", "cn": "新加坡", "iso3": "SGP", "p11": 13447, "p16": 26630, "r16": 7, "region": "东南亚", "cee": false, "r11": 8}, 
        {"country": "FRANCE", "cn": "法国", "iso3": "FRA", "p11": 13617, "p16": 26522, "r16": 8, "region": "西欧", "cee": false, "r11": 7}, 
        {"country": "SOUTH KOREA", "cn": "韩国", "iso3": "KOR", "p11": 11676, "p16": 21979, "r16": 9, "region": "东亚", "cee": false, "r11": 9}, 
        {"country": "ITALY", "cn": "意大利", "iso3": "ITA", "p11": 7181, "p16": 16689, "r16": 10, "region": "西欧", "cee": false, "r11": 11}, 
        {"country": "PAKISTAN", "cn": "巴基斯坦", "iso3": "PAK", "p11": 3190, "p16": 16284, "r16": 11, "region": "南亚", "cee": false, "r11": 22}, 
        {"country": "NETHERLANDS", "cn": "荷兰", "iso3": "NLD", "p11": 7325, "p16": 16015, "r16": 12, "region": "西欧", "cee": false, "r11": 10}, 
        {"country": "SWEDEN", "cn": "瑞典", "iso3": "SWE", "p11": 6886, "p16": 14561, "r16": 13, "region": "西欧", "cee": false, "r11": 12}, 
        {"country": "SPAIN", "cn": "西班牙", "iso3": "ESP", "p11": 5870, "p16": 13333, "r16": 14, "region": "西欧", "cee": false, "r11": 13}, 
        {"country": "INDIA", "cn": "印度", "iso3": "IND", "p11": 4458, "p16": 13051, "r16": 15, "region": "南亚", "cee": false, "r11": 16}, 
        {"country": "RUSSIA", "cn": "俄罗斯", "iso3": "RUS", "p11": 5008, "p16": 11963, "r16": 16, "region": "东欧&独联体", "cee": false, "r11": 15}, 
        {"country": "SWITZERLAND", "cn": "瑞士", "iso3": "CHE", "p11": 5349, "p16": 11049, "r16": 17, "region": "西欧", "cee": false, "r11": 14}, 
        {"country": "SAUDI ARABIA", "cn": "沙特阿拉伯", "iso3": "SAU", "p11": 3739, "p16": 10941, "r16": 18, "region": "中东", "cee": false, "r11": 19}, 
        {"country": "DENMARK", "cn": "丹麦", "iso3": "DNK", "p11": 4453, "p16": 10117, "r16": 19, "region": "西欧", "cee": false, "r11": 17}, 
        {"country": "BELGIUM", "cn": "比利时", "iso3": "BEL", "p11": 3912, "p16": 8675, "r16": 20, "region": "西欧", "cee": false, "r11": 18}, 
        {"country": "BRAZIL", "cn": "巴西", "iso3": "BRA", "p11": 3415, "p16": 7195, "r16": 21, "region": "拉丁美洲", "cee": false, "r11": 20}, 
        {"country": "FINLAND", "cn": "芬兰", "iso3": "FIN", "p11": 2995, "p16": 7089, "r16": 22, "region": "西欧", "cee": false, "r11": 23}, 
        {"country": "POLAND", "cn": "波兰", "iso3": "POL", "p11": 3252, "p16": 6866, "r16": 23, "region": "CEE", "cee": true, "r11": 21}, 
        {"country": "NEW ZEALAND", "cn": "新西兰", "iso3": "NZL", "p11": 2518, "p16": 6357, "r16": 24, "region": "大洋洲", "cee": false, "r11": 26}, 
        {"country": "AUSTRIA", "cn": "奥地利", "iso3": "AUT", "p11": 2981, "p16": 6304, "r16": 25, "region": "西欧", "cee": false, "r11": 25}, 
        {"country": "MALAYSIA", "cn": "马来西亚", "iso3": "MYS", "p11": 1757, "p16": 5919, "r16": 26, "region": "东南亚", "cee": false, "r11": 36}, 
        {"country": "NORWAY", "cn": "挪威", "iso3": "NOR", "p11": 2991, "p16": 5887, "r16": 27, "region": "西欧", "cee": false, "r11": 24}, 
        {"country": "IRAN", "cn": "伊朗", "iso3": "IRN", "p11": 1427, "p16": 5659, "r16": 28, "region": "中东", "cee": false, "r11": 39}, 
        {"country": "EGYPT", "cn": "埃及", "iso3": "EGY", "p11": 1314, "p16": 5420, "r16": 29, "region": "中东", "cee": false, "r11": 41}, 
        {"country": "CZECH REPUBLIC", "cn": "捷克", "iso3": "CZE", "p11": 2450, "p16": 5063, "r16": 30, "region": "CEE", "cee": true, "r11": 27}, 
        {"country": "TURKEY", "cn": "土耳其", "iso3": "TUR", "p11": 2228, "p16": 4975, "r16": 31, "region": "中东", "cee": false, "r11": 29}, 
        {"country": "IRELAND", "cn": "爱尔兰", "iso3": "IRL", "p11": 2084, "p16": 4955, "r16": 32, "region": "西欧", "cee": false, "r11": 31}, 
        {"country": "SOUTH AFRICA", "cn": "南非", "iso3": "ZAF", "p11": 2003, "p16": 4865, "r16": 33, "region": "非洲", "cee": false, "r11": 32}, 
        {"country": "PORTUGAL", "cn": "葡萄牙", "iso3": "PRT", "p11": 2229, "p16": 4796, "r16": 34, "region": "西欧", "cee": false, "r11": 28}, 
        {"country": "THAILAND", "cn": "泰国", "iso3": "THA", "p11": 1811, "p16": 4683, "r16": 35, "region": "东南亚", "cee": false, "r11": 35}, 
        {"country": "ISRAEL", "cn": "以色列", "iso3": "ISR", "p11": 1969, "p16": 4448, "r16": 36, "region": "中东", "cee": false, "r11": 33}, 
        {"country": "GREECE", "cn": "希腊", "iso3": "GRC", "p11": 2086, "p16": 4193, "r16": 37, "region": "CEE", "cee": true, "r11": 30}, 
        {"country": "VIETNAM", "cn": "越南", "iso3": "VNM", "p11": 967, "p16": 3731, "r16": 38, "region": "东南亚", "cee": false, "r11": 49}, 
        {"country": "HUNGARY", "cn": "匈牙利", "iso3": "HUN", "p11": 1901, "p16": 3673, "r16": 39, "region": "CEE", "cee": true, "r11": 34}, 
        {"country": "MEXICO", "cn": "墨西哥", "iso3": "MEX", "p11": 1716, "p16": 3436, "r16": 40, "region": "拉丁美洲", "cee": false, "r11": 37}, 
        {"country": "ROMANIA", "cn": "罗马尼亚", "iso3": "ROU", "p11": 1596, "p16": 3124, "r16": 41, "region": "CEE", "cee": true, "r11": 38}, 
        {"country": "CHILE", "cn": "智利", "iso3": "CHL", "p11": 1081, "p16": 2794, "r16": 42, "region": "拉丁美洲", "cee": false, "r11": 44}, 
        {"country": "UKRAINE", "cn": "乌克兰", "iso3": "UKR", "p11": 1226, "p16": 2516, "r16": 43, "region": "东欧&独联体", "cee": false, "r11": 43}, 
        {"country": "COLOMBIA", "cn": "哥伦比亚", "iso3": "COL", "p11": 1343, "p16": 2312, "r16": 44, "region": "拉丁美洲", "cee": false, "r11": 40}, 
        {"country": "QATAR", "cn": "卡塔尔", "iso3": "QAT", "p11": 757, "p16": 2211, "r16": 45, "region": "中东", "cee": false, "r11": 53}, 
        {"country": "UNITED ARAB EMIRATES", "cn": "阿联酋", "iso3": "ARE", "p11": 387, "p16": 2123, "r16": 46, "region": "中东", "cee": false, "r11": 62}, 
        {"country": "SERBIA", "cn": "塞尔维亚", "iso3": "SRB", "p11": 1295, "p16": 1967, "r16": 47, "region": "CEE", "cee": true, "r11": 42}, 
        {"country": "SLOVENIA", "cn": "斯洛文尼亚", "iso3": "SVN", "p11": 1045, "p16": 1920, "r16": 48, "region": "CEE", "cee": true, "r11": 46}, 
        {"country": "ARGENTINA", "cn": "阿根廷", "iso3": "ARG", "p11": 1042, "p16": 1836, "r16": 49, "region": "拉丁美洲", "cee": false, "r11": 47}, 
        {"country": "SLOVAKIA", "cn": "斯洛伐克", "iso3": "SVK", "p11": 896, "p16": 1809, "r16": 50, "region": "CEE", "cee": true, "r11": 52}, 
        {"country": "CROATIA", "cn": "克罗地亚", "iso3": "HRV", "p11": 907, "p16": 1690, "r16": 51, "region": "CEE", "cee": true, "r11": 51}, 
        {"country": "BULGARIA", "cn": "保加利亚", "iso3": "BGR", "p11": 693, "p16": 1621, "r16": 52, "region": "CEE", "cee": true, "r11": 55}, 
        {"country": "ESTONIA", "cn": "爱沙尼亚", "iso3": "EST", "p11": 714, "p16": 1528, "r16": 53, "region": "CEE", "cee": true, "r11": 54}, 
        {"country": "LITHUANIA", "cn": "立陶宛", "iso3": "LTU", "p11": 607, "p16": 1522, "r16": 54, "region": "东欧&独联体", "cee": false, "r11": 56}, 
        {"country": "BELARUS", "cn": "白俄罗斯", "iso3": "BLR", "p11": 977, "p16": 1481, "r16": 55, "region": "东欧&独联体", "cee": false, "r11": 48}, 
        {"country": "NIGERIA", "cn": "尼日利亚", "iso3": "NGA", "p11": 365, "p16": 1446, "r16": 56, "region": "非洲", "cee": false, "r11": 63}, 
        {"country": "INDONESIA", "cn": "印度尼西亚", "iso3": "IDN", "p11": 422, "p16": 1446, "r16": 57, "region": "东南亚", "cee": false, "r11": 61}, 
        {"country": "BANGLADESH", "cn": "孟加拉国", "iso3": "BGD", "p11": 314, "p16": 1428, "r16": 58, "region": "南亚", "cee": false, "r11": 66}, 
        {"country": "ARMENIA", "cn": "亚美尼亚", "iso3": "ARM", "p11": 1063, "p16": 1403, "r16": 59, "region": "东欧&独联体", "cee": false, "r11": 45}, 
        {"country": "REPUBLIC OF GEORGIA", "cn": "格鲁吉亚", "iso3": "GEO", "p11": 938, "p16": 1347, "r16": 60, "region": "东欧&独联体", "cee": false, "r11": 50}
    ];

    const CEE_NAMES = new Set(COUNTRIES_DATA.filter(d => d.cee).map(d => d.cn));
    const formatValue = d3.format(',');
    let currentPeriod = 'p11';
    let resizeTimer;

    // 2. 动态注入结构 (使用 Bulma 原生类名)
    function injectHTML() {
        const container = document.getElementById('ranking-chart');
        if (!container) return;

        container.innerHTML = `
            <div class="box" style="box-shadow: 0 2px 4px rgba(0,0,0,0.05); border: 1px solid #ededed;">
                <div class="level mb-4">
                    <div class="level-left">
                        <div class="content mb-0">
                            <h3 class="title is-4 mb-1" style="font-weight: 600; color: #363636;">全球合作国家排名 (Top 60)</h3>
                            <p class="subtitle is-6 has-text-grey mt-2">
                                中国与各国合作发文量降序 · <span style="color: #d97706; font-weight: 600;">■ 橙色</span> = 中东欧国家
                            </p>
                        </div>
                    </div>
                    <div class="level-right">
                        <div class="buttons has-addons mb-0" id="bar-period-toggle">
                            <button class="button is-small is-link" id="btn-bar-p11">2011–2015</button>
                            <button class="button is-small is-light" id="btn-bar-p16">2016–2020</button>
                        </div>
                    </div>
                </div>
                <div id="bar-wrap" style="width: 100%; position: relative;">
                    <svg id="bar-svg" style="width: 100%; display: block; font-family: 'Inter', sans-serif;"></svg>
                </div>
            </div>
        `;

        // 绑定切换事件
        d3.select('#btn-bar-p11').on('click', function() { switchPeriod('p11', this, '#btn-bar-p16'); });
        d3.select('#btn-bar-p16').on('click', function() { switchPeriod('p16', this, '#btn-bar-p11'); });
    }

    // 3. 按钮切换逻辑
    function switchPeriod(period, activeBtn, inactiveBtnId) {
        if (currentPeriod === period) return;
        currentPeriod = period;
        
        // 切换 Bulma 按钮状态
        d3.select(activeBtn).classed('is-link', true).classed('is-light', false);
        d3.select(inactiveBtnId).classed('is-link', false).classed('is-light', true);
        
        drawChart();
    }

    // 4. 核心绘制函数
    function drawChart() {
        const wrap = document.getElementById('bar-wrap');
        if (!wrap) return;

        // 获取动态宽度，确保 Responsive
        const W = wrap.clientWidth || 800;
        
        // 数据排序
        const sorted = [...COUNTRIES_DATA]
            .sort((a, b) => b[currentPeriod] - a[currentPeriod])
            .slice(0, 60);

        const margin = { top: 10, right: 60, bottom: 30, left: 110 };
        const ROW_H = 22; // 每行高度
        const H = sorted.length * ROW_H + margin.top + margin.bottom;

        const innerW = W - margin.left - margin.right;
        const innerH = H - margin.top - margin.bottom;

        const svg = d3.select('#bar-svg')
            .attr('height', H)
            .attr('viewBox', `0 0 ${W} ${H}`);
            
        svg.selectAll('*').remove();

        // ClipPath 防止柱子动画超出边界
        svg.append('defs').append('clipPath').attr('id', 'academic-bar-clip')
            .append('rect').attr('x', 0).attr('y', 0).attr('width', innerW + 10).attr('height', H);

        const x = d3.scaleLinear().domain([0, sorted[0][currentPeriod]]).range([0, innerW]);
        const y = d3.scaleBand().domain(sorted.map(d => d.cn)).range([0, innerH]).padding(0.25);
        
        const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

        // 绘制柱子 (Smooth Transition)
        g.selectAll('rect.bar')
            .data(sorted, d => d.cn)
            .join('rect').attr('class', 'bar')
            .attr('y', d => y(d.cn))
            .attr('height', y.bandwidth())
            .attr('width', 0)
            .attr('rx', 2)
            .attr('fill', d => d.cee ? '#d97706' : '#2563eb') // Academic 蓝 & 克制的橙色
            .attr('fill-opacity', d => d.cee ? 0.9 : 0.6)
            .transition().duration(800).ease(d3.easeCubicOut)
            .attr('width', d => x(d[currentPeriod]));

        // 排名数字 (最左侧)
        svg.selectAll('text.rank')
            .data(sorted, d => d.cn)
            .join('text').attr('class', 'rank')
            .attr('x', 10)
            .attr('y', d => margin.top + y(d.cn) + y.bandwidth() / 2 + 4)
            .attr('font-size', 11).attr('fill', '#94a3b8').attr('font-weight', 500)
            .text(d => d[currentPeriod === 'p11' ? 'r11' : 'r16']);

        // 国家名称
        svg.selectAll('text.cn-label')
            .data(sorted, d => d.cn)
            .join('text').attr('class', 'cn-label')
            .attr('x', margin.left - 10)
            .attr('y', d => margin.top + y(d.cn) + y.bandwidth() / 2 + 4)
            .attr('text-anchor', 'end')
            .attr('font-size', 12)
            .attr('font-weight', d => CEE_NAMES.has(d.cn) ? 600 : 400)
            .attr('fill', d => CEE_NAMES.has(d.cn) ? '#d97706' : '#4a4a4a')
            .text(d => d.cn);

        // 数值标签 (尾部跟随)
        g.append('g').attr('clip-path', 'url(#academic-bar-clip)')
            .selectAll('text.val-label')
            .data(sorted, d => d.cn)
            .join('text')
            .attr('x', d => x(d[currentPeriod]) + 6)
            .attr('y', d => y(d.cn) + y.bandwidth() / 2 + 4)
            .attr('font-size', 10)
            .attr('fill', '#64748b')
            .text(d => x(d[currentPeriod]) > 30 ? formatValue(d[currentPeriod]) : '');

        // 学术风 X 轴
        const xAxis = g.append('g').attr('transform', `translate(0,${innerH})`)
            .call(d3.axisBottom(x).ticks(5).tickSizeOuter(0).tickFormat(d => d >= 1000 ? d3.format('.0s')(d) : d));
            
        xAxis.select('.domain').attr('stroke', '#e2e8f0');
        xAxis.selectAll('line').attr('stroke', '#e2e8f0');
        xAxis.selectAll('text').attr('fill', '#64748b').attr('font-size', 11);

        // 交互：透明覆盖层捕捉 Hover，并做防御性检查
        svg.selectAll('rect.overlay')
            .data(sorted, d => d.cn)
            .join('rect').attr('class', 'overlay')
            .attr('y', d => margin.top + y(d.cn))
            .attr('width', W).attr('height', y.bandwidth())
            .attr('fill', 'transparent').attr('style', 'cursor: pointer;')
            .on('mouseover', function(e, d) {
                // Focus context
                svg.selectAll('rect.bar').attr('fill-opacity', b => b.cn === d.cn ? 1 : 0.15);
                // 兼容全局 Tooltip，如果全局没加载出来就不报错
                if(window.showTooltip) window.showTooltip(e, d);
            })
            .on('mousemove', function(e) {
                if(window.moveTooltip) window.moveTooltip(e);
            })
            .on('mouseout', function() {
                // Reset context
                svg.selectAll('rect.bar').attr('fill-opacity', b => b.cee ? 0.9 : 0.6);
                if(window.hideTooltip) window.hideTooltip();
            });
    }

    // 5. 初始化与监听器
    document.addEventListener('DOMContentLoaded', () => {
        injectHTML();
        
        // 延迟一点点绘制，确保 DOM 已经完全计算好宽度
        setTimeout(() => {
            drawChart();
        }, 50);

        // 监听容器宽度变化，实现真正的响应式 (防抖处理)
        const resizeObserver = new ResizeObserver(() => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                drawChart();
            }, 150);
        });
        
        const wrap = document.getElementById('ranking-chart');
        if (wrap) resizeObserver.observe(wrap);
    });

})();