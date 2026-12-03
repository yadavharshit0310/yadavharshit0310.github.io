/* Harshit Yadav portfolio: interactions */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;

  /* ---------------- toast ---------------- */
  var toastEl = $('#toast'), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  /* ---------------- theme ---------------- */
  var themeBtn = $('#theme-toggle');
  function syncTheme() {
    var blue = root.dataset.theme === 'blueprint';
    themeBtn.setAttribute('aria-pressed', String(blue));
    themeBtn.querySelector('.tool-label').textContent = blue ? 'Whiteprint' : 'Blueprint';
  }
  function toggleTheme() {
    root.dataset.theme = root.dataset.theme === 'blueprint' ? 'whiteprint' : 'blueprint';
    try { localStorage.setItem('hy-theme', root.dataset.theme); } catch (e) {}
    syncTheme();
  }
  themeBtn.addEventListener('click', toggleTheme);
  syncTheme();

  /* ---------------- progress, active sheet, title block ---------------- */
  var bar = $('#progress-bar');
  var sheets = $$('.sheet[data-sheet]');
  var navLinks = $$('.topnav a');
  window.addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
  }, { passive: true });

  function setActive(sec) {
    $('#tb-no').textContent = sec.dataset.sheet;
    $('#tb-title').textContent = sec.dataset.title;
    navLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + sec.id); });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) setActive(e.target); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sheets.forEach(function (s) { io.observe(s); });
  }

  /* ---------------- copy email ---------------- */
  function copyEmail() {
    var email = 'harshity@vt.edu';
    if (navigator.clipboard) {
      navigator.clipboard.writeText(email).then(function () { toast('Email copied: ' + email); },
        function () { toast(email); });
    } else { toast(email); }
  }
  $('#copy-email').addEventListener('click', copyEmail);

  /* ---------------- sheet index (palette) ---------------- */
  var palette = $('#palette'), pInput = $('#palette-input'), pList = $('#palette-list');
  var items = sheets.map(function (s) {
    return { label: s.dataset.title, hint: s.dataset.sheet, run: function () { s.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); } };
  }).concat([
    { label: 'Switch blueprint or whiteprint', hint: 'Theme', run: toggleTheme },
    { label: 'Download CV', hint: 'PDF', run: function () { var a = document.createElement('a'); a.href = 'files/Harshit_Yadav_CV.pdf'; a.download = ''; a.click(); } },
    { label: 'Copy email address', hint: 'Contact', run: copyEmail },
    { label: 'Show the knowledge graph', hint: 'Cover', run: function () { setView('graph'); $('#plate').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); } }
  ]);
  var filtered = items, sel = 0;
  function renderPalette() {
    var q = pInput.value.trim().toLowerCase();
    filtered = items.filter(function (i) { return !q || (i.label + ' ' + i.hint).toLowerCase().indexOf(q) > -1; });
    if (sel >= filtered.length) sel = 0;
    pList.innerHTML = '';
    filtered.forEach(function (it, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === sel));
      li.innerHTML = '<span></span><small></small>';
      li.firstChild.textContent = it.label;
      li.lastChild.textContent = it.hint;
      li.addEventListener('click', function () { choose(i); });
      li.addEventListener('mousemove', function () { if (sel !== i) { sel = i; renderPalette(); } });
      pList.appendChild(li);
    });
    if (!filtered.length) pList.innerHTML = '<li aria-disabled="true"><span>No sheet matches that. Try “teaching” or “CV”.</span></li>';
  }
  function choose(i) { var it = filtered[i]; palette.close(); if (it) it.run(); }
  function openPalette() {
    if (palette.open) return;
    pInput.value = ''; sel = 0; renderPalette();
    if (palette.showModal) palette.showModal(); else palette.setAttribute('open', '');
    pInput.focus();
  }
  pInput.addEventListener('input', function () { sel = 0; renderPalette(); });
  pInput.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(filtered.length, 1); renderPalette(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + filtered.length) % Math.max(filtered.length, 1); renderPalette(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
  });
  palette.addEventListener('click', function (e) { if (e.target === palette) palette.close(); });
  $('#index-open').addEventListener('click', openPalette);
  $('#titleblock').addEventListener('click', openPalette);
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); }
  });

  /* ---------------- building → knowledge graph ---------------- */
  var svg = $('#building'), NS = 'http://www.w3.org/2000/svg';
  var nodes = {
    ahu:    { label: 'AHU-1', type: 'Air handling unit', kind: 'equipment', anchor: [620, 70],  pos: [560, 190] },
    pump:   { label: 'P-1', type: 'Chilled water pump', kind: 'equipment', anchor: [182, 352], pos: [330, 200] },
    panel:  { label: 'EP-1', type: 'Electrical panel', kind: 'equipment', anchor: [717, 343], pos: [190, 110] },
    vav:    { label: 'VAV-2', type: 'Terminal unit', kind: 'equipment', anchor: [447, 216], pos: [720, 110] },
    door:   { label: 'Door 101', type: 'Main entrance door', kind: 'element', anchor: [450, 345], pos: [150, 330] },
    stair:  { label: 'Stair 1', type: 'Stair', kind: 'element', anchor: [655, 244], pos: [510, 375] },
    l1:     { label: 'Level 1', type: 'Space', kind: 'space', anchor: [450, 335], pos: [330, 345] },
    l2:     { label: 'Level 2', type: 'Space', kind: 'space', anchor: [450, 245], pos: [815, 245] },
    l3:     { label: 'Level 3', type: 'Space', kind: 'space', anchor: [450, 155], pos: [680, 330] },
    manual: { label: 'O&M manual', type: 'Document', kind: 'doc', anchor: [450, 40], pos: [450, 52] }
  };
  var edges = [
    ['panel', 'pump', 'powers'], ['panel', 'ahu', 'powers'], ['pump', 'ahu', 'supplies chilled water to'],
    ['ahu', 'vav', 'supplies air to'], ['vav', 'l2', 'serves'], ['ahu', 'l3', 'serves'],
    ['door', 'l1', 'opens into'], ['stair', 'l1', 'connects'], ['stair', 'l2', 'connects'], ['stair', 'l3', 'connects'],
    ['manual', 'ahu', 'documents'], ['manual', 'pump', 'documents'], ['manual', 'panel', 'documents']
  ];
  var questions = {
    pump:   { q: 'Which floors lose cooling if P-1 fails?', path: [['pump', 'ahu'], ['ahu', 'vav'], ['vav', 'l2'], ['ahu', 'l3']], a: 'Follow the links: P-1 sends chilled water to AHU-1, which serves Level 3 directly and Level 2 through VAV-2. Answer: Levels 2 and 3.' },
    ahu:    { q: 'Where is the maintenance procedure for AHU-1?', path: [['manual', 'ahu']], a: 'AHU-1 is linked to the O&M manual. My retrieval system finds the procedure in the manual and cites the page it came from.' },
    panel:  { q: 'What stops if EP-1 is shut off for work?', path: [['panel', 'pump'], ['panel', 'ahu'], ['ahu', 'vav'], ['vav', 'l2'], ['ahu', 'l3'], ['pump', 'ahu']], a: 'EP-1 powers P-1 and AHU-1, so cooling and air to Levels 2 and 3 stop too. A facility manager can see that before scheduling the outage.' },
    vav:    { q: 'What feeds VAV-2, and what does it serve?', path: [['ahu', 'vav'], ['vav', 'l2']], a: 'VAV-2 gets air from AHU-1 and serves Level 2.' },
    door:   { q: 'Which level does Door 101 open into?', path: [['door', 'l1']], a: 'Level 1, the main entrance.' },
    stair:  { q: 'Which levels does Stair 1 connect?', path: [['stair', 'l1'], ['stair', 'l2'], ['stair', 'l3']], a: 'Levels 1, 2 and 3.' },
    l1:     { q: 'How do people reach Level 1?', path: [['door', 'l1'], ['stair', 'l1']], a: 'Through Door 101 from outside, or by Stair 1 from the floors above.' },
    l2:     { q: 'What equipment keeps Level 2 comfortable?', path: [['vav', 'l2'], ['ahu', 'vav'], ['pump', 'ahu'], ['panel', 'ahu'], ['panel', 'pump']], a: 'VAV-2, fed by AHU-1, which depends on P-1 and EP-1. Four pieces of equipment, found in one traversal.' },
    l3:     { q: 'What serves Level 3?', path: [['ahu', 'l3'], ['pump', 'ahu'], ['panel', 'ahu']], a: 'AHU-1 directly, supported by P-1 and EP-1.' },
    manual: { q: 'Which equipment does the manual cover?', path: [['manual', 'ahu'], ['manual', 'pump'], ['manual', 'panel']], a: 'AHU-1, P-1 and EP-1. Linking documents to equipment is what lets an agent jump from a question about a machine to the right pages.' }
  };

  var edgeLayer = $('#edges'), nodeLayer = $('#nodes'), graphG = $('#graph');
  var edgeEls = [], nodeEls = {};
  var mode = 'drawing', t = 0; // t: 0 = drawing, 1 = graph

  edges.forEach(function (e) {
    var g = document.createElementNS(NS, 'g');
    var l = document.createElementNS(NS, 'line');
    var tx = document.createElementNS(NS, 'text');
    tx.textContent = e[2];
    g.appendChild(l); g.appendChild(tx);
    edgeLayer.appendChild(g);
    edgeEls.push({ g: g, l: l, tx: tx, a: e[0], b: e[1] });
  });
  Object.keys(nodes).forEach(function (id) {
    var n = nodes[id];
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'node kind-' + n.kind);
    g.setAttribute('tabindex', '-1');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', n.label + ', ' + n.type);
    var c = document.createElementNS(NS, 'circle'); c.setAttribute('r', n.kind === 'doc' ? 16 : 12);
    var tx = document.createElementNS(NS, 'text'); tx.setAttribute('y', n.kind === 'doc' ? 34 : 30); tx.textContent = n.label;
    g.appendChild(c); g.appendChild(tx);
    g.addEventListener('click', function () { select(id); });
    g.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(id); } });
    nodeLayer.appendChild(g);
    nodeEls[id] = g;
  });

  function ease(x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function place(tt) {
    var k = ease(tt), cur = {};
    Object.keys(nodes).forEach(function (id) {
      var n = nodes[id];
      var x = n.anchor[0] + (n.pos[0] - n.anchor[0]) * k;
      var y = n.anchor[1] + (n.pos[1] - n.anchor[1]) * k;
      cur[id] = [x, y];
      nodeEls[id].setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
    });
    edgeEls.forEach(function (e) {
      var A = cur[e.a], B = cur[e.b];
      e.l.setAttribute('x1', A[0]); e.l.setAttribute('y1', A[1]);
      e.l.setAttribute('x2', B[0]); e.l.setAttribute('y2', B[1]);
      e.tx.setAttribute('x', (A[0] + B[0]) / 2); e.tx.setAttribute('y', (A[1] + B[1]) / 2 - 4);
    });
    graphG.setAttribute('opacity', Math.max(0, Math.min(1, (tt - .1) / .5)).toFixed(2));
  }
  place(0);

  var anim;
  function setView(v) {
    if (v === mode) return;
    mode = v;
    $$('.segmented button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === v)); });
    $('#plate').classList.toggle('graph-mode', v === 'graph');
    graphG.setAttribute('aria-hidden', String(v !== 'graph'));
    Object.keys(nodeEls).forEach(function (id) { nodeEls[id].setAttribute('tabindex', v === 'graph' ? '0' : '-1'); });
    $$('#elements .el').forEach(function (el) { el.setAttribute('tabindex', v === 'graph' ? '-1' : '0'); });
    hideTag();
    if (selected) select(selected);
    var from = t, to = v === 'graph' ? 1 : 0, start = null, dur = reduce ? 1 : 900;
    cancelAnimationFrame(anim);
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      t = from + (to - from) * p;
      place(t);
      if (p < 1) anim = requestAnimationFrame(step);
    }
    anim = requestAnimationFrame(step);
  }
  $$('.segmented button').forEach(function (b) { b.addEventListener('click', function () { setView(b.dataset.view); }); });

  var inspector = $('#inspector'), selected = null;
  function select(id) {
    selected = id;
    var n = nodes[id], q = questions[id];
    var onPath = {}, hotEdges = [];
    onPath[id] = true;
    q.path.forEach(function (p) { onPath[p[0]] = true; onPath[p[1]] = true; hotEdges.push(p.join('>')); });
    edgeEls.forEach(function (e) { e.g.classList.toggle('hot', hotEdges.indexOf(e.a + '>' + e.b) > -1); });
    Object.keys(nodeEls).forEach(function (k) {
      nodeEls[k].classList.toggle('path', !!onPath[k] && k !== id);
      nodeEls[k].classList.toggle('on', k === id);
    });
    $$('#elements .el').forEach(function (el) {
      el.classList.toggle('on', el.dataset.id === id);
      el.classList.toggle('path', !!onPath[el.dataset.id] && el.dataset.id !== id);
    });
    var rels = edges.filter(function (e) { return e[0] === id || e[1] === id; }).map(function (e) {
      return e[0] === id ? '<li>' + esc(e[2]) + ' <b>' + esc(nodes[e[1]].label) + '</b></li>'
                         : '<li><b>' + esc(nodes[e[0]].label) + '</b> ' + esc(e[2]) + ' this</li>';
    }).join('');
    inspector.innerHTML =
      '<p class="insp-kind">' + esc(n.type) + '</p>' +
      '<h3 class="insp-name">' + esc(n.label) + '</h3>' +
      '<ul class="insp-rel">' + rels + '</ul>' +
      '<p class="insp-q"><span>An agent could answer</span>' + esc(q.q) + '</p>' +
      '<p class="insp-a">' + esc(q.a) + '</p>' +
      (mode === 'drawing' ? '<p class="insp-a"><button class="btn btn-small" type="button" id="see-graph">See this as a graph</button></p>' : '');
    var sg = $('#see-graph');
    if (sg) sg.addEventListener('click', function () { setView('graph'); });
  }

  var tag = $('#tag'), tagRect = tag.querySelector('rect'), tagText = tag.querySelector('text');
  function showTag(id) {
    if (mode !== 'drawing') return;
    var n = nodes[id];
    tagText.textContent = n.label + ', ' + n.type.toLowerCase();
    var w = tagText.getComputedTextLength() + 20;
    var x = Math.min(Math.max(n.anchor[0] - w / 2, 4), 896 - w), y = n.anchor[1] - 48;
    if (y < 4) y = n.anchor[1] + 26;
    tagRect.setAttribute('x', x); tagRect.setAttribute('y', y); tagRect.setAttribute('width', w); tagRect.setAttribute('height', 24);
    tagText.setAttribute('x', x + 10); tagText.setAttribute('y', y + 16);
    tag.setAttribute('opacity', '1');
  }
  function hideTag() { tag.setAttribute('opacity', '0'); }
  $$('#elements .el').forEach(function (el) {
    var id = el.dataset.id;
    el.addEventListener('mouseenter', function () { showTag(id); });
    el.addEventListener('mouseleave', hideTag);
    el.addEventListener('focus', function () { showTag(id); });
    el.addEventListener('blur', hideTag);
    el.addEventListener('click', function () { select(id); });
    el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(id); } });
  });

  // One orchestrated moment: the elevation plots itself on first view.
  function plot() {
    if (reduce || !Element.prototype.animate) return;
    var parts = $$('#drawing .draw > *, #drawing .draw:not(g)').concat($$('#elements .el > *:not(.hidden-line)'));
    parts.forEach(function (p, i) {
      if (!p.getTotalLength) return;
      var len = Math.ceil(p.getTotalLength());
      p.animate([{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }],
        { duration: 1100, delay: 120 + i * 28, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' });
    });
    $$('#elements .hidden-line, #building .gridlines, #building .gridbubbles, #building .levels, #building .dim').forEach(function (p) {
      p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 1300, fill: 'backwards' });
    });
  }
  if ('IntersectionObserver' in window) {
    var plotted = false;
    new IntersectionObserver(function (es, obs) {
      if (!plotted && es[0].isIntersecting) { plotted = true; plot(); obs.disconnect(); }
    }, { threshold: .25 }).observe(svg);
  }

  /* ---------------- teaching principles ---------------- */
  $$('.principle').forEach(function (p) {
    p.addEventListener('click', function () { p.setAttribute('aria-expanded', String(p.getAttribute('aria-expanded') !== 'true')); });
  });

  /* ---------------- schedule (gantt) ---------------- */
  var NOW = 2026 + 10.9 / 12, START = 2015, END = 2027.5;
  function ym(y, m) { return y + (m - 1) / 12; }
  var roles = [
    { id: 'gra', cat: 'research', title: 'Graduate Research Assistant', org: 'Virginia Tech', s: ym(2026, 8), e: null,
      pts: ['Building AI tools that answer plain-language questions about construction and facility documents, cited to the source page.', 'Designing agentic workflows for AEC tasks.'] },
    { id: 'phd', cat: 'education', title: 'Ph.D., Environmental Design & Planning', org: 'Virginia Tech', s: ym(2026, 8), e: null,
      pts: ['Research: agentic AI for architecture, engineering and construction.', 'Advisor: Dr. Ashit Harode.'] },
    { id: 'srt', cat: 'industry', title: 'Data Analyst', org: 'Srtechsoft LLC (remote)', s: ym(2025, 7), e: null,
      pts: ['Cut data processing time by 40% by automating SSIS ETL pipelines for key-indicator monitoring.', 'Identified $250K+ in potential annual savings by analyzing pharmacy claims with T-SQL.'] },
    { id: 'hgw', cat: 'industry', title: 'Data Analyst', org: 'Healthy Greater Worcester', s: ym(2024, 9), e: ym(2025, 7),
      pts: ['Built and maintained 5+ interactive Tableau dashboards that turned program data into decisions for leadership.', 'Reduced query response times by 30% with SSAS data warehouses for claims analysis.'] },
    { id: 'dev', cat: 'industry', title: 'Data Analyst', org: 'DevTechie (remote)', s: ym(2023, 8), e: ym(2024, 5),
      pts: ['Raised stakeholder engagement by 30% with Power BI reports.', 'Built a centralized Snowflake data warehouse, improving data retrieval speed by 50%.', 'Improved data model accuracy by 15% through cleaning and normalization in Power Query and SQL.'] },
    { id: 'clarkra', cat: 'research', title: 'Research Assistant', org: 'Clark University', s: ym(2023, 1), e: ym(2023, 8),
      pts: ['Reduced manual data preparation by 42% across several studies by automating data ingestion in Python.', 'Built Tableau dashboards for tracking project progress in real time.'] },
    { id: 'ms', cat: 'education', title: 'M.S., Data Analytics', org: 'Clark University', s: ym(2022, 8), e: ym(2024, 5),
      pts: ['Machine learning, predictive analytics, advanced database systems, data engineering.', 'Capstone: fault intelligence and risk prediction (95%+ accuracy, 40% fewer false alarms).'] },
    { id: 'amoeba', cat: 'industry', title: 'Data Analyst', org: 'Amoeba Technocrats, Noida', s: ym(2020, 4), e: ym(2022, 6),
      pts: ['Increased analytics-team processing efficiency by 30% with Informatica ETL workflows for large claims datasets.', 'Improved data availability for senior analysts by 25% with SQL aggregation.'] },
    { id: 'gbura', cat: 'research', title: 'Research Assistant', org: 'Gautam Buddha University', s: ym(2019, 8), e: ym(2020, 5),
      pts: ['Modeled spatial and seasonal variation of groundwater fluoride against WHO and BIS standards.', 'Compared adsorption, coagulation and membrane treatment in bench-scale trials.', 'Used machine learning to optimize dose, contact time and pH.'] },
    { id: 'mtech', cat: 'education', title: 'M.Tech., Environmental Engineering', org: 'Gautam Buddha University', s: ym(2019, 8), e: ym(2020, 5),
      pts: ['Thesis: groundwater fluoride contamination and treatment analysis.'] },
    { id: 'btech', cat: 'education', title: 'B.Tech., Civil Engineering', org: 'Gautam Buddha University', s: ym(2015, 8), e: ym(2019, 5),
      pts: ['Soil mechanics, irrigation engineering, CAD lab, numerical and statistical analysis.', 'Admitted with an All India Rank under 1,000 among about 500,000 candidates.'] },
    { id: 'tutor', cat: 'service', title: 'Volunteer Instructor, Math & Physics', org: 'Free IIT JEE coaching', s: ym(2016, 1), e: ym(2020, 6),
      pts: ['Free coaching and mentoring for low-income, first-generation students.'] },
    { id: 'casio', cat: 'service', title: 'Campus Ambassador', org: 'Casio', s: ym(2018, 1), e: ym(2019, 6),
      pts: ['Led calculator workshops and lab demos with faculty and student clubs.'] },
    { id: 'nss', cat: 'service', title: 'Volunteer, National Service Scheme', org: 'Government of India', s: ym(2015, 8), e: ym(2020, 5),
      pts: ['120+ hours a year on community health, education and environmental drives.'] }
  ];
  var skillGroups = [
    ['AI and machine learning', [
      ['Multimodal RAG', ['gra']], ['Document AI', ['gra']], ['LLMs', ['gra'], 'Geeta AI'], ['LangChain', [], 'Geeta AI'],
      ['Agentic workflows', ['gra', 'phd']], ['NLP (spaCy, NLTK, Rasa)', [], 'Geeta AI'], ['Ensemble ML', ['ms']],
      ['Anomaly detection', ['ms']], ['Statistical modeling', ['gbura', 'btech']]]],
    ['Programming', [['Python', ['clarkra', 'gra', 'ms']], ['SQL / T-SQL', ['srt', 'dev', 'amoeba']], ['R', []], ['C/C++', []]]],
    ['Data engineering', [['ETL (SSIS, Informatica)', ['srt', 'amoeba']], ['Snowflake', ['dev']], ['SSAS', ['hgw']], ['Data warehousing', ['hgw', 'dev']], ['Alteryx', []]]],
    ['Visualization and cloud', [['Power BI', ['dev']], ['Tableau', ['hgw', 'clarkra']], ['AWS', []], ['Azure', []], ['Git', []], ['Jupyter', []]]],
    ['Engineering', [['Water and wastewater', ['gbura', 'mtech']], ['Environmental impact assessment', ['mtech']], ['CAD', ['btech']], ['GIS', []]]],
    ['Teaching and leadership', [['Teaching and mentoring', ['tutor', 'casio']], ['Event organizing', ['btech']], ['Community outreach', ['nss']]]]
  ];

  var gantt = $('#gantt'), detail = $('#gantt-detail');
  function pct(v) { return ((v - START) / (END - START)) * 100; }
  var headHtml = '<div class="g-row g-head"><div class="g-label">Activity</div><div class="g-track">';
  for (var y = START; y <= 2027; y++) {
    headHtml += '<span class="g-year" style="left:' + pct(y) + '%">' + (y === START || y % 2 === 1 ? y : '’' + String(y).slice(2)) + '</span>';
  }
  headHtml += '</div></div>';
  var rowsHtml = roles.map(function (r) {
    var e = r.e || NOW;
    return '<div class="g-row" data-id="' + r.id + '" data-cat="' + r.cat + '"><div class="g-label">' + esc(r.title) + ' <small>' + esc(r.org) + '</small></div>' +
      '<div class="g-track"><button type="button" class="bar cat-' + r.cat + (r.e ? '' : ' ongoing') + '" style="left:' + pct(r.s) + '%;width:' + Math.max(pct(e) - pct(r.s), .8) + '%" aria-label="' + esc(r.title + ', ' + r.org) + '"></button></div></div>';
  }).join('');
  var ticks = '';
  for (var yy = START; yy <= 2027; yy++) ticks += '<span class="g-tick" style="left:calc(240px + (100% - 240px) * ' + (pct(yy) / 100) + ')"></span>';
  gantt.innerHTML = headHtml + rowsHtml + ticks +
    '<span class="today" style="left:calc(240px + (100% - 240px) * ' + (pct(NOW) / 100) + ')"><span>Today</span></span>';

  function fmt(v) {
    if (v === null) return 'present';
    var y = Math.floor(v + 1e-6), m = Math.round((v - y) * 12);
    return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m] + ' ' + y;
  }
  function showRole(id) {
    var r = roles.filter(function (x) { return x.id === id; })[0];
    $$('.bar').forEach(function (b) { b.classList.toggle('on', b.closest('.g-row').dataset.id === id); });
    detail.innerHTML = '<p class="gd-title">' + esc(r.title) + '</p><p class="gd-meta">' + esc(r.org) + ', ' + fmt(r.s) + ' to ' + fmt(r.e) + '</p><ul>' +
      r.pts.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>';
  }
  $$('.bar').forEach(function (b) { b.addEventListener('click', function () { showRole(b.closest('.g-row').dataset.id); }); });
  showRole('gra');

  var catFilter = 'all', skillFilter = null;
  function applyFilters() {
    $$('.g-row[data-id]').forEach(function (row) {
      row.classList.toggle('hidden', catFilter !== 'all' && row.dataset.cat !== catFilter);
      row.classList.toggle('dim', !!skillFilter && skillFilter.indexOf(row.dataset.id) === -1);
    });
  }
  $$('.filters button').forEach(function (b) {
    b.addEventListener('click', function () {
      catFilter = b.dataset.cat;
      $$('.filters button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      applyFilters();
    });
  });
  var skillsEl = $('#skills');
  skillGroups.forEach(function (g) {
    var wrap = document.createElement('div'); wrap.className = 'skill-group';
    var h = document.createElement('h4'); h.textContent = g[0]; wrap.appendChild(h);
    var box = document.createElement('div');
    g[1].forEach(function (s) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = s[0]; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') !== 'true';
        $$('.skills button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', String(on));
        skillFilter = on ? s[1] : null;
        applyFilters();
        if (on) {
          var where = s[1].map(function (id) { var r = roles.filter(function (x) { return x.id === id; })[0]; return r.title + ' (' + r.org + ')'; });
          if (s[2]) where.push(s[2] + ' project');
          detail.innerHTML = '<p class="gd-title">' + esc(s[0]) + '</p>' + (where.length
            ? '<p class="gd-meta">Used in</p><ul>' + where.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>'
            : '<p class="gd-hint">On my CV as a working skill, used across coursework and projects rather than one role.</p>');
          if (s[1].length) gantt.closest('.gantt-wrap').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
        } else { showRole('gra'); }
      });
      box.appendChild(b);
    });
    wrap.appendChild(box);
    skillsEl.appendChild(wrap);
  });

  /* ---------------- ask this site (BM25) ---------------- */
  var STOP = 'a an the and or of to in on for with by at from is are was were be been he his him she her it its this that what which who whom how does do did has have had i me my you your about as into than then there their they them can could would should will just also any some all over more most not no yes tell show list'.split(' ');
  var stop = {}; STOP.forEach(function (w) { stop[w] = 1; });
  var SYN = { taught: 'teach', teacher: 'teach', teaching: 'teach', instructor: 'teach', tutor: 'teach', tutoring: 'teach', coaching: 'teach', mentor: 'teach', mentoring: 'teach',
    rag: 'retrieval', retrieve: 'retrieval', retrieving: 'retrieval', phd: 'ph', doctoral: 'ph', thesi: 'thesis', dissertation: 'thesis',
    play: 'cricket', sport: 'cricket', sports: 'cricket', email: 'harshity', contact: 'harshity', reach: 'harshity', aec: 'construction', building: 'construction', buildings: 'construction' };
  function stem(w) {
    if (SYN[w]) return SYN[w];
    if (w.length > 5 && /ing$/.test(w)) w = w.slice(0, -3);
    else if (w.length > 4 && /ed$/.test(w)) w = w.slice(0, -2);
    else if (w.length > 3 && /s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
    return SYN[w] || w;
  }
  function tokens(s) {
    return (s.toLowerCase().match(/[a-z0-9+#]+/g) || []).filter(function (w) { return !stop[w] && w.length > 1; }).map(stem);
  }
  var docs = [];
  sheets.forEach(function (sec) {
    if (sec.id === 'ask') return;
    $$('p, li, .pr-body', sec).forEach(function (el) {
      if (el.closest('.suggest, .chips, .sheet-head, .cover-actions, .links, .foot, .insp-empty, .pdf-frame')) return;
      if (el.querySelector('p, li')) return;
      var txt = el.textContent.replace(/\s+/g, ' ').trim();
      if (txt.length < 30) return;
      var heading = el.closest('.work, .project, .teach, .principle, .two-col > div');
      var h = heading && heading.querySelector('h4, .p-title, .pr-title');
      docs.push({ text: txt, el: el, sheet: sec.dataset.sheet, title: sec.dataset.title, id: sec.id, sub: h ? h.textContent.trim() : '' });
    });
  });
  roles.forEach(function (r) {
    docs.push({ text: r.title + ', ' + r.org + ' (' + fmt(r.s) + ' to ' + fmt(r.e) + '). ' + r.pts.join(' '), role: r.id, sheet: 'S-401', title: 'Experience', id: 'schedule', sub: r.title });
  });
  docs.push({ text: 'Contact Harshit by email at harshity@vt.edu. He is open to internships, industry pilots and research collaborations.', sheet: 'G-601', title: 'Personal and contact', id: 'contact', el: $('.contact-card p') });
  var df = {}, avgdl = 0;
  docs.forEach(function (d) {
    d.toks = tokens(d.text); avgdl += d.toks.length;
    d.tf = {}; d.toks.forEach(function (w) { d.tf[w] = (d.tf[w] || 0) + 1; });
    Object.keys(d.tf).forEach(function (w) { df[w] = (df[w] || 0) + 1; });
  });
  avgdl /= docs.length;
  function bm25(q) {
    var k1 = 1.4, b = .75, N = docs.length;
    return docs.map(function (d) {
      var s = 0;
      q.forEach(function (w) {
        if (!d.tf[w]) return;
        var idf = Math.log(1 + (N - df[w] + .5) / (df[w] + .5));
        s += idf * (d.tf[w] * (k1 + 1)) / (d.tf[w] + k1 * (1 - b + b * d.toks.length / avgdl));
      });
      return { d: d, s: s };
    }).filter(function (r) { return r.s > 0; }).sort(function (a, b) { return b.s - a.s; });
  }
  function highlight(text, qset) {
    return esc(text).replace(/(&[a-z#0-9]+;)|([A-Za-z0-9][A-Za-z0-9+#]*)/g, function (m, ent, word) {
      if (ent) return ent;
      var core = word.toLowerCase();
      return !stop[core] && qset[stem(core)] ? '<mark>' + word + '</mark>' : word;
    });
  }
  var answers = $('#answers'), flowLis = $$('#flow li'), askInput = $('#ask-input');
  function runAsk(q) {
    var qt = tokens(q);
    var qset = {}; qt.forEach(function (w) { qset[w] = 1; });
    answers.innerHTML = '';
    flowLis.forEach(function (l) { l.classList.remove('lit'); });
    var i = 0;
    function lightNext() {
      if (i > 0) flowLis[i - 1].classList.remove('lit');
      if (i < flowLis.length) { flowLis[i].classList.add('lit'); i++; setTimeout(lightNext, reduce ? 0 : 130); return; }
      flowLis[flowLis.length - 1].classList.add('lit');
      render();
    }
    function render() {
      if (!qt.length) { answers.innerHTML = '<p class="no-answer">Type a question with a few keywords, like “Power BI” or “PhD research”.</p>'; return; }
      var res = bm25(qt), seen = {}, top = [];
      res.forEach(function (r) { if (top.length < 3 && !seen[r.d.text]) { seen[r.d.text] = 1; top.push(r); } });
      if (!top.length) { answers.innerHTML = '<p class="no-answer">Nothing on this site matches those words. Try a skill, a place or a topic, such as “Tableau”, “Clark” or “teaching”.</p>'; return; }
      var max = top[0].s;
      top.forEach(function (r, n) {
        var d = r.d, div = document.createElement('div');
        div.className = 'answer';
        div.innerHTML = '<span class="rank">' + (n + 1) + '</span><p>' + highlight(d.text, qset) + '</p>' +
          '<p class="cite">Source: <a href="#' + d.id + '">Sheet ' + d.sheet + ', ' + esc(d.title) + '</a>' + (d.sub ? ', ' + esc(d.sub) : '') +
          '<span class="score" style="width:' + Math.round(48 * r.s / max) + 'px" title="Relative score"></span></p>';
        div.querySelector('.cite a').addEventListener('click', function (e) {
          e.preventDefault();
          if (d.role) { showRole(d.role); }
          var target = d.role ? $('.g-row[data-id="' + d.role + '"]') : d.el;
          var det = target && target.closest('details'); if (det) det.open = true;
          var pr = target && target.closest('.principle'); if (pr) pr.setAttribute('aria-expanded', 'true');
          (target || document.getElementById(d.id)).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
          if (target && target.animate && !reduce) target.animate([{ backgroundColor: 'rgba(244,204,58,.75)' }, { backgroundColor: 'transparent' }], { duration: 1800, delay: 400 });
        });
        answers.appendChild(div);
      });
    }
    lightNext();
  }
  $('#ask-form').addEventListener('submit', function (e) { e.preventDefault(); runAsk(askInput.value); });
  $$('#suggest button').forEach(function (b) { b.addEventListener('click', function () { askInput.value = b.textContent; runAsk(b.textContent); }); });

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
})();
