/* ==================================================
   2026 WRAPPED — MAIN JS
   콘텐츠를 생성하지 않고 HTML의 상태만 변경합니다.
   ================================================== */

"use strict";

// 01. 자동 전환 시간 (1000 = 1초)
const DURATION = 6000;

const app = document.querySelector(".app");
const slides = [...document.querySelectorAll(".slide")];
const menus = [...document.querySelectorAll(".menu-item")];
const drawerLinks = [...document.querySelectorAll(".drawer-link")];
const drawer = document.querySelector(".drawer");
const burger = document.querySelector(".burger");
const header = document.querySelector(".header");
const desktop = document.querySelector(".desktop-content");
const picker = document.querySelector("#preview-file");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const tablet = matchMedia("(max-width: 768px)");

let current = 0;
let mode = "home";
let elapsed = 0;
let lastTime = performance.now();
let paused = false;
let touch = null;
let wheelLock = 0;
let wheelSum = 0;
let lastWheel = 0;
let picking = false;

const activeSlide = () => slides[current];

// 02. 페이지 변경
function changePage(number) {
  if (mode !== "home") return;

  const hadFocus =
    activeSlide().querySelector(".open-card") === document.activeElement;
  const next = (number + slides.length) % slides.length;

  slides.forEach((slide, i) => {
    const on = i === next;

    slide.classList.toggle("leaving", i === current && !on);
    slide.classList.toggle("active", on);
    slide.inert = !on;

    [menus[i], drawerLinks[i]].forEach((button) => {
      button.classList.toggle("active", on);

      if (on) {
        button.setAttribute("aria-current", "page");
      } else {
        button.removeAttribute("aria-current");
      }
    });
  });

  current = next;
  elapsed = 0;
  lastTime = performance.now();
  app.style.setProperty("--progress", 0);

  if (hadFocus) {
    activeSlide().querySelector(".open-card").focus({ preventScroll: true });
  }
}

menus.forEach((button) => {
  button.addEventListener("click", () => {
    changePage(Number(button.dataset.index));
  });
});

// 03. 6초 타이머
function timer(now) {
  const delta = Math.max(0, now - lastTime);
  lastTime = now;

  if (mode === "home" && !paused && !document.hidden && !touch && !picking) {
    elapsed += delta;

    if (elapsed >= DURATION) {
      changePage(current + 1);
    }

    app.style.setProperty("--progress", Math.min(1, elapsed / DURATION));
  }

  requestAnimationFrame(timer);
}

document.addEventListener("visibilitychange", () => {
  lastTime = performance.now();
});

changePage(0);
requestAnimationFrame(timer);

// 04. 햄버거 메뉴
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

  setTimeout(
    () => {
      drawer.close();
      drawer.classList.remove("closing");
      burger.setAttribute("aria-expanded", "false");

      mode = "home";
      lastTime = performance.now();

      if (Number.isInteger(target)) changePage(target);
    },
    reduced.matches ? 0 : 400,
  );
}

burger.addEventListener("click", openMenu);

document.querySelector(".close-menu").addEventListener("click", () => {
  closeMenu();
});

