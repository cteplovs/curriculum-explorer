let activeFilter = 'all';
let activeView = 'dag';

function getFiltered() {
  if(activeFilter==='all') return COURSES;
  return COURSES.filter(c=>c.domains.includes(activeFilter));
}

// Build sidebar domain list
function buildDomainList() {
  const div = document.getElementById('domain-filters-list');
  div.innerHTML = Object.keys(DOMAIN_COLORS).map(d => {
    const count = COURSES.filter(c=>c.domains.includes(d)).length;
    const col = DOMAIN_COLORS[d].light;
    return `<button class="domain-pill ${activeFilter===d?'active':''}" onclick="setFilter('${d}')" id="fp-${d.replace(/[^a-z]/gi,'_')}">
      <span class="domain-dot" style="background:${col}"></span>
      ${d}<span class="domain-count">${count}</span>
    </button>`;
  }).join('');
}

function setFilter(f) {
  activeFilter = f;
  document.querySelectorAll('.domain-pill').forEach(p=>p.classList.remove('active'));
  const key = f==='all'?'fp-all':'fp-'+f.replace(/[^a-z]/gi,'_');
  const el = document.getElementById(key);
  if(el) el.classList.add('active');
  const filtered = getFiltered();
  document.getElementById('count-badge').textContent = filtered.length + ' courses';
  renderCurrentView();
}

function switchView(v) {
  activeView = v;
  ['dag','galaxy','grid','sankey'].forEach(vv => {
    document.getElementById('nav-'+vv).classList.toggle('active', vv===v);
    document.getElementById('view-'+vv).classList.toggle('active', vv===v);
  });
  renderCurrentView();
}

function renderCurrentView() {
  closeDetail();
  if(activeView==='dag') renderDAG();
  else if(activeView==='galaxy') renderGalaxy();
  else if(activeView==='grid') renderGrid();
  else if(activeView==='sankey') renderSankey();
}

// ===== DAG =====
function renderDAG() {
  const filtered = getFiltered();
  const filteredIds = new Set(filtered.map(c=>c.id));
  const filteredEdges = EDGES.filter(e=>filteredIds.has(e.source)&&filteredIds.has(e.target));
  const levels = ['500-level','600-level','700-level'];
  const byLevel = {};
  levels.forEach(l=>byLevel[l]=filtered.filter(c=>c.level===l));

  const nodeW=82, nodeH=30, padX=5, gapY=6;
  const positions = {};
  let totalH = 0;
  levels.forEach((lv,li) => {
    const nodes = byLevel[lv];
    if(!nodes.length) return;
    const cols = lv==='700-level' ? Math.ceil(nodes.length/2) : Math.ceil(nodes.length/2);
    let maxRow = 0;
    nodes.forEach((c,i) => {
      const col = i % cols, row = Math.floor(i/cols);
      positions[c.id] = {x:10+col*(nodeW+padX), y:totalH+40+row*(nodeH+gapY)};
      if(row>maxRow) maxRow=row;
    });
    totalH += (maxRow+1)*(nodeH+gapY) + 50;
  });

  const W = 10 + Math.ceil(byLevel['500-level'].length/2)*(nodeW+padX) + 20;
  const H = totalH + 20;
  const svg = document.getElementById('dag-svg');
  svg.setAttribute('viewBox', `0 0 ${Math.max(W,500)} ${H}`);
  svg.style.width = Math.max(W,500)+'px';
  svg.style.height = H+'px';

  let levelY = 0;
  let html = `<defs><marker id="a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M2 1L8 5L2 9" fill="none" stroke="#9c9a94" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>`;

  let runY = 0;
  levels.forEach((lv,li) => {
    const nodes = byLevel[lv];
    if(!nodes.length) return;
    html += `<text x="8" y="${runY+26}" fill="#9c9a94" font-size="10" font-family="DM Mono,monospace" font-weight="500">${lv} — ${nodes.length} courses</text>`;
    const cols = Math.ceil(nodes.length/2);
    let maxRow=0;
    nodes.forEach((c,i) => { const row=Math.floor(i/cols); if(row>maxRow) maxRow=row; });
    runY += (maxRow+1)*(nodeH+gapY)+50;
  });

  filteredEdges.forEach(e => {
    const s=positions[e.source],t=positions[e.target];
    if(!s||!t) return;
    const x1=s.x+nodeW/2,y1=s.y+nodeH,x2=t.x+nodeW/2,y2=t.y;
    html+=`<path d="M${x1} ${y1} C${x1} ${y1+18} ${x2} ${y2-18} ${x2} ${y2}" fill="none" stroke="#9c9a94" stroke-width="0.6" marker-end="url(#a)" opacity="0.5"/>`;
  });

  let runY2=0;
  levels.forEach((lv,li) => {
    const nodes=byLevel[lv];
    if(!nodes.length) return;
    html+=`<text x="8" y="${runY2+26}" fill="#9c9a94" font-size="10" font-family="DM Mono,monospace" font-weight="500">${lv} — ${nodes.length} courses</text>`;
    const cols=Math.ceil(nodes.length/2);
    let maxRow=0;
    nodes.forEach((c,i)=>{
      const col=i%cols,row=Math.floor(i/cols);
      if(row>maxRow) maxRow=row;
      const pos=positions[c.id];
      const col2=dc(c.domains[0]);
      const deps=(dependents[c.id]||[]).filter(d=>filteredIds.has(d)).length;
      const bw=deps>3?1.5:0.5;
      const short=c.title.length>16?c.title.slice(0,15)+'…':c.title;
      html+=`<g style="cursor:pointer" onclick="showDetail('${c.id}')">
        <rect x="${pos.x}" y="${pos.y}" width="${nodeW}" height="${nodeH}" rx="4" fill="${col2.fill}" stroke="${col2.stroke}" stroke-width="${bw}"/>
        <text x="${pos.x+nodeW/2}" y="${pos.y+11}" text-anchor="middle" dominant-baseline="central" fill="${col2.text}" font-size="9" font-family="DM Mono,monospace" font-weight="500">${c.id}</text>
        <text x="${pos.x+nodeW/2}" y="${pos.y+22}" text-anchor="middle" dominant-baseline="central" fill="${col2.text}" font-size="7.5" font-family="DM Sans,sans-serif" opacity="0.85">${short}</text>
      </g>`;
    });
    runY2+=(maxRow+1)*(nodeH+gapY)+50;
  });

  svg.innerHTML=html;
}

