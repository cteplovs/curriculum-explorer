let activeFilter = 'all';
let activeView = 'cards';

function getFiltered() {
  if(activeFilter==='all') return COURSES;
  return COURSES.filter(c=>c.level===activeFilter);
}

function setFilter(f) {
  activeFilter = f;
  document.querySelectorAll('.fb').forEach(b=>b.classList.remove('active'));
  document.getElementById('ff-'+f).classList.add('active');
  renderCurrent();
}

function switchView(v) {
  activeView = v;
  ['cards','objectives','tools','pedagogy','pathway'].forEach(vv=>{
    document.getElementById('nv-'+vv).classList.toggle('active',vv===v);
    document.getElementById('view-'+vv).classList.toggle('active',vv===v);
  });
  closeDetail();
  renderCurrent();
}

function renderCurrent() {
  if(activeView==='cards') renderCards();
  else if(activeView==='objectives') renderObjectives();
  else if(activeView==='tools') renderTools();
  else if(activeView==='pedagogy') renderPedagogy();
  else if(activeView==='pathway') renderPathway();
}

// ── AI policy helper ──
function aiInfo(p) {
  if(!p||p==='Not specified') return {cls:'',label:'Not specified'};
  if(p.toLowerCase().includes('prohibit')||p.toLowerCase().includes('ban')||p.toLowerCase().includes('fail')) return {cls:'ai-ban',label:'AI banned'};
  if(p.toLowerCase().includes('taught')||p.toLowerCase().includes('explicitly')) return {cls:'ai-on',label:'AI taught'};
  if(p.toLowerCase().includes('permit')||p.toLowerCase().includes('allowed')||p.toLowerCase().includes('ok')) return {cls:'ai-ok',label:'AI permitted'};
  return {cls:'',label:'Not specified'};
}

// ── Cards ──
function renderCards() {
  const filtered = getFiltered();
  document.getElementById('cpill').textContent = filtered.length+' courses · WN/FA 2026';
  document.getElementById('cards-grid').innerHTML = filtered.map(c=>{
    const lc = LEVEL_COLORS[c.level]||'#888';
    const ai = aiInfo(c.ai_policy);
    const pyTools = c.tools.filter(t=>t.toLowerCase().includes('python')||t==='R'||t==='Jupyter'||t==='pandas'||t==='scikit-learn'||t==='Keras'||t==='Altair'||t==='D3.js'||t.includes('SQL')||t==='NetworkX');
    const toolHtml = c.tools.slice(0,6).map(t=>{
      const isPy = t.includes('Python')||t==='Jupyter'||t==='pandas'||t==='scikit-learn'||t==='Keras';
      const isR = t==='R'||t==='RStudio'||t==='tidyverse'||t==='ggplot2';
      return `<span class="tt ${isPy?'py':isR?'r':''}">${t}</span>`;
    }).join('')+(c.tools.length>6?`<span class="tt">+${c.tools.length-6}</span>`:'');
    return `<div class="card" style="border-top-color:${lc}" onclick="showDetail('${c.id}')">
      ${ai.cls?`<span class="ai-tag ${ai.cls}">${ai.label}</span>`:''}
      <div class="card-id">SI ${c.id} · ${c.level}-level · ${c.term}</div>
      <div class="card-title">${c.title}</div>
      <div class="card-inst">${c.instructor}</div>
      <div class="card-tools">${toolHtml}</div>
      <div class="card-obj-count">
        ${c.obj_C.length?`<span class="oc oc-C">C:${c.obj_C.length}</span>`:''}
        ${c.obj_L.length?`<span class="oc oc-L">L:${c.obj_L.length}</span>`:''}
        ${c.obj_A.length?`<span class="oc oc-A">A:${c.obj_A.length}</span>`:''}
      </div>
    </div>`;
  }).join('');
}

