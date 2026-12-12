document.addEventListener("DOMContentLoaded", () => {
  const videos = [...document.querySelectorAll("video")];
  videos.forEach((video) => {
    video.volume = 0.55;
    video.addEventListener("play", () => {
      videos.forEach((other) => {
        if (other !== video && !other.paused) other.pause();
      });
    });
  });

  const wall = document.querySelector("[data-founder-poster-wall]");
  if (wall) {
    const archiveCovers = [
      "founder-intro", "e7-studio-light", "pu-workshop", "p7-home-office",
      "ciff-shanghai", "client-pricing", "e1-collage", "chair-testing-center",
      "p7-ciff", "bedroom-desk", "ciff-show-floor", "client-sample-review",
      "e1-pro-light", "ciff-host-report", "chair-industry-story", "p7-speed",
      "longtime-client", "automated-warehouse", "e7-white-studio", "s7-p7-color",
      "founder-marketing", "zhaoqing-factory", "p7-coffee-story", "metalwork-shop",
      "p7-red-chair", "ciff-team-invitation", "core-patents", "p7-eight-scenes",
      "factory-feature", "founder-career-choice", "p7-ecommerce", "executive-office",
      "tooling-cost-story", "ciff-booth", "standing-desk", "factory-floor-story",
      "ciff-closing", "e7-outdoor", "women-in-manufacturing", "e5-jet-concept",
      "injection-molding", "brand-and-factory", "e5-upgrades", "balcony-setup",
      "factory-automation", "hong-kong-exhibition", "p7-illustrated-concept", "factory-showroom",
    ];

    const posters = document.createDocumentFragment();
    for (const cover of archiveCovers) {
      const poster = document.createElement("img");
      poster.src = `../assets/b2b/poster-wall/${cover}.webp`;
      poster.alt = "";
      poster.loading = "lazy";
      poster.decoding = "async";
      posters.append(poster);
    }
    wall.append(posters);
  }

  const player = document.querySelector("[data-founder-player]");
  const video = player?.querySelector("[data-founder-video]");
  const covers = [...document.querySelectorAll(".founder-cover[data-video-src]")];

  if (!video || !covers.length) return;

  const source = video.querySelector("source");

  covers.forEach((cover) => {
    function select(play) {
      const nextSource = cover.dataset.videoSrc;

      covers.forEach((item) => {
        const isCurrent = item === cover;
        item.classList.toggle("is-active", isCurrent);
        item.setAttribute("aria-pressed", String(isCurrent));
      });

      if (source.getAttribute("src") !== nextSource) {
        video.pause();
        source.setAttribute("src", nextSource);
        video.poster = cover.dataset.videoPoster;
        video.load();
      }

      if (play) video.play().catch(() => {});
    }
    cover.addEventListener("click", () => select(true));
    cover.addEventListener("cue-film", () => select(false));
  });
});