// ===== GALAXY =====
function renderGalaxy() {
  const wrap = document.getElementById('galaxy-wrap');
  const canvas = document.getElementById('galaxy-canvas');
  const W = wrap.offsetWidth, H = wrap.offsetHeight || 480;
  const dpr = devicePixelRatio||1;
  canvas.width=W*dpr; canvas.height=H*dpr;
  canvas.style.width=W+'px'; canvas.style.height=H+'px';
  const ctx=canvas.getContext('2d');
  ctx.scale(dpr,dpr);

  const filtered=getFiltered();
  const filteredIds=new Set(filtered.map(c=>c.id));
  const domains=Object.keys(DOMAIN_COLORS);
  const nc=domains.length;
  const cx=W/2, cy=H/2, r=Math.min(W,H)*0.34;

  const centers={};
  domains.forEach((d,i)=>{
    const angle=(i/nc)*Math.PI*2-Math.PI/2;
    centers[d]={x:cx+r*Math.cos(angle),y:cy+r*Math.sin(angle)};
  });

  const rng=s=>{let x=Math.sin(s*127.1+311.7)*43758.5453;return x-Math.floor(x);};
  const nodePos={};
  filtered.forEach((c,i)=>{
    const center=centers[c.domains[0]]||{x:cx,y:cy};
    const angle=rng(i)*Math.PI*2;
    const rad=12+rng(i+100)*36;
    nodePos[c.id]={x:center.x+rad*Math.cos(angle),y:center.y+rad*Math.sin(angle)};
  });

  // edges
  EDGES.filter(e=>filteredIds.has(e.source)&&filteredIds.has(e.target)).forEach(e=>{
    const s=nodePos[e.source],t=nodePos[e.target];
    if(!s||!t) return;
    ctx.beginPath();
    ctx.moveTo(s.x,s.y);ctx.lineTo(t.x,t.y);
    ctx.strokeStyle=isDark()?'rgba(255,255,255,0.07)':'rgba(0,0,0,0.06)';
    ctx.lineWidth=0.5;ctx.stroke();
  });

  // nodes
  filtered.forEach(c=>{
    const p=nodePos[c.id];
    const col=DOMAIN_COLORS[c.domains[0]];
    const dep=(dependents[c.id]||[]).length;
    const nodeR=3+Math.min(dep*1.3,11);
    const fill=isDark()?'#2a2825':col.bg;
    const stroke=col.light;
    ctx.beginPath();ctx.arc(p.x,p.y,nodeR,0,Math.PI*2);
    ctx.fillStyle=fill;ctx.fill();
    ctx.strokeStyle=stroke;ctx.lineWidth=0.8;ctx.stroke();
  });

  // domain labels
  domains.forEach((d,i)=>{
    const angle=(i/nc)*Math.PI*2-Math.PI/2;
    const lr=Math.min(W,H)*0.47;
    const x=cx+lr*Math.cos(angle),y=cy+lr*Math.sin(angle);
    ctx.fillStyle=DOMAIN_COLORS[d].light+(isDark()?'cc':'bb');
    ctx.font=`500 10px 'DM Sans', sans-serif`;
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(d,x,y);
  });

  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect();
    const mx=e.clientX-rect.left,my=e.clientY-rect.top;
    for(const c of filtered){
      const p=nodePos[c.id];
      const dep=(dependents[c.id]||[]).length;
      const nodeR=3+Math.min(dep*1.3,11);
      if(Math.hypot(p.x-mx,p.y-my)<nodeR+4){showDetail(c.id);return;}
    }
  };
}