drawerLinks.forEach((link) => {
  link.addEventListener("click", () => closeMenu(Number(link.dataset.index)));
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

// 05. 카드 확대
function openDetail() {
  if (mode !== "home") return;

  mode = "detail";
  const slide = activeSlide();
  const content = slide.querySelector(".detail-content");
  const opener = slide.querySelector(".open-card");
  const close = slide.querySelector(".close-detail");
  const reveal = slide.querySelector(".show-info");

  app.classList.add("detail-open");
  slide.classList.add("open");
  slide.classList.remove("reading", "expanded");

  desktop.inert = true;
  header.inert = true;
  opener.inert = true;
  opener.setAttribute("aria-expanded", "true");

  content.scrollTop = 0;
  content.inert = true;
  close.tabIndex = 0;
  reveal.tabIndex = 0;

  close.focus({ preventScroll: true });
}

// 06. 블러 + 글자 등장
function showInformation() {
  if (mode !== "detail") return;

  const slide = activeSlide();
  if (slide.classList.contains("reading")) return;

  slide.classList.add("reading");

  const content = slide.querySelector(".detail-content");
  content.inert = false;
  slide.querySelector(".show-info").tabIndex = -1;
  content.focus({ preventScroll: true });
}

// 07. 상세 화면 닫기
function closeDetail() {
  if (mode !== "detail") return;

  mode = "closing-detail";

  const slide = activeSlide();
  const opener = slide.querySelector(".open-card");
  const content = slide.querySelector(".detail-content");

  content.inert = true;
  slide.classList.remove("reading", "open");
  app.classList.remove("detail-open");

  slide.querySelector(".close-detail").tabIndex = -1;
  slide.querySelector(".show-info").tabIndex = -1;

  setTimeout(
    () => {
      slide.classList.remove("expanded");
      slide
        .querySelector(".all-button")
        ?.setAttribute("aria-expanded", "false");

      desktop.inert = false;
      header.inert = false;
      opener.inert = false;
      opener.setAttribute("aria-expanded", "false");
      opener.focus({ preventScroll: true });

      mode = "home";
      lastTime = performance.now();
      wheelLock = lastTime + 350;
    },
    reduced.matches ? 0 : 800,
  );
}

slides.forEach((slide) => {
  slide.querySelector(".open-card").addEventListener("click", openDetail);
  slide.querySelector(".close-detail").addEventListener("click", closeDetail);
  slide.querySelector(".show-info").addEventListener("click", showInformation);
  slide
    .querySelector(".photo-layer")
    .addEventListener("click", showInformation);
});

// 08. 전체 앨범 보기
document.querySelectorAll(".all-button").forEach((button) => {
  button.addEventListener("click", () => {
    const slide = button.closest(".slide");
    const reader = slide.querySelector(".detail-content");
    const expanded = slide.classList.toggle("expanded");

    button.setAttribute("aria-expanded", String(expanded));

    const target = slide.querySelector(
      expanded ? ".description" : ".track-section",
    );

    reader.scrollTo({
      top: Math.max(0, target.offsetTop - 72),
      behavior: reduced.matches ? "instant" : "smooth",
    });
  });
});

// 09. 마우스 휠
window.addEventListener(
  "wheel",
  (event) => {
    if (event.ctrlKey) return;

    if (mode === "detail") {
      if (!activeSlide().classList.contains("reading")) {
        event.preventDefault();
        if (event.deltaY < -1) showInformation();
      }
      return;
    }

    if (mode !== "home") return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

    event.preventDefault();

    const now = performance.now();

    if (now < wheelLock) {
      lastWheel = now;
      return;
    }

    if (now - lastWheel > 170 || wheelSum * event.deltaY < 0) {
      wheelSum = 0;
    }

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

// 10. 모바일 스와이프
document.addEventListener(
  "touchstart",
  (event) => {
    if (event.touches.length !== 1) {
      touch = null;
      return;
    }

    const point = event.touches[0];

    touch = {
      x: point.clientX,
      y: point.clientY,
      mode,
      reading: activeSlide().classList.contains("reading"),
    };
  },
  { passive: true },
);

document.addEventListener(
  "touchend",
  (event) => {
    if (!touch || !event.changedTouches.length) return;

    const start = touch;
    touch = null;

    if (start.mode !== mode) return;

    const point = event.changedTouches[0];
    const dx = start.x - point.clientX;
    const dy = start.y - point.clientY;

    if (Math.abs(dy) < 45 || Math.abs(dx) >= Math.abs(dy)) return;

    if (mode === "home") {
      changePage(current + Math.sign(dy));
    } else if (mode === "detail" && !start.reading && dy > 0) {
      showInformation();
    }
  },
  { passive: true },
);

document.addEventListener("touchcancel", () => {
  touch = null;
});

// 11. 키보드
document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  if (mode === "detail") {
    if (event.key === "Escape") {
      event.preventDefault();
      closeDetail();
    }

    if (
      event.key === "ArrowUp" &&
      !activeSlide().classList.contains("reading")
    ) {
      event.preventDefault();
      showInformation();
    }

    if (event.key === "Tab") {
      const items = [
        ...activeSlide().querySelectorAll("button, [tabindex]"),
      ].filter(
        (item) =>
          item.tabIndex >= 0 &&
          !item.closest("[inert]") &&
          item.getClientRects().length &&
          getComputedStyle(item).visibility !== "hidden",
      );

      if (items.length) {
        if (event.shiftKey && document.activeElement === items[0]) {
          event.preventDefault();
          items[items.length - 1].focus();
        } else if (
          !event.shiftKey &&
          document.activeElement === items[items.length - 1]
        ) {
          event.preventDefault();
          items[0].focus();
        }
      }
    }
    return;
  }

  if (mode !== "home") return;

  if (["ArrowDown", "ArrowRight", "PageDown"].includes(event.key)) {
    event.preventDefault();
    changePage(current + 1);
  }

  if (["ArrowUp", "ArrowLeft", "PageUp"].includes(event.key)) {
    event.preventDefault();
    changePage(current - 1);
  }

  if (/^[1-4]$/.test(event.key)) {
    changePage(Number(event.key) - 1);
  }

  if (event.key.toLowerCase() === "p" && !event.repeat) {
    paused = !paused;
    lastTime = performance.now();
  }

  if (event.key.toLowerCase() === "i" && !event.repeat) {
    picking = true;
    picker.click();
  }
});

// 12. 이미지 파일이 없을 때 임시 그래픽 표시
document.querySelectorAll(".photo").forEach((image) => {
  function updateImage() {
    const loaded = image.naturalWidth > 0;
    image.hidden = !loaded;
    image.parentElement.classList.toggle("loaded", loaded);
  }

  image.addEventListener("load", updateImage);
  image.addEventListener("error", updateImage);

  if (image.complete) updateImage();
  else image.hidden = true;
});

// 이미지 임시 미리보기: I 키 또는 드래그 앤 드롭
function previewImage(file) {
  picking = false;
  lastTime = performance.now();

  if (!file || !file.type.startsWith("image/") || mode !== "home") return;

  const image = activeSlide().querySelector(".photo");

  if (image.src.startsWith("blob:")) URL.revokeObjectURL(image.src);

  image.src = URL.createObjectURL(file);
  elapsed = 0;
}

picker.addEventListener("change", () => {
  previewImage(picker.files[0]);
  picker.value = "";
});

picker.addEventListener("cancel", () => {
  picking = false;
  lastTime = performance.now();
});

window.addEventListener("dragover", (event) => event.preventDefault());

window.addEventListener("drop", (event) => {
  event.preventDefault();
  previewImage(event.dataTransfer.files[0]);
});
