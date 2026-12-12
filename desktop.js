// Keep the existing narrow layout intact while reviewing the desktop edition.
(() => {
  const desktop = matchMedia('(min-width: 901px)');
  const $ = selector => document.querySelector(selector);
  const profiles = {
    ai: {
      name: 'AI 工作流', project: 'production', label: '企业 AI 工作台', href: 'lab/index.html',
      intro: '我负责公司的企业 AI 工作台，从业务调研到核心开发。最早从计划生产部的二十来张表入手，现在计划、采购和销售都能实时查看同一张看板。',
    },
    content: {
      name: '内容', project: 'b2b-content', label: '相关视频约 200 条询盘', href: 'projects/b2b-content.html',
      image: 'b2b/founder-cover-intro.jpg',
      intro: '公司原先没有专门的视频岗位。我从选题、脚本到拍摄和发布复盘，把产品细节、工厂和展会现场拍给客户看。',
    },
    film: {
      name: '影像', project: 'b2b-content', label: 'B2B 产品短片', href: 'projects/b2b-content.html',
      image: 'b2b/ciff-red-cover.jpg', video: 'b2b/ciff-red-chair.mp4',
      intro: '我拍产品，也拍做产品的人。一把椅子，从网布的纹理到展会现场的产品演示，镜头要回答的问题各不相同。',
    },
    product: {
      name: '产品', project: 'sony', label: 'Sony 自动传到 Mac', href: 'projects/sony.html',
      image: 'sony/sony-ftp-poster.jpg', video: 'sony/sony-ftp-demo.mp4',
      intro: '拍完总要拔卡导素材，我想省掉这一步。我和 AI 一起做了一个自动传输工具，在自己的相机和 Mac 上反复测试，再把工具和教程公开。',
    },
    growth: {
      name: '文旅运营', project: 'jinghuayuan', label: '镜花缘 · 文旅运营', href: 'projects/jinghuayuan.html',
      intro: '在镜花缘，我负责新项目的运营和视频制作。除了拍视频，我还拓展达人、分析投放，在私域里直接回答游客的问题。',
    },
  };
  const requested = new URLSearchParams(location.search).get('focus');
  const focus = Object.hasOwn(profiles, requested) ? requested : '';
  const selected = profiles[focus];
  const undo = [];
  function replace(node, html) {
    const before = [...node.childNodes];
    undo.push(() => node.replaceChildren(...before));
    node.innerHTML = html;
  }
  function insert(parent, html, position = 'afterbegin') {
    parent.insertAdjacentHTML(position, html);
    const node = position === 'afterbegin' ? parent.firstElementChild : parent.lastElementChild;
    undo.push(() => node.remove());
    return node;
  }
  const comparison = `<div class="production-art">
    <span>生产看板 · 已投入使用</span>
    <div><div>以前<strong>按月更新</strong>约 4–5 人分头对表</div>
    <div>现在<strong>实时同步</strong>通过 API 直连 ERP</div></div>
    <span>计划　/　采购　/　销售　/　管理层</span></div>`;
  const production = `<h2 class="display-lines">企业 AI 工作台</h2>
    <p>我从计划生产部的对表工作入手，用 2–3 天做出第一版共享看板。后来，我把跨部门的业务需求带进了企业 AI 工作台。</p>
    <dl class="project-facts"><div><dt>我的角色</dt><dd>项目负责人，独立调研、主导方案设计与核心开发</dd></div>
    <div><dt>工作台进展</dt><dd>已接入 ERP 和 DeepSeek，正在小范围验证。</dd></div></dl>`;
  function projects(home) {
    const list = home ? $('#work') : $('.project-ledger');
    const originals = [...list.querySelectorAll(':scope > article')];
    undo.push(() => list.append(...originals));
    const [sony,b2b,travel] = home ? originals : [originals[1], originals[0], originals[2]];
    const ai = insert(list, home
      ? `<article class="project production" data-project><a class="project-visual" href="./lab/index.html" aria-label="查看工作台与生产看板">${comparison}</a>
        <div class="project-copy"><div class="project-meta"><span>项目负责人</span><span>小范围验证</span></div>
        ${production.replaceAll('h2','h3')}<a class="text-link" href="./lab/index.html">查看工作台与生产看板 ↗</a></div></article>`
      : `<article class="project-entry" id="production"><span class="project-entry__no">AI 工作流</span>
        ${comparison}<div class="project-entry__copy">${production}<a href="../lab/index.html">查看工作台与生产看板 ↗</a></div></article>`, 'beforeend');
    const cases = {production:ai,'b2b-content':b2b,sony,jinghuayuan:travel};
    const first = cases[selected?.project] || ai;
    const order = first === b2b ? [b2b,travel,ai,sony] : [first,...Object.values(cases).filter(item => item !== first)];
    list.append(...order);
    if (home) order.forEach((item,i) => {
      const previous = item.classList.contains('project-reverse');
      undo.push(() => item.classList.toggle('project-reverse',previous));
      item.classList.toggle('project-reverse',i%2===1);
    });
    function revise(item,title,body,result) {
      const copy = item.querySelector('.project-copy,.project-entry__copy');
      replace(copy.querySelector('h2,h3'), title);
      replace(copy.querySelector('p'),body);
      replace(copy.querySelector('dl div:last-child dt'),'项目成果');
      replace(copy.querySelector('dl div:last-child dd'),result);
    }
    revise(b2b,'一把椅子<br>怎样拍给客户看','棚拍时，我用移动的光线拍清网布和支撑结构。到了上海 CIFF 展会，我把镜头转向产品演示和现场的人。','入职以来，公司相关视频累计收到约 200 条询盘。');
    revise(sony,'Sony 拍完<br>自动传到 Mac','拍摄中途，我不想每次都停下来拔卡。我把传输要求和设备限制告诉 AI，再拿相机实测，直到这套流程能在日常拍摄中使用。','工具和教程已公开，教程在整理时已有 275 次收藏。');
    revise(travel,'镜花缘<br>从短视频到入园','我负责运营和视频制作。除了拍景区体验，我还拓展达人、跟踪投放效果，在私域里回答游客关于路线、住宿和交通的问题。','含达人分发与二创，项目约有 1,000 条视频，话题播放量超过 300 万。');
  }
  function signal() {
    const disc = $('[data-signal-disc]');
    const initial = focus || 'film';
    replace(disc,`<div class="disc-grid" aria-hidden="true"></div>
      ${['ai','content','film','product'].map(key => `<button type="button" class="orbit-tag" data-preview="${key}" aria-controls="signal-preview">${profiles[key].name}</button>`).join('')}
      <a id="signal-preview" aria-live="polite"></a>`);
    replace($('.signal-caption'),'<span>选择方向预览</span><span>点击圆心查看案例 ↗</span>');
    const preview = $('#signal-preview');
    const buttons = [...disc.querySelectorAll('button')];
    let active;
    function show(key) {
      if (active === key) return;
      active = key;
      const item = profiles[key];
      buttons.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.preview === key)));
      const destination = new URL(item.href,location.href);
      if (focus) destination.searchParams.set('focus',focus);
      preview.href = destination.href;
      preview.dataset.case = key;
      preview.innerHTML = item.image
        ? `<img alt="" src="./assets/${item.image}"><span>${item.label} ↗</span>`
        : `<span>${item.label}</span><strong>${key==='ai'?'实时同步':'300 万+'}</strong><span>${key==='ai'?'查看生产看板案例':'项目话题播放'} ↗</span>`;
    }
    function play() {
      const video = profiles[active].video;
      if (!video || preview.querySelector('video') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const clip = document.createElement('video');
      clip.muted = true;
      clip.playsInline = true;
      clip.src = './assets/'+video;
      clip.setAttribute('aria-hidden','true');
      clip.onplaying = () => clip.classList.add('playing');
      clip.onended = () => clip.remove();
      preview.prepend(clip);
      clip.play().catch(() => clip.remove());
    }
    for (const button of buttons) {
      const choose = () => { show(button.dataset.preview); play(); };
      button.addEventListener('pointerenter', choose);
      button.addEventListener('focus', choose);
      button.addEventListener('click', () => {
        choose();
        preview.focus({preventScroll:true});
      });
    }
    preview.addEventListener('pointerenter',play);
    disc.addEventListener('pointerleave',() => preview.querySelector('video')?.remove());
    show(initial);
  }
  function homePage() {
    replace($('.hero-intro'),selected?.intro || '我从拍摄和内容运营走进业务现场，现在也在为不同部门搭建 AI 工作流。从发现问题、验证方案，到让它真正被人用起来。');
    insert($('.hero-copy'),`<p class="byline">周灏　 /　 ${selected?.name || '广州'}</p>`);
    const lead = selected || profiles.ai;
    const action = {ai:'看企业 AI 工作台',film:'看 B2B 短片',content:'看品牌内容',product:'看传输演示',growth:'看镜花缘案例'};
    replace($('.hero-actions'),`<a class="button direct" href="./${lead.href}">${action[focus || 'ai']} <span>↗</span></a><a class="button button-ghost" href="#work">全部案例 ↓</a>`);
    const metrics = {
      ai:['3 个部门','共享实时生产看板'], content:['约 200 条','公司相关视频累计询盘'],
      product:['275 次','Sony 教程收藏'], growth:['300 万+','镜花缘话题播放量'],
      film:['10 条','上海 CIFF 展会内容产出']
    };
    const keys = [...new Set([focus || 'ai','ai','content','product','growth'])].slice(0,4);
    replace($('.hero-proof'),keys.map(key=>`<div><strong>${metrics[key][0]}</strong><small>${metrics[key][1]}</small></div>`).join(''));
    signal();
    replace($('#work-title'),'精选项目');
    projects(true);
    replace($('#contact-title'),'聊聊你的项目');
    replace($('.contact .eyebrow'),'周灏 · 广州');
  }
  // Synthetic examples only. No company files or services are involved.
  function financeDemo() {
    const demo = $('.trade-demo');
    const buttons = demo.querySelectorAll('[data-sample]');
    const box = demo.querySelector('[data-value="box"]');
    const number = demo.querySelector('[data-value="number"]');
    const verdict = demo.querySelector('[data-verdict]');
    function select(key) {
      buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.sample === key)));
      const missing = key === 'missing';
      box.textContent = missing ? '未上传' : 'BOX-018';
      number.textContent = missing ? '未上传' : key === 'match' ? 'DEC-042' : 'DEC-047';
      for (const cell of [box, number]) {
        cell.classList.toggle('mismatch', cell.textContent !== cell.previousElementSibling.textContent);
      }
      verdict.textContent = missing ? '原件缺失，先补齐资料，再核对编号。'
        : number.classList.contains('mismatch') ? '柜号相同，报关单号却不同。先单列这份资料，请财务核对归属。'
        : '两项编号一致。交给财务继续核对货品和数量。';
    }
    buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.sample)));
    select('conflict');
  }

  function salesDemo() {
    const board = $('.sales-play');
    const people = [...board.querySelectorAll('input')];
    const counts = board.querySelector('.sales-counts');
    const note = board.querySelector('.sales-note');
    function refresh() {
      const pending = people.filter(person => !person.checked);
      counts.innerHTML = [['应填',people.length],['已填',people.length-pending.length],['待提醒',pending.length]]
        .map(([label,n]) => `<span>${label}<b>${n}</b></span>`).join('');
      note.textContent = pending.length
        ? '提醒对象　' + pending.map(person => person.parentElement.textContent.trim()).join('、')
        : '本期已全部提交，无需提醒。';
    }
    board.addEventListener('change', refresh);
    refresh();
  }

  function update() {
    while (undo.length) undo.pop()();
    if (!desktop.matches) return;
    document.querySelectorAll('header nav a, .project-nav-links a').forEach(link => {
      if (link.textContent.trim()==='AI 实验室') replace(link,'AI 与工作流');
    });
    if ($('.hero-proof')) homePage();
    if ($('.project-ledger')) {
      replace($('.chapter-hero h1'),'精选项目');
      replace($('.chapter-lead'),'从企业 AI 工作台到产品短片，从相机传输工具到景区运营。这里记录了我负责的部分和项目留下的成果。');
      replace($('.chapter-index'),'工作流 · 内容 · 工具 · 运营');
      replace($('.section-note'),'四个项目与一部影像作品集');
      projects(false);
    }
    if ($('.about-page')) {
      replace($('.chapter-hero h1'),'我是周灏<br>从拍摄现场走进业务');
      replace($('.chapter-lead'),'我在广州，做过拍摄剪辑、内容和产品运营，现在负责公司的企业 AI 工作台项目。');
      replace($('.about-intro h2'),'我为什么<br>开始做工具');
      replace($('.about-intro .section-note'),'从相机到生产看板');
      replace($('.about-lead'),'我学的是数字媒体技术。做 Sony 传输工具的起点很简单，我不想在拍摄时反复拔卡导素材。');
      replace($('.about-lead + p'),'我把相机和 Mac 连起来，一边实拍一边排查传输问题。现在这套流程还在用，工具和教程也公开了。');
      replace($('.about-lead + p + p'),'后来，我和副总一起选定了计划生产部的对表工作。看板从按月更新变成实时同步。现在我负责企业 AI 工作台，主导方案设计，借助 AI 独立完成核心开发。');
    }
    if ($('#jing-overview-title')) {
      replace($('.project-note'),'镜花缘是一个新开的无动力游乐场。我负责运营和视频制作，和达人一起把游玩体验拍出来，再通过直播、团购和私域服务跟进游客的需求。');
      replace($('#jing-overview-title'),'从第一条短视频<br>到游客到访');
      replace($('#jing-process-title'),'我怎样拓展达人<br>跟进投放和游客服务');
      replace($('#jing-evidence-title'),'视频、达人和播放量');
      replace($('#jing-boundary-title'),'线上成交超过 300 万');
      replace($('#jing-boundary-title').parentElement.querySelector('p'),'团队成果');
      replace($('.case-boundary > div:last-child'),'<p>这是项目阶段的线上成交记录，来自团队在内容、达人合作、投放、直播、团购和私域服务上的共同投入。</p>');
    }
    if ($('.sony-video-stage')) {
      replace($('.project-note'),'相机和 Mac 连上同一个家庭网络，拍完的照片就能传进指定文件夹。我把实测过程录成了 70 秒的演示。');
      replace($('#case-evidence-title'),'传输演示、源码与反馈');
      replace($('#case-evidence-title').previousElementSibling,'公开资料');
      replace($('#case-boundary-title'),'我负责实测和取舍<br>AI 负责代码和排错');
      replace($('#case-use-title'),'适合在家小批量传输');
      replace($('#case-overview-title'),'拍摄时少拔一次卡');
      replace($('#case-process-title'),'从相机到 Mac<br>分四步实测');
    }
    if ($('#subtitle-overview-title')) {
      replace($('.project-hero h1'),'改过的译法<br>下一条片子接着用');
      replace($('.project-note'),'AI 会参考团队确认过的表达。现在处理熟悉的产品片，基本不用再逐条审改英文字幕，剪辑也能沿用原时间轴。');
      replace($('.subtitle-flow span:nth-child(3)'),'<b>03</b>按需审校');
      replace($('.subtitle-visual p'),'保留原时间轴<br><strong>新译法确认后，下一次翻译可复用</strong>');
      replace($('#subtitle-boundary-title'),'哪些改动值得记住？');
      replace($('#subtitle-boundary-title').previousElementSibling,'翻译记忆');
      replace($('#subtitle-boundary > div:last-child'),'<p>一条字幕改得合适，不代表每支产品片都该这么翻。我把新改法先放进候选区，确认后再更新翻译记忆。后续初译能参考团队的用词，旧版本也能回滚。</p><p>公开版用合成字幕演示这一过程，公司实际使用的术语和审核记录没有公开。</p>');
      replace($('.case-footer-actions .quiet-link'),'返回 AI 与工作流 →');
    }
    if ($('#lab-title')) {
      replace($('#lab-title'),'AI 与工作流');
      replace($('.lab-work__headline'),'企业 AI 工作台');
      replace($('.lab-work__summary'), $('#workbench-intro').innerHTML);
      replace($('#production-title'),'二十来张表，变成一张实时看板');
      replace($('.lab-production__metric--days'),'每月一次');
      replace($('.lab-production__panel--before .lab-production__staff'),'约 4–5 人分头对表');
      replace($('.lab-production__panel--before .lab-production__cadence'),'每轮更新要花好几天');
      replace($('.lab-production__metric--minutes'),'实时同步');
      replace($('.lab-production__panel--after .lab-production__staff'),'通过 API 直连 ERP');
      replace($('.lab-production__panel--after .lab-production__cadence'),'计划、采购、销售和管理层按权限查看');
      replace($('.lab-data-path li'),'ERP API');
      replace($('.lab-production__foot p'),'管理层能直接看出哪些物料占比过高，优先安排清理。');
      replace($('.lab-pipeline'), $('#desktop-cases').innerHTML);
      replace($('.lab-archive a[href="./ai-subtitle-workflow.html"] span'),'复用团队确认的译法，保留原时间轴。');
      salesDemo();
      financeDemo();
    }
    if (focus) document.querySelectorAll('a[href]:not(#signal-preview)').forEach(link => {
      const url = new URL(link.href);
      if (url.origin !== location.origin || !url.pathname.endsWith('.html') || link.getAttribute('href').startsWith('#')) return;
      const original = link.getAttribute('href');
      undo.push(() => link.setAttribute('href',original));
      url.searchParams.set('focus',focus);
      link.href = url.href;
    });
  }
  desktop.addEventListener('change', update);
  update();
})();
