const DB_NAME = "gilded-app-catalog";
const STORE_NAME = "apps";
const palette = [
  ["#26384c", "#e7c980"], ["#33334b", "#d9a8d7"], ["#214346", "#a9d8bd"],
  ["#44372c", "#f0bf88"], ["#333c5a", "#b8c5f3"], ["#463b32", "#e4ae92"]
];
let db;
let apps = [];
let currentCategory = "All";
let currentView = "discover";
let editingId = null;
let toastTimer;

const $ = (selector) => document.querySelector(selector);
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const formatSize = (bytes = 0) => {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`;
};
const openDB = () => new Promise((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
const transaction = (mode, action) => new Promise((resolve, reject) => {
  const tx = db.transaction(STORE_NAME, mode);
  const request = action(tx.objectStore(STORE_NAME));
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
  tx.onabort = () => reject(tx.error);
});
const loadApps = async () => {
  apps = await transaction("readonly", (store) => store.getAll());
  apps.sort((a, b) => b.createdAt - a.createdAt);
  render();
};
const iconMarkup = (app, extra = "") => {
  const index = Math.abs([...app.name].reduce((sum, char) => sum + char.charCodeAt(0), 0)) % palette.length;
  const [bg, fg] = palette[index];
  const style = `--icon-bg:${bg};--icon-fg:${fg}`;
  if (app.icon) return `<div class="${extra}" style="${style}"><img src="${URL.createObjectURL(app.icon)}" alt=""></div>`;
  return `<div class="${extra}" style="${style}">${escapeHTML(app.name.slice(0, 1).toUpperCase())}</div>`;
};
const filteredApps = () => {
  const query = $("#search-input").value.trim().toLowerCase();
  let list = apps.filter((app) => {
    const categoryMatches = currentCategory === "All" || app.category === currentCategory;
    const queryMatches = !query || `${app.name} ${app.description} ${app.category}`.toLowerCase().includes(query);
    const viewMatches = currentView !== "favorites" || app.favorite;
    return categoryMatches && queryMatches && viewMatches;
  });
  if ($("#sort-select").value === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  if ($("#sort-select").value === "newest") list.sort((a, b) => b.createdAt - a.createdAt);
  return list;
};
const render = () => {
  const list = filteredApps();
  $("#all-count").textContent = apps.length;
  $("#visible-count").textContent = `(${list.length})`;
  $("#list-title").firstChild.textContent = currentView === "library" ? "My library " : currentView === "favorites" ? "Favorites " : "Explore apps ";
  $("#welcome-title").innerHTML = currentView === "favorites" ? "Your <span>favorites.</span>" : currentView === "library" ? "Your app <span>library.</span>" : 'Find your next <span>favorite.</span>';
  $("#page-title").textContent = currentView === "favorites" ? "Favorites" : currentView === "library" ? "My library" : "Discover";
  $("#list-eyebrow").textContent = currentView === "favorites" ? "THE ONES YOU LOVE" : currentView === "library" ? "YOUR SAVED APPLICATIONS" : "MADE FOR YOUR HOME SCREEN";
  $("#featured-card").classList.toggle("hidden", currentView !== "discover" || $("#search-input").value.trim() !== "" || currentCategory !== "All");
  $("#app-grid").innerHTML = list.map((app) => `
    <article class="app-card" data-id="${escapeHTML(app.id)}" tabindex="0" aria-label="${escapeHTML(app.name)} details">
      <button class="favorite-button ${app.favorite ? "active" : ""}" data-favorite="${escapeHTML(app.id)}" aria-label="${app.favorite ? "Remove from" : "Add to"} favorites">${app.favorite ? "♥" : "♡"}</button>
      <div class="card-head">${iconMarkup(app, "app-icon")}<div class="app-title-wrap"><h3 class="app-title">${escapeHTML(app.name)}</h3><span class="app-category">${escapeHTML(app.category)}</span></div></div>
      <p class="app-description">${escapeHTML(app.description)}</p>
      <div class="card-footer"><span class="app-meta">v<b>${escapeHTML(app.version)}</b> · ${formatSize(app.ipa?.size)}</span><button class="get-button" data-detail="${escapeHTML(app.id)}">${app.ipa || app.manifest ? "View app" : "Details"} <span>↗</span></button></div>
    </article>`).join("");
  $("#empty-state").classList.toggle("hidden", list.length > 0);
  $("#app-grid").classList.toggle("hidden", list.length === 0);
  $("#app-grid").querySelectorAll(".app-card").forEach((card) => {
    card.addEventListener("click", (event) => {
      if (!event.target.closest("[data-favorite]")) showDetails(card.dataset.id);
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && event.target === card) showDetails(card.dataset.id);
    });
  });
  $("#app-grid").querySelectorAll("[data-favorite]").forEach((button) => button.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleFavorite(button.dataset.favorite);
  }));
  $("#app-grid").querySelectorAll("[data-detail]").forEach((button) => button.addEventListener("click", (event) => {
    event.stopPropagation();
    showDetails(button.dataset.detail);
  }));
};
const notify = (message) => {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
};
const save = async (app) => {
  await transaction("readwrite", (store) => store.put(app));
  await loadApps();
};
const toggleFavorite = async (id) => {
  const app = apps.find((item) => item.id === id);
  if (!app) return;
  app.favorite = !app.favorite;
  await save(app);
};
const openPublisher = (app = null) => {
  editingId = app?.id || null;
  $("#app-form").reset();
  $("#form-title").textContent = editingId ? "Edit app details" : "Publish an app";
  $("#save-app-button").innerHTML = editingId ? "Save changes <span>→</span>" : "Publish app <span>→</span>";
  $("#app-name").value = app?.name || "";
  $("#app-version").value = app?.version || "";
  $("#app-category").value = app?.category || "Productivity";
  $("#app-description").value = app?.description || "";
  $("#app-manifest").value = app?.manifest || "";
  $("#form-error").classList.add("hidden");
  $("#publisher-dialog").showModal();
};
const showDetails = (id) => {
  const app = apps.find((item) => item.id === id);
  if (!app) return;
  const screenshotMarkup = (app.screenshots || []).map((image) => `<img src="${URL.createObjectURL(image)}" alt="${escapeHTML(app.name)} screenshot">`).join("");
  $("#detail-content").innerHTML = `
    <div class="detail-hero">${iconMarkup(app, "detail-icon")}<div><h2>${escapeHTML(app.name)}</h2><p>${escapeHTML(app.category)} · Version ${escapeHTML(app.version)}</p></div><button class="button button-gold detail-actions" id="edit-app">Edit</button></div>
    <p class="detail-description">${escapeHTML(app.description)}</p>
    <div class="detail-data"><div><small>VERSION</small><strong>${escapeHTML(app.version)}</strong></div><div><small>SIZE</small><strong>${formatSize(app.ipa?.size)}</strong></div><div><small>RELEASED</small><strong>${new Date(app.createdAt).toLocaleDateString()}</strong></div></div>
    ${screenshotMarkup ? `<div class="screenshots">${screenshotMarkup}</div>` : ""}
    ${app.ipa ? `<button class="button button-gold detail-download" id="download-ipa">Download IPA <span>↓</span></button>` : ""}
    ${app.manifest ? `<button class="button button-outline detail-download" id="install-app">Install on iOS <span>↗</span></button>` : ""}
    <p class="install-notice">iOS installation requires a properly signed IPA. Over-the-air installation additionally requires a valid HTTPS manifest and hosted IPA. This catalog cannot bypass Apple's signing or distribution requirements.</p>`;
  $("#detail-dialog").showModal();
  $("#edit-app").addEventListener("click", () => {
    $("#detail-dialog").close();
    openPublisher(app);
  });
  $("#download-ipa")?.addEventListener("click", () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(app.ipa);
    link.download = `${app.name.replace(/[^a-z0-9._-]+/gi, "-")}-${app.version}.ipa`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    notify("IPA download started");
  });
  $("#install-app")?.addEventListener("click", () => {
    window.location.href = `itms-services://?action=download-manifest&url=${encodeURIComponent(app.manifest)}`;
  });
};

