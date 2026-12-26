import menuData from "../data/menu.json" with { type: "json" };
import galleryData from "../data/gallery.json" with { type: "json" };
import QRCode from "qrcode";

function initialize() {
const config = window.ARVANA_CONFIG;
const menu = menuData;
const gallery = galleryData;
const categoryNav = document.querySelector("#category-nav");
const menuContent = document.querySelector("#menu-content");
const menuSearch = document.querySelector("#menu-search");
const clearSearch = document.querySelector("#clear-search");
const menuEmpty = document.querySelector("#menu-empty");

const itemMarkup = (item) => {
  const marker =
    item.diet === "egg"
      ? '<span class="egg-marker" aria-label="Contains egg">E</span>'
      : '<i class="diet-dot veg-dot" aria-label="Vegetarian"></i>';
  const price = item.price === null ? "" : `<span class="item-price">?${escapeHtml(String(item.price))}</span>`;
  const leader = item.price === null ? "" : '<span class="item-leader" aria-hidden="true"></span>';
  return `<li class="menu-item">${marker}<span class="item-name">${escapeHtml(item.name)}</span>${item.note ? `<span class="item-note">${escapeHtml(item.note)}</span>` : ""}${leader}${price}</li>`;
};

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);
}

function renderMenu(query = "") {
  const normalized = query.trim().toLocaleLowerCase();
  const filtered = menu.map((category) => {
    const groups = category.groups?.map((group) => ({
      ...group,
      items: group.items.filter((item) => item.available !== false && item.name.toLocaleLowerCase().includes(normalized)),
    }));
    const items = category.items?.filter((item) => item.available !== false && item.name.toLocaleLowerCase().includes(normalized));
    const hasItems = groups ? groups.some((group) => group.items.length) : items.length > 0;
    return { ...category, groups, items, hasItems };
  });
  const visible = filtered.filter((category) => category.hasItems);

  menuContent.innerHTML = visible.map((category) => {
    const groups = category.groups
      ? category.groups.filter((group) => group.items.length).map((group) =>
          `<div class="menu-group"><h4>${escapeHtml(group.name)}</h4><ul>${group.items.map(itemMarkup).join("")}</ul></div>`,
        ).join("")
      : `<ul>${category.items.map(itemMarkup).join("")}</ul>`;
    return `<section class="menu-category reveal" id="menu-${category.id}" aria-labelledby="heading-${category.id}">
      <div class="category-heading"><span class="category-icon" aria-hidden="true">${category.icon}</span><h3 id="heading-${category.id}">${escapeHtml(category.name)}</h3></div>
      <span class="ornament ornament-menu" aria-hidden="true"><i></i><b>✦</b><i></i></span>${groups}
    </section>`;
  }).join("");
  menuEmpty.hidden = visible.length > 0;
  categoryNav.querySelectorAll("a").forEach((tab) => {
    tab.hidden = !visible.some((category) => category.id === tab.dataset.category);
  });
  observeReveals();
}

