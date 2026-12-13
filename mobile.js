(() => {
  const sourceNav = document.querySelector('.desktop-nav, .chapter-nav, .project-nav-links');
  if (!sourceNav || document.querySelector('.mobile-tabbar')) return;

  const mobileNav = document.createElement('nav');
  mobileNav.className = 'mobile-tabbar';
  mobileNav.setAttribute('aria-label', '移动端主导航');

  sourceNav.querySelectorAll('a').forEach((link) => {
    const mobileLink = link.cloneNode(true);
    mobileLink.removeAttribute('style');
    mobileNav.appendChild(mobileLink);
  });
  document.body.appendChild(mobileNav);

  const detailNav = document.querySelector('.project-nav');
  const currentSection = sourceNav.querySelector('[aria-current="page"]');
  if (detailNav && currentSection) {
    const sectionName = currentSection.textContent.trim();
    const backLabel = `返回${sectionName.startsWith('AI') ? ' ' : ''}${sectionName}`;
    const backLink = document.createElement('a');
    backLink.className = 'mobile-back-link';
    backLink.href = currentSection.href;
    backLink.textContent = backLabel;
    backLink.setAttribute('aria-label', `${backLabel}总览`);
    detailNav.insertBefore(backLink, detailNav.querySelector('.project-nav-links'));
  }

  const mobileQuery = window.matchMedia('(max-width: 900px)');
  const contact = document.querySelector('.resume-contact');
  const contactButton = contact?.querySelector('button');
  const contactPopover = contact?.querySelector('.resume-contact__popover');
  const contactNote = contactPopover?.querySelector('p');

  if (!contact || !contactButton || !contactPopover) return;

  if (!contactPopover.querySelector('.resume-contact__mail')) {
    const mail = document.createElement('a');
    mail.className = 'resume-contact__mail';
    mail.href = 'mailto:1245124165@qq.com';
    mail.textContent = '1245124165@qq.com';
    contactPopover.appendChild(mail);
  }

  const qr = contactPopover.querySelector('img[data-qr]');
  const loadContact = () => {
    if (qr?.dataset.qr) {
      qr.src = qr.dataset.qr;
      delete qr.dataset.qr;
    }
  };
  for (const event of ['pointerenter', 'focusin', 'click']) {
    contact.addEventListener(event, loadContact, {once:true, capture:true});
  }

  if (!contactPopover.id) contactPopover.id = 'contact-popover';
  contactPopover.setAttribute('role', 'dialog');
  contactPopover.setAttribute('aria-label', '微信联系方式');
  contactButton.setAttribute('aria-controls', contactPopover.id);
  contactButton.setAttribute('aria-haspopup', 'dialog');
  contactButton.setAttribute('aria-expanded', 'false');

  const closeContact = () => {
    contact.classList.remove('is-open');
    if (mobileQuery.matches) {
      contactButton.setAttribute('aria-expanded', 'false');
    } else {
      contactButton.removeAttribute('aria-expanded');
    }
    contactButton.blur();
  };

  const syncMobileContactCopy = () => {
    if (mobileQuery.matches) {
      contactButton.setAttribute('aria-label', '联系我，点按查看微信二维码');
      contactButton.setAttribute('aria-expanded', contact.classList.contains('is-open') ? 'true' : 'false');
      if (contactNote) contactNote.innerHTML = '长按保存二维码<br />再到微信中识别';
    } else {
      closeContact();
      contactButton.setAttribute('aria-label', '联系我，悬停查看微信二维码');
      contactButton.removeAttribute('aria-expanded');
      if (contactNote) contactNote.innerHTML = '微信联系我<br />扫码添加微信';
    }
  };

  contactButton.addEventListener('click', (event) => {
    if (!mobileQuery.matches) return;
    event.stopPropagation();
    const willOpen = !contact.classList.contains('is-open');
    if (willOpen) {
      contact.classList.add('is-open');
      contactButton.setAttribute('aria-expanded', 'true');
    } else {
      closeContact();
    }
  });

  document.addEventListener('pointerdown', (event) => {
    if (mobileQuery.matches && !contact.contains(event.target)) closeContact();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeContact();
  });

  if (mobileQuery.addEventListener) {
    mobileQuery.addEventListener('change', syncMobileContactCopy);
  } else {
    mobileQuery.addListener(syncMobileContactCopy);
  }
  syncMobileContactCopy();
})();

