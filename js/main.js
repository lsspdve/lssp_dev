document.querySelector('#yr').textContent = new Date().getFullYear();

const langBtn = document.querySelector('#openLang');
const ko = window.LSSP_LANG_KO || {};
const en = {};

const FLAGS = {
  EN: '<svg width="15" height="11" viewBox="0 0 15 11" style="border-radius:1.5px;flex-shrink:0"><rect width="15" height="11" fill="#b22234"/><path d="M0 2.2h15M0 4.4h15M0 6.6h15M0 8.8h15" stroke="#fff" stroke-width="1.1"/><rect width="7" height="6" fill="#3c3b6e"/></svg>',
  KO: '<svg width="16" height="11" viewBox="0 0 30 20" style="border-radius:1.5px;flex-shrink:0"><rect width="30" height="20" fill="#fff"/><g transform="translate(15,10)"><circle r="5" fill="#cd2e3a"/><path d="M0,0 A2.5,2.5 0 0,1 5,0 A5,5 0 0,1 -5,0 A2.5,2.5 0 0,0 0,0 Z" fill="#0047a0"/><g stroke="#111" stroke-width="0.95"><g transform="rotate(-33.7)"><path d="M-9.2,-2.2 V2.2 M-7.7,-2.2 V2.2 M-6.2,-2.2 V2.2"/><path d="M6.2,-2.2 V-0.3 M6.2,0.3 V2.2 M7.7,-2.2 V-0.3 M7.7,0.3 V2.2 M9.2,-2.2 V-0.3 M9.2,0.3 V2.2"/></g><g transform="rotate(33.7)"><path d="M-9.2,-2.2 V2.2 M-7.7,-2.2 V-0.3 M-7.7,0.3 V2.2 M-6.2,-2.2 V2.2"/><path d="M6.2,-2.2 V-0.3 M6.2,0.3 V2.2 M7.7,-2.2 V2.2 M9.2,-2.2 V-0.3 M9.2,0.3 V2.2"/></g></g></g></svg>'
};

Object.keys(ko).forEach(id => {
  const el = document.getElementById(id);
  if (el) en[id] = el.innerHTML;
});

function applyLanguage(targetLang) {
  const lang = targetLang === 'KO' ? 'KO' : 'EN';
  const dict = lang === 'KO' ? ko : en;
  const curEl = document.querySelector('#curLang');
  const flagEl = document.querySelector('#langFlag');

  Object.keys(dict).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = dict[id];
  });

  if (curEl) curEl.textContent = lang;
  if (flagEl) flagEl.innerHTML = FLAGS[lang];
  document.documentElement.lang = lang.toLowerCase();
}

function detectVisitorLanguage() {
  try {
    const saved = localStorage.getItem('lssp_site_lang');
    if (saved === 'KO' || saved === 'EN') return saved;
  } catch (e) {}

  const langs = Array.isArray(navigator.languages) && navigator.languages.length
    ? navigator.languages
    : [navigator.language || navigator.userLanguage || ''];
  if (langs.some(l => String(l).toLowerCase().startsWith('ko'))) return 'KO';

  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz === 'Asia/Seoul') return 'KO';
  } catch (e) {}

  return 'EN';
}

applyLanguage(detectVisitorLanguage());

if (langBtn) {
  langBtn.title = "Switch Language (EN / KO)";
  langBtn.addEventListener('click', () => {
    const curEl = document.querySelector('#curLang');
    const current = curEl ? curEl.textContent.trim().toUpperCase() : 'EN';
    const nextLang = current === 'EN' ? 'KO' : 'EN';
    applyLanguage(nextLang);
    try { localStorage.setItem('lssp_site_lang', nextLang); } catch (e) {}
  });
}

const bpBox = document.querySelector('.build-progress');
if (bpBox) {
  const target = parseInt(bpBox.dataset.target, 10) || 92;
  const fill = bpBox.querySelector('.bp-fill');
  const pctText = bpBox.querySelector('.bp-pct');
  let animated = false;

  const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && !animated) {
      animated = true;
      fill.style.width = target + '%';
      let start = null;
      const duration = 1600;
      const step = (ts) => {
        if (!start) start = ts;
        const progress = Math.min((ts - start) / duration, 1);
        const ease = 1 - Math.pow(1 - progress, 3);
        pctText.textContent = Math.round(ease * target) + '%';
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  }, { threshold: 0.35 });

  observer.observe(bpBox);
}
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('selectstart', e => e.preventDefault());
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && ['c', 'u', 's', 'a', 'p'].includes(e.key.toLowerCase())) {
    e.preventDefault();
  }
  if (e.key === 'F12' || ((e.ctrlKey || e.metaKey) && e.shiftKey && ['i', 'j', 'c'].includes(e.key.toLowerCase()))) {
    e.preventDefault();
  }
});

