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
function open(p, at = 0) {
  $("#vt").textContent = p.title;
  $("#vk").textContent = p.kind;
  $("#vx").textContent = p.text;
  $("#vm").replaceChildren(...p.media.map((m, i) => m.type === "video"
    ? make("video", { src: m.src, poster: m.poster, controls: true, playsInline: true, preload: "metadata" })
    : make("img", { src: m.src, width: m.w, height: m.h, alt: `${p.title}, image ${i + 1}`, loading: "lazy" })));
  view.showModal();
  view.scrollTop = 0;
  if (at) $("#vm").children[at].scrollIntoView({ block: "center", behavior: "instant" });
}
$("#close").onclick = () => view.close();
view.onclick = (e) => e.target === view && view.close();
view.onclose = () => $("#vm").replaceChildren();

// every image and video from every project, uncropped, in a masonry grid
const grid = make("div", { className: "grid" });
$("#work").append(grid);
grid.append(...window.PROJECTS.flatMap((p) => p.media.map((m, i) => {
  const video = m.type === "video";
  const img = make("img", { src: video ? m.poster : m.src, alt: "", loading: "lazy" });
  if (m.w) Object.assign(img, { width: m.w, height: m.h });
  const thumb = make("span", { className: "thumb" }, img);
  if (video) thumb.append(make("span", { className: "tag", textContent: "Video" }));
  const card = make("button", { type: "button", className: "card", onclick: () => open(p, i) }, thumb, make("span", { className: "cap", textContent: p.title }));
  if (video) card.dataset.video = m.src;
  card.setAttribute("aria-label", `${p.title}, ${video ? "video" : "image"}`);
  return card;
})));

// Scroll motion
const reel = $("#reel"), pause = $("#pause"), showreel = $("#showreel");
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
  const hero = $(".layers");
  const frame = () => {
    // showreel grows from a framed card to the full screen
    const grow = clamp(1 - showreel.getBoundingClientRect().top / innerHeight, 0, 1);
    showreel.style.setProperty("--inset", (1 - grow).toFixed(3));
    const y = clamp(scrollY / innerHeight, 0, 1);
    hero.style.transform = `translate3d(0,${y * 22}%,0)`;
    hero.style.filter = y > 0.02 ? `blur(${(y * 6).toFixed(1)}px)` : "";
    hero.style.opacity = 1 - y * 0.8;
    requestAnimationFrame(frame);
  };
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