// Build the compact reading view only when a narrow screen is first used.
// The original nodes stay in place, including video players and their handlers.
document.addEventListener('DOMContentLoaded', () => {
  const narrow = matchMedia('(max-width: 900px)');
  const folds = [];
  const make = (tag, name, text) => {
    const node = document.createElement(tag);
    node.className = name;
    if (text) node.textContent = text;
    return node;
  };

  function fold(panel, label, options = {}) {
    const button = make('button', 'phone-fold');
    button.append(make('span','phone-label',label));
    button.type = 'button';
    if (options.poster) {
      const poster = make('img', 'phone-poster');
      poster.src = '../assets/thumbs/' + options.poster;
      poster.alt = '';
      button.prepend(poster);
    }
    const parts = options.parts || [panel];
    const keys = parts.map((part, i) => {
      if (!part.id) part.id = 'mobile-panel-' + folds.length + '-' + i;
      return part.id;
    });
    button.setAttribute('aria-controls', keys.join(' '));
    parts[0].before(button);
    const setOpen = open => {
      button.setAttribute('aria-expanded', String(open));
      parts.forEach(part => {
        part.classList.toggle('phone-collapsed', !open);
        if (!open) part.querySelectorAll('video').forEach(video => {
          if (!video.paused && video !== document.pictureInPictureElement) video.pause();
        });
      });
    };
    button.onclick = () => setOpen(button.getAttribute('aria-expanded') !== 'true');
    if (options.poster) {
      const end = make('button','chapter-end','收起');
      end.insertAdjacentHTML('beforeend', '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M8 14V2M3 7l5-5 5 5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>');
      end.type = 'button';
      end.onclick = () => {
        setOpen(false);
        button.focus({ preventScroll: true });
        button.scrollIntoView({ block:'center', behavior:'instant' });
      };
      panel.append(end);
    }
    folds.push({ parts, setOpen });
    setOpen(false);
  }

  function reveal(target) {
    if (!target || !narrow.matches) return;
    for (const { parts, setOpen } of folds) {
      if (parts.some(part => part.contains(target))) setOpen(true);
    }
  }
  function followFragment() {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !narrow.matches) return;
    reveal(target);
    target.scrollIntoView({ behavior: 'instant' });
  }

  function compactProjects() {
    const summaries = {
      production: ['企业 AI 工作台', '3 个部门共享实时看板'],
      'b2b-content': ['一把椅子，五种拍法', '公司相关视频约 200 条询盘'],
      sony: ['Sony 自动传到 Mac', '开源工具 · 教程 275 次收藏'],
      jinghuayuan: ['镜花缘景区运营', '话题播放量超过 300 万']
    };
    document.querySelectorAll('article[data-case-id]').forEach(card => {
      const link = card.querySelector('.text-link, .project-entry__copy a');
      if (!link || !summaries[card.dataset.caseId]) return;
      const [title, result] = summaries[card.dataset.caseId];
      const row = make('a', 'phone-project');
      row.href = link.href;
      const thumb = make('span', 'phone-thumb');
      thumb.setAttribute('aria-hidden', 'true');
      row.append(thumb, make(card.matches('.project') ? 'h3' : 'h2', '', title), make('span','phone-result',result));
      card.append(row);
    });
  }

  function compactFilms() {
    const chapters = [
      ['.b2b-selection', '产品影像', 'light.webp'],
      ['.b2b-recent--official', '产品与工厂', 'breathe.webp'],
      ['.ciff-exhibition', '上海 CIFF', 'flash.webp'],
      ['.concept-series', 'AI 创意', 'mars.webp'],
      ['.founder-series', '创始人 IP', 'founder.webp']
    ];
    for (const [selector, label, poster] of chapters) {
      const panel = document.querySelector(selector);
      if (panel) fold(panel, label, { poster });
    }
  }

  function init() {
    if (!narrow.matches) return;
    narrow.removeEventListener('change', init);
    compactProjects();
    compactFilms();
    document.querySelectorAll('.lab-pipeline > .trade').forEach(section => {
      const parts = [...section.children].slice(2);
      if (parts.length) fold(section, {sales:'试试回款提醒',subtitles:'查看翻译流程',finance:'查看单证流程与审核演示'}[section.id], {parts});
    });
    for (const [selector, title] of [
      ['.field-cases', '其他业务现场'], ['.lab-feature', '视频号下载助手'], ['.lab-pair','更多个人工具'],
      ['.case-overview', '项目背景与我的角色'], ['.case-process', '实施过程'],
      ['.case-use', '使用场景'], ['.case-boundary', '项目说明']
    ]) {
      const section = document.querySelector(selector);
      if (!section) continue;
      const caption = section.querySelector(':scope > div:first-child > p:first-child');
      fold(section, selector === '.case-boundary' && caption ? caption.textContent : title);
    }
    document.addEventListener('reveal-film', event => reveal(event.target));
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (link) reveal(document.getElementById(link.hash.slice(1)));
    });
    window.addEventListener('hashchange', followFragment);
    followFragment();
  }
  narrow.addEventListener('change', init);
  init();

  // Native lazy loading can run before the compact sections collapse.
  const images = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.src = target.dataset.deferred;
      delete target.dataset.deferred;
      images.unobserve(target);
    }
  }, {rootMargin: '320px 0px'});
  document.querySelectorAll('img[data-deferred]').forEach(img => images.observe(img));
});