$("#app-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = $("#form-error");
  const name = $("#app-name").value.trim();
  const version = $("#app-version").value.trim();
  const description = $("#app-description").value.trim();
  const manifest = $("#app-manifest").value.trim();
  const ipaFile = $("#app-ipa").files[0];
  const iconFile = $("#app-icon").files[0];
  const screenshotFiles = [...$("#app-screenshots").files].slice(0, 5);
  if (!name || !version || !description) {
    error.textContent = "App name, version and description are required.";
    error.classList.remove("hidden");
    return;
  }
  if (ipaFile && !ipaFile.name.toLowerCase().endsWith(".ipa")) {
    error.textContent = "Choose a file with the .ipa extension.";
    error.classList.remove("hidden");
    return;
  }
  if (manifest && !manifest.startsWith("https://")) {
    error.textContent = "The install manifest must use HTTPS.";
    error.classList.remove("hidden");
    return;
  }
  const existing = apps.find((app) => app.id === editingId);
  const app = {
    id: editingId || crypto.randomUUID(),
    name,
    version,
    category: $("#app-category").value,
    description,
    manifest,
    icon: iconFile || existing?.icon || null,
    screenshots: screenshotFiles.length ? screenshotFiles : existing?.screenshots || [],
    ipa: ipaFile || existing?.ipa || null,
    favorite: existing?.favorite || false,
    createdAt: existing?.createdAt || Date.now()
  };
  try {
    await save(app);
    $("#publisher-dialog").close();
    notify(editingId ? "App details updated" : "App published to this browser");
  } catch (saveError) {
    console.error("Could not save app to local catalog", saveError);
    error.textContent = "Could not save this app. Browser storage may be full; try a smaller IPA or remove other apps.";
    error.classList.remove("hidden");
  }
});

