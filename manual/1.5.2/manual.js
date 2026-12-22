(() => {
  const $ = (id) => document.getElementById(id);
  const body = document.body;
  const search = $("searchInput");
  const toc = $("toc");

  $("yr").textContent = new Date().getFullYear();

  // 언어: 앱이 넘긴 ?lang= → 홈페이지에서 고른 언어 → 브라우저 언어
  function firstLang() {
    const q = (new URLSearchParams(location.search).get("lang") || "").toLowerCase();
    if (q === "ko" || q === "en") return q;
    try {
      const saved = (localStorage.getItem("lssp_site_lang") || "").toLowerCase();
      if (saved === "ko" || saved === "en") return saved;
    } catch (_) {}
    const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    return langs.some((l) => String(l).toLowerCase().startsWith("ko")) ? "ko" : "en";
  }

  function setLang(lang) {
    body.classList.toggle("lang-ko", lang === "ko");
    body.classList.toggle("lang-en", lang === "en");
    document.documentElement.lang = lang;
    search.placeholder = lang === "ko" ? "기능·증상 검색 (예: 매치, 가사)" : "Search (e.g. Match, Lyrics)";
    filter();
  }

  function filter() {
    const q = search.value.toLowerCase().trim();
    let total = 0;
    document.querySelectorAll(".main section").forEach((sec) => {
      let hits = 0;
      sec.querySelectorAll(".card, .wf-box, tbody tr, .tip").forEach((el) => {
        // 숨은 상태에서도 읽을 수 있게 지금 언어의 글자만 모은다
        const copy = el.cloneNode(true);
        copy.querySelectorAll(body.classList.contains("lang-ko") ? ".en" : ".ko").forEach((x) => x.remove());
        const hit = !q || copy.textContent.toLowerCase().includes(q);
        el.hidden = !hit;
        if (hit) hits++;
      });
      sec.querySelectorAll(".shot-box").forEach((el) => { el.hidden = Boolean(q); });
      sec.querySelectorAll(".tbl").forEach((el) => { el.hidden = !el.querySelector("tbody tr:not([hidden])"); });
      sec.hidden = Boolean(q) && !hits;
      total += hits;
    });
    $("empty").hidden = total > 0;
  }

  $("langBtn").addEventListener("click", () => {
    const next = body.classList.contains("lang-ko") ? "en" : "ko";
    setLang(next);
    try { localStorage.setItem("lssp_site_lang", next.toUpperCase()); } catch (_) {}
  });
  search.addEventListener("input", filter);

  // 좁은 화면에서는 목차를 접어 두고, 항목을 누르면 다시 접는다
  const narrow = matchMedia("(max-width: 900px)");
  const syncToc = () => { toc.open = !narrow.matches; };
  syncToc();
  narrow.addEventListener("change", syncToc);
  const links = [...document.querySelectorAll(".nav-item")];
  links.forEach((a) => a.addEventListener("click", () => {
    if (search.value) { search.value = ""; filter(); }
    if (narrow.matches) toc.open = false;
  }));

  // 지금 읽는 항목 표시
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) links.forEach((a) => a.classList.toggle("on", a.hash === "#" + e.target.id));
    });
  }, { rootMargin: "-90px 0px -70% 0px" });
  document.querySelectorAll(".main section").forEach((s) => seen.observe(s));

  // 그림 크게 보기
  const lb = $("lb");
  const lbImg = $("lbImg");
  document.querySelectorAll(".zoom").forEach((a) => a.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const img = a.querySelector("img");
    const ratio = img.getAttribute("width") / img.getAttribute("height");
    lbImg.className = ratio >= 4 ? "strip" : ratio > 1.2 ? "wide" : "";
    lbImg.src = a.href;
    lbImg.alt = img.alt;
    lb.classList.add("open");
    lb.scrollLeft = 0;
  }));
  const closeLb = () => lb.classList.remove("open");
  lb.addEventListener("click", closeLb);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeLb(); });

  setLang(firstLang());
})();
