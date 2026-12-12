(function(){
  'use strict';
  var sheet=document.querySelector('.sheet');if(!sheet)return;
  var sections=Array.prototype.slice.call(sheet.querySelectorAll(':scope > section > h2'));
  if(sections.length){
    var nav=document.createElement('nav');nav.className='doc-toc';nav.setAttribute('aria-label','\uC774 \uAE00\uC758 \uBAA9\uCC28');
    var label=document.createElement('span');label.textContent='\uC774 \uAE00\uC758 \uBAA9\uCC28';nav.appendChild(label);
    var list=document.createElement('div');list.className='doc-toc-links';
    sections.forEach(function(h,i){var id='section-'+String(i+1).padStart(2,'0');h.id=id;var a=document.createElement('a');a.href='#'+id;var clone=h.cloneNode(true);clone.querySelectorAll('.n').forEach(function(n){n.remove()});a.textContent=String(i+1).padStart(2,'0')+'  '+clone.textContent.trim();list.appendChild(a)});
    nav.appendChild(list);var spec=sheet.querySelector('.spec');if(spec)spec.insertAdjacentElement('afterend',nav);else sheet.insertBefore(nav,sheet.firstChild);
  }
  var slug=location.pathname.split('/').pop().replace(/\.html$/,'');
  fetch('../data/artifacts.json',{cache:'no-store'}).then(function(r){if(!r.ok)throw Error(r.status);return r.json()}).then(function(data){
    var items=data.items||[];var idx=items.findIndex(function(d){return d.slug===slug});if(idx<0)return;
    var nav=document.createElement('nav');nav.className='doc-neighbors';nav.setAttribute('aria-label','\uC774\uC5B4 \uC77D\uC744 \uBB38\uC11C');
    var prev=items[idx-1],next=items[idx+1];
    function link(d,word){var a=document.createElement('a');a.href=/^https?:\/\//.test(d.url)?d.url:'../'+d.url;a.innerHTML='<small>'+word+'</small><strong></strong>';a.querySelector('strong').textContent=d.title;return a}
    if(prev)nav.appendChild(link(prev,'\u2190 \uC774\uC804 \uBB38\uC11C'));if(next)nav.appendChild(link(next,'\uB2E4\uC74C \uBB38\uC11C \u2192'));
    var footer=sheet.querySelector(':scope > footer');if(footer)footer.insertAdjacentElement('beforebegin',nav);else sheet.appendChild(nav);
  }).catch(function(){/* 목차는 데이터 연결과 독립적으로 표시한다. */});
})();

// Reading paths and small, deterministic experiments. The article remains readable without JS.
(function () {
  'use strict';
  const sheet = document.querySelector('.sheet');
  const toc = sheet && sheet.querySelector('.doc-toc');
  if (!toc) return;
  const slug = location.pathname.split('/').pop().replace(/\.html$/, '');
  const make = (tag, cls, value) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value !== undefined) el.textContent = value;
    return el;
  };
  const links = Array.from(toc.querySelectorAll('a'));
  const footer = sheet.querySelector(':scope > footer');
  if (footer) {
    footer.id ||= 'sources';
    const walker = document.createTreeWalker(footer, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (!n.parentElement.closest('a') && /arXiv:\s*\d/i.test(n.data)) nodes.push(n);
    }
    for (const node of nodes) {
      const frag = document.createDocumentFragment();
      let pos = 0;
      for (const match of node.data.matchAll(/arXiv:\s*(\d{4}\.\d{4,5})(?!\d)/gi)) {
        const anchor = make('a', '', match[0]);
        anchor.href = 'https://arxiv.org/abs/' + match[1];
        frag.append(node.data.slice(pos, match.index), anchor);
        pos = match.index + match[0].length;
      }
      frag.append(node.data.slice(pos));
      node.replaceWith(frag);
    }
  }
  const num = (x, digits = 2) => x.toLocaleString('ko-KR', {maximumFractionDigits: digits});
  const rate = x => num(x * 100, 3) + '%';
  const experiments = {
    'similarity-threshold': {
      title: '같은 오수락률에서도 정밀도가 달라질까?',
      hint: '본문 표의 비율을 사용한다. 앞의 두 지표는 같은 쌍 5,000개 기준이다. 마지막 지표는 정답이 없는 별도 검색에서 독립·동일 확률을 가정한다.',
      controls: [['임계값', [.55, .65, .75, .85], 2], ['다른 쌍 수', [5000, 50000, 500000, 5000000], 2], ['검색 후보 수', [1, 10, 100, 1000, 10000, 1000000], 2]],
      compute(t, n, k) {
        const [p, fn] = new Map([[.55,[.20274,.0112]],[.65,[.04743,.0898]],[.75,[.00608,.3796]],[.85,[.00037,.7514]]]).get(t);
        const tp = 5000*(1-fn), fp = n*p;
        return [[['정밀도',tp/(tp+fp)],['재현율',1-fn],['FPIR 추정',-Math.expm1(k*Math.log1p(-p))]],
          'TP ' + num(tp) + ' · FP ' + num(fp) + ' (기대값)  /  검색당 임계값을 넘는 오답은 평균 ' + num(k*p,5) + '개'];
      }
    },
    'ondevice-quantization': {
      title: '몇 비트부터 작은 차이가 사라질까?',
      hint: '실수 0.37을 부호 있는 정수로 반올림하고 범위를 벗어나면 끝값으로 제한한다. 영점은 정수 코드다. 막대는 절댓값 기준이다.',
      controls: [['비트 수',[2,3,4,5,6,7,8],2],['스케일',[.005,.01,.02,.05,.1,.2,.5],4],['영점',[-1,0,1],1]],
      compute(bits, s, z) {
        const bound=2**(bits-1), raw=Math.round(.37/s)+z, q=Math.max(-bound,Math.min(bound-1,raw)), x=(q-z)*s;
        return [[['원본',.37,'0.37'],['복원값',Math.abs(x),num(x,4)],['절대 오차',Math.abs(x-.37),num(Math.abs(x-.37),4)]],
          '정수 ' + q + ' · 표현 범위 ' + num((-bound-z)*s,4) + ' ~ ' + num((bound-1-z)*s,4) + (q!==raw?' · 범위 초과로 잘림':' · 범위 안')];
      }
    },
    'lora': {
      title: '랭크를 늘리면 몇 개를 더 학습할까?',
      hint: '정사각형 투영 행렬 하나를 기준으로 한다. 편향은 제외한다. 막대는 각 설정의 전체 파라미터 대비 비율이다.',
      controls: [['랭크',[1,2,4,8,16,32,64,128,256],3],['행렬 한 변',[512,1024,2048,4096,8192],3]],
      compute(r,d) {
        return [[['학습',2*r/d],['원본 대비 감소',1-2*r/d]],'A와 B 합계 ' + num(2*d*r) + '개 / 원본 ' + num(d*d) + '개'];
      }
    },
    'transformer': {
      title: '토큰 수를 두 배로 늘리면?',
      hint: '배치 1, 헤드 16개, FP16, 헤드 차원 64인 밀집 어텐션이다. QKᵀ와 AV의 연산만 세며 MAC 1회는 2연산이다. 타일링 구현의 실제 메모리와는 다르다.',
      controls: [['토큰 수',[128,256,512,1024,2048,4096,8192,16384],3]],
      compute(n) {
        const size=32*n*n/2**20, scale=Math.max(32,size);
        return [[['기준 1,024개',32/scale,'32 MiB'],['점수 행렬',size/scale,num(size)+' MiB']],
          '두 행렬곱 합계 ' + num(4*16*64*n*n/1e9,3) + ' GFLOP · 기준의 ' + num((n/1024)**2,4) + '배'];
      }
    },
    'knowledge-distillation': {
      title:'온도를 높여 두 번째 답의 확률 확인하기',
      hint:'로짓 [9, 2, 0]을 온도 T로 나눈 뒤 softmax를 적용한다. 세 확률의 합은 반올림 전에 1이다.',
      controls:[['온도 T',[.5,1,1.5,2,3,4,6,8,12,20],1]],
      compute(t) {
        const a=[9,2,0].map(x=>Math.exp((x-9)/t)), total=a.reduce((x,y)=>x+y);
        return [a.map((x,i)=>['클래스 '+(i+1),x/total]),'가장 큰 두 확률의 차이 ' + num(100*(a[0]-a[1])/total,3) + '%p'];
      }
    },
    'principal-component-analysis': {
      title:'주성분을 몇 개 남길까?',
      hint:'별도의 가상 공분산 행렬 고윳값 [50, 25, 15, 7, 3]을 사용한다. 설명 분산 비율은 분류 정확도와 다르다.',
      controls:[['남기는 차원',[1,2,3,4,5],1]],
      compute(k) {
        const v=[50,25,15,7,3].slice(0,k).reduce((x,y)=>x+y)/100;
        return [[['보존 분산',v],['제거 분산',1-v]],'원본 5차원 → ' + k + '차원 · 입력 좌표 수 ' + rate(1-k/5) + ' 감소'];
      }
    },
    'model-merging': {
      title:'두 모델을 섞으면 두 작업이 함께 좋아질까?',
      hint:'합성 이진 분류기다. A와 B의 최적 가중치는 각각 0과 1이다. 각 작업은 결정 경계에서 0.2, 0.4, 0.6, 0.8, 1.0만큼 떨어진 예제 5개로 구성한다. 이동량이 여유보다 작을 때만 맞힌다.',
      controls:[['B 비중',[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1],5]],
      compute(w) {
        const score=delta=>[2,4,6,8,10].filter(m=>Math.round(10*delta)<m).length/5;
        const a=score(w), b=score(1-w);
        return [[['작업 A',a],['작업 B',b],['평균', (a+b)/2]], '선형 보간 계수 A ' + num(1-w) + ' · B ' + num(w) + '  /  TIES나 실제 모델의 측정 결과와 구분한다.'];
      }
    },
    'nms': {
      title:'두 상자 중 하나만 남는 조건',
      hint:'한 클래스의 가로·세로 100px인 두 상자다. 점수 0.95인 A를 먼저 선택하고, IoU가 임계값보다 클 때만 B를 억제한다.',
      controls:[['IoU 임계값',[.1,.2,.3,.4,.5,.6,.7,.8,.9],4],['수평 거리(px)',[0,10,20,30,40,50,60,70,80,90,100],3]],
      compute(t,dx) {
        const iou=(100-dx)/(100+dx), hidden=iou>t;
        return [[['IoU',iou],['임계값',t]],hidden?'A만 유지 · B 억제':'A와 B 모두 유지', [dx,hidden]];
      }
    }
  };
  experiments.quantization = experiments['ondevice-quantization'];
  const config=experiments[slug];
  if (config) {
    const panel=make('div','concept-lab');
    panel.id='lab';
    const top=make('div','lab-head');
    const reset=make('button','', '초기화');
    reset.type='button';
    top.append(make('span','', '직접 실험 · 설명용 예제'),reset);
    panel.append(top,make('h3','',config.title),make('p','',config.hint));
    const results=make('div','lab-result');
    results.setAttribute('aria-live','polite');
    const inputs=config.controls.map(([label,choices,index])=>{
      const row=make('label'), value=make('span'), slider=make('input');
      slider.type='range';
      slider.min=0;slider.max=choices.length-1;slider.value=index;
      slider.setAttribute('aria-label',label);
      row.append(make('b','',label),slider,value);
      panel.append(row);
      slider.addEventListener('input',render);
      return {slider,value,choices,index};
    });
    panel.append(results);
    function render(){
      const args=inputs.map(({slider,value,choices})=>{
        const x=choices[slider.value];
        value.textContent=num(x,4);
        slider.setAttribute('aria-valuetext',value.textContent);
        return x;
      });
      const [rows,note,boxes]=config.compute(...args);
      results.replaceChildren();
      if(boxes){
        const scene=make('div','nms-scene');
        const b=make('span',boxes[1]?'suppressed':'','B');
        b.style.left=(boxes[0]/2)+'%';
        scene.append(make('span','','A'),b);
        results.append(scene);
      }
      rows.forEach(([label,fraction,display])=>{
        const row=make('div','lab-bar'), rail=make('div'), fill=make('div');
        fill.style.width=(Math.min(1,Math.max(0,fraction))*100)+'%';
        rail.append(fill);
        row.append(make('span','',label),rail,make('b','',display||rate(fraction)));
        results.append(row);
      });
      results.append(make('p','',note));
    }
    reset.addEventListener('click',()=>{inputs.forEach(x=>{x.slider.value=x.index;});render();});
    render();
    toc.after(panel);
  }

  const paths=make('div','reading-paths');
  paths.setAttribute('role','group');
  paths.setAttribute('aria-label','읽는 순서 선택');
  const pathLinks=make('div','doc-toc-links');
  const originals=toc.querySelector('.doc-toc-links');
  const titles=links.map(link=>link.textContent);
  const pages=Array.from(sheet.querySelectorAll(':scope > section'));
  const practical=pages.map((el,i)=>/실험|실무|배포|평가|적용|운영|예제|예시|검증|한계|비교|사례/.test(titles[i])?i:-1).filter(i=>i>=0);
  const math=pages.map((el,i)=>el.querySelector('.eq,table,pre')?i:-1).filter(i=>i>=0);
  const choices = [
    ['전체',links.map((_,i)=>i)],
    ['입문',[0,1]],
    ['실무',practical.length?practical:[Math.max(0,links.length-2),links.length-1]],
    ['심화',math.length?math:[2,3,4]]
  ];
  const buttons=choices.map(([label,indices],index)=>{
    const button=make('button','',label);
    button.type='button';
    button.setAttribute('aria-pressed',String(!index));
    button.addEventListener('click',()=>{
      buttons.forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
      pathLinks.replaceChildren();
      function add(name,hash){
        const a=make('a','',name);a.href=hash;pathLinks.append(a);
      }
      if(index===0 || index===2){
        if(config)add('직접 실험','#lab');
        if(sheet.querySelector('#experiment'))add('실험 데이터 탐색','#experiment');
      }
      for(const i of indices)if(links[i])pathLinks.append(links[i].cloneNode(true));
      if(footer && (index===0 || index===3))add('근거와 원문','#'+footer.id);
    });
    paths.append(button);
    return button;
  });
  toc.querySelector('span').textContent='추천 읽기 순서';
  originals.replaceWith(paths,pathLinks);
  buttons[0].click();
  const target=document.getElementById(location.hash.slice(1));
  if(target && (target.id==='lab'||target.id==='experiment'||target.id==='sources'||/^section-\d+$/.test(target.id))) target.scrollIntoView();
})();
