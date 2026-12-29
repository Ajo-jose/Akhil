// Entrance, pointer and in-view motion. Skipped for people who ask for reduced motion.
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.documentElement;
  root.classList.add("motion");

  // split a heading into letters, keeping the whole word for screen readers
  const split = (el) => {
    const text = el.textContent;
    el.setAttribute("aria-label", text);
    el.textContent = "";
    return [...text].map((c, i) => {
      const s = document.createElement("b");
      s.textContent = c === " " ? "\u00a0" : c;
      s.style.setProperty("--i", i);
      s.setAttribute("aria-hidden", "true");
      el.append(s);
      return s;
    });
  };
  const title = document.querySelector(".hero h1"), letters = split(title);
  const talk = document.querySelector("footer h2");
  split(talk);
  new IntersectionObserver(([e]) => talk.classList.toggle("in", e.isIntersecting), { threshold: 0.4 }).observe(talk);

  // statement and facts: reveal letter by letter when they scroll into view
  let n = 0;
  for (const h of document.querySelectorAll("[data-split]")) {
    for (const node of [...h.querySelectorAll(".ln")].flatMap((l) => [...l.childNodes])) {
      if (node.nodeType !== 3) { node.style.setProperty("--i", n++); continue; }
      node.replaceWith(...node.textContent.split(/( )/).map((word) => {
        if (word === " ") return " ";
        const w = document.createElement("span");
        w.className = "word";
        w.append(...[...word].map((c) => {
          const b = document.createElement("b");
          b.textContent = c;
          b.style.setProperty("--i", n++);
          return b;
        }));
        return w;
      }));
    }
    n = 0;
  }
  const shown = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); shown.unobserve(e.target); }
  }), { threshold: 0.3 });
  document.querySelectorAll("[data-reveal]").forEach((el) => shown.observe(el));

  // letters stretch toward the pointer, like the smear in the portrait
  let px = -9999, py = -9999;
  addEventListener("pointermove", (e) => ((px = e.clientX), (py = e.clientY)));
  addEventListener("pointerup", (e) => e.pointerType !== "mouse" && (px = -9999));

  // gallery: videos play inside their cards while on screen
  const cards = [...document.querySelectorAll(".card")];
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      e.target.classList.toggle("in", e.isIntersecting);
      const v = e.target.querySelector("video");
      if (v) e.isIntersecting && !document.querySelector("#view").open ? v.play().catch(() => {}) : v.pause();
    }
  }, { threshold: 0.25 });
  cards.forEach((card, i) => {
    const clip = window.PROJECTS[i].media.find((m) => m.type === "video");
    if (clip) {
      const v = Object.assign(document.createElement("video"), { src: clip.src, muted: true, loop: true, playsInline: true, preload: "none" });
      v.onplaying = () => v.classList.add("on");
      card.querySelector("img").after(v);
    }
    seen.observe(card);
    card.addEventListener("click", () => card.querySelector("video")?.pause());
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--rx", `${((e.clientY - r.top) / r.height - 0.5) * -6}deg`);
      card.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
    });
    card.addEventListener("pointerleave", () => (card.style.cssText = ""));
  });
  document.querySelector("#view").addEventListener("close", () => cards.forEach((c) => { seen.unobserve(c); seen.observe(c); }));

  // contact buttons pull toward the pointer
  for (const a of document.querySelectorAll("#links a")) {
    a.addEventListener("pointermove", (e) => {
      const r = a.getBoundingClientRect();
      a.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.25}px ${(e.clientY - r.top - r.height / 2) * 0.5}px`;
    });
    a.addEventListener("pointerleave", () => (a.style.translate = ""));
  }

  const tick = () => {
    const y = scrollY;
    if (y < innerHeight) {
      const away = Math.min(y / innerHeight, 1);
      title.style.letterSpacing = `${-0.04 + away * 0.1}em`;
      const box = title.getBoundingClientRect();
      for (const l of letters) {
        const r = l.getBoundingClientRect();
        const near = Math.max(0, 1 - Math.hypot(px - r.left - r.width / 2, (py - (box.top + box.height / 2)) * 0.8) / (innerWidth * 0.16));
        l.style.scale = `1 ${1 + near * 0.35}`;
        l.style.translate = `${near * 0.08}em 0`;
        l.style.rotate = `${near * -4}deg`;
      }
    }
    requestAnimationFrame(tick);
  };
  tick();
})();