// ── Objectives matrix ──
function renderObjectives() {
  const filtered = getFiltered();
  document.getElementById('obj-tbody').innerHTML = filtered.map(c=>`
    <tr>
      <td><div class="oid" onclick="showDetail('${c.id}')">SI ${c.id}</div><div class="otitle">${c.title}</div></td>
      <td>${c.obj_C.map(o=>`<span class="chip cC">${o}</span>`).join('')||'<span style="color:var(--text3);font-size:10px">—</span>'}</td>
      <td>${c.obj_L.map(o=>`<span class="chip cL">${o}</span>`).join('')||'<span style="color:var(--text3);font-size:10px">—</span>'}</td>
      <td>${c.obj_A.map(o=>`<span class="chip cA">${o}</span>`).join('')||'<span style="color:var(--text3);font-size:10px">—</span>'}</td>
    </tr>`).join('');
}

// ── Tool map ──
function renderTools() {
  const filtered = getFiltered();
  const filteredIds = new Set(filtered.map(c=>c.id));
  const toolMap = {};
  COURSES.filter(c=>filteredIds.has(c.id)).forEach(c=>{
    c.tools.forEach(t=>{
      if(!toolMap[t]) toolMap[t]=[];
      toolMap[t].push(c.id);
    });
  });
  const sorted = Object.entries(toolMap).sort((a,b)=>b[1].length-a[1].length);
  document.getElementById('tool-grid').innerHTML = sorted.map(([tool,ids])=>`
    <div class="tcrd">
      <div class="tname">${tool} <span style="color:var(--text3);font-weight:400">(${ids.length})</span></div>
      <div class="tbadges">${ids.map(id=>`<span class="tbadge" onclick="showDetail('${id}')">SI ${id}</span>`).join('')}</div>
    </div>`).join('');
}

// ── Pedagogy ──
function renderPedagogy() {
  const filtered = getFiltered();
  document.getElementById('ped-grid').innerHTML = filtered.map(c=>{
    const asmtRows = Object.entries(c.assessment).map(([k,v])=>`
      <div class="prow"><span class="pk">${k.replace(/_/g,' ')}</span><span class="pv">${v}</span></div>`).join('');
    const ai = aiInfo(c.ai_policy);
    return `<div class="pcrd" onclick="showDetail('${c.id}')">
      <div class="pid">SI ${c.id}</div>
      <div class="ptitle">${c.title}</div>
      ${asmtRows}
      ${ai.cls?`<div class="prow"><span class="pk">AI</span><span class="pv ai-tag ${ai.cls}" style="position:static;font-size:8px">${ai.label}</span></div>`:''}
    </div>`;
  }).join('');
}