// Desktop presentation controls. Keep the narrow layout and original media intact.
(() => {
  const desktop = matchMedia('(min-width:901px)');
  const find = selector => document.querySelector(selector);
  const restore = [];
  function copy(selector, text) {
    const node = find(selector);
    const old = [...node.childNodes];
    restore.push(()=>node.replaceChildren(...old));
    node.innerHTML = text;
  }
  function relocate(node, destination, first = false) {
    const marker = document.createComment('original position');
    node.before(marker);
    restore.push(()=>marker.replaceWith(node));
    if (first) destination.prepend(node);
    else destination.append(node);
  }
  function setupReel() {
    const section=find('.b2b-recent--official');
    const heading=find('#recent-product-factory');
    copy('#recent-product-factory','产品与工厂');
    const reel=document.createElement('div');
    reel.className='product-reel';
    reel.innerHTML=`
      <div class="reel-screen"></div>
      <div class="reel-copy">
        <div class="reel-meta"><span></span></div>
        <div aria-live="polite"><h4></h4><p></p></div>
        <div class="reel-covers" role="group" aria-label="选片与播放控制"></div>
      </div>`;
    section.append(reel);
    heading.id='reel-heading';
    section.setAttribute('aria-labelledby',heading.id);
    reel.id='recent-product-factory';
    restore.push(()=>{
      reel.remove();
      heading.id='recent-product-factory';
      section.setAttribute('aria-labelledby',heading.id);
    });
    relocate(heading,reel.querySelector('.reel-meta'),true);
    const shots=['p7-room.webp','factory-aerial.webp','breathe.jpg','e1.png'];
    const labels=['P7 桌搭','肇庆工厂','松弛感','E1 开箱'];
    const times=['00:15','00:21','00:13','00:27'];
    const films=[...section.querySelectorAll('article')].map((article,i)=>{
      const video=article.querySelector('video');
      const title=article.querySelector('h4').firstChild.textContent.trim();
      const note=article.querySelector('p:last-child').textContent;
      const button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-label','播放'+title);
      button.innerHTML='<img alt="" loading="lazy"><span></span>';
      button.firstChild.src='../assets/b2b/recent/'+shots[i];
      button.lastChild.textContent=labels[i];
      button.onclick=()=>{
        if(video.paused)show(i,true);
        else video.pause();
      };
      const updateLabel=()=>button.setAttribute('aria-label',(video.paused?'播放':'暂停')+title);
      video.addEventListener('play',updateLabel);
      video.addEventListener('pause',updateLabel);
      reel.querySelector('.reel-covers').append(button);
      const poster=video.poster;
      video.poster=button.firstChild.src;
      relocate(video,reel.firstElementChild);
      const cue=()=>{show(i,false);video.focus({preventScroll:true})};
      article.addEventListener('cue-film',cue);
      restore.push(()=>{
        article.removeEventListener('cue-film',cue);
        video.removeEventListener('play',updateLabel);
        video.removeEventListener('pause',updateLabel);
        video.pause();
        video.hidden=false;
        video.poster=poster;
      });
      return {title,note,video,button};
    });
    function show(i,play){
      films.forEach(({video,button},n)=>{
        if(i!==n)video.pause();
        video.hidden=n!==i;
        button.setAttribute('aria-pressed',String(i===n));
      });
      const {title,note,video}=films[i];
      reel.querySelector('.reel-meta span').textContent=times[i];
      reel.querySelector('h4').textContent=title;
      reel.querySelector('p').textContent=note;
      if(play)video.play().catch(()=>video.focus({preventScroll:true}));
    }
    show(0);
  }
  function setupPicker() {
    const menu = document.createElement('dialog');
    menu.className='film-index';
    menu.setAttribute('aria-label','按作品选片');
    menu.innerHTML='<header><h2>作品目录</h2><button type="button" aria-label="关闭目录">×</button></header><div class="film-columns"><div></div><div></div></div>';
    document.body.append(menu);
    const trigger = document.createElement('button');
    trigger.className='choose-film';
    trigger.type='button';
    trigger.textContent='选片';
    trigger.setAttribute('aria-haspopup','dialog');
    find('.project-nav-links').append(trigger);
    const pause = () => document.querySelectorAll('.project-page video').forEach(v=>v.pause());
    function open() {
      pause();
      menu.showModal();
    }
    trigger.onclick=open;
    menu.onclick=e=>{if(e.target===menu || e.target.closest('header button')) menu.close()};
    const founders=[...document.querySelectorAll('.founder-cover')];
    const sections=[
      ['产品影像',[
        ['红椅 · 八个镜头与导演手稿','#storyboard','00:21'],
        ['黑色网布 · 让光沿着结构移动','.b2b-piece--light','00:20']]],
      ['产品与工厂',[
        ['P7 细节与空间搭配','#p7-product-title','00:15'],
        ['从肇庆厂区到智能产线','#factory-nov16-title','00:21'],
        ['给自己一点松弛感','#breathe','00:13'],
        ['E1 Ultra 开箱','#e1','00:27']]],
      ['上海 CIFF',[
        ['展会现场与拍摄安排','#ciff-exhibition','图文']]],
      ['AI 创意',[
        ['把一把椅子送上火星','#concept-films','00:26'],
        ['P7 万圣节','#p7-halloween-title','00:19'],
        ['不拘一色','#scenes-nov10-title','00:18'],
        ['十二种坐姿','.poses-feature','00:21']]],
      ['创始人 IP',founders.map((cover,i)=>[cover.dataset.videoTitle,'#founder-series',['01:27','01:37','01:22','01:02'][i],cover])]
    ];
    function jump([,selector,,cover]) {
      pause();
      if(menu.open) menu.close();
      if(cover) cover.dispatchEvent(new Event('cue-film'));
      const target=find(selector);
      const reel=target.closest('.b2b-recent--official');
      if(reel){
        reel.querySelector('.product-reel').scrollIntoView({behavior:'instant',block:'center'});
        target.closest('article').dispatchEvent(new Event('cue-film'));
        return;
      }
      const panel=target.closest('.b2b-recent-film') || target;
      const chapter=selector==='#concept-films'||selector==='#founder-series'||selector==='#ciff-exhibition';
      if (!chapter) {
        const rect=panel.getBoundingClientRect();
        const offset=Math.max(100,(innerHeight-rect.height+94)/2);
        scrollBy({top:rect.top-offset,behavior:'instant'});
      } else panel.scrollIntoView({behavior:'instant'});
      const focus=panel.querySelector('video') || panel;
      if(!focus.matches('video,button')) focus.setAttribute('tabindex','-1');
      focus.focus({preventScroll:true});
    }
    const columns=menu.querySelectorAll('.film-columns > div');
    sections.forEach(([name,items],i)=>{
      const group=document.createElement('section');
      group.innerHTML=`<h3>0${i+1}　${name}</h3>`;
      items.forEach(item=>{
        const button=document.createElement('button');
        button.type='button';
        const time=document.createElement('span');
        time.textContent=item[2];
        button.append(item[0],time);
        button.onclick=()=>jump(item);
        group.append(button);
      });
      columns[i<3?0:1].append(group);
    });
    const actions=document.createElement('div');
    actions.className='cover-actions';
    actions.innerHTML='<button type="button">选看作品　↗</button><a href="#storyboard">看导演手稿 ↓</a>';
    actions.firstChild.onclick=open;
    find('.b2b-hero-copy').append(actions);
    const links=[sections[0][1][1],sections[2][1][0],sections[3][1][3]];
    const tiles=[...document.querySelectorAll('.hero-card')].map((card,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-label','查看'+links[i][0]);
      button.onclick=()=>jump(links[i]);
      card.append(button);
      return button;
    });
    restore.push(()=>{menu.remove();trigger.remove();actions.remove();tiles.forEach(t=>t.remove())});
  }
  function addCues(selector, points) {
    const panel=find(selector);
    const film=panel.querySelector('video');
    const row=document.createElement('div');
    row.className='film-cues';
    for(const [time,label] of points) {
      const cue=document.createElement('button');
      cue.type='button';
      cue.textContent='00:'+String(time).padStart(2,'0')+' '+label;
      cue.title='暂停并跳到'+label;
      cue.onclick=()=>{
        document.querySelectorAll('.project-page video').forEach(v=>v.pause());
        if (!film.readyState) { film.preload="auto"; film.load(); }
        film.currentTime=time;
      };
      row.append(cue);
    }
    panel.querySelector('.piece-role').after(row);
    restore.push(()=>row.remove());
  }
  function layout() {
    while (restore.length) restore.pop()();
    if (!desktop.matches) return;
    const visibility = new IntersectionObserver(entries=>{
      for (const entry of entries) {
        if (!entry.isIntersecting && !entry.target.paused && document.pictureInPictureElement !== entry.target) entry.target.pause();
      }
    });
    restore.push(()=>visibility.disconnect());
    document.querySelectorAll('.project-page video').forEach(v=>visibility.observe(v));
    copy('.b2b-hero-copy h1','<span class="display-line">一把椅子</span><span class="display-line">五种拍法</span>');
    copy('.b2b-hero-copy .project-note','从椅背上一道光，到展会上一次试坐。我想拍清楚一把椅子怎么做，也拍出人坐下来的感受。');
    copy('.hero-stack-note','14 FILMS　/　05 CHAPTERS');
    copy('.b2b-page-index a:last-child','创始人 IP <span aria-hidden="true">↓</span>');
    copy('.hero-card--light figcaption','光影　/　00:20');
    copy('.hero-card--factory figcaption','上海 CIFF');
    copy('.hero-card--ai figcaption','十二种坐姿　/　00:21');
    const cover=find('.hero-card--light img');
    const saved=cover.cloneNode();
    cover.src='../assets/b2b/light-shadow-poster.jpg';
    cover.alt='光线扫过黑色椅背网布';
    restore.push(()=>cover.replaceWith(saved));
    const skyline=find('.hero-card--factory img');
    const original=skyline.cloneNode();
    skyline.src='../assets/b2b/ciff-shanghai/flash.webp';
    skyline.alt='上海 CIFF 展会与陆家嘴天际线';
    restore.push(()=>skyline.replaceWith(original));
    copy('.poses-copy > p:nth-of-type(2)','坐久了，谁都会换个姿势。我让椅子留在原位，用 AI 生成十二种坐姿，再把它们剪在一起。');
    setupReel();
    setupPicker();
    addCues('#storyboard',[[6,'五星脚'],[10,'面料触感'],[15,'底部结构']]);
    addCues('.b2b-piece--light',[[4,'网布细节'],[8,'曲面'],[12,'坐垫边缘']]);
    addCues('.starship-feature',[[3,'发射塔'],[6,'发射'],[18,'火星地表']]);

    const red = find('#storyboard video');
    const redPoster = red.poster;
    red.poster = '../assets/b2b/red-studio.webp';
    restore.push(()=>{red.poster=redPoster});
    const board = find('.process-proof');
    relocate(board,find('#storyboard .b2b-piece-copy'));
    copy('.process-proof figcaption','点击放大导演手稿　↗');
    const sheet = board.querySelector('img');
    const caption = board.querySelector('figcaption');
    const zoom = document.createElement('button');
    zoom.className = 'board-zoom';
    zoom.type = 'button';
    zoom.setAttribute('aria-label','放大查看八镜头导演手稿');
    sheet.before(zoom);
    zoom.append(sheet);
    const dialog = document.createElement('dialog');
    dialog.className='board-dialog';
    dialog.setAttribute('aria-label','红椅短片导演手稿');
    dialog.innerHTML='<button type="button" aria-label="关闭手稿">×</button>';
    document.body.append(dialog);
    zoom.onclick=()=>{
      document.querySelectorAll(".project-page video").forEach(v=>v.pause());
      if (!dialog.querySelector('img')) dialog.append(sheet.cloneNode());
      dialog.showModal();
    };
    caption.onclick=()=>zoom.click();
    dialog.onclick=event=>{
      if(event.target===dialog || event.target.tagName==='BUTTON')dialog.close();
      else dialog.classList.toggle('full-size');
    };
    dialog.onclose=()=>dialog.classList.remove('full-size');
    restore.push(()=>{zoom.replaceWith(sheet);dialog.remove()});

    copy('#selection-title','先画分镜，再布光');
    copy('#storyboard h3','<span>八个镜头</span><span>拍成 21 秒</span>');
    copy('#storyboard .piece-note','开拍前，我把焦段、灯位、动作和拍摄顺序写进手稿。最后换成红色版本，镜头沿着面料、五星脚和摆动结构走。');
    copy('.b2b-piece--light .piece-note','黑色网布容易在暗处糊成一片。我让光沿着椅背移动，把网孔、曲面和支撑结构逐一带出来。');
    copy('#ciff-exhibition-title','展会三阶段<br>十条现场内容');
    copy('.ciff-case-lead','在上海 CIFF，我参与了纯信科技从展前预热到收官回顾的内容制作。现场客流和出镜安排随时会变，我优先拍下当天要发布、过后难以补拍的镜头。');
    copy('.ciff-case-work > h3','展会现场 · 七张作品封面');
    copy('#concept-title','<span>把一把椅子</span><span>送上火星</span>');
    copy('.concept-heading > span','椅子的设计灵感来自星舰。我把这个细节写进一支概念广告，让产品跟着火箭从地球飞到火星。');
    const heroMars = find('.starship-video video');
    const originalMars = heroMars.poster;
    heroMars.poster='../assets/b2b/mars-landscape.webp';
    restore.push(()=>{heroMars.poster=originalMars});
    copy('.starship-copy h3','<span>从发射</span><span>到着陆</span>');
    copy('.starship-copy > p:nth-of-type(2)','26 秒的行程里，镜头从发射台推进舱内，再切到火星地表。');
    const mars = find('.starship-feature');
    relocate(mars,find('.concept-series'));
    find('.concept-heading').after(mars);
    copy('.founder-series-heading > p','创始人 IP / PEOPLE FIRST');
    copy('.founder-series-heading > span','从十八岁时的选择，到拿下国际订单，再跟她走进 24 米高的智能立体仓。');
  }
  desktop.addEventListener('change',layout);
  layout();
})();