// ===== GRID =====
function renderGrid() {
  const filtered=getFiltered();
  document.getElementById('course-grid-inner').innerHTML=filtered.map(c=>{
    const col=DOMAIN_COLORS[c.domains[0]];
    const badges=c.domains.slice(0,2).map(d=>`<span class="badge" style="background:${DOMAIN_COLORS[d].bg};color:${DOMAIN_COLORS[d].text}">${d}</span>`).join('');
    return `<div class="course-card" style="border-left:3px solid ${col.light}" onclick="showDetail('${c.id}')">
      <div class="card-num">SI ${c.id} · ${c.level}</div>
      <div class="card-title">${c.title}</div>
      <div class="card-badges">${badges}</div>
    </div>`;
  }).join('');
}

// ===== SANKEY =====
function renderSankey() {
  const svg=document.getElementById('sankey-svg');
  const W=680,H=480;
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const filtered=getFiltered();
  const levels=['500-level','600-level','700-level'];
  const domains=Object.keys(DOMAIN_COLORS).filter(d=>filtered.some(c=>c.domains.includes(d)));
  const masteries=['699.X01','699.X03','699.X05','699.XX7'];
  const mNames={'699.X01':'UX Research & Design','699.X03':'Agile Dev','699.X05':'Big Data Analytics','699.XX7':'Libraries & Archives'};
  const mDomains={'699.X01':'UX & Design','699.X03':'Software & Dev','699.X05':'Data & Analytics','699.XX7':'Libraries & Archives'};

  const levelH={},domainH={};
  levels.forEach(l=>levelH[l]=filtered.filter(c=>c.level===l).length);
  domains.forEach(d=>domainH[d]=filtered.filter(c=>c.domains.includes(d)).length);
  const totalLevel=Object.values(levelH).reduce((a,b)=>a+b,0);
  const totalDomain=Object.values(domainH).reduce((a,b)=>a+b,0);

  const barW=12,col1=60,col2=300,col3=560,pad=30,avail=H-pad-30;

  let ly=pad;const levelY={};
  levels.forEach(l=>{const h=Math.max(18,(levelH[l]/totalLevel)*avail-4);levelY[l]={y:ly,h};ly+=h+4;});
  let dy=pad;const domainY={};
  domains.forEach(d=>{const h=Math.max(14,(domainH[d]/totalDomain)*avail-3);domainY[d]={y:dy,h};dy+=h+3;});
  const mH=(avail-24)/4;const masteryY={};
  masteries.forEach((m,i)=>masteryY[m]={y:pad+i*(mH+8),h:mH});

  let html='';
  // flow level->domain
  levels.forEach(l=>{
    const lb=levelY[l];let off=0;
    domains.forEach(d=>{
      const cnt=filtered.filter(c=>c.level===l&&c.domains.includes(d)).length;
      if(!cnt) return;
      const db=domainY[d];
      const lh=(cnt/levelH[l])*lb.h,dh=(cnt/domainH[d])*db.h;
      const x1=col1+barW,y1=lb.y+off,x2=col2,y2=db.y;
      const col=DOMAIN_COLORS[d].light+'40';
      html+=`<path d="M${x1} ${y1} C${(x1+x2)/2} ${y1} ${(x1+x2)/2} ${y2} ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="${Math.max(1,lh)}" opacity="0.6"/>`;
      off+=lh;
    });
  });
  // flow domain->mastery
  domains.forEach(d=>{
    const db=domainY[d];
    masteries.forEach(m=>{
      const mc=COURSES.find(c=>c.id===m);if(!mc) return;
      const shared=filtered.filter(c=>c.domains.includes(d)&&mc.prereqs.includes(c.id)).length;
      if(!shared) return;
      const mb=masteryY[m];
      const col=DOMAIN_COLORS[d].light+'55';
      html+=`<path d="M${col2+barW} ${db.y+db.h/2} C${(col2+col3)/2} ${db.y+db.h/2} ${(col2+col3)/2} ${mb.y+mb.h/2} ${col3} ${mb.y+mb.h/2}" fill="none" stroke="${col}" stroke-width="${Math.max(1,shared*1.5)}" opacity="0.7"/>`;
    });
  });
  // bars
  levels.forEach(l=>{const {y,h}=levelY[l];html+=`<rect x="${col1}" y="${y}" width="${barW}" height="${h}" fill="#888780" rx="2" opacity="0.7"/>`;html+=`<text x="${col1-6}" y="${y+h/2}" text-anchor="end" dominant-baseline="central" font-size="10" font-family="DM Mono,monospace" fill="#9c9a94">${l} (${levelH[l]})</text>`;});
  domains.forEach(d=>{const {y,h}=domainY[d];const col=DOMAIN_COLORS[d].light;html+=`<rect x="${col2}" y="${y}" width="${barW}" height="${h}" fill="${col}" rx="2" opacity="0.8"/>`;html+=`<text x="${col2+barW+4}" y="${y+h/2}" dominant-baseline="central" font-size="8.5" font-family="DM Sans,sans-serif" fill="#9c9a94">${d.length>16?d.slice(0,15)+'…':d} (${domainH[d]})</text>`;});
  masteries.forEach(m=>{const {y,h}=masteryY[m];const d=mDomains[m]||'General/Other';const col=DOMAIN_COLORS[d].light;html+=`<rect x="${col3}" y="${y}" width="${barW}" height="${h}" fill="${col}" rx="2"/>`;html+=`<text x="${col3+barW+4}" y="${y+h/2}" dominant-baseline="central" font-size="9" font-family="DM Sans,sans-serif" fill="#9c9a94">${mNames[m]}</text>`;});
  [[col1+barW/2,'Levels'],[col2+barW/2,'Domains'],[col3+barW/2,'Mastery paths']].forEach(([x,l])=>{html+=`<text x="${x}" y="14" text-anchor="middle" font-size="9" font-family="DM Mono,monospace" font-weight="500" fill="#6b6860" letter-spacing=".08em">${l.toUpperCase()}</text>`;});
  svg.innerHTML=html;
}

