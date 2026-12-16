"use strict";

const DURATION = 6000;

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const app = $(".app");
const slides = $$(".slide");
const menus = $$(".menu-item");
const drawerLinks = $$(".drawer-link");
const drawer = $(".drawer");
const burger = $(".burger");
const header = $(".header");
const desktop = $(".desktop-content");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const tablet = matchMedia("(max-width: 800px)");

let current = 0;
let mode = "home"; // home | menu | closing-menu | detail | closing-detail
let elapsed = 0;
let lastTime = performance.now();
let paused = false;
let touch = null;
let wheelLock = 0;
let wheelSum = 0;
let lastWheel = 0;

const activeSlide = () => slides[current];
const isReading = () => activeSlide().classList.contains("reading");
const resetClock = () => (lastTime = performance.now());
const wait = (ms) => (reduced.matches ? 0 : ms);

// 손가락(또는 휠)을 "위로 올리는" 동작인지 판단
// 맥 자연스러운 스크롤은 방향이 반전되므로 보정합니다.
const isNatural = (event) =>
  event.webkitDirectionInvertedFromDevice ?? /Mac/.test(navigator.platform);
const swipedUp = (event) =>
  isNatural(event) ? event.deltaY > 1 : event.deltaY < -1;

// 01. 페이지 변경
function changePage(number) {
  if (mode !== "home") return;

  const hadFocus = $(".open-card", activeSlide()) === document.activeElement;
  const next = (number + slides.length) % slides.length;

  slides.forEach((slide, i) => {
    const on = i === next;

    slide.classList.toggle("leaving", i === current && !on);
    slide.classList.toggle("active", on);
    slide.inert = !on;

    [menus[i], drawerLinks[i]].forEach((button) => {
      button.classList.toggle("active", on);
      button.ariaCurrent = on ? "page" : null;
    });
  });

  current = next;
  elapsed = 0;
  resetClock();
  app.style.setProperty("--progress", 0);

  if (hadFocus) $(".open-card", activeSlide()).focus({ preventScroll: true });
}

menus.forEach((button) => {
  button.addEventListener("click", () => changePage(+button.dataset.index));
});

// 02. 자동 전환 타이머
function timer(now) {
  const delta = Math.max(0, now - lastTime);
  lastTime = now;

  if (mode === "home" && !paused && !document.hidden && !touch) {
    elapsed += delta;
    if (elapsed >= DURATION) changePage(current + 1);
    app.style.setProperty("--progress", Math.min(1, elapsed / DURATION));
  }

  requestAnimationFrame(timer);
}

document.addEventListener("visibilitychange", resetClock);
changePage(0);
requestAnimationFrame(timer);

// 03. 햄버거 메뉴
function openMenu() {
  if (mode !== "home") return;

  mode = "menu";
  burger.setAttribute("aria-expanded", "true");
  drawer.showModal();
}

function closeMenu(target) {
  if (mode !== "menu") return;

  mode = "closing-menu";
  drawer.classList.add("closing");

  setTimeout(() => {
    drawer.close();
    drawer.classList.remove("closing");
    burger.setAttribute("aria-expanded", "false");

    mode = "home";
    resetClock();
    if (Number.isInteger(target)) changePage(target);
  }, wait(400));
}

burger.addEventListener("click", openMenu);
$(".close-menu").addEventListener("click", () => closeMenu());

drawerLinks.forEach((link) => {
  link.addEventListener("click", () => closeMenu(+link.dataset.index));
});

drawer.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeMenu();
});

drawer.addEventListener("click", (event) => {
  if (event.clientX < drawer.getBoundingClientRect().left) closeMenu();
});

tablet.addEventListener("change", () => {
  if (!tablet.matches && mode === "menu") closeMenu();
});

// 04. 카드 확대
function openDetail() {
  if (mode !== "home") return;

  mode = "detail";
  const slide = activeSlide();
  const opener = $(".open-card", slide);
  const close = $(".close-detail", slide);

  app.classList.add("detail-open");
  slide.classList.add("open");
  slide.classList.remove("reading", "expanded");

  desktop.inert = header.inert = opener.inert = true;
  opener.setAttribute("aria-expanded", "true");

  $(".detail-content", slide).scrollTop = 0;
  close.tabIndex = 0;
  close.focus({ preventScroll: true });
}

// 05. 블러 + 글자 등장
function showInformation() {
  if (mode !== "detail" || isReading()) return;

  const slide = activeSlide();
  const content = $(".detail-content", slide);

  slide.classList.add("reading");
  content.inert = false;
  content.focus({ preventScroll: true });
}

// 06. 상세 화면 닫기
function closeDetail() {
  if (mode !== "detail") return;

  mode = "closing-detail";

  const slide = activeSlide();
  const opener = $(".open-card", slide);

  $(".detail-content", slide).inert = true;
  slide.classList.remove("reading", "open");
  app.classList.remove("detail-open");
  $(".close-detail", slide).tabIndex = -1;

  setTimeout(() => {
    slide.classList.remove("expanded");
    $(".all-button", slide)?.setAttribute("aria-expanded", "false");

    desktop.inert = header.inert = opener.inert = false;
    opener.setAttribute("aria-expanded", "false");
    opener.focus({ preventScroll: true });

    mode = "home";
    resetClock();
    wheelLock = lastTime + 350;
  }, wait(800));
}

slides.forEach((slide) => {
  $(".open-card", slide).addEventListener("click", openDetail);
  $(".close-detail", slide).addEventListener("click", closeDetail);
});

// 07. 전체 앨범 보기
$$(".all-button").forEach((button) => {
  button.addEventListener("click", () => {
    const slide = button.closest(".slide");
    const expanded = slide.classList.toggle("expanded");
    const target = $(expanded ? ".description" : ".track-section", slide);

    button.setAttribute("aria-expanded", String(expanded));
    $(".detail-content", slide).scrollTo({
      top: Math.max(0, target.offsetTop - 72),
      behavior: reduced.matches ? "instant" : "smooth",
    });
  });
});

// 08. 마우스 휠
addEventListener(
  "wheel",
  (event) => {
    if (event.ctrlKey) return;

    // 상세 화면: 위로 올리면 정보 표시
    if (mode === "detail") {
      if (!isReading()) {
        event.preventDefault();
        if (swipedUp(event)) showInformation();
      }
      return;
    }

    if (mode !== "home" || Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
      return;
    }

    event.preventDefault();

    const now = performance.now();

    if (now < wheelLock) {
      lastWheel = now;
      return;
    }

    if (now - lastWheel > 170 || wheelSum * event.deltaY < 0) wheelSum = 0;
    lastWheel = now;

    const unit =
      event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    wheelSum += event.deltaY * unit;

    if (Math.abs(wheelSum) >= 40) {
      changePage(current + Math.sign(wheelSum));
      wheelSum = 0;
      wheelLock = now + 950;
    }
  },
  { passive: false },
);