// ── Pathway SVG ──
function renderPathway() {
  const filtered = getFiltered();
  const filteredIds = new Set(filtered.map(c=>c.id));

  const cols = {
    '500': filtered.filter(c=>c.level==='500'),
    '600': filtered.filter(c=>c.level==='600'),
    '700': filtered.filter(c=>c.level==='700')
  };

  const NW=110, NH=32, GAPX=60, GAPY=8, PADX=20, PADY=40;
  const positions = {};
  const colX = {'500':PADX, '600':PADX+NW+GAPX+40, '700':PADX+2*(NW+GAPX)+80};

  Object.entries(cols).forEach(([level, courses])=>{
    courses.forEach((c,i)=>{
      positions[c.id]={ x: colX[level], y: PADY + i*(NH+GAPY) };
    });
  });

  const maxY = Math.max(...Object.values(positions).map(p=>p.y))+NH+PADY;
  const svgW = PADX + 2*(NW+GAPX) + 80 + NW + PADX;

  const svg = document.getElementById('pathway-svg');
  svg.setAttribute('width', svgW);
  svg.setAttribute('height', maxY);
  svg.setAttribute('viewBox', `0 0 ${svgW} ${maxY}`);

  // Three arrow markers: default (dim), prereq (upstream, cyan), dependent (downstream, amber)
  let html = `<defs>
    <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M2 1L8 5L2 9" fill="none" stroke="#333636" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="arr-pre" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M2 1L8 5L2 9" fill="none" stroke="#22d3ee" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
    <marker id="arr-dep" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M2 1L8 5L2 9" fill="none" stroke="#f59e0b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </marker>
  </defs>`;

  // Level labels
  [['500','#4ade80','Gateway'],['600','#22d3ee','Advanced'],['700','#f59e0b','Mastery']].forEach(([lv,col,label])=>{
    if(colX[lv]!==undefined)
      html+=`<text x="${colX[lv]+NW/2}" y="22" text-anchor="middle" fill="${col}" font-size="9" font-family="IBM Plex Mono,monospace" opacity="0.7">${lv}-level · ${label}</text>`;
  });

  // Edges — each gets data-src and data-tgt for hover lookup
  filtered.forEach(c=>{
    const prereqs = PREREQS[c.id]||[];
    const tp = positions[c.id];
    if(!tp) return;
    prereqs.forEach(pid=>{
      const sp = positions[pid];
      if(!sp||!filteredIds.has(pid)) return;
      const x1=sp.x+NW, y1=sp.y+NH/2, x2=tp.x, y2=tp.y+NH/2;
      const mx=(x1+x2)/2;
      html+=`<path class="p-edge" data-src="${pid}" data-tgt="${c.id}"
        d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}"
        fill="none" stroke="#333636" stroke-width="1"
        marker-end="url(#arr)" style="transition:all .15s"/>`;
    });
  });

  // Nodes — each gets data-id for hover lookup
  filtered.forEach(c=>{
    const p = positions[c.id];
    if(!p) return;
    const lc = LEVEL_COLORS[c.level]||'#555';
    const depCount = filtered.filter(fc=>(PREREQS[fc.id]||[]).includes(c.id)).length;
    const bw = depCount>3?2:depCount>1?1.5:0.5;
    const shortTitle = c.title.length>17?c.title.slice(0,16)+'…':c.title;
    html+=`<g class="p-node" data-id="${c.id}" style="cursor:pointer;transition:opacity .15s"
        onclick="showDetail('${c.id}')"
        onmouseenter="pathHover('${c.id}')"
        onmouseleave="pathClear()">
      <rect x="${p.x}" y="${p.y}" width="${NW}" height="${NH}" rx="5"
        fill="var(--surface2)" stroke="${lc}" stroke-width="${bw}"
        style="transition:all .15s"/>
      <text x="${p.x+NW/2}" y="${p.y+11}" text-anchor="middle" dominant-baseline="central"
        fill="${lc}" font-size="9" font-family="IBM Plex Mono,monospace" font-weight="500">${c.id}</text>
      <text x="${p.x+NW/2}" y="${p.y+23}" text-anchor="middle" dominant-baseline="central"
        fill="#8a8780" font-size="7.5" font-family="IBM Plex Sans,sans-serif">${shortTitle}</text>
    </g>`;
  });

  svg.innerHTML = html;
}