function setupCategories() {
  categoryNav.innerHTML = menu.map((category) =>
    `<a href="#menu-${category.id}" data-category="${category.id}">${escapeHtml(category.name)}</a>`,
  ).join("");
  categoryNav.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link) return;
    event.preventDefault();
    document.getElementById(`menu-${link.dataset.category}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    categoryNav.querySelectorAll("a").forEach((tab) => tab.classList.toggle("active", tab === link));
  });
  const sectionObserver = new IntersectionObserver((entries) => {
    const current = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!current) return;
    categoryNav.querySelectorAll("a").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.category === current.target.id.replace("menu-", ""));
    });
  }, { rootMargin: "-30% 0px -60% 0px", threshold: [0, 0.2, 0.5] });
  const categoryObserver = new MutationObserver(() => {
    menuContent.querySelectorAll(".menu-category").forEach((section) => sectionObserver.observe(section));
  });
  categoryObserver.observe(menuContent, { childList: true });
}

function setupGallery() {
  const galleryGrid = document.querySelector("#gallery-grid");
  const columnImageSizes = "(max-width: 339px) calc(100vw - 46px), (max-width: 599px) calc((100vw - 56px) / 2), (max-width: 680px) calc((100vw - 62px) / 2), (max-width: 1023px) calc((88vw - 16px) / 2), (max-width: 1318px) calc((88vw - 32px) / 3), 376px";
  const spanningImageSizes = "(max-width: 680px) calc(100vw - 46px), (max-width: 1318px) 88vw, 1160px";
  const responsiveWidths = (photo) => {
    const sizes = photo.width > 960 ? [480, 960] : photo.width > 800 ? [480, 800] : [480];
    return [...sizes, photo.width].filter((width, index, list) => width <= photo.width && list.indexOf(width) === index);
  };
  const srcset = (photo, extension) => responsiveWidths(photo)
    .map((width) => {
      const path = width === photo.width
        ? photo.src.replace(/\.webp$/, `.${extension}`)
        : photo.src.replace(/\.webp$/, `-${width}.${extension}`);
      return `${path} ${width}w`;
    }).join(", ");
  galleryGrid.innerHTML = gallery.map((photo) => {
    const caption = photo.caption ? `<span class="gallery-label">${escapeHtml(photo.caption)}</span>` : "";
    const title = photo.caption || photo.alt;
    const focus = photo.focus || "50% 50%";
    const placeholder = photo.src.replace(/\.webp$/, "-blur.webp");
    return `<button class="gallery-item gallery-${escapeHtml(photo.orientation)} reveal" type="button" data-image="${escapeHtml(photo.src)}" data-alt="${escapeHtml(photo.alt)}" data-caption="${escapeHtml(photo.caption || "")}" data-width="${photo.width}" data-height="${photo.height}" data-focus="${escapeHtml(focus)}" data-srcset="${escapeHtml(srcset(photo, "webp"))}" data-fallback-srcset="${escapeHtml(srcset(photo, "jpg"))}" aria-label="View image: ${escapeHtml(title)}">
      <picture class="gallery-image-shell image-shell" style="--image-focus: ${escapeHtml(focus)}; --placeholder-image: url('${escapeHtml(placeholder)}')">
        <source type="image/webp" srcset="${escapeHtml(srcset(photo, "webp"))}" sizes="${columnImageSizes}" />
        <img class="gallery-art progressive-image" src="${escapeHtml(photo.src.replace(/\.webp$/, ".jpg"))}" srcset="${escapeHtml(srcset(photo, "jpg"))}" sizes="${columnImageSizes}" width="${photo.width}" height="${photo.height}" alt="${escapeHtml(photo.alt)}" loading="lazy" decoding="async" />
      </picture>
      ${caption}
    </button>`;
  }).join("");
  const updateGalleryLayout = () => {
    const items = [...galleryGrid.querySelectorAll(".gallery-item")];
    const columns = window.matchMedia("(min-width: 1024px)").matches
      ? 3
      : window.matchMedia("(max-width: 339px)").matches ? 1 : 2;
    const remainder = items.length % columns;
    const gap = Number.parseFloat(window.getComputedStyle(galleryGrid).columnGap);
    const columnWidth = (galleryGrid.clientWidth - gap * (columns - 1)) / columns;
    const tileRatio = window.matchMedia("(max-width: 599px)").matches ? 1 : 4 / 3;

    items.forEach((item) => {
      item.style.gridColumn = "";
      item.style.height = "";
      item.classList.remove("gallery-spanning");
      item.querySelector(".gallery-art").sizes = columnImageSizes;
      item.querySelector("source").sizes = columnImageSizes;
    });

    if (!remainder || !items.length) return;

    const lastItem = items[items.length - 1];
    lastItem.classList.add("gallery-spanning");
    lastItem.style.gridColumn = `span ${columns - remainder + 1}`;
    lastItem.style.height = `${columnWidth / tileRatio}px`;
    lastItem.querySelector(".gallery-art").sizes = spanningImageSizes;
    lastItem.querySelector("source").sizes = spanningImageSizes;
  };
  updateGalleryLayout();

  let resizeFrame = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(updateGalleryLayout);
  }, { passive: true });

  galleryGrid.addEventListener("error", (event) => {
    if (event.target instanceof HTMLImageElement && event.target.matches(".gallery-art")) {
      event.target.closest(".gallery-item")?.remove();
      updateGalleryLayout();
    }
  }, true);

  document.querySelectorAll(".progressive-image").forEach((image) => {
    const setLoaded = () => image.closest(".image-shell")?.classList.add("is-loaded");
    image.addEventListener("load", setLoaded, { once: true });
    if (image.complete && image.naturalWidth > 0) setLoaded();
  });
}

function setupSiteConfig() {
  document.querySelector("#address-text").textContent = config.address;
  document.querySelector("#phone-text").textContent = config.phone;
  document.querySelector("#phone-link").href = `tel:${config.phone.replace(/[^\d+]/g, "")}`;
  document.querySelector("#instagram-text").textContent = config.instagramHandle;
  document.querySelector("#instagram-link").href = config.instagramUrl;
  document.querySelector("#footer-instagram").href = config.instagramUrl;
  document.querySelector("#hours-text").textContent = config.openingHours;
  document.querySelector("#map-link").href = config.mapUrl;
  document.querySelector("#map-embed").src = `https://www.google.com/maps?q=${encodeURIComponent(config.address)}&output=embed`;
  if (config.menuPdf) {
    const pdfButton = document.querySelector("#menu-pdf");
    pdfButton.hidden = false;
    pdfButton.addEventListener("click", () => window.open(config.menuPdf, "_blank", "noopener"));
  }

  const schema = {
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    name: "ARVANA Lakeside Cafe & Retreat",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Beside Achievers Cricket Academy, Ravet",
      addressLocality: "Pimpri-Chinchwad",
      addressRegion: "Maharashtra",
      postalCode: "412101",
      addressCountry: "IN",
    },
    telephone: config.phone,
    sameAs: [config.instagramUrl],
    menu: `${window.location.origin}/#menu`,
  };
  const schemaScript = document.createElement("script");
  schemaScript.type = "application/ld+json";
  schemaScript.textContent = JSON.stringify(schema);
  document.head.append(schemaScript);
}

