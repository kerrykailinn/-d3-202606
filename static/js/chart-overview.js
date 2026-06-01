/**
 * Global Overview Map & Core Data Setup
 * Target: <div id="overview-chart"></div>
 * Framework: D3.js v7 + TopoJSON + Bulma CSS
 */

(function() {
    // =========================================================
    // 1. 全局数据与格式化工具 (供全站其他图表共用)
    // =========================================================
    window.RAW_DATA = [
        {"country": "USA", "cn": "美国", "iso3": "USA", "num": "840", "p11": 137380, "p16": 264560, "r16": 1, "region": "北美", "cee": false, "r11": 1}, 
        {"country": "UNITED KINGDOM", "cn": "英国", "iso3": "GBR", "num": "826", "p11": 29966, "p16": 71470, "r16": 2, "region": "西欧", "cee": false, "r11": 2}, 
        {"country": "AUSTRALIA", "cn": "澳大利亚", "iso3": "AUS", "num": "036", "p11": 25829, "p16": 62277, "r16": 3, "region": "大洋洲", "cee": false, "r11": 3}, 
        {"country": "GERMANY (FED REP GER)", "cn": "德国", "iso3": "DEU", "num": "276", "p11": 20930, "p16": 41267, "r16": 5, "region": "西欧", "cee": false, "r11": 6}, 
        {"country": "POLAND", "cn": "波兰", "iso3": "POL", "num": "616", "p11": 3252, "p16": 6866, "r16": 23, "region": "CEE", "cee": true, "r11": 21}, 
        {"country": "CZECH REPUBLIC", "cn": "捷克", "iso3": "CZE", "num": "203", "p11": 2450, "p16": 5063, "r16": 30, "region": "CEE", "cee": true, "r11": 27},
        {"country": "GREECE", "cn": "希腊", "iso3": "GRC", "num": "300", "p11": 2086, "p16": 4193, "r16": 37, "region": "CEE", "cee": true, "r11": 30},
        {"country": "HUNGARY", "cn": "匈牙利", "iso3": "HUN", "num": "348", "p11": 1901, "p16": 3673, "r16": 39, "region": "CEE", "cee": true, "r11": 34},
        {"country": "ROMANIA", "cn": "罗马尼亚", "iso3": "ROU", "num": "642", "p11": 1596, "p16": 3124, "r16": 41, "region": "CEE", "cee": true, "r11": 38},
        {"country": "SERBIA", "cn": "塞尔维亚", "iso3": "SRB", "num": "688", "p11": 1295, "p16": 1967, "r16": 47, "region": "CEE", "cee": true, "r11": 42}
        // 💡 记得在这里粘贴完整的 COUNTRIES 数组数据，上面是为了演示做了截断
    ];

    window.COUNTRIES = window.RAW_DATA;
    window.CEE_COUNTRIES = window.COUNTRIES.filter(d => d.cee);
    window.CEE_NAMES = new Set(window.CEE_COUNTRIES.map(d => d.cn));
    
    // 用于地图拓扑数据与业务数据匹配的字典
    window.dataByNum = {};
    window.COUNTRIES.forEach(d => { if(d.num) window.dataByNum[d.num] = d; });
    window.fmt = d3.format(',');

    // =========================================================
    // 2. 动态注入全局 Tooltip (统一全站学术风交互)
    // =========================================================
    function initGlobalTooltip() {
        if (document.getElementById('academic-tooltip')) return;
        const tt = document.createElement('div');
        tt.id = 'academic-tooltip';
        tt.style.cssText = `
            position: fixed; display: none; pointer-events: none; z-index: 9999;
            background: rgba(25, 30, 36, 0.95); color: #fff; border-radius: 6px;
            padding: 12px 16px; font-size: 13px; line-height: 1.6;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15); max-width: 260px;
            font-family: 'Inter', system-ui, sans-serif;
        `;
        document.body.appendChild(tt);

        window.showTooltip = function(e, d) {
            tt.innerHTML = `
                <div style="font-weight: 700; font-size: 14px; margin-bottom: 6px; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 4px;">
                    ${d.cn} <span style="opacity:0.6; font-weight:400; font-size:12px; margin-left:4px;">${d.country}</span>
                </div>
                <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                    <span style="color:rgba(255,255,255,0.6)">区域</span><span>${d.region}</span>
                </div>
                <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                    <span style="color:rgba(255,255,255,0.6)">2011–15 合作</span><span>${window.fmt(d.p11)} 篇</span>
                </div>
                <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                    <span style="color:rgba(255,255,255,0.6)">2016–20 合作</span><span>${window.fmt(d.p16)} 篇</span>
                </div>
                <div style="display:flex; justify-content:space-between; margin-bottom:2px;">
                    <span style="color:rgba(255,255,255,0.6)">最新全球排名</span><span style="font-weight:600; color:#93c5fd;">#${d.r16}</span>
                </div>
                ${d.cee ? `<div style="display:inline-block; background:#d97706; color:#fff; border-radius:3px; padding:2px 6px; font-size:11px; font-weight:600; margin-top:8px;">中东欧国家</div>` : ''}
            `;
            tt.style.display = 'block';
            window.moveTooltip(e);
        };

        window.moveTooltip = function(e) {
            let x = e.clientX + 16, y = e.clientY + 16;
            if (x + 260 > window.innerWidth) x = e.clientX - 276;
            if (y + 160 > window.innerHeight) y = e.clientY - 176;
            tt.style.left = x + 'px'; tt.style.top = y + 'px';
        };

        window.hideTooltip = function() {
            tt.style.display = 'none';
        };
    }

    // =========================================================
    // 3. 动态加载地图依赖 TopoJSON
    // =========================================================
    function loadTopojson() {
        if (window.topojson) return Promise.resolve();
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = "https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js";
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }

    // =========================================================
    // 4. 全球概览地图主逻辑
    // =========================================================
    let currentPeriod = 'p11';
    let resizeTimer;
    let worldGeoData = null; // 缓存地图拓扑数据

    function injectHTML() {
        const container = document.getElementById('overview-chart');
        if (!container) return;

        container.innerHTML = `
            <div class="box" style="box-shadow: 0 2px 4px rgba(0,0,0,0.05); border: 1px solid #ededed;">
                <nav class="level mb-5 is-mobile" id="map-stats-container" style="background: #f8fafc; padding: 16px; border-radius: 8px; border-left: 4px solid #2563eb;">
                    </nav>

                <div class="level mb-4 mt-5">
                    <div class="level-left">
                        <div class="content mb-0">
                            <h3 class="title is-4 mb-1" style="font-weight: 600; color: #363636;">中国全球合作版图</h3>
                            <p class="subtitle is-6 has-text-grey mt-2">
                                气泡大小 ∝ 合作发文量 (对数尺度) · <span style="color:#d97706; font-weight:600;">橙色边框</span> = 中东欧17国
                            </p>
                        </div>
                    </div>
                    <div class="level-right">
                        <div class="buttons has-addons mb-0">
                            <button class="button is-small is-link" id="btn-map-p11">2011–2015</button>
                            <button class="button is-small is-light" id="btn-map-p16">2016–2020</button>
                        </div>
                    </div>
                </div>

                <div id="map-wrap" style="width: 100%; position: relative;">
                    <svg id="map-svg" style="width: 100%; display: block;"></svg>
                    <div id="map-legend" style="position: absolute; bottom: 16px; left: 16px; background: rgba(255,255,255,0.9); padding: 10px 14px; border-radius: 6px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); font-size: 12px; border: 1px solid #e2e8f0; pointer-events: none;">
                    </div>
                </div>
            </div>
        `;

        d3.select('#btn-map-p11').on('click', function() { switchPeriod('p11', this, '#btn-map-p16'); });
        d3.select('#btn-map-p16').on('click', function() { switchPeriod('p16', this, '#btn-map-p11'); });
    }

    function updateStats() {
        const total = d3.sum(window.COUNTRIES, d => d[currentPeriod]);
        const ceeTot = d3.sum(window.CEE_COUNTRIES, d => d[currentPeriod]);
        const pct = (ceeTot / total * 100).toFixed(2);
        const ceeTop = window.CEE_COUNTRIES.reduce((a,b) => b[currentPeriod] > a[currentPeriod] ? b : a);
        const label = currentPeriod === 'p11' ? '2011–2015' : '2016–2020';

        const statsContainer = document.getElementById('map-stats-container');
        if(!statsContainer) return;

        statsContainer.innerHTML = `
            <div class="level-item has-text-centered">
                <div>
                    <p class="heading" style="color: #64748b; margin-bottom: 4px;">全球总量 (${label})</p>
                    <p class="title" style="color: #1e293b;">${window.fmt(total)} <span style="font-size:0.5em; font-weight:400; color:#94a3b8;">篇</span></p>
                </div>
            </div>
            <div class="level-item has-text-centered">
                <div>
                    <p class="heading" style="color: #b45309; margin-bottom: 4px;">中东欧总量 (${label})</p>
                    <p class="title" style="color: #d97706;">${window.fmt(ceeTot)} <span style="font-size:0.5em; font-weight:400; color:#d97706; opacity:0.6;">篇</span></p>
                </div>
            </div>
            <div class="level-item has-text-centered">
                <div>
                    <p class="heading" style="color: #b45309; margin-bottom: 4px;">中东欧占比</p>
                    <p class="title" style="color: #d97706;">${pct} <span style="font-size:0.5em; font-weight:400; color:#d97706; opacity:0.6;">%</span></p>
                </div>
            </div>
            <div class="level-item has-text-centered">
                <div>
                    <p class="heading" style="color: #64748b; margin-bottom: 4px;">区域领头羊</p>
                    <p class="title" style="color: #1e293b;">${ceeTop.cn} <span style="font-size:0.5em; font-weight:400; color:#3b82f6;">#${ceeTop[currentPeriod==='p11'?'r11':'r16']}</span></p>
                </div>
            </div>
        `;
    }

    function switchPeriod(period, activeBtn, inactiveBtnId) {
        if (currentPeriod === period) return;
        currentPeriod = period;
        d3.select(activeBtn).classed('is-link', true).classed('is-light', false);
        d3.select(inactiveBtnId).classed('is-link', false).classed('is-light', true);
        
        updateStats();
        drawMap(); // 重绘地图数据
    }

    async function drawMap() {
        const wrap = document.getElementById('map-wrap');
        if (!wrap) return;

        // 加载数据 (只在首次加载)
        if (!worldGeoData) {
            await loadTopojson();
            const world = await d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json');
            worldGeoData = topojson.feature(world, world.objects.countries);
        }

        const W = wrap.clientWidth || 900;
        const H = Math.round(W * 0.52); // 保持学术地图比例

        const svg = d3.select('#map-svg')
            .attr('viewBox', `0 0 ${W} ${H}`)
            .style('height', H + 'px');
            
        // 投影设置
        const projection = d3.geoNaturalEarth1().scale(W / 6.2).translate([W/2, H/2]);
        const path = d3.geoPath().projection(projection);

        // 提取非零数据构建对数比例尺
        const vals = window.COUNTRIES.map(d => d[currentPeriod]).filter(v => v > 0);
        const ext = d3.extent(vals);
        const colorScale = d3.scaleSequentialLog(d3.interpolateBlues).domain(ext);
        const bubbleScale = d3.scaleSqrt().domain([0, d3.max(vals)]).range([0, W * 0.022]);

        // 1. 经纬网 (学术风浅灰色)
        if(svg.select('.graticule').empty()) {
            svg.append('path').datum(d3.geoGraticule()())
                .attr('class', 'graticule').attr('d', path)
                .attr('fill', 'none').attr('stroke', '#e2e8f0').attr('stroke-width', 0.5);
        } else {
            svg.select('.graticule').attr('d', path);
        }

        // 2. 国家底图
        svg.selectAll('g.countries').data([0]).join('g').attr('class', 'countries')
            .selectAll('path.country-path')
            .data(worldGeoData.features)
            .join('path').attr('class', 'country-path')
            .attr('d', path)
            .attr('fill', f => {
                const d = window.dataByNum[f.id];
                return (d && d[currentPeriod] > 0) ? colorScale(d[currentPeriod]) : '#f1f5f9';
            })
            .attr('stroke', f => window.dataByNum[f.id]?.cee ? '#d97706' : '#ffffff')
            .attr('stroke-width', f => window.dataByNum[f.id]?.cee ? 1.5 : 0.4)
            .style('transition', 'fill 0.6s ease')
            .on('mouseover', function(e, f) {
                const d = window.dataByNum[f.id];
                if (!d || d[currentPeriod] === 0) return;
                d3.select(this).attr('stroke', '#1e40af').attr('stroke-width', d.cee ? 2.5 : 1.5).raise();
                window.showTooltip(e, d);
            })
            .on('mousemove', window.moveTooltip)
            .on('mouseout', function(e, f) {
                const d = window.dataByNum[f.id]; if (!d) return;
                d3.select(this).attr('stroke', d.cee ? '#d97706' : '#ffffff').attr('stroke-width', d.cee ? 1.5 : 0.4);
                window.hideTooltip();
            });

        // 3. 中东欧专属气泡
        const ceeFeatures = worldGeoData.features.filter(f => window.dataByNum[f.id]?.cee);
        svg.selectAll('g.bubbles').data([0]).join('g').attr('class', 'bubbles')
            .selectAll('circle.bubble')
            .data(ceeFeatures)
            .join('circle').attr('class', 'bubble')
            .attr('cx', f => path.centroid(f)[0])
            .attr('cy', f => path.centroid(f)[1])
            .attr('fill', '#f59e0b')
            .attr('fill-opacity', 0.55)
            .attr('stroke', '#b45309')
            .attr('stroke-width', 1)
            .attr('pointer-events', 'none')
            .transition().duration(600)
            .attr('r', f => bubbleScale(window.dataByNum[f.id][currentPeriod]));

        // 4. 更新图例
        updateLegend(ext, colorScale);
    }

    function updateLegend(ext, colorScale) {
        const legendDiv = document.getElementById('map-legend');
        if (!legendDiv) return;

        legendDiv.innerHTML = `
            <div style="font-weight: 600; color: #334155; margin-bottom: 8px;">合作发文量 (篇)</div>
            <div style="display:flex; align-items:center; margin-bottom: 8px;">
                <canvas id="cg-canvas" width="140" height="10" style="border-radius: 2px;"></canvas>
                <span style="margin-left: 8px; color: #64748b;">${window.fmt(Math.round(ext[0]))} – ${window.fmt(Math.round(ext[1]))}</span>
            </div>
            <div style="display:flex; align-items:center;">
                <div style="width: 14px; height: 14px; border: 2px solid #d97706; border-radius: 2px; margin-right: 6px;"></div>
                <span style="color: #64748b;">中东欧国家</span>
            </div>
        `;

        const canvas = document.getElementById('cg-canvas');
        if(canvas) {
            const ctx = canvas.getContext('2d');
            for (let i = 0; i < 140; i++) {
                const v = Math.exp(Math.log(ext[0]) + (i / 139) * (Math.log(ext[1]) - Math.log(ext[0])));
                ctx.fillStyle = colorScale(v);
                ctx.fillRect(i, 0, 1, 10);
            }
        }
    }

    // =========================================================
    // 5. 初始化与生命周期管理
    // =========================================================
    document.addEventListener('DOMContentLoaded', () => {
        initGlobalTooltip();
        injectHTML();
        updateStats();
        
        setTimeout(() => {
            drawMap();
        }, 50);

        // ResizeObserver 实现真正的地图响应式缩放
        const resizeObserver = new ResizeObserver(() => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                if (worldGeoData) drawMap();
            }, 150);
        });
        
        const wrap = document.getElementById('overview-chart');
        if (wrap) resizeObserver.observe(wrap);
    });

})();