// ── Pathway hover interactions ──
function pathHover(id) {
  const prereqs  = new Set(PREREQS[id]||[]);
  const dependents = new Set(
    COURSES.filter(c=>(PREREQS[c.id]||[]).includes(id)).map(c=>c.id)
  );

  // Nodes
  document.querySelectorAll('.p-node').forEach(el=>{
    const nid = el.dataset.id;
    if(nid===id) {
      // hovered node: full brightness, white outline glow
      el.style.opacity='1';
      el.querySelector('rect').style.filter='brightness(1.4)';
      el.querySelector('rect').style.strokeWidth='2';
    } else if(prereqs.has(nid)) {
      // upstream prereq: cyan tint
      el.style.opacity='1';
      el.querySelector('rect').style.filter='brightness(1.2)';
      el.querySelector('rect').style.stroke='#22d3ee';
      el.querySelector('rect').style.strokeWidth='1.5';
    } else if(dependents.has(nid)) {
      // downstream dependent: amber tint
      el.style.opacity='1';
      el.querySelector('rect').style.filter='brightness(1.2)';
      el.querySelector('rect').style.stroke='#f59e0b';
      el.querySelector('rect').style.strokeWidth='1.5';
    } else {
      // unrelated: fade out
      el.style.opacity='0.18';
      el.querySelector('rect').style.filter='';
    }
  });

  // Edges
  document.querySelectorAll('.p-edge').forEach(el=>{
    const src=el.dataset.src, tgt=el.dataset.tgt;
    const isPrereqEdge  = tgt===id && prereqs.has(src);
    const isDependentEdge = src===id && dependents.has(tgt);
    if(isPrereqEdge) {
      el.style.stroke='#22d3ee';
      el.style.strokeWidth='1.8';
      el.style.opacity='1';
      el.setAttribute('marker-end','url(#arr-pre)');
    } else if(isDependentEdge) {
      el.style.stroke='#f59e0b';
      el.style.strokeWidth='1.8';
      el.style.opacity='1';
      el.setAttribute('marker-end','url(#arr-dep)');
    } else {
      el.style.opacity='0.06';
      el.style.strokeWidth='1';
      el.setAttribute('marker-end','url(#arr)');
    }
  });
}

function pathClear() {
  document.querySelectorAll('.p-node').forEach(el=>{
    el.style.opacity='1';
    const rect=el.querySelector('rect');
    rect.style.filter='';
    rect.style.stroke='';
    rect.style.strokeWidth='';
  });
  document.querySelectorAll('.p-edge').forEach(el=>{
    el.style.opacity='1';
    el.style.stroke='#333636';
    el.style.strokeWidth='1';
    el.setAttribute('marker-end','url(#arr)');
  });
}

// ── Detail panel ──
function showDetail(id) {
  const c = COURSES.find(x=>x.id===id);
  if(!c) return;
  document.getElementById('d-id').textContent = `SI ${c.id} · ${c.level}-level · ${c.term}`;
  document.getElementById('d-title').textContent = c.title;
  document.getElementById('d-meta').textContent = c.instructor;
  document.getElementById('d-tools').innerHTML = c.tools.map(t=>`<span class="dtool">${t}</span>`).join('');
  const ai = aiInfo(c.ai_policy);
  const aiEl = document.getElementById('d-ai');
  aiEl.textContent = c.ai_policy||'Not specified';
  aiEl.className = 'daibadge '+(ai.cls==='ai-ban'?'ai-ban':ai.cls==='ai-on'?'ai-on':ai.cls==='ai-ok'?'ai-ok':'');
  aiEl.style.cssText = ai.cls===''?'color:var(--text3);background:var(--surface3)':'';
  document.getElementById('d-topics').innerHTML = c.topics.map(t=>`<div class="dtopic">${t}</div>`).join('');
  const cw=document.getElementById('d-C-wrap'),lw=document.getElementById('d-L-wrap'),aw=document.getElementById('d-A-wrap');
  document.getElementById('d-C').innerHTML = c.obj_C.map(o=>`<div class="dobj C">${o}</div>`).join('');
  document.getElementById('d-L').innerHTML = c.obj_L.map(o=>`<div class="dobj L">${o}</div>`).join('');
  document.getElementById('d-A').innerHTML = c.obj_A.map(o=>`<div class="dobj A">${o}</div>`).join('');
  cw.style.display=c.obj_C.length?'block':'none';
  lw.style.display=c.obj_L.length?'block':'none';
  aw.style.display=c.obj_A.length?'block':'none';
  document.getElementById('d-ped').textContent = c.pedagogy;
  document.getElementById('d-asmt').innerHTML = Object.entries(c.assessment).map(([k,v])=>`<b>${k.replace(/_/g,' ')}:</b> ${v}<br>`).join('');
  document.getElementById('d-notable').textContent = c.notable;
  document.getElementById('detail').classList.add('open');
}

function closeDetail(){document.getElementById('detail').classList.remove('open');}

// Init
renderCards();