function setupInteractions() {
  const header = document.querySelector("#site-header");
  const toggle = document.querySelector(".menu-toggle");
  const mobileNav = document.querySelector("#mobile-nav");
  const heroImage = document.querySelector(".hero-image");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const updateHeader = () => {
    header.classList.toggle("scrolled", window.scrollY > 24);
    if (!reducedMotion) {
      heroImage.style.transform = `translate3d(0, ${Math.min(window.scrollY, window.innerHeight) * 0.1}px, 0) scale(1.02)`;
    }
  };
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    toggle.setAttribute("aria-label", open ? "Open navigation" : "Close navigation");
    mobileNav.hidden = open;
    header.classList.toggle("nav-open", !open);
  });
  mobileNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      mobileNav.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation");
      header.classList.remove("nav-open");
    }
  });

  menuSearch.addEventListener("input", () => {
    clearSearch.hidden = !menuSearch.value;
    renderMenu(menuSearch.value);
  });
  clearSearch.addEventListener("click", () => {
    menuSearch.value = "";
    clearSearch.hidden = true;
    renderMenu();
    menuSearch.focus();
  });

  const lightbox = document.querySelector("#lightbox");
  const lightboxImage = document.querySelector("#lightbox-image");
  const lightboxSource = document.querySelector("#lightbox-source");
  const galleryGrid = document.querySelector("#gallery-grid");
  let activeImageIndex = 0;
  let returnFocusTarget = null;
  const updateLightbox = (index) => {
    const items = [...galleryGrid.querySelectorAll(".gallery-item")];
    if (!items.length) return;
    activeImageIndex = (index + items.length) % items.length;
    const item = items[activeImageIndex];
    lightboxSource.srcset = item.dataset.srcset;
    lightboxImage.srcset = item.dataset.fallbackSrcset;
    lightboxImage.sizes = "90vw";
    lightboxImage.src = item.dataset.image.replace(/\.webp$/, ".jpg");
    lightboxImage.alt = item.dataset.alt;
    lightboxImage.width = Number(item.dataset.width);
    lightboxImage.height = Number(item.dataset.height);
    const caption = document.querySelector("#lightbox-caption");
    caption.textContent = item.dataset.caption;
    caption.hidden = !item.dataset.caption;
    document.querySelector("#lightbox-counter").textContent = `${activeImageIndex + 1} / ${items.length}`;
  };
  document.querySelector(".gallery-grid").addEventListener("click", (event) => {
    const item = event.target.closest(".gallery-item");
    if (!item) return;
    const items = [...galleryGrid.querySelectorAll(".gallery-item")];
    updateLightbox(items.indexOf(item));
    returnFocusTarget = item;
    lightbox.showModal();
  });
  document.querySelector(".lightbox-close").addEventListener("click", () => lightbox.close());
  document.querySelector(".lightbox-previous").addEventListener("click", () => updateLightbox(activeImageIndex - 1));
  document.querySelector(".lightbox-next").addEventListener("click", () => updateLightbox(activeImageIndex + 1));
  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      lightbox.close();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      updateLightbox(activeImageIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      updateLightbox(activeImageIndex + 1);
    }
  });
  let pointerStartX = null;
  lightboxImage.addEventListener("pointerdown", (event) => {
    pointerStartX = event.clientX;
    lightboxImage.setPointerCapture(event.pointerId);
  });
  lightbox.addEventListener("pointerup", (event) => {
    if (pointerStartX === null) return;
    const distance = event.clientX - pointerStartX;
    pointerStartX = null;
    if (Math.abs(distance) < 48) return;
    updateLightbox(activeImageIndex + (distance < 0 ? 1 : -1));
  });
  lightbox.addEventListener("pointercancel", () => { pointerStartX = null; });
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener("close", () => {
    if (returnFocusTarget?.isConnected) returnFocusTarget.focus({ preventScroll: true });
    returnFocusTarget = null;
  });
}

function observeReveals() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal:not(.is-visible)").forEach((element) => revealObserver.observe(element));
}

setupSiteConfig();
setupCategories();
setupGallery();
renderMenu();
setupInteractions();
observeReveals();
const qrBox = document.querySelector("#qr-code");
const qrCanvas = document.createElement("canvas");
QRCode.toCanvas(qrCanvas, config.mapUrl, {
  width: 82,
  color: { dark: "#253627", light: "#f8f2e7" },
  errorCorrectionLevel: "M",
}).then(() => {
  qrCanvas.setAttribute("role", "img");
  qrCanvas.setAttribute("aria-label", "Scan to open Google Maps directions to ARVANA");
  qrBox.replaceChildren(qrCanvas);
}).catch((error) => {
  qrBox.textContent = "QR code unavailable";
  console.error("Could not generate the directions QR code:", error);
});
}
initialize();