// ===== DETAIL =====
function showDetail(id) {
  const c=COURSES.find(x=>x.id===id);if(!c) return;
  document.getElementById('d-catalog').textContent='SI '+c.id+' · '+c.level;
  document.getElementById('d-title').textContent=c.title;
  document.getElementById('d-credits').textContent=c.credits;
  document.getElementById('d-prereqc').textContent=c.prereqs.length;
  document.getElementById('d-depc').textContent=(dependents[c.id]||[]).length;
  document.getElementById('d-terms').textContent=c.terms.length?c.terms.join(', '):'Varies / as needed';
  document.getElementById('d-desc').textContent=c.description;
  const ps=document.getElementById('d-prereqs-s'),pd=document.getElementById('d-prereqs');
  if(c.prereqs.length){ps.style.display='block';pd.innerHTML=c.prereqs.map(p=>{const pc=COURSES.find(x=>x.id===p);return `<span class="chip" onclick="showDetail('${p}')">SI ${p}${pc?' '+pc.title.slice(0,18):''}</span>`;}).join('');}else ps.style.display='none';
  const ds=document.getElementById('d-deps-s'),dd=document.getElementById('d-deps');
  const deps=dependents[id]||[];
  if(deps.length){ds.style.display='block';dd.innerHTML=deps.map(p=>{const pc=COURSES.find(x=>x.id===p);return `<span class="chip" onclick="showDetail('${p}')">SI ${p}${pc?' '+pc.title.slice(0,18):''}</span>`;}).join('');}else ds.style.display='none';
  document.getElementById('detail').classList.add('open');
}

function closeDetail(){document.getElementById('detail').classList.remove('open');}

// Init
buildDomainList();
renderDAG();
window.addEventListener('resize',()=>{if(activeView==='galaxy') renderGalaxy();else if(activeView==='dag') renderDAG();});