document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => button.closest("dialog").close()));
document.querySelectorAll(".nav-item[data-view]").forEach((button) => button.addEventListener("click", () => {
  currentView = button.dataset.view;
  document.querySelectorAll(".nav-item[data-view]").forEach((item) => item.classList.toggle("active", item === button));
  render();
}));
$("#category-pills").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  currentCategory = button.dataset.category;
  $("#category-pills").querySelectorAll(".pill").forEach((pill) => pill.classList.toggle("selected", pill === button));
  render();
});
$("#search-input").addEventListener("input", render);
$("#sort-select").addEventListener("change", render);
$("#open-publisher").addEventListener("click", () => openPublisher());
$("#open-publisher-top").addEventListener("click", () => openPublisher());
$("#clear-filters").addEventListener("click", () => {
  currentCategory = "All";
  $("#search-input").value = "";
  $("#category-pills").querySelectorAll(".pill").forEach((pill) => pill.classList.toggle("selected", pill.dataset.category === "All"));
  render();
});
$("#reset-search").addEventListener("click", () => {
  $("#search-input").value = "";
  currentCategory = "All";
  $("#category-pills").querySelectorAll(".pill").forEach((pill) => pill.classList.toggle("selected", pill.dataset.category === "All"));
  render();
});
$("#browse-button").addEventListener("click", () => $("#app-grid").scrollIntoView({ behavior: "smooth" }));
$("#distribution-note").addEventListener("click", () => notify("iOS requires signed apps and Apple-approved distribution."));
$("#theme-toggle").addEventListener("click", () => {
  document.body.classList.toggle("light");
  localStorage.setItem("gilded-light-theme", document.body.classList.contains("light") ? "true" : "false");
});
if (localStorage.getItem("gilded-light-theme") === "true") document.body.classList.add("light");
document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    $("#search-input").focus();
  }
  if (event.key === "Escape") document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
});

openDB().then(async (database) => {
  db = database;
  await loadApps();
}).catch((error) => {
  console.error("Could not open the local app catalog", error);
  $("#app-grid").innerHTML = '<p class="app-empty">This browser does not support the storage needed for the catalog.</p>';
});
