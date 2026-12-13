const mode = document.documentElement.dataset.theme;
const bar = document.querySelector('aside');
const tabs = [...bar.querySelectorAll('a')];
tabs['abcd'.indexOf(mode)].setAttribute('aria-current','page');
bar.querySelector('button').onclick = e => {
  e.currentTarget.textContent = bar.classList.toggle('closed') ? '+' : '−';
};
document.addEventListener('keydown', e => {
  if (!e.metaKey && !e.ctrlKey && !e.altKey && /^[a-d]$/i.test(e.key)) tabs['abcd'.indexOf(e.key.toLowerCase())].click();
});
if (mode === 'd') {
  const frames = [['orbit','火星上空'],['cabin','舱内微光'],['landing','抵达地表']];
  let index = 0;
  document.querySelectorAll('.frames button').forEach((button,i) => {
    button.onclick = () => {
      index = (index + (i ? 1 : 2)) % frames.length;
      const [file,title] = frames[index];
      document.querySelector('.opening').style.setProperty('--frame','url('+file+'.jpg)');
      document.querySelector('.catalog').textContent = 'ZH — 0'+(index+1)+' / 03';
      document.querySelector('.frames small').textContent = '星舰概念片　/　0'+(index+1);
      document.querySelector('.frames strong').textContent = title+' ↗';
    };
  });
}
if (mode === 'a' || mode === 'b') {
  const hub = document.querySelector('.hub');
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const choices = [...document.querySelectorAll('.choices button')];
  const work = [
    ['AI 工作台','../lab/',''],
    ['产品影像','../projects/b2b-content.html','weave.jpg'],
    ['Sony 传输','../projects/sony.html','../assets/sony/sony-ftp-poster.jpg'],
    ['镜花缘','../projects/jinghuayuan.html','']
  ];
  let current;
  const select = i => {
    current = i;
    const [label,url,photo] = work[i];
    hub.href = url;
    hub.querySelector('strong').textContent = label;
    hub.dataset.view = i;
    hub.style.setProperty('--photo',i === 0 || !photo ? 'none' : 'url('+photo+')');
    choices.forEach((b,n) => b.setAttribute('aria-pressed', String(i === n)));
    draw();
  };
  function draw() {
    ctx.resetTransform();
    ctx.clearRect(0,0,1200,1200);
    ctx.translate(600,600);
    const turn = Math.PI*2;
    if (mode === 'a') {
      ctx.rotate(current*0.85);
      ctx.lineWidth = 1.55;
      for(let n=0;n<170;n++){
        const t=n/170*turn;
        const wave=Math.cos(3*t+0.7);
        const radius=342+wave*30;
        ctx.beginPath();
        ctx.ellipse(radius*Math.cos(t),radius*Math.sin(t),155+wave*40,272,t+0.46+0.25*Math.sin(t*3),0,turn);
        ctx.strokeStyle='rgba(28,76,235,'+(0.49+0.29*Math.cos(t-1))+')';
        ctx.stroke();
      }
    } else {
      for(let n=0;n<560;n++){
        const t=turn*n/560;
        const pulse=Math.pow((1+Math.sin(t*5+current))/2,3)*65+Math.sin(t*17)*12;
        const r=412+pulse+15*Math.cos(t*3);
        ctx.beginPath();
        ctx.moveTo(297*Math.cos(t),297*Math.sin(t));
        ctx.lineTo(r*Math.cos(t),r*Math.sin(t));
        ctx.lineWidth=2.7;
        ctx.strokeStyle='hsla('+(239+18*Math.sin(t*2))+',98%,'+(68+19*Math.sin(t*3+current))+'%,.98)';
        ctx.stroke();
      }
      for(let n=0;n<120;n++){
        ctx.rotate(turn/120);
        ctx.fillStyle=n%10===0?'#e3f973':'#a3a4c8';
        ctx.fillRect(0,536,2,n%10===0?20:7);
      }
    }
  }
  choices.forEach((button,i) => {
    button.onclick = () => select(i);
    button.onpointerenter = e => { if (e.pointerType==='mouse' && current!==i) select(i); };
    button.onfocus = () => select(i);
  });
  select(1);
}
