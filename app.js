const $ = (s) => document.querySelector(s);
const make = (tag, props = {}, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};
const me = window.PROFILE;
document.querySelectorAll("[data-name]").forEach((el) => (el.textContent = me.name));
$("[data-intro]").textContent = me.intro;
document.title = `${me.name} · 3D design portfolio`;

const links = [
  me.email && [me.email, `mailto:${me.email}`],
  me.phone && [me.phone, `tel:${me.phone.replace(/\s/g, "")}`],
  me.whatsapp && ["WhatsApp", `https://wa.me/${me.whatsapp}`],
  me.instagram && ["Instagram", `https://instagram.com/${me.instagram}`],
  me.behance && ["Behance", `https://www.behance.net/${me.behance}`],
  me.linkedin && ["LinkedIn", `https://www.linkedin.com/in/${me.linkedin}`],
].filter(Boolean);
$("#links").append(...(links.length
  ? links.map(([t, href]) => make("a", { textContent: t, href }))
  : [make("p", { textContent: "Contact details coming soon." })]));
if (me.fullName) $("#links").before(make("p", { className: "full", textContent: me.fullName }));

const view = $("#view");
function open(p) {
  $("#vt").textContent = p.title;
  $("#vk").textContent = p.kind;
  $("#vx").textContent = p.text;
  $("#vm").replaceChildren(...p.media.map((m, i) => m.type === "video"
    ? make("video", { src: m.src, poster: m.poster, controls: true, playsInline: true, preload: "metadata" })
    : make("img", { src: m.src, width: m.w, height: m.h, alt: `${p.title}, image ${i + 1}`, loading: "lazy" })));
  view.showModal();
  view.scrollTop = 0;
}
$("#close").onclick = () => view.close();
view.onclick = (e) => e.target === view && view.close();
view.onclose = () => $("#vm").replaceChildren();

const track = make("div", { className: "track" });
const pin = make("div", { className: "pin" }, track);
$("#work").append(pin);
track.append(...window.PROJECTS.map((p) => {
  const img = make("img", { src: p.cover, alt: "", loading: "lazy" });
  img.style.objectPosition = p.pos;
  const thumb = make("span", { className: "thumb" }, img);
  if (p.media.some((m) => m.type === "video")) thumb.append(make("span", { className: "tag", textContent: "Video" }));
  const cap = make("span", { className: "cap" }, make("span", { textContent: p.title }), make("em", { textContent: p.kind }));
  return make("button", { type: "button", className: "card", onclick: () => open(p) }, thumb, cap);
}));

// Scroll motion. Gallery parallax adapted from David Faure's Codrops demo (MIT):
// https://github.com/davidfaure/horizontal-parallax-gallery-codrops
const work = $("#work"), reel = $("#reel"), pause = $("#pause"), showreel = $("#showreel");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

pause.onclick = () => (reel.paused ? reel.play() : reel.pause());
reel.onplay = () => (pause.textContent = "Pause");
reel.onpause = () => (pause.textContent = "Play");

if (calm) {
  document.documentElement.classList.add("calm");
  reel.autoplay = false;
  reel.pause();
  pause.textContent = "Play";
} else {
  const thumbs = [...track.querySelectorAll(".thumb")];
  const hero = $(".layers"), bar = make("i", { className: "progress" });
  pin.append(bar);
  let travel = 0, current = 0;
  const measure = () => {
    travel = Math.max(track.scrollWidth - pin.clientWidth, 0);
    work.style.height = `${travel + pin.offsetHeight}px`;
  };
  const frame = () => {
    const goal = clamp(-work.getBoundingClientRect().top, 0, travel);
    const speed = goal - current;
    current += speed * 0.08;
    // the faster the scroll, the more the row leans, like the smear in the portrait
    const lean = clamp(speed * 0.008, -7, 7);
    track.style.transform = `translate3d(${-current}px,0,0) skewX(${-lean}deg)`;
    bar.style.transform = `scaleX(${travel ? current / travel : 0})`;
    const half = innerWidth / 2;
    for (const t of thumbs) {
      const r = t.getBoundingClientRect();
      const shift = `translate3d(${-clamp((r.left + r.width / 2 - half) / half, -1, 1) * 10}%,0,0)`;
      for (const m of t.querySelectorAll("img, video")) m.style.transform = shift;
    }
    // showreel grows from a framed card to the full screen
    const grow = clamp(1 - showreel.getBoundingClientRect().top / innerHeight, 0, 1);
    showreel.style.setProperty("--inset", (1 - grow).toFixed(3));
    const y = clamp(scrollY / innerHeight, 0, 1);
    hero.style.transform = `translate3d(0,${y * 22}%,0)`;
    hero.style.filter = y > 0.02 ? `blur(${(y * 6).toFixed(1)}px)` : "";
    hero.style.opacity = 1 - y * 0.8;
    requestAnimationFrame(frame);
  };
  new ResizeObserver(measure).observe(track);
  addEventListener("resize", measure);
  track.addEventListener("focusin", (e) => {
    const card = e.target.closest(".card");
    if (!card || !card.matches(":focus-visible")) return;
    pin.scrollLeft = 0;
    scrollTo({ top: work.offsetTop + clamp(card.offsetLeft - (innerWidth - card.offsetWidth) / 2, 0, travel), behavior: "instant" });
  });
  measure();
  frame();

  if (matchMedia("(pointer: fine)").matches) {
    const cur = $("#cursor");
    addEventListener("pointermove", (e) => {
      cur.style.translate = `${e.clientX}px ${e.clientY}px`;
      cur.classList.toggle("on", !!e.target.closest(".card") && !view.open);
    });
  }
}

// the process film plays only while it is on screen, and not at all with reduced motion
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  new IntersectionObserver(([e]) => { const v = e.target; e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }, { threshold: 0.25 }).observe(document.querySelector(".shot video"));
}
