/**
 * CEE Focus Linked Map, Bar Chart & Trend
 * Target: <div id="trend-chart"></div>
 * Framework: D3.js v7 + TopoJSON
 */

(function() {
    const CEE_DATA = [
        {"country": "POLAND", "cn": "波兰", "iso3": "POL", "p11": 3252, "p16": 6866}, 
        {"country": "CZECH REPUBLIC", "cn": "捷克", "iso3": "CZE", "p11": 2450, "p16": 5063},
        {"country": "GREECE", "cn": "希腊", "iso3": "GRC", "p11": 2086, "p16": 4193},
        {"country": "HUNGARY", "cn": "匈牙利", "iso3": "HUN", "p11": 1901, "p16": 3673},
        {"country": "ROMANIA", "cn": "罗马尼亚", "iso3": "ROU", "p11": 1596, "p16": 3124},
        {"country": "SERBIA", "cn": "塞尔维亚", "iso3": "SRB", "p11": 1295, "p16": 1967},
        {"country": "SLOVENIA", "cn": "斯洛文尼亚", "iso3": "SVN", "p11": 1045, "p16": 1920},
        {"country": "SLOVAKIA", "cn": "斯洛伐克", "iso3": "SVK", "p11": 896, "p16": 1809},
        {"country": "CROATIA", "cn": "克罗地亚", "iso3": "HRV", "p11": 907, "p16": 1690},
        {"country": "BULGARIA", "cn": "保加利亚", "iso3": "BGR", "p11": 693, "p16": 1621},
        {"country": "ESTONIA", "cn": "爱沙尼亚", "iso3": "EST", "p11": 714, "p16": 1528},
        {"country": "LATVIA", "cn": "拉脱维亚", "iso3": "LVA", "p11": 97, "p16": 1028},
        {"country": "MACEDONIA", "cn": "马其顿", "iso3": "MKD", "p11": 70, "p16": 178},
        {"country": "MONTENEGRO", "cn": "黑山", "iso3": "MNE", "p11": 11, "p16": 129},
        {"country": "BOSNIA & HERZEGOVINA", "cn": "波黑", "iso3": "BIH", "p11": 17, "p16": 90},
        {"country": "ALBANIA", "cn": "阿尔巴尼亚", "iso3": "ALB", "p11": 6, "p16": 71},
        {"country": "KOSOVO", "cn": "科索沃", "iso3": "XKX", "p11": 1, "p16": 17}
    ];

    const TREND_DATA = [
        {"year": 2011, "cee": 1046}, {"year": 2012, "cee": 1367}, {"year": 2013, "cee": 1610}, 
        {"year": 2014, "cee": 1843}, {"year": 2015, "cee": 2111}, {"year": 2016, "cee": 2533}, 
        {"year": 2017, "cee": 2782}, {"year": 2018, "cee": 3342}, {"year": 2019, "cee": 4260}, 
        {"year": 2020, "cee": 4791}
    ];

    let currentPeriod = 'p11';
    let linkedMapFeatures = null;
    let resizeTimer;
    const formatVal = d3.format(',');

    function injectHTML() {
        const container = document.getElementById('trend-chart');
        if (!container) return;

        container.innerHTML = `
            <div class="box mb-5" style="border-left: 4px solid #d97706; padding: 1.25rem;">
                <h3 style="font-size: 1.1rem; font-weight: 700; color: #363636; margin: 0 0 8px 0; line-height:1.2;">为什么要单独看中东欧？</h3>
                <p style="margin: 0; font-size: 0.95rem; color: #7a7a7a; line-height: 1.6;">中东欧17国作为一个地理政治整体，其合作量显著增长（+122%）。悬停下方地图或条形图，可实现双向高亮联动。</p>
            </div>

            <div class="columns is-desktop">
                <div class="column is-two-thirds">
                    <div class="box h-100" style="padding: 1.25rem;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
                            <h3 style="font-size: 1.1rem; font-weight: 700; color:#363636; margin:0;">中东欧区域定位</h3>
                            <div class="buttons has-addons mb-0">
                                <button class="button is-small is-warning" id="btn-lnk-p11">2011–2015</button>
                                <button class="button is-small is-light" id="btn-lnk-p16">2016–2020</button>
                            </div>
                        </div>
                        <div id="linked-map-wrap" style="width: 100%;"><svg id="linked-map-svg" style="display:block; width:100%;"></svg></div>
                    </div>
                </div>
                <div class="column is-one-third">
                    <div class="box h-100" style="padding: 1.25rem;">
                        <h3 style="font-size: 1.1rem; font-weight: 700; color: #363636; margin: 0 0 16px 0;">内部合作量排名</h3>
                        <div id="cee-bar-wrap" style="width: 100%;"><svg id="cee-bar-svg" style="display:block; width:100%;"></svg></div>
                    </div>
                </div>
            </div>

            <div class="box mt-2" style="padding: 1.5rem;">
                <div style="margin-bottom:20px;">
                    <h3 style="font-size: 1.25rem; font-weight: 700; color: #363636; margin: 0 0 4px 0; line-height:1.2;">年度合作量趋势</h3>
                    <p style="margin: 0; font-size: 0.9rem; color: #7a7a7a;">合作论文总量 (2011–2020)</p>
                </div>
                <div id="trend-line-wrap" style="width: 100%;"><svg id="trend-svg" style="display:block; width:100%;"></svg></div>
            </div>
        `;

        d3.select('#btn-lnk-p11').on('click', function() { switchPeriod('p11', this, '#btn-lnk-p16'); });
        d3.select('#btn-lnk-p16').on('click', function() { switchPeriod('p16', this, '#btn-lnk-p11'); });
    }

    function switchPeriod(period, activeBtn, inactiveBtnId) {
        if (currentPeriod === period) return;
        currentPeriod = period;
        d3.select(activeBtn).classed('is-warning', true).classed('is-light', false);
        d3.select(inactiveBtnId).classed('is-warning', false).classed('is-light', true);
        drawLinkedMap(); drawCEEBar();
    }

    async function loadDataAndDraw() {
        if (!window.topojson) {
            await new Promise(r => {
                const s = document.createElement('script');
                s.src = "https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js";
                s.onload = r; document.head.appendChild(s);
            });
        }
        const world = await d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json');
        linkedMapFeatures = topojson.feature(world, world.objects.countries).features;
        drawLinkedMap(); drawCEEBar(); drawTrendChart();
    }

    function drawLinkedMap() {
        const wrap = document.getElementById('linked-map-wrap');
        if (!wrap || !linkedMapFeatures) return;
        const W = wrap.clientWidth; const H = W * 0.7; 
        const svg = d3.select('#linked-map-svg').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
        svg.selectAll('*').remove();

        const ceeIsos = new Set(CEE_DATA.map(d => d.iso3));
        const ceeFeatures = linkedMapFeatures.filter(f => f.id && ceeIsos.has(isoMapping(f.id)));
        const proj = d3.geoMercator().fitExtent([[10, 10], [W - 10, H - 10]], { type: 'FeatureCollection', features: ceeFeatures });
        const path = d3.geoPath().projection(proj);

        const vals = CEE_DATA.map(d => d[currentPeriod]);
        const cScale = d3.scaleSequentialLog(d3.interpolateOranges).domain(d3.extent(vals));

        svg.append('rect').attr('width', W).attr('height', H).attr('fill', '#f8fafc').attr('rx', 8);
        svg.selectAll('path.lm-country').data(linkedMapFeatures).join('path').attr('class', 'lm-country').attr('data-iso', f => isoMapping(f.id)).attr('d', path)
            .attr('fill', f => {
                const iso = isoMapping(f.id); const d = CEE_DATA.find(x => x.iso3 === iso);
                return d ? cScale(Math.max(d[currentPeriod], vals[0])) : '#e2e8f0';
            })
            .attr('stroke', f => ceeIsos.has(isoMapping(f.id)) ? '#b45309' : '#cbd5e1')
            .style('cursor', f => ceeIsos.has(isoMapping(f.id)) ? 'pointer' : 'default')
            .on('mouseover', function(e, f) { const iso = isoMapping(f.id); if (ceeIsos.has(iso)) highlight(iso); })
            .on('mouseout', clearHighlight);
    }

    function drawCEEBar() {
        const wrap = document.getElementById('cee-bar-wrap');
        if (!wrap) return;
        const W = wrap.clientWidth; const sorted = [...CEE_DATA].sort((a,b) => b[currentPeriod] - a[currentPeriod]);
        const ROW_H = 24; const H = sorted.length * ROW_H + 20;

        const svg = d3.select('#cee-bar-svg').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
        svg.selectAll('*').remove();

        const margin = { left: 60, right: 40 }; const innerW = W - margin.left - margin.right;
        const x = d3.scaleLinear().domain([0, sorted[0][currentPeriod]]).range([0, innerW]);
        const y = d3.scaleBand().domain(sorted.map(d => d.cn)).range([0, sorted.length * ROW_H]).padding(0.2);
        const g = svg.append('g').attr('transform', `translate(${margin.left}, 10)`);

        g.selectAll('rect.cbar').data(sorted).join('rect').attr('class', 'cbar').attr('data-iso', d => d.iso3)
            .attr('y', d => y(d.cn)).attr('height', y.bandwidth()).attr('width', d => x(d[currentPeriod])).attr('fill', '#d97706').attr('rx', 2);
        g.selectAll('text.cval').data(sorted).join('text').attr('x', d => x(d[currentPeriod]) + 4).attr('y', d => y(d.cn) + y.bandwidth()/2 + 4)
            .attr('font-size', 11).attr('fill', '#64748b').text(d => formatVal(d[currentPeriod]));

        g.append('g').call(d3.axisLeft(y).tickSizeOuter(0)).select('.domain').remove();
        g.selectAll('rect.hover-layer').data(sorted).join('rect').attr('y', d => y(d.cn)).attr('x', -margin.left)
            .attr('width', W).attr('height', y.bandwidth()).attr('fill', 'transparent').style('cursor', 'pointer')
            .on('mouseover', (e, d) => highlight(d.iso3)).on('mouseout', clearHighlight);
    }

    function drawTrendChart() {
        const wrap = document.getElementById('trend-line-wrap');
        if (!wrap) return;
        
        const W = wrap.clientWidth; 
        const margin = { top: 20, right: 40, bottom: 40, left: 60 }; 
        const H = 260; 
        
        const svg = d3.select('#trend-svg').attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
        svg.selectAll('*').remove();

        const innerW = W - margin.left - margin.right; 
        const innerH = H - margin.top - margin.bottom;
        const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

        const x = d3.scaleLinear().domain([2011, 2020]).range([0, innerW]);
        const y = d3.scaleLinear().domain([0, d3.max(TREND_DATA, d => d.cee) * 1.1]).range([innerH, 0]);

        g.append('path').datum(TREND_DATA).attr('fill', '#fef3c7').attr('fill-opacity', 0.6)
            .attr('d', d3.area().x(d => x(d.year)).y0(innerH).y1(d => y(d.cee)).curve(d3.curveMonotoneX));
            
        g.append('path').datum(TREND_DATA).attr('fill', 'none').attr('stroke', '#d97706').attr('stroke-width', 3)
            .attr('d', d3.line().x(d => x(d.year)).y(d => y(d.cee)).curve(d3.curveMonotoneX));
            
        g.selectAll('circle').data(TREND_DATA).join('circle').attr('cx', d => x(d.year)).attr('cy', d => y(d.cee))
            .attr('r', 4).attr('fill', '#fff').attr('stroke', '#d97706').attr('stroke-width', 2);

        g.append('g').attr('transform', `translate(0,${innerH})`).call(d3.axisBottom(x).tickFormat(d3.format('d')).tickSizeOuter(0))
            .select('.domain').attr('stroke', '#e2e8f0');
            
        g.append('g').call(d3.axisLeft(y).ticks(5).tickSizeOuter(0)).select('.domain').remove();
    }

    function highlight(iso3) {
        d3.selectAll('#cee-bar-svg rect.cbar').attr('fill-opacity', b => b.iso3 === iso3 ? 1 : 0.2);
        d3.selectAll('#linked-map-svg path.lm-country').attr('fill-opacity', function() { return d3.select(this).attr('data-iso') === iso3 ? 1 : 0.4; });
    }
    function clearHighlight() {
        d3.selectAll('#cee-bar-svg rect.cbar').attr('fill-opacity', 1); d3.selectAll('#linked-map-svg path.lm-country').attr('fill-opacity', 1);
    }
    function isoMapping(numStr) {
        const map = {"616":"POL","203":"CZE","300":"GRC","348":"HUN","642":"ROU","688":"SRB","705":"SVN","703":"SVK","191":"HRV","100":"BGR","233":"EST","428":"LVA","807":"MKD","499":"MNE","070":"BIH","008":"ALB","383":"XKX"};
        return map[numStr] || null;
    }

    document.addEventListener('DOMContentLoaded', () => {
        injectHTML();
        loadDataAndDraw();
        const resizeObserver = new ResizeObserver(() => {
            clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { drawLinkedMap(); drawCEEBar(); drawTrendChart(); }, 150);
        });
        const wrap = document.getElementById('trend-chart'); if (wrap) resizeObserver.observe(wrap);
    });
})();