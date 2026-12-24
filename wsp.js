(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const icons = {
    bookmark:'M6 3h12v18l-6-4-6 4V3Z',
    trend:'M2 18l7-7 4 4 9-10M15 5h7v7',
    news:'M5 20h14a2 2 0 0 0 2-2V4H6v14a2 2 0 0 1-4 0V8h4M10 8h7M10 12h7M10 16h4',
    terminal:'M4 5l7 7-7 7M12 19h8', info:'M12 11v5M12 7.5v.3M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    right:'M9 6l6 6-6 6',arrow:'M5 19 19 5M6 5h13v13', close:'M5 5l14 14M19 5 5 19',
    refresh:'M20 10a8 8 0 0 0-14-3L3 10M3 4v6h6M4 14a8 8 0 0 0 14 3l3-3M21 20v-6h-6',
    play:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M10 8.5v7l5.5-3.5Z',
    copy:'M9 9h12v12H9zM5 15H3V3h12v2',down:'M12 3v13m-5-5 5 5 5-5M3 16v5h18v-5',
    layers:'M12 2 2 7l10 5 10-5ZM2 12l10 5 10-5M2 17l10 5 10-5',
    edit:'M14 5l5 5M3 21l5-1L21 7l-5-5L3 15ZM13 21h8',
    merge:'M4 20v-4c0-5 8-3 8-9V3M20 20v-4c0-5-8-3-8-9M8 7l4-4 4 4',
    read:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0M6 11h2l2-4 2 7 2-3h1',
    tune:'M5 3v8m0 6v4M12 3v2m0 6v10m7-18v8m0 6v4M2 11h6v6H2zM9 5h6v6H9zM16 11h6v6h-6z',
    erase:'M4 18l-2-2L15 3l7 7-11 11H7zM7 11l8 7M11 21h11'
  };
  function svg(name) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>';
  }
  const icon = name => '<i>'+svg(name)+'</i>';
  $$('i[data-icon]').forEach(el => {if(icons[el.dataset.icon])el.innerHTML=svg(el.dataset.icon)});
  const esc = str => str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const colors=['var(--mint)','var(--purple)','var(--gold)','#7fb8ff','#f89abb','#6fd6ed'];
  let timer;
  function toast(msg){
    clearTimeout(timer);
    $('#toast').textContent=msg;
    timer=setTimeout(()=>$('#toast').textContent='',3200);
  }
  function download(name,text,type='text/plain'){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));
    link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
  }
  const detail=$('#detail'), body=$('#detailBody');
  function openDetail(title,html){
    $('#dialogTitle').textContent=title;body.innerHTML=html;
    if(!detail.open)detail.showModal();
    detail.scrollTop=0;
    detail.querySelector('.close').focus({preventScroll:true});
  }
  $$('dialog').forEach(el=>{
    el.querySelector('.close').onclick=()=>el.close();
    el.onclick=ev=>{
      const rect=el.getBoundingClientRect();
      if(ev.target===el && (ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom))el.close();
    };
  });
  $('#play').onclick=$('#watch').onclick=()=>{
    $('#movie').showModal();
    $('video').play().catch(()=>{ /* native controls remain available */ });
  };
  $('#movie').onclose=()=>$('video').pause();
  const nav=$$('nav a');
  function mark(){
    const atBottom=innerHeight+scrollY>=document.documentElement.scrollHeight-3;
    const current=atBottom?nav.at(-1):nav.filter(a=>$(a.hash).getBoundingClientRect().top<145).at(-1)||nav[0];
    for(const a of nav)if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  }
  addEventListener('scroll',mark,{passive:true});mark();

  // Classify a paper once per matching keyword, using its first submission in UTC.
  const data=window.WSP_DATA;
  const names=['WSP','모델 편집','모델 병합','가중치 학습','LoRA','언러닝'].slice(0,data.terms.length);
  const byId=new Map(data.papers.map(p=>[p.id,p]));
  const short=date=>date.slice(5).replace('-','/');
  const pretty=date=>date.replaceAll('-','.');
  const day=86400000, epoch=Date.parse(data.start);
  const weekOf=date=>Math.floor((Date.parse(date)-epoch)/(day*7));
  const iso=n=>new Date(epoch+n*day).toISOString().slice(0,10);
  const weeks=Array.from({length:weekOf(data.asOf)+1},(_,i)=>({
    start:iso(i*7),end:iso(i*7+6)>data.asOf?data.asOf:iso(i*7+6),
    partial:iso(i*7+6)>data.asOf,counts:data.terms.map(()=>0)
  }));
  for(const paper of data.papers){
    const w=weeks[weekOf(paper.date)];
    for(const term of paper.terms)w.counts[data.terms.indexOf(term)]++;
  }
  weeks.forEach((w,i)=>{w.cumulative=w.counts.map((n,j)=>n+(weeks[i-1]?.cumulative[j]||0))});
  const period=$('#period');
  if(weeks.length>8)period.add(new Option('전체 기간',weeks.length));
  const shown=new Set([0,1,2]);
  let highlighted=0;
  let cumulative=false;
  $('#stamp').textContent=pretty(data.asOf)+' 업데이트';
  $('#legend').innerHTML=names.map((name,i)=>`<button aria-pressed="${shown.has(i)}" title="${data.terms[i]} 그래프 켜기 또는 끄기"><span class="dot" style="--c:${colors[i]}"></span>${name}</button>`).join('');
  $$('#legend button').forEach((button,i)=>{
    button.onclick=()=>{
      if(shown.has(i)){
        if(shown.size===1){toast('한 분야 이상 표시해 주세요.');return}
        shown.delete(i);
        if(i===highlighted)highlighted=Math.min(...shown);
      }else {shown.add(i);highlighted=i}
      button.setAttribute('aria-pressed',shown.has(i));draw();
    };
  });
  $('#weekly').onclick=()=>{cumulative=false;draw()};
  $('#total').onclick=()=>{cumulative=true;draw()};
  period.onchange=draw;
  const plot=$('#plot'), tip=$('#tooltip');
  function draw(){
    tip.hidden=true;
    $('#total').setAttribute('aria-pressed',cumulative);
    $('#weekly').setAttribute('aria-pressed',!cumulative);
    const slice=weeks.slice(-Number(period.value));
    const values=slice.map(w=>cumulative?w.cumulative:w.counts);
    const width=plot.clientWidth,height=plot.clientHeight;
    const top=15,bottom=height-30,left=30,right=width-21;
    const gap=(right-left)/(slice.length-1);
    const max=Math.max(1,...values.flatMap(row=>row.filter((_,i)=>shown.has(i))));
    const step=[1,2,3,4,5,10,15,20,25,40,50,65,75,100,200,500].find(v=>4*v>=max)||Math.ceil(max/4);
    const x=i=>left+i*gap, y=n=>bottom-(bottom-top)*n/(4*step);
    let code=`<svg viewBox="0 0 ${width} ${height}" aria-hidden="true">`;
    for(let j=0;j<=4;j++){
      const v=step*j;
      code+=`<text x="${left-14}" y="${y(v)+4}" text-anchor="end">${v}</text><path stroke="#2b3746" stroke-dasharray="${j?'4 5':'none'}" d="M${left} ${y(v)}H${right}"/>`;
    }
    const last=slice.length-1;
    const partial=slice[last].partial;
    slice.forEach((w,i)=>{
      if(i!==last && (last-i)%Math.ceil(42/gap))return;
      code+=`<text x="${x(i)}" y="${height-6}" text-anchor="middle">${short(w.start)}${w.partial?'*':''}</text>`;
    });
    names.forEach((_,j)=>{
      if(!shown.has(j))return;
      const color=colors[j];
      const points=values.map((v,i)=>[x(i),y(v[j])]);
      const path='M'+points.join('L');
      code+=`<defs><linearGradient id="fill${j}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity="${j===0?.25:.10}"/><stop offset="1" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs>
        <path d="${path}V${bottom}H${left}Z" fill="url(#fill${j})"/>
        <path d="M${points.slice(0,partial?-1:undefined).join('L')}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round"/>`;
      if(partial)code+=`<path d="M${points.slice(-2).join('L')}" stroke-dasharray="5 5" stroke-width="2" stroke="${color}"/>`;
      points.forEach(([cx,cy],i)=>{
        if(gap>16||i===last)code+=`<circle cx="${cx}" cy="${cy}" r="3.6" fill="${slice[i].partial?'#101721':color}" stroke="${slice[i].partial?color:'#101721'}" stroke-width="1.6"/>`;
      });
    });
    plot.innerHTML=code+'</svg>';
    slice.forEach((w,i)=>{
      const button=document.createElement('button');
      const a=Math.max(0,x(i)-gap/2), b=Math.min(width,x(i)+gap/2);
      Object.assign(button.style,{left:a+'px',width:b-a+'px'});
      const range=short(w.start)+' – '+short(w.end)+(w.partial?' 집계 중':'');
      const list=names.map((name,j)=>shown.has(j)?`<div class="row"><span>${name}</span><b>${values[i][j]}편</b></div>`:'').join('');
      button.setAttribute('aria-label',range+' '+list.replace(/<[^>]+>/g,' ')+' 논문 보기');
      button.onpointerenter=button.onfocus=()=>{
        tip.style.left=Math.min(width-158,Math.max(0,x(i)+(x(i)>width/2?-170:10)))+'px';
        tip.innerHTML='<b>'+range+'</b>'+list;tip.hidden=false;
      };
      button.onpointerleave=button.onblur=()=>tip.hidden=true;
      button.onclick=()=>{tip.hidden=true;showPapers(cumulative?data.start:w.start,w.end)};
      plot.append(button);
    });
    $('#unit').textContent='arXiv · '+(cumulative?'전체 누적':'주간 신규')+' 논문 수 (편)'+(partial?'　* 집계 중':'');
    const closed=weeks.filter(w=>!w.partial).slice(-2);
    const j=highlighted;
    const [prev,now]=closed;
    const a=prev.counts[j],b=now.counts[j];
    const delta=b-a;
    const change=delta===0?'변동 없음':Math.abs(delta)+'편 '+(delta>0?'증가':'감소');
    $('#insight').innerHTML=`<strong>주간 요약</strong>${short(now.start)}–${short(now.end)} ${names[j]} 신규 논문 ${b}편 · 전주 대비 ${change}`;
  }
  new ResizeObserver(draw).observe(plot);
  draw();

  $('#analysis').onclick=()=>{
    const closed=weeks.filter(w=>!w.partial).slice(-4);
    openDetail('연구 흐름 읽기',`<div class="meta">${pretty(closed[0].start)} – ${pretty(closed.at(-1).end)} · 최근 4개 완료 주</div>
      <h3>분야별 주간 신규 논문</h3>
      ${names.map((name,j)=>'<p><strong>'+name+'</strong>　'+closed.map(w=>w.counts[j]+'편').join(' → ')+'</p>').join('')}
      <p>제목과 초록의 검색 결과입니다. 논문 수는 연구 활동의 한 단서로, 모델의 성능 향상이나 실제 도입을 뜻하지 않습니다.</p>
      <h3>2026년 11월 · 가중치만으로 알 수 있을까?</h3>
      <p><a href="https://rikiyat.github.io/blog/weight-space-programming/" target="_blank" rel="noopener">초기 보고</a>는 언어 모델이 다른 신경망을 읽고 고칠 수 있는 사례를 보였습니다. <a href="https://arxiv.org/abs/2612.07194" target="_blank" rel="noopener">반례 실험</a>에서는 첫 층을 유지한 채 목표만 바꾼 모델의 행동을 잘못 추정했습니다. 가중치만 읽은 경우와 실행 결과를 본 경우를 분리해서 보세요.</p>
      <h3>2026년 12월 · 단순 보정도 같은 효과를 낼까?</h3>
      <p><a href="https://arxiv.org/abs/2612.35333" target="_blank" rel="noopener">뇌우 예측 실험</a>은 별도 계절에서 간단한 보정과 비교했습니다. <a href="https://arxiv.org/abs/2612.32829" target="_blank" rel="noopener">ModelRx</a>는 편집 전 설정 변경과 저장 후 재검사까지 포함했습니다. 두 사례에서 가져올 질문은 어떤 대조군을 이겼고, 어느 조건까지 개선이 유지됐느냐입니다.</p>
      <blockquote>다음 논문을 볼 때는 모델 버전과 관측 범위, 같은 비용의 비교 방법, 새 조건의 실패율부터 확인하세요.</blockquote>
      <button class="primary" id="compare">검증 질문을 프롬프트에 추가</button>`);
    $('#compare').onclick=()=>{
      for(const note of notes)if(['2612.35333','2612.32829'].includes(note.id))added.add(note);
      generate();goPrompt();
    };
  };

  // Use arXiv IDs, not dates, so papers indexed late appear on the next review.
  const shelfKey='ai-concepts.wsp.library.v1';
  const saved=new Set(), reviewed=new Set();
  let reviewedAt='', canSave=true;
  try{
    const record=JSON.parse(localStorage.getItem(shelfKey)||'{}');
    if(Array.isArray(record.saved))record.saved.forEach(id=>saved.add(id));
    if(Array.isArray(record.reviewed))record.reviewed.forEach(id=>reviewed.add(id));
    if(/^\d{4}-\d{2}-\d{2}$/.test(record.reviewedAt))reviewedAt=record.reviewedAt;
  }catch{canSave=false}
  function fresh(p){return !!reviewedAt&&!reviewed.has(p.id)}
  function updateShelf(){
    const count=data.papers.filter(fresh).length;
    $('#shelf span').hidden=!count;
    $('#shelf').title=count?'새로 수집된 논문 '+count+'편':'저장한 논문과 업데이트 확인';
    $('#shelf').setAttribute('aria-label','내 서재 · '+$('#shelf').title);
  }
  function persist(){
    try{
      localStorage.setItem(shelfKey,JSON.stringify({saved:[...saved],reviewed:[...reviewed],reviewedAt}));
      canSave=true;
    }catch{canSave=false}
    updateShelf();
  }
  updateShelf();
  function pin(p){
    return `<button class="pin" aria-label="${esc(p.title)} 저장" aria-pressed="${saved.has(p.id)}" title="${saved.has(p.id)?'저장 해제':'내 서재에 저장'}" data-paper="${p.id}">${icon('bookmark')}</button>`;
  }
  function togglePin(b){
    const id=b.dataset.paper;
    if(saved.has(id))saved.delete(id);else saved.add(id);
    persist();
    b.setAttribute('aria-pressed',saved.has(id));
    b.title=saved.has(id)?'저장 해제':'내 서재에 저장';
  }
  function exportSaved(){
    const list=['# WSP 연구 기록','집계일 '+data.asOf,''];
    for(const p of data.papers.filter(p=>saved.has(p.id))){
      const n=notes.find(n=>n.id===p.id);
      list.push('## '+p.title.replace(/[<>]/g,''),'',p.date+' · '+p.terms.join(' · '),
        '[arXiv '+p.id+'](https://arxiv.org/abs/'+p.id+')','');
      if(n)list.push(n.summary,'','> '+n.prompt,'');
    }
    download('wsp-library-'+data.asOf+'.md',list.join('\n'),'text/markdown');
  }
  function showPapers(from,to,library=false){
    const rows=library?data.papers:data.papers.filter(p=>p.date>=from && p.date<=to && p.terms.some(t=>shown.has(data.terms.indexOf(t))));
    const options=names.map((v,j)=>library||shown.has(j)?`<option value="${j}">${v}</option>`:'').join('');
    const tabs=library?`<div class="shelfTabs" role="group" aria-label="논문 목록 선택">
      <button data-view="saved">저장한 논문</button><button data-view="new">새 논문</button><button data-view="all">전체</button>
      </div><p class="shelfInfo" id="shelfInfo"></p>
      <div class="row"><button id="record">현재 목록 확인 완료</button><button id="saveList">${icon('down')}서재 내보내기</button></div>`:
      `<div class="row"><span class="help">${pretty(from)} – ${pretty(to)} · 중복 제외 ${rows.length}편</span><button class="more" id="openShelf">내 서재 ${icon('right')}</button></div>`;
    openDetail(library?'내 서재':'논문 목록',tabs+
      `<div class="shelfTools"><input id="paperSearch" type="search" placeholder="제목, 분야 또는 arXiv ID 검색" aria-label="논문 검색"><select id="paperField" aria-label="논문 분야"><option value="">선택 분야 전체</option>${options}</select></div>
      <div id="resultCount" class="shelfInfo" role="status"></div><div id="results"></div>`);
    let view=library&&rows.some(fresh)?'new':library&&rows.some(p=>saved.has(p.id))?'saved':'all';
    const select=$('#paperField'), search=$('#paperSearch');
    function renderList(){
      const query=search.value.toLowerCase().trim();
      const pinned=rows.filter(p=>saved.has(p.id));
      const arriving=rows.filter(fresh);
      const source={saved:pinned,new:arriving,all:rows};
      if(library){
        $$('.shelfTabs button').forEach(b=>{
          b.setAttribute('aria-pressed',view===b.dataset.view);
          b.textContent=({saved:'저장',new:'새 논문',all:'전체'})[b.dataset.view]+' '+source[b.dataset.view].length;
        });
        $('#shelfInfo').textContent=!canSave?'브라우저 저장소를 쓸 수 없어 이 탭에서만 유지됩니다.':
          (reviewedAt?pretty(reviewedAt)+'에 확인한 목록과 비교합니다.':'전체 목록을 확인 완료로 표시하면 다음 갱신부터 새 논문을 구분합니다.')+' 저장 범위는 이 브라우저입니다.';
        $('#saveList').disabled=!pinned.length;
        $('#record').disabled=reviewedAt===data.asOf&&!arriving.length;
        $('#record').textContent=$('#record').disabled?'전체 목록 확인 완료':'전체 '+rows.length+'편 확인 완료';
      }
      const matches=source[view].filter(p=>!select.value||p.terms.includes(data.terms[select.value])).filter(p=>{
        const note=notes.find(n=>n.id===p.id);
        return [p.id,p.title,...p.terms,...p.terms.map(t=>names[data.terms.indexOf(t)]),note?.headline,note?.label].join(' ').toLowerCase().includes(query);
      });
      const empty=view==='new'&&!arriving.length?(reviewedAt?'새로 수집된 논문이 없습니다.':'먼저 전체 목록을 확인 완료로 표시해 주세요.'):
        view==='saved'&&!pinned.length?'논문 옆의 북마크를 눌러 저장해 보세요.':'조건에 맞는 논문이 없습니다.';
      $('#resultCount').textContent=(matches.length?matches.length+'편':empty)+(!canSave&&!library?' · 현재 탭에서만 저장됩니다.':'');
      $('#results').innerHTML=matches.map(p=>{
        const note=notes.find(n=>n.id===p.id);
        return `<div class="article"><div><small>${fresh(p)?'신규 · ':''}${pretty(p.date)} · ${p.terms.map(t=>names[data.terms.indexOf(t)]).join(' · ')}</small><a href="https://arxiv.org/abs/${p.id}" target="_blank" rel="noopener">${esc(p.title)} ↗</a>
          ${note?`<br><button class="more" data-attach="${p.id}">${icon('terminal')}검증 질문 추가</button>`:''}</div>${pin(p)}</div>`;
      }).join('');
    }
    $('#results').onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.dataset.attach){
        added.add(notes.find(n=>n.id===b.dataset.attach));generate();goPrompt();toast('검증 조건을 추가했습니다.');return;
      }
      const id=b.dataset.paper;
      togglePin(b);renderList();
      ($('#results [data-paper="'+id+'"]')||search).focus({preventScroll:true});
    };
    if(library){
      $('#saveList').onclick=exportSaved;
      $('#record').onclick=()=>{
        reviewed.clear();data.papers.forEach(p=>reviewed.add(p.id));
        reviewedAt=data.asOf;persist();renderList();
      };
      $$('.shelfTabs button').forEach(b=>b.onclick=()=>{view=b.dataset.view;renderList()});
    }else $('#openShelf').onclick=()=>showPapers(null,null,true);
    select.onchange=search.oninput=renderList;
    renderList();
  }
  $('#shelf').onclick=()=>showPapers(null,null,true);
  $('#papers').onclick=()=>showPapers(cumulative?data.start:weeks.slice(-Number(period.value))[0].start,data.asOf);
  $('#update').onclick=$('#about').onclick=()=>{
    openDetail('데이터와 업데이트',`<div class="meta">${pretty(data.start)} – ${pretty(data.asOf)} · UTC</div>
      <h3>분야별 검색 결과</h3>
      <p>${data.terms.map((t,j)=>'<code>'+t+'</code>　'+weeks.at(-1).cumulative[j]+'편').join('<br>')}</p>
      <p>arXiv 제목 또는 초록의 문구를 검색해 최초 제출일을 기준으로 월요일부터 일요일까지 묶습니다. 논문 ID별로 개정판은 한 번만 셉니다. 한 논문이 여러 분야에 속할 수 있어 중복을 제외하면 총 ${data.papers.length}편입니다.</p>
      <p>LoRA는 전체 명칭인 low-rank adaptation으로 검색합니다. 약어만 쓴 논문은 빠질 수 있고, 비교 기법으로만 언급한 논문도 포함될 수 있습니다.</p>
      <p>점선은 진행 중인 주입니다. 색인 지연이나 개정으로 지난주 수도 달라질 수 있습니다. 논문 수로 성능이나 현장 채택률을 판단할 수 없습니다.</p>
      <h3>자료 갱신</h3><p>이 페이지는 저장소에 반영된 최신 집계를 읽습니다. 브리핑은 원문을 검토해 별도로 선정합니다. 관리자는 ai-daily-routine에서 아래 명령으로 arXiv를 다시 조회할 수 있습니다.</p>
      <code>python scripts/build-wsp.py --refresh</code>
      <div class="actions"><button class="primary" id="reload">최신 파일 다시 읽기</button><button class="secondary" id="export">주간 CSV 저장</button></div>`);
    $('#reload').onclick=()=>{
      const s=document.createElement('script');
      s.src='data/wsp.js?t='+Date.now();
      s.onerror=()=>{$('#reload').textContent='불러오기 실패 · 다시 시도';s.remove()};
      s.onload=()=>{
        if(JSON.stringify(window.WSP_DATA)!==JSON.stringify(data)){
          $('#reload').textContent='새 자료 적용 · 입력 내용 초기화';
          $('#reload').onclick=()=>location.reload();
        }else{detail.close();toast('저장된 최신 집계와 같습니다.')}
        s.remove();
      };
      document.head.append(s);
    };
    $('#export').onclick=()=>download('wsp-'+data.asOf+'.csv','\ufeff'+['시작일,종료일,진행 중,'+names.join(','),...weeks.map(w=>[w.start,w.end,w.partial,...w.counts].join(','))].join('\r\n'),'text/csv');
  };
  const topics=data.fields;
  const form=$('#builder'),fields=form.elements,added=new Set();
  const notes=data.notes.map(note=>({...note,...byId.get(note.id)})).sort((a,b)=>b.date.localeCompare(a.date));
  function goPrompt(){
    detail.close();location.hash='prompt';$('#prompt').scrollIntoView();
  }
  function cards(target,list){
    target.innerHTML=list.map((n,i)=>`<button class="story"><span class="meta"><span class="tag" style="--c:${colors[i%colors.length]}">${esc(n.label)}</span>${pretty(n.date)}</span><b>${esc(n.headline)}</b>${icon('right')}</button>`).join('');
    [...target.children].forEach((button,i)=>button.onclick=()=>showNote(list[i]));
  }
  function showNote(n){
      openDetail(n.label,`<div class="row"><div class="meta">arXiv · ${pretty(n.date)} · 저자 보고</div>${pin(n)}</div>
        <h3>${esc(n.headline)}</h3><p>${esc(n.summary)}</p>
        <p><a href="https://arxiv.org/abs/${n.id}" target="_blank" rel="noopener">${esc(n.title)} ↗</a></p>
        <h3>프롬프트에 넣을 검증 조건</h3><blockquote>${esc(n.prompt)}</blockquote>
        <div class="actions"><button class="primary" id="attach">프롬프트에 추가</button><button class="secondary" id="moreNotes">전체 브리핑</button></div>`);
      const bookmark=body.querySelector('.pin');
      bookmark.onclick=()=>{togglePin(bookmark);if(!canSave)bookmark.textContent='탭에서만 저장'};
      $('#moreNotes').onclick=allNotes;
      $('#attach').onclick=()=>{added.add(n);generate();goPrompt();toast('검증 조건을 추가했습니다.')};
  }
  function allNotes(){openDetail('연구 브리핑','');cards(body,notes)}
  cards($('#news'),notes.slice(0,4));
  $('#allNews').onclick=allNotes;
  $('#topics').innerHTML=topics.map((t,i)=>`<button style="--c:${colors[i%colors.length]}">${icon(t.icon)}<b>${esc(t.name)}${icon('arrow')}</b><small>${esc(t.intro)}</small></button>`).join('');
  $$('#topics button').forEach((button,i)=>{
    const topic=topics[i];
    fields.field.add(new Option(topic.name,i));
    button.onclick=()=>{
      const recent=weeks.filter(w=>!w.partial).slice(-4);
      const related=notes.find(n=>n.terms.includes(data.terms[i]));
      const trend=i<names.length?`<h3>최근 4주 신규 논문</h3>
        <p>${short(recent[0].start)}–${short(recent.at(-1).end)}　${recent.map(w=>w.counts[i]+'편').join(' → ')}</p>
        <button class="more" id="compareTopic">${icon('trend')}${i===0?'WSP만 보기':'WSP와 그래프로 비교'}</button>
        ${related?`<p><button class="more" id="topicBrief">${icon('news')}${esc(related.headline)} ${icon('right')}</button></p>`:''}`:'';
      openDetail(topic.name,`<div class="meta">${esc(topic.en)}</div><p>${esc(topic.detail)}</p>
        ${trend}
        <h3>검증 예시</h3><blockquote>${esc(topic.test)}</blockquote>
        <p><a href="${esc(topic.url)}" target="_blank" rel="noopener">관련 ${topic.url.startsWith('docs/')?'기술 문서':'논문'} 읽기 ↗</a></p>
        <div class="actions"><button class="primary" id="use">예시로 작성하기</button></div>
        <p class="help">선택한 분야의 예시로 입력란을 채웁니다. 추가한 브리핑은 유지됩니다.</p>`);
      $('#use').onclick=()=>{fields.field.value=i;loadExample();goPrompt()};
      if(related)$('#topicBrief').onclick=()=>showNote(related);
      if(trend)$('#compareTopic').onclick=()=>{
        shown.clear();shown.add(0);shown.add(i);highlighted=i;cumulative=false;
        $$('#legend button').forEach((b,j)=>b.setAttribute('aria-pressed',shown.has(j)));
        detail.close();draw();
        $('.trends').scrollIntoView({block:'center'});
      };
    };
  });
  const exampleKeys=['model','goal','keep','baseline'];
  const defaultBudget={api:'탐색용 API 요청 최대 20회',read:'탐색용 순전파 최대 20회',weights:'탐색용 순전파 최대 20회'};
  const access={
    weights:'대상 모델 복사본만 사용해. 원본을 보존하고, 변경한 텐서 이름·모양·이전 값과 패치 차이, 복구 방법을 남겨. 한 번에 한 가설만 시험해.',
    read:'가중치와 통계를 읽기만 해. 수정·저장·재학습은 금지해. 관측한 근거와 아직 검증하지 못한 변경 가설을 나눠 보고해.',
    api:'API 입출력만 볼 수 있어. 내부 가중치나 활성값에 접근했다고 가정하지 마. 가중치 편집 없이 프롬프트와 추론 설정, 후처리만 비교해.'
  };
  function loadExample(alternate=false){
    const topic=topics[fields.field.value];
    const t=alternate===true?topic.alternate:topic;
    for(const key of exampleKeys)fields[key].value=t[key];
    generate();
  }
  function generate(){
    const topic=topics[fields.field.value],mode=fields.access.value;
    const val=k=>fields[k].value.trim()||'[미정 · 먼저 확인]';
    const example=[topic,topic.alternate].find(t=>t&&exampleKeys.every(key=>val(key)===t[key]));
    const test=mode==='api'?'고정된 평가 입력으로 원본 응답과 지시문만 바꾼 응답을 비교해. 내부 원인은 단정하지 마.':
      mode==='read'?'관측한 텐서의 통계와 모델 출력을 대조해. 접근할 수 없는 값은 미확인으로 표시해.':
      example?.test||topic.check;
    const text=[
      '['+topic.name+' · 실험 설계]\n대상  '+val('model')+'\n목표  '+val('goal'),
      '1. 접근과 예산\n'+access[mode]+'\n'+val('budget')+'. 도구, 입력 표본, 버전이나 예산이 불명확하면 실행 전에 확인해.',
      '2. 비교 설계\n원본과 비교 방법('+val('baseline')+')을 같은 입력, 시드, 디코딩 조건에서 평가해. 탐색과 최종 평가 표본을 분리하고 최종 정답은 편집자에게 공개하지 마. '+test,
      '3. 보존과 중단\n'+val('keep')+' 기준 미달이면 변경을 채택하지 말고 원본을 유지해.',
      ...[...added].map(n=>'추가 검증 · arXiv '+n.id+'\n접근 범위에서 가능한 항목만 시험하고 나머지는 미검증으로 남겨. '+n.prompt),
      '4. 결과 형식\n가설과 반례, 방법별 표본 수·성공률·부작용·총 실행 비용을 표로 정리해. 실제 측정과 제안을 구분하고 실행하지 않은 수치는 비워 둬.'
    ];
    $('#output').textContent=text.join('\n\n');
    $('#output').scrollTop=0;
    $('#added').replaceChildren();
    for(const n of added){
      const b=document.createElement('button');
      b.textContent=n.label+' ×';b.setAttribute('aria-label',n.headline+' 제거');
      b.onclick=()=>{added.delete(n);generate()};
      $('#added').append(b);
    }
  }
  form.onsubmit=e=>e.preventDefault();
  fields.field.onchange=()=>loadExample();
  $('#llmExample').onclick=()=>{fields.field.value='0';loadExample(true);toast('반복 응답 예시를 불러왔습니다.')};
  fields.access.onchange=()=>{
    if(Object.values(defaultBudget).includes(fields.budget.value)){
      fields.budget.value=defaultBudget[fields.access.value];
    }
    generate();
  };
  form.oninput=generate;
  $('#reset').onclick=()=>{form.reset();added.clear();loadExample()};
  loadExample();
  $('#copy').onclick=async()=>{
    try{await navigator.clipboard.writeText($('#output').textContent);toast('요청문을 복사했습니다.')}
    catch{
      const range=document.createRange();range.selectNodeContents($('#output'));
      getSelection().removeAllRanges();getSelection().addRange(range);
      toast(document.execCommand('copy')?'요청문을 복사했습니다.':'선택된 요청문을 복사해 주세요.');
    }
  };
  $('#exportPrompt').onclick=()=>download('wsp-prompt.txt',$('#output').textContent);
  const storageKey='ai-concepts.wsp.checks.v1';
  const tasks=['대상 버전, 접근 권한, 원본 복구 경로를 기록했다.','실패 사례와 보존할 정상 사례를 구분했다.',
    '무수정 원본과 비용이 낮은 비교 방법을 정했다.','탐색용 데이터와 최종 평가용 데이터를 분리했다.',
    '순전파 횟수와 토큰, 실행 시간의 한도를 정했다.','새 조건에서 중단할 수치와 재검증 절차를 정했다.'];
  $('#tasks').innerHTML=tasks.map(t=>'<label><input type="checkbox">'+t+'</label>').join('');
  const boxes=$$('#tasks input');
  try{
    const saved=JSON.parse(localStorage.getItem(storageKey));
    boxes.forEach((b,i)=>b.checked=saved?.[i]===true);
  }catch{}
  function count(save){
    $('#count').textContent=boxes.filter(b=>b.checked).length+' / '+boxes.length;
    if(save)try{localStorage.setItem(storageKey,JSON.stringify(boxes.map(b=>b.checked)))}
    catch{$('#saveStatus').textContent='브라우저 저장소를 사용할 수 없어 이 탭에서만 유지합니다.'}
  }
  $('#tasks').onchange=()=>count(true);
  $('#clear').onclick=()=>{boxes.forEach(b=>b.checked=false);count(true)};
  count(false);
})();