// === SEAMLESS A/B AUDIO DEMO PLAYER ===
(() => {
  const cards = document.querySelectorAll('.demo-card');
  if (!cards.length) return;
  const players = [];
  const fmt = (sec) => {
    if (!Number.isFinite(sec) || sec < 0) return '00:00';
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(Math.floor(sec % 60)).padStart(2, '0');
  };
  cards.forEach((card) => {
    const dryAud = new Audio();
    const wetAud = new Audio();
    dryAud.preload = 'metadata';
    wetAud.preload = 'metadata';
    let mode = 'dry';
    let failed = false;
    const statusEl = card.querySelector('.demo-status');
    const playBtn = card.querySelector('.ab-play');
    const modeBtns = card.querySelectorAll('.ab-btn');
    const barWrap = card.querySelector('.ab-bar-wrap');
    const barFill = card.querySelector('.ab-bar-fill');
    const timeSpans = card.querySelectorAll('.ab-time span');
    const activeAud = () => (mode === 'wet' ? wetAud : dryAud);
    const markMissing = () => {
      if (failed) return;
      failed = true;
      if (statusEl) { statusEl.textContent = 'NO AUDIO'; statusEl.classList.add('is-empty'); }
      if (playBtn) { playBtn.disabled = true; playBtn.textContent = 'Sample Missing'; }
    };
    const onLoaded = () => { if (timeSpans[1]) timeSpans[1].textContent = fmt(activeAud().duration); };
    dryAud.addEventListener('loadedmetadata', onLoaded);
    wetAud.addEventListener('loadedmetadata', onLoaded);
    dryAud.addEventListener('error', markMissing);
    wetAud.addEventListener('error', markMissing);
    dryAud.src = card.dataset.dry;
    wetAud.src = card.dataset.wet;
    const pauseSelf = () => { dryAud.pause(); wetAud.pause(); if (playBtn) playBtn.textContent = '▶ Play'; };
    players.push({ pauseSelf });
    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.mode;
        if (nextMode === mode) return;
        const prev = activeAud();
        const wasPlaying = !prev.paused;
        const curT = prev.currentTime || 0;
        prev.pause();
        mode = nextMode;
        modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
        const next = activeAud();
        try { next.currentTime = curT; } catch (_) {}
        if (wasPlaying) next.play().catch(() => {});
      });
    });
    if (playBtn) {
      playBtn.addEventListener('click', () => {
        if (failed) return;
        const cur = activeAud();
        if (cur.paused) {
          players.forEach(p => p.pauseSelf());
          cur.play().then(() => { playBtn.textContent = '❚❚ Pause'; }).catch(() => {});
        } else {
          pauseSelf();
        }
      });
    }
    [dryAud, wetAud].forEach((aud) => {
      aud.addEventListener('timeupdate', () => {
        if (aud !== activeAud()) return;
        const dur = aud.duration || 1;
        if (barFill) barFill.style.width = Math.min(100, (aud.currentTime / dur) * 100) + '%';
        if (timeSpans[0]) timeSpans[0].textContent = fmt(aud.currentTime);
        if (timeSpans[1]) timeSpans[1].textContent = fmt(aud.duration);
      });
      aud.addEventListener('ended', pauseSelf);
    });
    if (barWrap) {
      barWrap.addEventListener('click', (e) => {
        if (failed) return;
        const cur = activeAud();
        if (!cur.duration) return;
        const rect = barWrap.getBoundingClientRect();
        cur.currentTime = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * cur.duration;
      });
    }
  });
})();

// === SEAMLESS HARMONY VIDEO LOOP (NO BLACK FLASH) ===
(() => {
  const hv = document.getElementById('harmonyVideo');
  if (!hv) return;
  hv.addEventListener('timeupdate', () => {
    if (hv.duration && hv.duration > 0.5 && hv.currentTime >= hv.duration - 0.08) {
      hv.currentTime = 0.01;
      if (hv.paused) hv.play().catch(() => {});
    }
  });
  hv.addEventListener('ended', () => {
    hv.currentTime = 0.01;
    hv.play().catch(() => {});
  });
})();
