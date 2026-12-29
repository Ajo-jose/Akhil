const $ = (s) => document.querySelector(s);
const make = (tag, props = {}, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};
const me = window.PROFILE;
$("[data-name]").textContent = me.name;
$("[data-intro]").textContent = me.intro;
document.title = `${me.name} · 3D design portfolio`;

const links = [
  me.email && ["Email", `mailto:${me.email}`],
  me.whatsapp && ["WhatsApp", `https://wa.me/${me.whatsapp}`],
  me.instagram && ["Instagram", `https://instagram.com/${me.instagram}`],
].filter(Boolean);
$("#links").append(...(links.length
  ? links.map(([t, href]) => make("a", { textContent: t, href }))
  : [make("p", { textContent: "Contact details coming soon." })]));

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
if (matchMedia("(prefers-reduced-motion: reduce)").matches) { const r = $("#reel"); r.autoplay = false; r.pause(); }

// Horizontal parallax gallery, adapted from David Faure's Codrops demo (MIT):
// https://github.com/davidfaure/horizontal-parallax-gallery-codrops
const work = $("#work");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (still) work.classList.add("still");
else {
  const thumbs = [...track.querySelectorAll(".thumb")];
  let travel = 0, current = 0;
  const target = () => Math.min(Math.max(-work.getBoundingClientRect().top, 0), travel);
  const measure = () => {
    travel = Math.max(track.scrollWidth - pin.clientWidth, 0);
    work.style.height = `${travel + pin.offsetHeight}px`;
  };
  const frame = () => {
    current += (target() - current) * 0.07;
    track.style.transform = `translate3d(${-current}px,0,0)`;
    const half = innerWidth / 2;
    for (const t of thumbs) {
      const r = t.getBoundingClientRect();
      const k = Math.max(-1, Math.min(1, (r.left + r.width / 2 - half) / half));
      t.firstElementChild.style.transform = `translate3d(${-k * 10}%,0,0)`;
    }
    requestAnimationFrame(frame);
  };
  new ResizeObserver(measure).observe(track);
  addEventListener("resize", measure);
  // keyboard users: bring the focused project into view
  track.addEventListener("focusin", (e) => {
    const card = e.target.closest(".card");
    if (!card || !card.matches(":focus-visible")) return;
    pin.scrollLeft = 0;
    const x = Math.min(Math.max(card.offsetLeft - (innerWidth - card.offsetWidth) / 2, 0), travel);
    scrollTo({ top: work.offsetTop + x });
  });
  measure();
  frame();
}
