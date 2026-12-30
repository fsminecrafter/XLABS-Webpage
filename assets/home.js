/* The MOSdesk in the hero, and the page's motion. See home.css. */
(function(){
  var still=matchMedia('(prefers-reduced-motion: reduce)');
  var desk=document.getElementById('desk');
  if(!desk)return;
  function $(s,p){return (p||desk).querySelector(s)}
  function all(s,p){return [].slice.call((p||desk).querySelectorAll(s))}
  function moves(){return !still.matches&&!!desk.animate&&!document.hidden}

  /* ---- windows */
  var wins={},tasks={},top=10,small=matchMedia('(max-width: 699px)');
  all('.win').forEach(function(w){wins[w.dataset.app]=w;w.pos={x:0,y:0};w.style.zIndex={files:1,cube:2,term:3}[w.dataset.app]});
  all('.tasks button').forEach(function(b){tasks[b.dataset.open]=b});

  function shown(){return all('.win:not([hidden])')}
  function mark(){
    var front=shown().sort(function(a,b){return b.style.zIndex-a.style.zIndex})[0];
    Object.keys(wins).forEach(function(k){
      var on=wins[k]===front;
      wins[k].classList.toggle('active',on);
      tasks[k].classList.toggle('active',on);
      tasks[k].hidden=wins[k].dataset.closed==='1';
      tasks[k].setAttribute('aria-pressed',on);
    });
  }
  function raise(w){
    w.style.zIndex=++top;
    if(small.matches)shown().forEach(function(o){if(o!==w)o.hidden=true});
    mark();
  }
  /* mosWM's "Blocks": the window builds itself from tiles. */
  function blocks(w){
    var g=document.createElement('div');g.className='blocks';
    for(var i=0;i<40;i++)g.appendChild(document.createElement('i'));
    w.appendChild(g);
    w.animate([{opacity:0},{opacity:1}],{duration:90});
    all('i',g).forEach(function(b,i){
      b.animate([{transform:'none',opacity:1},{transform:'scale(.2)',opacity:0}],
        {duration:200,delay:60+Math.random()*180+(i%8)*22,easing:'ease-in',fill:'both'});
    });
    setTimeout(function(){g.remove()},640);
  }
  /* mosWM's "Katana": one cut, and the halves slide apart. */
  function katana(w){
    [['polygon(0 0,100% 0,100% 30%,0 70%)',1],['polygon(0 70%,100% 30%,100% 100%,0 100%)',-1]].forEach(function(h){
      var c=w.cloneNode(true),at='translate('+w.pos.x+'px,'+w.pos.y+'px) ';
      c.hidden=false;c.inert=true;c.classList.add('katana');c.style.clipPath=h[0];c.setAttribute('aria-hidden','true');
      c.removeAttribute('id');all('[id]',c).forEach(function(x){x.removeAttribute('id')});
      desk.appendChild(c);
      c.animate([{transform:at,opacity:1},{transform:at,opacity:1,offset:.2},
        {transform:at+'translate('+h[1]*34+'px,'+h[1]*-15+'px)',opacity:0}],{duration:430,easing:'ease-in'})
        .onfinish=function(){c.remove()};
    });
  }
  function open(app,quiet){
    var w=wins[app],was=w.hidden,closed=w.dataset.closed==='1';
    w.hidden=false;w.dataset.closed='';
    raise(w);
    if(was&&moves()&&!quiet){
      if(closed)blocks(w);
      else w.animate([{opacity:0},{opacity:1}],{duration:160,easing:'ease-out'});
    }
    return w;
  }
  function hide(w,close){
    var had=w.contains(document.activeElement),app=w.dataset.app;
    if(moves()){
      if(close)katana(w);
      else{
        var c=w.cloneNode(true),at='translate('+w.pos.x+'px,'+w.pos.y+'px)';
        c.inert=true;c.classList.add('katana');c.setAttribute('aria-hidden','true');desk.appendChild(c);
        c.animate([{transform:at,opacity:1},{transform:at+' translateY(60px) scale(.9)',opacity:0}],{duration:190,easing:'ease-in'})
          .onfinish=function(){c.remove()};
      }
    }
    w.hidden=true;w.dataset.closed=close?'1':'';
    mark();
    if(had)(close?$('#launch'):tasks[app]).focus({preventScroll:true});
  }
  function place(w,x,y){
    /* the title bar always stays reachable */
    var r=desk.getBoundingClientRect();
    x=Math.max(60-w.offsetLeft-w.offsetWidth,Math.min(r.width-60-w.offsetLeft,x));
    y=Math.max(-w.offsetTop,Math.min(r.height-78-w.offsetTop,y));
    w.pos={x:x,y:y};w.style.transform=x||y?'translate('+x+'px,'+y+'px)':'';
  }
  Object.keys(wins).forEach(function(app){
    var w=wins[app],bar=$('.win-title',w),from=null;
    w.addEventListener('pointerdown',function(){if(!w.classList.contains('active'))raise(w)});
    w.addEventListener('focusin',function(){if(!w.classList.contains('active'))raise(w)});
    $('.min',w).addEventListener('click',function(){hide(w,false)});
    $('.close',w).addEventListener('click',function(){hide(w,true)});
    bar.addEventListener('pointerdown',function(e){
      if(small.matches||e.button)return;
      from={x:e.clientX-w.pos.x,y:e.clientY-w.pos.y};
      bar.setPointerCapture(e.pointerId);w.classList.add('dragging');
    });
    bar.addEventListener('pointermove',function(e){if(from)place(w,e.clientX-from.x,e.clientY-from.y)});
    ['pointerup','pointercancel'].forEach(function(t){bar.addEventListener(t,function(){from=null;w.classList.remove('dragging')})});
    bar.addEventListener('keydown',function(e){
      var d={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key];
      if(!d||small.matches)return;
      e.preventDefault();place(w,w.pos.x+d[0],w.pos.y+d[1]);
    });
  });
  function fit(){
    desk.classList.toggle('small',small.matches);
    Object.keys(wins).forEach(function(k){place(wins[k],0,0)});
    if(small.matches){var a=$('.win.active')||shown()[0];if(a)raise(a)}
  }
  small.addEventListener('change',fit);
  addEventListener('resize',function(){Object.keys(wins).forEach(function(k){var w=wins[k];if(!w.hidden)place(w,w.pos.x,w.pos.y)})});

  /* ---- panel and menu */
  var launch=$('#launch'),menu=$('.launcher');
  function toggleMenu(on){
    if(menu.hidden!==on)return;
    menu.hidden=!on;launch.setAttribute('aria-expanded',on);
    if(on&&moves())menu.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:140,easing:'ease-out'});
  }
  launch.addEventListener('click',function(){toggleMenu(menu.hidden)});
  document.addEventListener('pointerdown',function(e){if(!menu.contains(e.target)&&!launch.contains(e.target))toggleMenu(false)});
  desk.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&!menu.hidden){toggleMenu(false);launch.focus({preventScroll:true})}
  });
  all('[data-open]').forEach(function(b){
    b.addEventListener('click',function(){
      var app=b.dataset.open,w=wins[app],task=b.parentNode.classList.contains('tasks');
      toggleMenu(false);
      if(task&&w.classList.contains('active'))return hide(w,false);
      open(app);
      if(!task)(app==='term'&&!small.matches?input:$('.win-title',w)).focus({preventScroll:true});
    });
  });
  function clock(){
    var d=new Date(),two=function(n){return (n<10?'0':'')+n};
    $('#clock').textContent=two(d.getHours())+':'+two(d.getMinutes());
    $('#date').textContent=d.getDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()];
  }
  clock();setInterval(clock,10000);

  /* ---- terminal: types out the commands already on the page, then takes yours */
  var tty=$('.tty'),log=$('.tty-log'),input=$('.tty input'),entry=$('.tty label'),timer=0;
  function print(html,kind){
    var p=document.createElement('div');p.className=kind||'out';p.innerHTML=html;
    log.appendChild(p);tty.scrollTop=tty.scrollHeight;return p;
  }
  function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;')}
  function replay(){
    var lines=all('div',log),i=0;
    lines.forEach(function(l){l.style.visibility='hidden'});
    entry.style.visibility='hidden';
    function finish(){clearTimeout(timer);timer=0;lines.forEach(function(l){l.style.visibility='';if(l.full)l.textContent=l.full});entry.style.visibility=''}
    function next(){
      if(i>=lines.length)return finish();
      var l=lines[i++];l.style.visibility='';
      if(!l.classList.contains('cmd')){timer=setTimeout(next,240);return}
      var text=l.full=l.textContent,n=0;
      (function key(){
        l.textContent=text.slice(0,n);
        if(n<text.length)l.insertAdjacentHTML('beforeend','<span class="cursor"></span>');
        timer=setTimeout(n++<text.length?key:next,n>text.length?260:42);
      })();
    }
    next();
    /* a click or a key skips the show */
    tty.addEventListener('pointerdown',function(){if(timer)finish()},{once:true});
  }
  var commands={
    help:function(){return 'help  info  ls  cube  files  studio  docs  clear'},
    info:function(){return 'Minimal-OS on x86_64, drawn in HTML. The real one boots from an ISO: <a href="https://github.com/fsminecrafter/Minimal-OS/releases">releases</a>'},
    ls:function(){return all('.files a').map(function(a){return '<a href="'+a.getAttribute('href')+'">'+esc(a.textContent.trim())+'</a>'}).join('  ')},
    cube:function(){open('cube');return 'cube: started'},
    files:function(){open('files');return 'files: started'},
    studio:function(){return 'Write a real program: <a href="studio/">Run Studio</a>'},
    docs:function(){return '<a href="#/docs">Minimal-OS docs</a>'},
    clear:function(){log.textContent='';return ''}
  };
  input.addEventListener('keydown',function(e){
    if(e.key!=='Enter')return;
    e.preventDefault();
    var line=input.value.trim();input.value='';
    print(esc(line),'cmd');
    if(!line)return;
    var name=line.split(/\s+/)[0].toLowerCase();
    var r=Object.prototype.hasOwnProperty.call(commands,name)?commands[name]():esc(name)+': not found. Try help';
    if(r)print(r);
  });
  tty.addEventListener('click',function(){
    if(!String(getSelection())&&!timer&&!small.matches)input.focus({preventScroll:true});
  });

  /* ---- start, and sleep while nobody is looking */
  fit();mark();
  var show=moves();
  if(show){
    ['files','cube','term'].forEach(function(app,i){
      if(wins[app].hidden)return;
      wins[app].style.opacity=0;
      setTimeout(function(){wins[app].style.opacity='';blocks(wins[app])},140+i*170);
    });
    replayWhenSeen();
  }
  desk.classList.add('ready');
  function replayWhenSeen(){setTimeout(replay,760);all('div',log).forEach(function(l){l.style.visibility='hidden'});entry.style.visibility='hidden'}
  if('IntersectionObserver' in window)
    new IntersectionObserver(function(e){desk.classList.toggle('asleep',!e[e.length-1].isIntersecting)}).observe(desk);

  /* ---- the rest of the page */
  if(!('IntersectionObserver' in window)||still.matches)return;
  var stack=document.querySelector('.stack');
  if(stack&&stack.getBoundingClientRect().top>innerHeight){
    stack.classList.add('wait');
    var so=new IntersectionObserver(function(e){
      if(!e.some(function(x){return x.isIntersecting}))return;
      so.disconnect();stack.classList.add('go');stack.classList.remove('wait');
    },{threshold:.35});
    so.observe(stack);
  }
  var line=document.querySelector('.timeline');
  if(line){
    var steps=[].slice.call(line.querySelectorAll('.milestone')),queued=false;
    line.classList.add('draw');
    var draw=function(){
      queued=false;
      if(!line.offsetHeight)return;
      var r=line.getBoundingClientRect(),y=innerHeight*.82-r.top;
      if(y<=(line.reached||0))return;
      line.reached=y;
      line.style.setProperty('--drawn',Math.min(1,y/r.height));
      steps.forEach(function(s){if(s.offsetTop<y)s.classList.add('seen')});
    };
    var ask=function(){if(!queued){queued=true;requestAnimationFrame(draw)}};
    addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);addEventListener('hashchange',ask);
    addEventListener('beforeprint',function(){line.classList.remove('draw')});
    ask();
  }
  /* a short fade when another page opens; not when a link only scrolls */
  var last='';
  function pageKey(){
    var m=document.querySelector('main:not([hidden])'),a=m&&m.querySelector('.doc:not([hidden])');
    return {el:a||m,key:m?m.id+(a?'/'+(a.dataset.doc||a.dataset.page):''):''};
  }
  last=pageKey().key;
  addEventListener('hashchange',function(){
    var p=pageKey();
    if(p.key===last||!p.el)return;
    last=p.key;
    if(moves())p.el.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});
  });
})();
