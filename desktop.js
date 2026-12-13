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

  // Only narrow screens use the alternate fragments. Keep live nodes (and
  // their event listeners) when moving the window across the breakpoint.
  const variants = Array.from(document.querySelectorAll('template[data-mobile]'), template => {
    const parent = template.parentElement;
    template.remove();
    return { parent, alternate: template.content };
  });

  function prioritizeProject() {
    const list = $('#work') || $('.project-ledger');
    if (!list) return;
    const cases = new Map([...list.querySelectorAll('[data-case-id]')].map(item => [item.dataset.caseId, item]));
    const first = selected.project;
    const order = first === 'b2b-content'
      ? [first, 'jinghuayuan', 'production', 'sony']
      : [first, ...[...cases.keys()].filter(key => key !== first)];
    list.append(...order.map(key => cases.get(key)));
    if (list.id === 'work') order.forEach((key, index) => {
      cases.get(key).classList.toggle('project-reverse', index % 2 === 1);
    });
  }

  function signal() {
    const disc = $('[data-signal-disc]');
    const initial = focus || 'film';
    const preview = $('#signal-preview');
    const buttons = [...disc.querySelectorAll('button')];
    let active = preview.dataset.case;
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
    if (focus) {
      active = null;
      show(initial);
    }
  }

  const roleLinks = new Map();
  function personalize() {
    prioritizeProject();
    if ($('.hero-intro')) {
      $('.hero-intro').textContent = selected.intro;
      $('.byline').textContent = '周灏　 /　 ' + selected.name;
      const action = {ai:'看企业 AI 工作台',film:'看 B2B 短片',content:'看品牌内容',product:'看传输演示',growth:'看镜花缘案例'};
      $('.hero-actions').innerHTML = `<a class="button direct" href="./${selected.href}">${action[focus]} <span>↗</span></a><a class="button button-ghost" href="#work">全部案例 ↓</a>`;
      const metrics = {
        ai:['3 个部门','共享实时生产看板'], content:['约 200 条','公司相关视频累计询盘'],
        product:['275 次','Sony 教程收藏'], growth:['300 万+','镜花缘话题播放量'],
        film:['10 条','上海 CIFF 展会内容产出']
      };
      const keys = [...new Set([focus,'ai','content','product','growth'])].slice(0,4);
      $('.hero-proof').innerHTML = keys.map(key=>`<div><strong>${metrics[key][0]}</strong><small>${metrics[key][1]}</small></div>`).join('');
    }
    document.querySelectorAll('a[href]:not(#signal-preview)').forEach(link => {
      const url = new URL(link.href);
      if (url.origin !== location.origin || !url.pathname.endsWith('.html') || link.getAttribute('href').startsWith('#')) return;
      url.searchParams.set('focus',focus);
      roleLinks.set(link, { original: link.getAttribute('href'), focused: url.href });
      link.href = url.href;
    });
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


  if (selected) personalize();
  if ($('#signal-preview')) signal();
  if ($('.sales-play')) salesDemo();
  if ($('.trade-demo')) financeDemo();

  const byline = $('.byline');
  const production = $('[data-case-id="production"]');
  const list = production?.parentElement;
  const cards = list && [...list.querySelectorAll('[data-case-id]')];
  function changeLayout() {
    for (const variant of variants) {
      const current = document.createDocumentFragment();
      current.append(...variant.parent.childNodes);
      variant.parent.append(variant.alternate);
      variant.alternate = current;
    }
    for (const [link, urls] of roleLinks) {
      link.setAttribute('href', desktop.matches ? urls.focused : urls.original);
    }
    if (!list) return;
    if (desktop.matches) {
      if (byline) $('.hero-copy').prepend(byline);
      list.append(...cards);
    } else {
      byline?.remove();
      production.remove();
      const order = byline ? ['sony', 'b2b-content', 'jinghuayuan'] : ['b2b-content', 'sony', 'jinghuayuan'];
      list.append(...order.map(id => list.querySelector(`[data-case-id="${id}"]`)));
    }
    if (byline) [...list.querySelectorAll('[data-case-id]')].forEach((card, index) => {
      card.classList.toggle('project-reverse', index % 2 === 1);
    });
  }
  if (!desktop.matches) changeLayout();
  desktop.addEventListener('change', changeLayout);
})();
