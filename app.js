// app.js — Основная логика KitsuneHub

document.addEventListener("DOMContentLoaded", () => {
  const animeStorage = window.AnimeStorage;
  const statuses = ["Смотрю", "Хочу посмотреть", "Посмотрел"];
  const ranks = [
    { name: "Новичок", xp: 0 },
    { name: "Зритель", xp: 150 },
    { name: "Отаку", xp: 400 },
    { name: "Сенсей", xp: 800 },
    { name: "Мастер", xp: 1500 },
    { name: "Легенда", xp: 2500 }
  ];
  const achievements = [
    { id: "first-step", name: "Первый шаг", description: "Добавить первое аниме в список.", icon: ["M12 5v14", "M5 12h14"] },
    { id: "in-the-flow", name: "В потоке", description: "Посмотреть суммарно 10 серий.", icon: ["M5 4h14v16H5z", "M8 9h8", "M8 13h8", "M8 17h5"] },
    { id: "marathon-runner", name: "Марафонец", description: "Посмотреть суммарно 50 серий.", icon: ["M12 3 3.8 20h16.4L12 3z", "M12 9v5", "M12 17h.01"] },
    { id: "final-credits", name: "Финальные титры", description: "Завершить просмотр одного аниме.", icon: ["M5 4v16l7-4 7 4V4z", "m9 10 2 2 4-4"] },
    { id: "collector", name: "Коллекционер", description: "Собрать 5 тайтлов в списке.", icon: ["M4 8h16v12H4z", "M8 8V5h8v3", "M8 12h8"] },
    { id: "omnivore", name: "Всеядный", description: "Добавить аниме минимум 4 разных жанров.", icon: ["m12 3 8 5-8 5-8-5 8-5z", "m4 12 8 5 8-5", "m4 16 8 5 8-5"] },
    { id: "movie-fan", name: "Киноман", description: "Добавить полнометражный фильм в список.", icon: ["M4 5h16v14H4z", "m10 9 5 3-5 3z", "M8 5V3", "M16 5V3"] },
    { id: "critic", name: "Критик", description: "Поставить первую личную оценку.", icon: ["m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z"] },
    { id: "trusted-chance", name: "Доверился случаю", description: "Запустить рулетку на вечер.", icon: ["M5 5h14v14H5z", "M8 8h.01", "M16 8h.01", "M12 12h.01", "M8 16h.01", "M16 16h.01"] },
    { id: "guardian", name: "Хранитель", description: "Сделать первый экспорт резервной копии.", icon: ["M4 4h16v16H4z", "M8 4v6h8V4", "M8 20v-6h8v6"] },
    { id: "curator", name: "Куратор", description: "Собрать 10 аниме в личном списке.", icon: ["M4 5h16v14H4z", "M8 9h8", "M8 13h8", "M8 17h5"] },
    { id: "film-collector", name: "Киномарафон", description: "Завершить просмотр трёх фильмов.", icon: ["M4 5h16v14H4z", "M4 9h16", "M8 5v4", "M16 5v4"] },
    { id: "binge-watcher", name: "Марафон по главам", description: "Посмотреть пять серий подряд.", icon: ["M12 3 3.8 20h16.4L12 3z", "M12 9v5", "M12 17h.01"] },
    { id: "night-owl", name: "Ночная сова", description: "Посмотреть серию поздно вечером или ночью.", icon: ["M20 15.5A8 8 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5z", "M16 4v4", "M14 6h4"] }
  ];
  let syncingAchievements = false;
  let achievementStateSnapshot = null;
  let lastAchievementToastAt = 0;
  const achievementToastCooldownMs = 3500;
  const tabs = [
    { id: "tab-home", section: "tab-home-section" },
    { id: "tab-catalog", section: "tab-catalog-section" },
    { id: "tab-pick", section: "tab-pick-section" },
    { id: "tab-list", section: "tab-list-section" },
    { id: "tab-profile", section: "tab-profile-section" }
  ];

  tabs.forEach(tab => {
    const button = document.getElementById(tab.id);
    if (!button) return;
    button.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(item => item.classList.remove("active"));
      document.querySelectorAll(".tab-section").forEach(section => section.classList.remove("active"));
      button.classList.add("active");
      const section = document.getElementById(tab.section);
      if (section) section.classList.add("active");
    });
  });

  const heroSearch = document.getElementById("hero-search");
  const heroBannerImage = document.getElementById("hero-banner-image");
  const catalogTab = document.getElementById("tab-catalog");
  const catalogSearch = document.getElementById("catalog-search");
  const catalogGenre = document.getElementById("catalog-genre");
  const catalogStatus = document.getElementById("catalog-status");
  const catalogSort = document.getElementById("catalog-sort");
  const catalogGrid = document.getElementById("catalog-grid");
  const catalogLoadMoreButton = document.getElementById("catalog-load-more");
  const catalogEmpty = document.getElementById("catalog-empty");
  const catalogChips = document.getElementById("catalog-filter-chips");
  const catalogCount = document.getElementById("catalog-result-count");
  const catalogState = {
    query: "",
    genreId: "",
    status: "",
    sort: "score",
    page: 1,
    hasNextPage: false,
    loadingMore: false
  };
  const customSelectControls = Object.create(null);

  function setCustomSelectValue(inputId, value, dispatchChange) {
    const control = customSelectControls[inputId];
    if (!control) return;
    const selected = control.options.find(option => option.dataset.value === String(value));
    if (!selected) return;
    control.input.value = selected.dataset.value;
    control.valueLabel.textContent = selected.textContent.trim();
    control.options.forEach(option => {
      option.setAttribute("aria-selected", String(option === selected));
    });
    if (dispatchChange) {
      control.input.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function getCustomSelectLabel(inputId) {
    const control = customSelectControls[inputId];
    if (!control) return "";
    const selected = control.options.find(option => option.dataset.value === control.input.value);
    return selected ? selected.textContent.trim() : "";
  }

  function setupCustomSelect(inputId) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const root = input.closest(".custom-select");
    if (!root) return;
    const trigger = root.querySelector(".custom-select-trigger");
    const valueLabel = root.querySelector(".custom-select-value");
    const listbox = root.querySelector('[role="listbox"]');
    const options = Array.from(root.querySelectorAll('[role="option"]'));
    if (!trigger || !valueLabel || !listbox || !options.length) return;
    const control = { input: input, root: root, trigger: trigger, valueLabel: valueLabel, listbox: listbox, options: options };
    customSelectControls[inputId] = control;

    function close(focusTrigger) {
      listbox.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      if (focusTrigger) trigger.focus();
    }

    function open() {
      Object.keys(customSelectControls).forEach(id => {
        const other = customSelectControls[id];
        if (other !== control) {
          other.listbox.hidden = true;
          other.trigger.setAttribute("aria-expanded", "false");
        }
      });
      listbox.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      const selected = options.findIndex(option => option.dataset.value === input.value);
      options[selected < 0 ? 0 : selected].focus();
    }

    function choose(option) {
      setCustomSelectValue(inputId, option.dataset.value, true);
      close(true);
    }

    function focusOption(index) {
      const bounded = Math.max(0, Math.min(options.length - 1, index));
      options[bounded].focus();
    }

    trigger.addEventListener("click", () => {
      if (listbox.hidden) open();
      else close(false);
    });
    trigger.addEventListener("keydown", event => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (listbox.hidden) open();
        else focusOption(options.findIndex(option => option.dataset.value === input.value) +
          (event.key === "ArrowDown" ? 1 : -1));
      } else if (event.key === "Escape" && !listbox.hidden) {
        event.preventDefault();
        event.stopPropagation();
        close(false);
      }
    });
    options.forEach((option, index) => {
      option.addEventListener("click", () => choose(option));
      option.addEventListener("keydown", event => {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          focusOption(index + 1);
        } else if (event.key === "ArrowUp") {
          event.preventDefault();
          focusOption(index - 1);
        } else if (event.key === "Home") {
          event.preventDefault();
          focusOption(0);
        } else if (event.key === "End") {
          event.preventDefault();
          focusOption(options.length - 1);
        } else if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close(true);
        } else if (event.key === "Tab") {
          close(false);
        }
      });
    });
    document.addEventListener("pointerdown", event => {
      if (!root.contains(event.target)) close(false);
    });
    input.addEventListener("change", () => {
      const selected = options.find(option => option.dataset.value === input.value);
      if (selected) {
        valueLabel.textContent = selected.textContent.trim();
        options.forEach(option => option.setAttribute("aria-selected", String(option === selected)));
      }
    });
    setCustomSelectValue(inputId, input.value, false);
  }

  ["catalog-genre", "catalog-sort", "pick-genre"].forEach(setupCustomSelect);

  let catalogData = window.FALLBACK_ANIME.slice();
  let searchTimer = null;
  let searchRequest = 0;

  document.addEventListener("keydown", event => {
    if (modalPlayer && typeof modalPlayer.__handlePlayerKeydown === "function") {
      modalPlayer.__handlePlayerKeydown(event);
    }
    if (event.key !== "/" || event.ctrlKey || event.altKey || event.metaKey) return;
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.matches("input, textarea, select") || activeElement.isContentEditable)) {
      return;
    }
    if (!catalogTab || !catalogSearch) return;
    event.preventDefault();
    catalogTab.click();
    catalogSearch.focus();
  });

  const scrollTopButton = document.getElementById("scroll-top");
  if (scrollTopButton) {
    const updateScrollTopVisibility = () => {
      scrollTopButton.classList.toggle("visible", window.scrollY > 400);
    };
    window.addEventListener("scroll", updateScrollTopVisibility, { passive: true });
    scrollTopButton.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    updateScrollTopVisibility();
  }

  const nowAiringGrid = document.getElementById("now-airing-grid");
  const popularGrid = document.getElementById("popular-grid");
  const classicsGrid = document.getElementById("classics-grid");
  const continueWatching = document.getElementById("continue-watching");
  const continueRail = document.getElementById("continue-rail");
  const continueWatchingAll = document.getElementById("continue-watching-all");
  const newsTicker = document.getElementById("news-ticker");
  const newsTickerBody = document.getElementById("news-ticker-body");
  const newsTickerClose = document.getElementById("news-ticker-close");
  let tickerAnime = null;
  let newsTickerDismissed = false;
  const myListGrid = document.getElementById("my-list-grid");
  const myListEmpty = document.getElementById("my-list-empty");
  const listTabs = [
    { id: "list-tab-watching", countId: "list-count-watching", status: "Смотрю" },
    { id: "list-tab-planned", countId: "list-count-planned", status: "Хочу посмотреть" },
    { id: "list-tab-completed", countId: "list-count-completed", status: "Посмотрел" }
  ];
  let activeListStatus = "Смотрю";

  const pickMood = document.getElementById("pick-mood");
  const pickGenre = document.getElementById("pick-genre");
  const pickDuration = document.getElementById("pick-duration");
  const pickMessage = document.getElementById("pick-message");
  const pickReset = document.getElementById("pick-reset");
  const pickResults = document.getElementById("pick-results");
  const moodPanel = document.getElementById("pick-mood-panel");
  const roulettePanel = document.getElementById("pick-roulette-panel");
  const moodModeButton = document.getElementById("pick-mode-mood");
  const rouletteModeButton = document.getElementById("pick-mode-roulette");
  const rouletteButton = document.getElementById("roulette-spin");
  const rouletteDisplay = document.getElementById("roulette-display");
  const rouletteSource = document.getElementById("roulette-source");
  const rouletteResult = document.getElementById("roulette-result");
  let rouletteRunning = false;

  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalClose = document.getElementById("modal-close");
  const modalBody = document.getElementById("modal-body");
  const toastRegion = document.getElementById("toast-region");
  const toastRegionOriginalParent = toastRegion && toastRegion.parentNode;
  const toastRegionOriginalNextSibling = toastRegion && toastRegion.nextSibling;
  let activeModalAnime = null;
  let modalStatusButtons = {};
  let modalRemoveButton = null;
  let modalFeedback = null;
  let modalNoteSection = null;
  let modalNoteInput = null;
  let modalSavedNote = "";
  let modalPlayer = null;
  let modalOnlineEpisodeRenderer = null;
  let onlineHlsInstance = null;
  let characterVisit = null;
  let characterVisitFallbackTimer = null;
  const localizedMetCharacterNames = Object.create(null);
  const metCharacterLocalizationRequests = new Set();

  function syncToastRegionFullscreen() {
    if (!toastRegion) return;
    const fullscreenElement = document.fullscreenElement;
    if (fullscreenElement && modalPlayer && modalPlayer.contains(fullscreenElement)) {
      if (toastRegion.parentNode !== modalPlayer) modalPlayer.appendChild(toastRegion);
      toastRegion.classList.add("toast-region-fullscreen");
    } else {
      toastRegion.classList.remove("toast-region-fullscreen");
      if (toastRegionOriginalParent && toastRegion.parentNode !== toastRegionOriginalParent) {
        const nextSibling = toastRegionOriginalNextSibling &&
          toastRegionOriginalNextSibling.parentNode === toastRegionOriginalParent
          ? toastRegionOriginalNextSibling
          : null;
        toastRegionOriginalParent.insertBefore(toastRegion, nextSibling);
      }
    }
    const fullscreenButton = modalPlayer && modalPlayer.querySelector(".player-fullscreen-btn");
    const active = Boolean(fullscreenElement && modalPlayer && modalPlayer.contains(fullscreenElement));
    if (fullscreenButton) {
      fullscreenButton.setAttribute("aria-pressed", String(active));
      fullscreenButton.setAttribute("aria-label", active
        ? "Выйти из полноэкранного режима"
        : "Полноэкранный режим плеера");
    }
  }

  document.addEventListener("fullscreenchange", syncToastRegionFullscreen);

  function destroyOnlineHls() {
    if (!onlineHlsInstance) return;
    const instance = onlineHlsInstance;
    onlineHlsInstance = null;
    instance.destroy();
  }

  function stopModalMedia() {
    const player = modalPlayer;
    if (player && typeof player.__prepareForClose === "function") {
      player.__prepareForClose();
    }
    if (player && document.fullscreenElement && player.contains(document.fullscreenElement) &&
        typeof document.exitFullscreen === "function") {
      document.exitFullscreen().catch(error => {
        console.warn("[Player] Could not exit fullscreen during cleanup:", error.message);
      });
    }
    document.body.classList.remove("cinema-active");
    destroyOnlineHls();
    if (player) {
      player.querySelectorAll("video").forEach(video => {
        video.pause();
        video.removeAttribute("src");
        video.load();
      });
      player.querySelectorAll("iframe").forEach(frame => frame.remove());
    }
    modalPlayer = null;
    modalOnlineEpisodeRenderer = null;
  }

  document.addEventListener("animehub:notification", event => {
    if (!toastRegion || !event.detail || !event.detail.message) return;
    const toast = document.createElement("div");
    toast.className = `toast${event.detail.message === "Ошихитэё... Unravel пропускать нельзя!" ? " unravel-toast" : ""}`;
    toast.textContent = event.detail.message;
    toastRegion.appendChild(toast);
    window.setTimeout(() => toast.remove(), 4200);
  });

  function getMetCharacterId(character, anime) {
    if (character && character.id !== undefined && character.id !== null &&
        String(character.id).trim()) {
      return String(character.id).trim();
    }
    const animeId = anime && (anime.malId || anime.id || anime.title) || "anime";
    return `${animeId}:${normalizePlayerTitle(character && character.name)}`;
  }

  function makeCharacterAvatar(imageValue, name, className) {
    const imageUrl = safeHttpUrl(imageValue);
    if (imageUrl) {
      const image = document.createElement("img");
      image.className = className;
      image.src = imageUrl.href;
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      image.onerror = () => {
        const placeholder = document.createElement("span");
        placeholder.className = `${className} character-avatar-placeholder`;
        placeholder.setAttribute("aria-hidden", "true");
        placeholder.textContent = String(name || "?").trim().charAt(0).toUpperCase() || "?";
        image.replaceWith(placeholder);
      };
      return image;
    }

    const placeholder = document.createElement("span");
    placeholder.className = `${className} character-avatar-placeholder`;
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.textContent = String(name || "?").trim().charAt(0).toUpperCase() || "?";
    return placeholder;
  }

  function showCharacterMetToast(character, animeTitle) {
    if (!toastRegion) {
      console.warn("[Characters] Toast region is unavailable.");
      return;
    }
    const toast = document.createElement("article");
    toast.className = "toast character-met-toast";
    const avatar = makeCharacterAvatar(character.image, character.name, "character-met-avatar");
    const copy = document.createElement("div");
    copy.className = "character-met-copy";
    const heading = document.createElement("strong");
    heading.textContent = "Новое знакомство";
    const message = document.createElement("span");
    message.textContent = `Вы познакомились с ${character.name}`;
    const title = document.createElement("small");
    title.textContent = animeTitle;
    copy.append(heading, message, title);
    toast.append(avatar, copy);
    toastRegion.classList.add("toast-region-rewards");
    toastRegion.appendChild(toast);
    window.setTimeout(() => toast.classList.add("toast-leaving"), 4100);
    window.setTimeout(() => {
      toast.remove();
      if (!toastRegion.querySelector(".achievement-toast, .character-met-toast")) {
        toastRegion.classList.remove("toast-region-rewards");
      }
    }, 4500);
  }

  function tryMeetCharacterForVisit() {
    const visit = characterVisit;
    if (!visit || !visit.charactersReady || visit.met ||
        (!visit.playerTriggered && !visit.fallbackElapsed)) return;
    const characters = Array.isArray(visit.anime.characters)
      ? visit.anime.characters.filter(character => character && character.name)
      : [];
    if (!characters.length) return;

    const metIds = new Set(animeStorage.getMetCharacters().map(character => character.id));
    characters.sort((left, right) =>
      Number(right.role === "MAIN") - Number(left.role === "MAIN")
    );
    for (const character of characters) {
      const id = getMetCharacterId(character, visit.anime);
      if (metIds.has(id)) continue;
      if (!animeStorage.markCharacterMet(Object.assign({}, character, { id: id }), visit.anime.title)) {
        const savedCharacters = animeStorage.getMetCharacters();
        if (savedCharacters.some(entry => entry.id === id)) continue;
        visit.met = true;
        window.clearTimeout(characterVisitFallbackTimer);
        return;
      }
      visit.met = true;
      window.clearTimeout(characterVisitFallbackTimer);
      showCharacterMetToast(character, visit.anime.title);
      return;
    }
    visit.met = true;
    window.clearTimeout(characterVisitFallbackTimer);
  }

  function startCharacterVisit(anime) {
    window.clearTimeout(characterVisitFallbackTimer);
    characterVisit = {
      anime: anime,
      playerTriggered: false,
      fallbackElapsed: false,
      met: false,
      charactersReady: !(Number(anime.malId || anime.idMal) > 0 &&
        typeof window.enrichShikimoriAnime === "function")
    };
    characterVisitFallbackTimer = window.setTimeout(() => {
      if (!characterVisit || characterVisit.anime !== anime ||
          activeModalAnime !== anime || !modalBackdrop.classList.contains("open")) return;
      characterVisit.fallbackElapsed = true;
      tryMeetCharacterForVisit();
    }, 8000);
  }

  function clearCharacterVisit() {
    window.clearTimeout(characterVisitFallbackTimer);
    characterVisitFallbackTimer = null;
    characterVisit = null;
  }

  function getKodikMessageType(data, depth) {
    if (depth > 2 || data === null || data === undefined) return "";
    if (typeof data === "string") {
      const message = data.trim();
      if (message === "kodik_player_play" ||
          message === "kodik_player_current_episode" ||
          message === "kodik_player_time_update") {
        return message;
      }
      try {
        return getKodikMessageType(JSON.parse(message), depth + 1);
      } catch (error) {
        return "";
      }
    }
    if (Array.isArray(data)) {
      for (const value of data) {
        const type = getKodikMessageType(value, depth + 1);
        if (type) return type;
      }
      return "";
    }
    if (typeof data !== "object") return "";
    const candidates = [
      data.type,
      data.event,
      data.key,
      data.name,
      data.eventName,
      data.event_type,
      data.eventType
    ];
    for (const candidate of candidates) {
      if (candidate === "kodik_player_play" ||
          candidate === "kodik_player_current_episode" ||
          candidate === "kodik_player_time_update") {
        return candidate;
      }
    }
    return getKodikMessageType(data.data || data.value || data.payload, depth + 1);
  }

  function parseKodikNumber(value, isTime) {
    if (typeof value === "number") return Number.isFinite(value) ? value : null;
    if (typeof value !== "string") return null;
    const text = value.trim();
    if (!text) return null;
    if (isTime && /^\d+(?::\d{1,2}){1,2}$/.test(text)) {
      return text.split(":").reduce((seconds, part) => seconds * 60 + Number(part), 0);
    }
    const match = text.match(/\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : null;
  }

  function getKodikMessageNumber(data, keys, isTime, depth) {
    if (depth > 5 || data === null || data === undefined) return null;
    if (typeof data === "string") {
      try {
        return getKodikMessageNumber(JSON.parse(data), keys, isTime, depth + 1);
      } catch (error) {
        return parseKodikNumber(data, isTime);
      }
    }
    if (typeof data === "number") return parseKodikNumber(data, isTime);
    if (Array.isArray(data)) {
      for (const value of data) {
        const result = getKodikMessageNumber(value, keys, isTime, depth + 1);
        if (result !== null) return result;
      }
      return null;
    }
    if (typeof data !== "object") return null;
    for (const key of keys) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        const result = getKodikMessageNumber(data[key], keys, isTime, depth + 1);
        if (result !== null) return result;
      }
    }
    for (const key of ["value", "data", "payload", "detail", "result"]) {
      if (Object.prototype.hasOwnProperty.call(data, key)) {
        const result = getKodikMessageNumber(data[key], keys, isTime, depth + 1);
        if (result !== null) return result;
      }
    }
    return null;
  }

  window.addEventListener("message", event => {
    let hostname = "";
    try {
      hostname = new URL(event.origin).hostname.toLowerCase();
    } catch (error) {
      return;
    }
    if (hostname !== "kodikplayer.com" && !hostname.endsWith(".kodikplayer.com")) return;
    if (!activeModalAnime || !modalBackdrop.classList.contains("open") ||
        !modalPlayer || typeof modalPlayer.__getMode !== "function" ||
        modalPlayer.__getMode() !== "kodik") return;
    const messageType = getKodikMessageType(event.data, 0);
    if (typeof modalPlayer.__handleKodikMessage === "function" &&
        (messageType === "kodik_player_time_update" ||
          messageType === "kodik_player_current_episode")) {
      modalPlayer.__handleKodikMessage(messageType, event.data);
    }
    if (messageType !== "kodik_player_play" && messageType !== "kodik_player_current_episode") return;
    if (!characterVisit || characterVisit.anime !== activeModalAnime) return;
    characterVisit.playerTriggered = true;
    tryMeetCharacterForVisit();
  });

  function closeModal() {
    if (!modalBackdrop) return;
    clearCharacterVisit();
    stopModalMedia();
    modalBackdrop.classList.remove("open");
    document.body.classList.remove("watch-open", "cinema-active");
    if (modalBody) modalBody.replaceChildren();
    activeModalAnime = null;
    modalStatusButtons = {};
    modalRemoveButton = null;
    modalFeedback = null;
    modalNoteSection = null;
    modalNoteInput = null;
    modalSavedNote = "";
  }

  function syncModalNote(entry) {
    if (!entry) {
      if (modalNoteSection) modalNoteSection.remove();
      modalNoteSection = null;
      modalNoteInput = null;
      modalSavedNote = "";
      return;
    }

    if (!modalNoteSection) {
      modalNoteSection = document.createElement("div");
      modalNoteSection.className = "modal-note";
      const label = document.createElement("label");
      label.className = "modal-note-label";
      label.textContent = "Личная заметка";
      const noteInput = document.createElement("textarea");
      noteInput.rows = 4;
      noteInput.placeholder = "Впечатления или место, на котором остановились...";
      noteInput.setAttribute("aria-label", "Личная заметка");
      const noteAnimeId = activeModalAnime.id;
      modalNoteInput = noteInput;
      const saveButton = document.createElement("button");
      saveButton.type = "button";
      saveButton.className = "btn btn-secondary modal-note-save";
      saveButton.textContent = "Сохранить";
      const saveNote = confirm => {
        const note = noteInput.value;
        if (note === modalSavedNote) {
          if (confirm) {
            if (modalFeedback) modalFeedback.textContent = "Заметка сохранена.";
            document.dispatchEvent(new CustomEvent("animehub:notification", {
              detail: { message: "Личная заметка сохранена." }
            }));
          }
          return;
        }
        if (animeStorage.setNote(noteAnimeId, note)) {
          modalSavedNote = note;
          if (modalFeedback) modalFeedback.textContent = "Заметка сохранена.";
          if (confirm) {
            document.dispatchEvent(new CustomEvent("animehub:notification", {
              detail: { message: "Личная заметка сохранена." }
            }));
          }
        } else if (modalFeedback) {
          modalFeedback.textContent = "Не удалось сохранить заметку.";
        }
      };
      noteInput.addEventListener("blur", () => saveNote(false));
      saveButton.addEventListener("click", () => saveNote(true));
      label.appendChild(noteInput);
      modalNoteSection.append(label, saveButton);
      if (modalFeedback && modalFeedback.parentNode === modalBody) {
        modalBody.insertBefore(modalNoteSection, modalFeedback);
      }
      else modalBody.appendChild(modalNoteSection);
    }

    modalSavedNote = typeof entry.note === "string" ? entry.note : "";
    modalNoteInput.value = modalSavedNote;
  }

  function syncModalListControls() {
    if (!activeModalAnime) return;
    const entry = animeStorage.getAnime(activeModalAnime.id);
    syncModalNote(entry);
    Object.keys(modalStatusButtons).forEach(status => {
      const button = modalStatusButtons[status];
      const selected = Boolean(entry && entry.status === status);
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    if (modalRemoveButton) modalRemoveButton.hidden = !entry;
  }

  function safeHttpUrl(value) {
    if (typeof value !== "string") return null;
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url : null;
    } catch (error) {
      return null;
    }
  }

  function normalizePlayerTitle(value) {
    return String(value || "").toLowerCase().replace(/ё/g, "е")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
  }

  function safeYouTubeEmbedUrl(value) {
    const url = safeHttpUrl(value);
    if (!url || !/^(www\.)?(youtube\.com|youtube-nocookie\.com)$/i.test(url.hostname)) return null;
    if (!/^\/embed\/[A-Za-z0-9_-]+\/?$/.test(url.pathname)) return null;
    url.searchParams.set("autoplay", "0");
    return url.href;
  }

  async function enrichAnimeRelations(anime) {
    const hasRelations = Array.isArray(anime.relations) && anime.relations.length > 0;
    const hasCharacters = Array.isArray(anime.characters);
    const hasStudios = Array.isArray(anime.studios);
    if ((!anime.anilistId && !anime.malId) ||
        (hasRelations && hasCharacters && hasStudios) ||
        typeof window.getAnimeById !== "function") return anime;
    try {
      const relatedInfo = await window.getAnimeById({
        anilistId: anime.anilistId,
        idMal: anime.malId
      });
      if (relatedInfo) {
        anime.anilistId = relatedInfo.anilistId || null;
        if (relatedInfo.russian || relatedInfo.titleRussian) {
          anime.russian = relatedInfo.russian || relatedInfo.titleRussian;
          anime.titleRussian = anime.russian;
          anime.title = anime.russian;
        }
        anime.bannerImage = anime.bannerImage || relatedInfo.bannerImage || null;
        anime.trailerUrl = anime.trailerUrl || relatedInfo.trailerUrl || null;
        anime.trailerEmbedUrl = anime.trailerEmbedUrl || relatedInfo.trailerEmbedUrl || null;
        if (!Array.isArray(anime.genres) || !anime.genres.length) anime.genres = relatedInfo.genres || [];
        if (!anime.synopsis || anime.synopsis === "Описание отсутствует.") {
          anime.synopsis = relatedInfo.synopsis || anime.synopsis;
        }
        if (!anime.score) anime.score = relatedInfo.score || 0;
        if (!anime.duration) anime.duration = relatedInfo.duration || null;
        if (!hasRelations) anime.relations = Array.isArray(relatedInfo.relations) ? relatedInfo.relations : [];
        if (!hasCharacters) anime.characters = Array.isArray(relatedInfo.characters) ? relatedInfo.characters : [];
        if (!hasStudios) anime.studios = Array.isArray(relatedInfo.studios) ? relatedInfo.studios : [];
      }
    } catch (error) {
      console.warn("[AniList] Could not enrich anime relations:", error.message);
    }
    return anime;
  }

  function makeExternalLink(urlValue, label) {
    const url = safeHttpUrl(urlValue);
    if (!url) return null;
    const link = document.createElement("a");
    link.className = "modal-compact-link";
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = label;
    return link;
  }

  function createCharactersSection(anime) {
    const section = document.createElement("section");
    section.className = "watch-characters";
    section.hidden = true;
    const heading = document.createElement("h2");
    heading.className = "watch-section-title";
    heading.textContent = "Главные персонажи";
    const list = document.createElement("div");
    list.className = "watch-character-list";

    function update() {
      const characters = (Array.isArray(anime.characters) ? anime.characters : [])
        .filter(character => character && character.name && safeHttpUrl(character.image))
        .slice(0, 8);
      list.replaceChildren();
      section.hidden = characters.length === 0;
      characters.forEach(character => {
        const card = document.createElement("article");
        card.className = "watch-character-card";
        const portraitFrame = document.createElement("div");
        portraitFrame.className = "watch-character-portrait-frame";
        const portrait = document.createElement("img");
        portrait.className = "watch-character-portrait";
        portrait.src = safeHttpUrl(character.image).href;
        portrait.alt = "";
        portrait.loading = "lazy";
        portrait.decoding = "async";
        portrait.onerror = () => portrait.remove();
        portraitFrame.appendChild(portrait);
        const details = document.createElement("div");
        details.className = "watch-character-details";
        const name = document.createElement("h3");
        name.className = "watch-character-name";
        name.textContent = character.name;
        const role = document.createElement("span");
        role.className = `watch-character-role ${
          character.role === "MAIN"
            ? "watch-character-role-main"
            : "watch-character-role-supporting"
        }`;
        role.textContent = character.role === "MAIN" ? "Главный" : "Второстепенный";
        details.append(name, role);
        card.append(portraitFrame, details);
        list.appendChild(card);
      });
    }

    section.append(heading, list);
    update();
    return { element: section, update: update };
  }

  function createModalPlayer(anime, relatedInfoPromise, initialMode) {
    const player = document.createElement("section");
    player.className = "modal-player watch-player";
    player.setAttribute("aria-label", "Видеоплеер");
    modalPlayer = player;

    const playerTopbar = document.createElement("div");
    playerTopbar.className = "watch-player-topbar";
    const playerIdentity = document.createElement("div");
    playerIdentity.className = "watch-player-identity";
    const playerHeading = document.createElement("h2");
    playerHeading.className = "watch-player-heading";
    playerHeading.textContent = "Смотреть";
    const playerCurrentEpisode = document.createElement("p");
    playerCurrentEpisode.className = "watch-player-current";
    playerCurrentEpisode.textContent = anime.title;
    playerIdentity.append(playerHeading, playerCurrentEpisode);

    const tabs = document.createElement("div");
    tabs.className = "modal-player-tabs";
    tabs.classList.add("watch-source-tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Источник видео");
    const onlineTab = document.createElement("button");
    onlineTab.type = "button";
    onlineTab.className = "modal-player-tab watch-source-button";
    onlineTab.append(makePlayerIcon(["M5 4v16l14-8z"]), document.createTextNode("AniLibria"));
    onlineTab.setAttribute("role", "tab");
    onlineTab.setAttribute("aria-selected", "false");
    const kodikTab = document.createElement("button");
    kodikTab.type = "button";
    kodikTab.className = "modal-player-tab watch-source-button active";
    const kodikLabel = document.createElement("span");
    kodikLabel.className = "watch-source-kodik-label";
    const kodikName = document.createElement("span");
    kodikName.textContent = "Kodik";
    const kodikVoices = document.createElement("span");
    kodikVoices.textContent = "AniDUB и др.";
    kodikLabel.append(kodikName, kodikVoices);
    kodikTab.append(
      makePlayerIcon(["M4 4h16v16H4z", "M8 8h8v8H8z"]),
      kodikLabel
    );
    kodikTab.setAttribute("role", "tab");
    kodikTab.setAttribute("aria-label", "Kodik (AniDUB и другие озвучки)");
    kodikTab.setAttribute("aria-selected", "true");
    const trailerTab = document.createElement("button");
    trailerTab.type = "button";
    trailerTab.className = "modal-player-tab watch-source-button";
    trailerTab.append(makePlayerIcon(["M4 6h16M4 12h16M4 18h16"]), document.createTextNode("Трейлер"));
    trailerTab.setAttribute("role", "tab");
    trailerTab.setAttribute("aria-selected", "false");

    const onlinePanel = document.createElement("div");
    onlinePanel.className = "modal-player-panel online-player-panel";
    onlinePanel.setAttribute("role", "tabpanel");
    onlinePanel.hidden = true;
    const kodikPanel = document.createElement("div");
    kodikPanel.className = "modal-player-panel kodik-player-panel";
    kodikPanel.setAttribute("role", "tabpanel");
    const trailerPanel = document.createElement("div");
    trailerPanel.className = "modal-player-panel";
    trailerPanel.setAttribute("role", "tabpanel");
    trailerPanel.hidden = true;

    const onlineMessage = document.createElement("p");
    onlineMessage.className = "online-player-message";
    onlineMessage.setAttribute("aria-live", "polite");
    onlineMessage.textContent = "Поиск серий...";
    const noReleasePanel = document.createElement("div");
    noReleasePanel.className = "online-empty-state";
    noReleasePanel.hidden = true;
    const noReleaseMessage = document.createElement("p");
    noReleaseMessage.textContent = "В озвучке AniLibria этого тайтла нет";
    const noReleaseActions = document.createElement("div");
    noReleaseActions.className = "online-empty-actions";
    const openKodikButton = document.createElement("button");
    openKodikButton.type = "button";
    openKodikButton.className = "watch-player-button watch-empty-action watch-empty-action-primary";
    openKodikButton.textContent = "Открыть Kodik (AniDUB и др.)";
    const watchTrailerButton = document.createElement("button");
    watchTrailerButton.type = "button";
    watchTrailerButton.className = "watch-player-button watch-empty-action";
    watchTrailerButton.textContent = "Смотреть трейлер";
    noReleaseActions.append(openKodikButton, watchTrailerButton);
    noReleasePanel.append(noReleaseMessage, noReleaseActions);
    const qualityLabel = document.createElement("label");
    qualityLabel.className = "online-quality-label";
    qualityLabel.textContent = "Качество";
    qualityLabel.hidden = true;
    const qualitySelect = document.createElement("select");
    qualitySelect.className = "online-quality-select";
    qualitySelect.disabled = true;
    qualityLabel.appendChild(qualitySelect);
    const onlineVideo = document.createElement("video");
    onlineVideo.id = "online-video";
    onlineVideo.className = "online-video";
    onlineVideo.controls = true;
    onlineVideo.playsInline = true;
    onlineVideo.hidden = true;
    onlineVideo.setAttribute("controlslist", "nofullscreen");
    onlineVideo.poster = anime.image || "";
    onlineVideo.setAttribute("aria-label", `Онлайн-плеер: ${anime.title}`);

    const onlineStage = document.createElement("div");
    onlineStage.className = "online-stage";
    onlineStage.hidden = true;

    const cinemaButton = document.createElement("button");
    cinemaButton.type = "button";
    cinemaButton.className = "player-cinema-btn watch-player-button";
    cinemaButton.setAttribute("aria-pressed", "false");
    cinemaButton.title = "Выключить свет";
    cinemaButton.appendChild(makePlayerIcon(["M4 5h16v14H4z", "M9 5v14M4 9h5M4 15h5"]));
    const cinemaLabel = document.createElement("span");
    cinemaLabel.textContent = "Выключить свет";
    cinemaButton.appendChild(cinemaLabel);

    const fullscreenButton = document.createElement("button");
    fullscreenButton.type = "button";
    fullscreenButton.className = "player-fullscreen-btn";
    fullscreenButton.setAttribute("aria-label", "Полноэкранный режим плеера");
    fullscreenButton.title = "Полноэкранный режим";
    fullscreenButton.appendChild(makePlayerIcon([
      "M4 9V4h5",
      "M15 4h5v5",
      "M20 15v5h-5",
      "M9 20H4v-5"
    ]));
    fullscreenButton.addEventListener("click", () => {
      if (document.fullscreenElement && player.contains(document.fullscreenElement)) {
        document.exitFullscreen().catch(error => {
          console.warn("[Player] Could not exit fullscreen:", error.message);
        });
      } else if (typeof player.requestFullscreen === "function") {
        player.requestFullscreen().catch(error => {
          console.warn("[Player] Could not enter fullscreen:", error.message);
        });
      }
    });
    const skipButton = document.createElement("button");
    skipButton.type = "button";
    skipButton.className = "player-skip-btn watch-player-button";
    skipButton.append(makePlayerIcon(["M5 5v14l11-7z", "M19 5v14"]), document.createTextNode("Пропустить опенинг +85с"));

    const nextButton = document.createElement("button");
    nextButton.type = "button";
    nextButton.className = "player-next-btn watch-player-button";
    nextButton.append(makePlayerIcon(["M5 5v14l11-7z", "M19 5v14"]), document.createTextNode("Следующая серия →"));

    const quickControls = document.createElement("div");
    quickControls.className = "watch-quick-controls";
    quickControls.setAttribute("role", "group");
    quickControls.setAttribute("aria-label", "Быстрое управление сериями");
    quickControls.append(skipButton, nextButton);
    onlineStage.append(onlineVideo, cinemaButton, fullscreenButton);

    const onlineEpisodeRangeTabs = document.createElement("div");
    onlineEpisodeRangeTabs.className = "episode-range-tabs online-episode-range-tabs";
    onlineEpisodeRangeTabs.setAttribute("role", "tablist");
    onlineEpisodeRangeTabs.setAttribute("aria-label", "Диапазон серий");
    onlineEpisodeRangeTabs.hidden = true;
    const onlineEpisodeGrid = document.createElement("div");
    onlineEpisodeGrid.className = "episode-grid online-episode-grid";
    onlineEpisodeGrid.hidden = true;
    const frameBox = document.createElement("div");
    frameBox.className = "modal-video-frame";
    function renderTrailer() {
      frameBox.replaceChildren();
      const embedUrl = safeYouTubeEmbedUrl(anime.trailerEmbedUrl);
      if (!embedUrl) {
        const placeholder = document.createElement("p");
        placeholder.className = "modal-video-placeholder";
        placeholder.textContent = anime.trailerUrl
          ? "Встроенный трейлер недоступен. Откройте трейлер по ссылке выше."
          : "Для этого аниме трейлер не найден.";
        frameBox.appendChild(placeholder);
        return;
      }

      const frame = document.createElement("iframe");
      frame.src = embedUrl;
      frame.title = `Трейлер: ${anime.title}`;
      frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frameBox.appendChild(frame);
    }
    trailerPanel.appendChild(frameBox);

    const kodikFrameBox = document.createElement("div");
    kodikFrameBox.className = "kodik-frame-box";
    const kodikMissingIdPanel = document.createElement("div");
    kodikMissingIdPanel.className = "online-empty-state kodik-missing-id";
    kodikMissingIdPanel.hidden = true;
    const kodikMissingIdMessage = document.createElement("p");
    kodikMissingIdMessage.textContent = "Идентификатор тайтла не найден. Выберите другой источник.";
    const kodikMissingIdActions = document.createElement("div");
    kodikMissingIdActions.className = "online-empty-actions";
    const kodikFallbackOnline = document.createElement("button");
    kodikFallbackOnline.type = "button";
    kodikFallbackOnline.className = "watch-player-button watch-empty-action watch-empty-action-primary";
    kodikFallbackOnline.textContent = "Открыть AniLibria";
    const kodikFallbackTrailer = document.createElement("button");
    kodikFallbackTrailer.type = "button";
    kodikFallbackTrailer.className = "watch-player-button watch-empty-action";
    kodikFallbackTrailer.textContent = "Смотреть трейлер";
    kodikMissingIdActions.append(kodikFallbackOnline, kodikFallbackTrailer);
    kodikMissingIdPanel.append(kodikMissingIdMessage, kodikMissingIdActions);

    function renderKodikPlayer() {
      kodikFrameBox.replaceChildren();
      const malId = Number(anime.malId);
      if (!Number.isSafeInteger(malId) || malId <= 0) {
        kodikFrameBox.hidden = true;
        kodikMissingIdPanel.hidden = false;
        updateQuickControls();
        return;
      }

      kodikFrameBox.hidden = false;
      kodikMissingIdPanel.hidden = true;
      const frame = document.createElement("iframe");
      const playerUrl = new URL("https://kodikplayer.com/find-player");
      playerUrl.searchParams.set("shikimoriID", String(malId));
      if (currentKodikEpisode > 1) {
        playerUrl.searchParams.set("episode", String(currentKodikEpisode));
      }
      frame.src = playerUrl.href;
      frame.title = `Kodik: ${anime.title}`;
      frame.setAttribute("frameborder", "0");
      frame.setAttribute("allowfullscreen", "");
      frame.setAttribute("allow", "autoplay *; fullscreen *");
      frame.setAttribute("referrerpolicy", "no-referrer");
      kodikFrameBox.replaceChildren(frame);
      currentKodikTime = 0;
      playerCurrentEpisode.textContent = currentKodikEpisode > 1
        ? `${anime.title} · ${currentKodikEpisode} серия`
        : anime.title;
      updateQuickControls();
    }

    let releaseEpisodes = [];
    let activeEpisode = null;
    let currentRelease = null;
    let currentRange = 0;
    let currentMode = "kodik";
    player.__getMode = () => currentMode;
    const rangeSize = 60;
    let pendingResume = null;
    let lastSavedAt = 0;
    let currentKodikEpisode = 1;
    let currentKodikTime = 0;
    let openingWatchedEpisode = null;
    let openingMaxWatchedSeconds = 0;
    let lastUnravelToastAt = 0;
    let nightWatchRecorded = Boolean(animeStorage.getMeta().nightWatch);

    const animeNames = [anime.title, anime.titleEn, anime.titleRomaji]
      .map(normalizePlayerTitle)
      .filter(Boolean);
    const isTokyoGhoulFirstSeason = Number(anime.malId) === 22319 ||
      (animeNames.some(name => name === "tokyo ghoul" || name === "токийский гуль") &&
        (!anime.seasonNumber || Number(anime.seasonNumber) === 1));

    function formatTimeLabel(totalSeconds) {
      const seconds = Math.max(0, Math.round(totalSeconds || 0));
      const minutes = Math.floor(seconds / 60);
      const rest = seconds % 60;
      return `${minutes}:${String(rest).padStart(2, "0")}`;
    }

    function showUnravelToast() {
      const now = Date.now();
      if (now - lastUnravelToastAt < 1200) return;
      lastUnravelToastAt = now;
      document.dispatchEvent(new CustomEvent("animehub:notification", {
        detail: { message: "Ошихитэё... Unravel пропускать нельзя!" }
      }));
    }

    function setSkipButtonAppearance() {
      skipButton.replaceChildren();
      if (isTokyoGhoulFirstSeason) {
        skipButton.classList.add("unravel-opening-locked");
        skipButton.setAttribute("aria-label", "Unravel пропускать запрещено");
        skipButton.append(
          makePlayerIcon(["M6 10V7a6 6 0 0 1 12 0v3", "M5 10h14v11H5z", "M12 14v3"]),
          document.createTextNode("Unravel пропускать запрещено")
        );
        return;
      }
      skipButton.classList.remove("unravel-opening-locked", "unravel-shake");
      skipButton.setAttribute("aria-label", "Пропустить опенинг (+85 секунд)");
      skipButton.append(
        makePlayerIcon(["M5 5v14l11-7z", "M19 5v14"]),
        document.createTextNode("Пропустить опенинг (+85с)")
      );
    }

    function getEpisodeOpeningEnd() {
      if (!activeEpisode) return null;
      const opening = activeEpisode.opening;
      const value = activeEpisode.openingEndSeconds ||
        activeEpisode.openingEnd ||
        activeEpisode.opening_end ||
        (opening && (opening.endSeconds || opening.end));
      const seconds = Number(value);
      return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
    }

    function updateQuickControls() {
      const hasMalId = Number.isSafeInteger(Number(anime.malId)) && Number(anime.malId) > 0;
      const onlineReady = Boolean(currentRelease && activeEpisode && releaseEpisodes.length);
      quickControls.hidden = currentMode === "trailer" ||
        (currentMode === "online" && !onlineReady) ||
        (currentMode === "kodik" && !hasMalId);

      const onlineCanSeek = Number.isFinite(onlineVideo.duration) && onlineVideo.duration > 0;
      skipButton.disabled = !isTokyoGhoulFirstSeason && (
        currentMode === "online" ? !onlineCanSeek : currentMode !== "kodik" || !hasMalId
      );
      if (currentMode === "online") {
        const index = releaseEpisodes.indexOf(activeEpisode);
        nextButton.disabled = index < 0 || index >= releaseEpisodes.length - 1;
      } else if (currentMode === "kodik") {
        nextButton.disabled = !hasMalId ||
          (Number(anime.episodes) > 0 && currentKodikEpisode >= Number(anime.episodes));
      } else {
        nextButton.disabled = true;
      }
    }

    function moveQuickControls() {
      if (currentMode === "online") {
        onlinePanel.insertBefore(quickControls, onlineEpisodeRangeTabs);
      } else if (currentMode === "kodik") {
        kodikPanel.appendChild(quickControls);
      }
      updateQuickControls();
    }

    player.__handleKodikMessage = (messageType, data) => {
      if (messageType === "kodik_player_time_update") {
        const time = getKodikMessageNumber(
          data,
          ["currentTime", "current_time", "time", "seconds", "position"],
          true,
          0
        );
        if (time !== null && time >= 0) currentKodikTime = time;
      } else if (messageType === "kodik_player_current_episode") {
        const episode = getKodikMessageNumber(
          data,
          ["currentEpisode", "current_episode", "episodeNumber", "episode_number", "episode", "number"],
          false,
          0
        );
        if (episode !== null && episode >= 1) {
          currentKodikEpisode = Math.floor(episode);
          currentKodikTime = 0;
          playerCurrentEpisode.textContent = `${anime.title} · ${currentKodikEpisode} серия`;
        }
      }
      updateQuickControls();
    };

    function skipOpening() {
      if (isTokyoGhoulFirstSeason) {
        skipButton.classList.remove("unravel-shake");
        void skipButton.offsetWidth;
        skipButton.classList.add("unravel-shake");
        showUnravelToast();
        return;
      }
      if (currentMode === "online" && activeEpisode) {
        const currentTime = onlineVideo.currentTime || 0;
        const openingEnd = getEpisodeOpeningEnd();
        const target = openingEnd && openingEnd > currentTime
          ? openingEnd
          : currentTime + 85;
        const duration = onlineVideo.duration;
        onlineVideo.currentTime = Number.isFinite(duration) && duration > 0
          ? Math.min(Math.max(0, duration - 0.1), target)
          : target;
        return;
      }
      if (currentMode === "kodik") {
        const frame = kodikFrameBox.querySelector("iframe");
        if (!frame || !frame.contentWindow) return;
        frame.contentWindow.postMessage({
          key: "kodik_player_api",
          value: { method: "seek", seconds: currentKodikTime + 85 }
        }, "*");
      }
    }

    function nextKodikEpisode() {
      const malId = Number(anime.malId);
      if (!Number.isSafeInteger(malId) || malId <= 0) return false;
      const next = currentKodikEpisode + 1;
      const total = Number(anime.episodes);
      if (total > 0 && next > total) return false;
      currentKodikEpisode = next;
      renderKodikPlayer();
      updateQuickControls();
      return true;
    }

    setSkipButtonAppearance();

    function isCinemaOn() {
      return player.classList.contains("cinema-mode");
    }

    function setCinema(on) {
      player.classList.toggle("cinema-mode", on);
      document.body.classList.toggle("cinema-active", on && currentMode === "online");
      cinemaButton.setAttribute("aria-pressed", String(on));
      cinemaButton.classList.toggle("active", on);
      cinemaLabel.textContent = on ? "Включить свет" : "Выключить свет";
      if (on) animeStorage.setMeta("cinemaUsed", true);
    }

    function persistProgress(force) {
      if (!activeEpisode || currentMode !== "online") return;
      if (!onlineVideo.duration || !Number.isFinite(onlineVideo.duration) || onlineVideo.duration <= 0) return;
      const now = Date.now();
      if (!force && now - lastSavedAt < 4000) return;
      lastSavedAt = now;
      animeStorage.saveWatchProgress(anime.id, {
        episode: activeEpisode.episode,
        time: onlineVideo.currentTime,
        duration: onlineVideo.duration,
        title: anime.title,
        image: anime.image || "",
        totalEpisodes: typeof anime.episodes === "number" ? anime.episodes : null
      });
    }

    function stopOnlineStream() {
      destroyOnlineHls();
      onlineVideo.pause();
      onlineVideo.removeAttribute("src");
      onlineVideo.load();
    }

    function streamUrl(source) {
      if (typeof source !== "string" || !source.trim()) return null;
      try {
        const url = /^\/\//.test(source)
          ? new URL(`https:${source}`)
          : new URL(source, `${currentRelease.host}/`);
        return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
      } catch (error) {
        return null;
      }
    }

    function trackStreamEpisode(episodeNumber) {
      let entry = animeStorage.getAnime(anime.id);
      if (!entry) {
        if (!animeStorage.setAnimeStatus(anime, "Смотрю")) return;
        entry = animeStorage.getAnime(anime.id);
      }
      if (!entry) return;
      const count = typeof anime.episodes === "number" && anime.episodes > 0
        ? Math.min(episodeNumber, Math.floor(anime.episodes))
        : episodeNumber;
      if (count > entry.watchedEpisodes) {
        animeStorage.setWatchedEpisodes(anime.id, count);
        animeStorage.recordEpisodeStreak();
      }
    }

    function renderOnlineRangeTabs() {
      const total = releaseEpisodes.length;
      onlineEpisodeRangeTabs.replaceChildren();
      if (total <= rangeSize) {
        onlineEpisodeRangeTabs.hidden = true;
        return;
      }
      onlineEpisodeRangeTabs.hidden = false;
      const rangeCount = Math.ceil(total / rangeSize);
      for (let index = 0; index < rangeCount; index += 1) {
        const first = releaseEpisodes[index * rangeSize].episode;
        const last = releaseEpisodes[Math.min(total - 1, (index + 1) * rangeSize - 1)].episode;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "episode-range-tab";
        button.textContent = `${first}–${last}`;
        button.setAttribute("role", "tab");
        button.setAttribute("aria-selected", String(index === currentRange));
        button.classList.toggle("active", index === currentRange);
        button.addEventListener("click", () => {
          currentRange = index;
          renderOnlineEpisodes();
        });
        onlineEpisodeRangeTabs.appendChild(button);
      }
    }

    function renderOnlineEpisodes() {
      const entry = animeStorage.getAnime(anime.id);
      const watchedEpisodes = entry ? entry.watchedEpisodes : 0;
      onlineEpisodeGrid.replaceChildren();
      const start = currentRange * rangeSize;
      const slice = releaseEpisodes.slice(start, start + rangeSize);
      slice.forEach(episode => {
        const isActive = Boolean(activeEpisode && activeEpisode.episode === episode.episode);
        const isWatched = episode.episode <= watchedEpisodes && !isActive;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "episode-tile";
        button.classList.toggle("watched", isWatched);
        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
        button.title = episode.name || `${episode.episode} серия`;
        const number = document.createElement("span");
        number.className = "episode-tile-number";
        number.textContent = String(episode.episode);
        button.appendChild(number);
        if (isWatched) {
          const check = document.createElement("span");
          check.className = "episode-tile-check";
          check.appendChild(makeAchievementIcon(["M5 12l4 4 10-10"]));
          button.appendChild(check);
        }
        button.addEventListener("click", () => {
          persistProgress(true);
          activeEpisode = episode;
          trackStreamEpisode(episode.episode);
          playEpisode(episode);
          renderOnlineRangeTabs();
          renderOnlineEpisodes();
        });
        onlineEpisodeGrid.appendChild(button);
      });
      renderOnlineRangeTabs();
      updateQuickControls();
    }

    function updateOverlays() {
      updateQuickControls();
    }

    function playEpisode(episode, resumeFrom) {
      if (!currentRelease || !episode) return;
      stopOnlineStream();
      if (openingWatchedEpisode !== episode.episode) {
        openingWatchedEpisode = episode.episode;
        openingMaxWatchedSeconds = 0;
      }
      if (isTokyoGhoulFirstSeason && typeof resumeFrom === "number") {
        openingMaxWatchedSeconds = Math.max(
          openingMaxWatchedSeconds,
          Math.min(90, Math.max(0, resumeFrom))
        );
      }
      playerCurrentEpisode.textContent = `${anime.title} · ${episode.episode} серия`;
      const quality = qualitySelect.value;
      const source = episode.hls[quality] || episode.hls.fhd || episode.hls.hd || episode.hls.sd;
      const url = streamUrl(source);
      if (!url) {
        onlineMessage.textContent = "Для этой серии нет доступного потока выбранного качества.";
        return;
      }
      const startAt = typeof resumeFrom === "number" && resumeFrom > 5 ? resumeFrom : 0;
      onlineVideo.hidden = false;
      onlineMessage.textContent = `Загрузка ${episode.episode} серии...`;

      function tryPlay() {
        if (startAt) {
          try { onlineVideo.currentTime = startAt; } catch (error) { /* ignore */ }
        }
        updateOverlays();
        const playPromise = onlineVideo.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            onlineMessage.textContent = startAt
              ? `${episode.episode} серия · продолжаем с ${formatTimeLabel(startAt)}. Нажмите ▶.`
              : `Поток ${episode.episode} серии загружен. Нажмите ▶, чтобы начать просмотр.`;
          });
        }
      }

      if (window.Hls && window.Hls.isSupported()) {
        const hls = new window.Hls();
        onlineHlsInstance = hls;
        hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
          if (onlineHlsInstance !== hls) return;
          onlineMessage.textContent = `${episode.episode} серия · ${qualitySelect.selectedOptions[0].textContent}`;
          tryPlay();
        });
        hls.on(window.Hls.Events.ERROR, (event, data) => {
          if (!data || !data.fatal || onlineHlsInstance !== hls) return;
          destroyOnlineHls();
          onlineMessage.textContent = "Не удалось загрузить поток. Попробуйте другое качество или серию.";
        });
        hls.loadSource(url);
        hls.attachMedia(onlineVideo);
      } else if (onlineVideo.canPlayType("application/vnd.apple.mpegurl")) {
        onlineVideo.src = url;
        onlineVideo.load();
        onlineVideo.addEventListener("loadedmetadata", tryPlay, { once: true });
        onlineMessage.textContent = `${episode.episode} серия · ${qualitySelect.selectedOptions[0].textContent}`;
      } else {
        onlineMessage.textContent = "В этом браузере не поддерживается воспроизведение видеопотока.";
      }
    }

    function setRelease(release) {
      currentRelease = release;
      releaseEpisodes = release.episodes;
      currentRange = 0;
      const qualityOptions = [
        { value: "fhd", label: "1080p" },
        { value: "hd", label: "720p" },
        { value: "sd", label: "480p" }
      ].filter(option => releaseEpisodes.some(episode => episode.hls[option.value]));
      qualitySelect.replaceChildren();
      qualityOptions.forEach(option => {
        const element = document.createElement("option");
        element.value = option.value;
        element.textContent = option.label;
        qualitySelect.appendChild(element);
      });
      qualitySelect.value = qualityOptions.length ? qualityOptions[0].value : "";
      qualitySelect.disabled = !qualityOptions.length;

      const saved = animeStorage.getWatchProgress(anime.id);
      pendingResume = saved && saved.episode ? saved : null;
      let startEpisode = releaseEpisodes[0];
      if (pendingResume) {
        const savedEpisode = releaseEpisodes.find(episode => episode.episode === pendingResume.episode);
        if (savedEpisode) startEpisode = savedEpisode;
        if (savedEpisode && savedEpisode.episode > rangeSize) {
          const index = releaseEpisodes.indexOf(savedEpisode);
          currentRange = Math.floor(index / rangeSize);
        }
      }

      onlineMessage.textContent = releaseEpisodes.length
        ? (pendingResume
          ? `Продолжаем ${pendingResume.episode} серию с ${formatTimeLabel(pendingResume.time)}. Найдено серий: ${releaseEpisodes.length}.`
          : `Найдено серий: ${releaseEpisodes.length}. Выберите серию для просмотра.`)
        : "В базе AniLibria этот тайтл не найден.";
      noReleasePanel.hidden = true;
      onlineMessage.hidden = false;
      qualityLabel.hidden = false;
      onlineStage.hidden = false;
      onlineVideo.hidden = !releaseEpisodes.length;
      onlineEpisodeGrid.hidden = !releaseEpisodes.length;
      if (releaseEpisodes.length) {
        activeEpisode = startEpisode;
        renderOnlineEpisodes();
        updateQuickControls();
        if (currentMode === "online") {
          playEpisode(startEpisode, pendingResume ? pendingResume.time : 0);
        }
      }
    }

    function selectPlayerMode(mode) {
      if (currentMode === "online") persistProgress(true);
      stopOnlineStream();
      currentMode = mode;
      onlineTab.classList.toggle("active", mode === "online");
      onlineTab.setAttribute("aria-selected", String(mode === "online"));
      kodikTab.classList.toggle("active", mode === "kodik");
      kodikTab.setAttribute("aria-selected", String(mode === "kodik"));
      trailerTab.classList.toggle("active", mode === "trailer");
      trailerTab.setAttribute("aria-selected", String(mode === "trailer"));
      onlinePanel.hidden = mode !== "online";
      kodikPanel.hidden = mode !== "kodik";
      trailerPanel.hidden = mode !== "trailer";
      document.body.classList.toggle("cinema-active", isCinemaOn() && mode === "online");
      if (mode !== "online") setCinema(false);
      if (mode === "trailer") {
        renderTrailer();
      } else if (mode !== "trailer") {
        frameBox.replaceChildren();
      }
      if (mode === "online" && activeEpisode) {
        const saved = animeStorage.getWatchProgress(anime.id);
        pendingResume = saved && saved.episode ? saved : pendingResume;
        playEpisode(activeEpisode, pendingResume ? pendingResume.time : 0);
      }
      if (mode !== "kodik") kodikFrameBox.replaceChildren();
      if (mode === "kodik") renderKodikPlayer();
      moveQuickControls();
    }

    function nextEpisode() {
      if (!activeEpisode || !releaseEpisodes.length) return false;
      const index = releaseEpisodes.indexOf(activeEpisode);
      const upcoming = releaseEpisodes[index + 1];
      if (!upcoming) return false;
      persistProgress(true);
      activeEpisode = upcoming;
      const newIndex = releaseEpisodes.indexOf(upcoming);
      if (Math.floor(newIndex / rangeSize) !== currentRange) {
        currentRange = Math.floor(newIndex / rangeSize);
      }
      trackStreamEpisode(upcoming.episode);
      playEpisode(upcoming);
      renderOnlineEpisodes();
      updateQuickControls();
      return true;
    }

    function showNoRelease() {
      stopOnlineStream();
      setCinema(false);
      activeEpisode = null;
      currentRelease = null;
      releaseEpisodes = [];
      qualitySelect.replaceChildren();
      qualitySelect.disabled = true;
      onlineMessage.hidden = true;
      qualityLabel.hidden = true;
      onlineStage.hidden = true;
      noReleasePanel.hidden = false;
      onlineVideo.hidden = true;
      onlineEpisodeGrid.hidden = true;
      onlineEpisodeRangeTabs.hidden = true;
      updateQuickControls();
    }

    onlineTab.addEventListener("click", () => selectPlayerMode("online"));
    kodikTab.addEventListener("click", () => selectPlayerMode("kodik"));
    trailerTab.addEventListener("click", () => selectPlayerMode("trailer"));
    kodikFallbackOnline.addEventListener("click", () => selectPlayerMode("online"));
    kodikFallbackTrailer.addEventListener("click", () => selectPlayerMode("trailer"));
    openKodikButton.addEventListener("click", () => selectPlayerMode("kodik"));
    watchTrailerButton.addEventListener("click", () => selectPlayerMode("trailer"));
    qualitySelect.addEventListener("change", () => {
      if (activeEpisode) {
        persistProgress(true);
        playEpisode(activeEpisode);
      }
    });
    cinemaButton.addEventListener("click", () => setCinema(!isCinemaOn()));
    nextButton.addEventListener("click", () => {
      if (currentMode === "online") nextEpisode();
      else if (currentMode === "kodik") nextKodikEpisode();
    });
    skipButton.addEventListener("click", skipOpening);
    skipButton.addEventListener("animationend", () => skipButton.classList.remove("unravel-shake"));

    onlineVideo.addEventListener("timeupdate", () => {
      if (isTokyoGhoulFirstSeason) {
        openingMaxWatchedSeconds = Math.max(
          openingMaxWatchedSeconds,
          Math.min(90, onlineVideo.currentTime)
        );
      }
      updateOverlays();
      const currentHour = new Date().getHours();
      if (!nightWatchRecorded && (currentHour >= 22 || currentHour < 5)) {
        nightWatchRecorded = true;
        animeStorage.setMeta("nightWatch", true);
      }
      persistProgress(false);
    });
    onlineVideo.addEventListener("seeking", () => {
      if (!isTokyoGhoulFirstSeason || openingMaxWatchedSeconds >= 90) return;
      if (onlineVideo.currentTime > openingMaxWatchedSeconds) {
        onlineVideo.currentTime = openingMaxWatchedSeconds;
        showUnravelToast();
      }
    });
    onlineVideo.addEventListener("durationchange", updateOverlays);
    onlineVideo.addEventListener("loadedmetadata", updateOverlays);
    onlineVideo.addEventListener("pause", () => persistProgress(true));
    onlineVideo.addEventListener("ended", () => {
      if (activeEpisode && releaseEpisodes.length) {
        const index = releaseEpisodes.indexOf(activeEpisode);
        if (index !== -1 && index < releaseEpisodes.length - 1) {
          if (nextEpisode()) {
            document.dispatchEvent(new CustomEvent("animehub:notification", {
              detail: { message: "Следующая серия уже началась." }
            }));
          }
          return;
        }
      }
      persistProgress(true);
    });

    // Горячие клавиши работают, только если открыт модал-плеер и активен онлайн-режим.
    function handlePlayerKeydown(event) {
      if (modalPlayer !== player || currentMode !== "online") return;
      const activeElement = document.activeElement;
      const isTyping = activeElement && (activeElement.matches("input, textarea, select") || activeElement.isContentEditable);
      if (isTyping) return;
      if (event.key === " " || event.code === "Space") {
        event.preventDefault();
        if (onlineVideo.paused) onlineVideo.play().catch(() => {});
        else onlineVideo.pause();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        onlineVideo.currentTime = Math.max(0, onlineVideo.currentTime - 5);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        onlineVideo.currentTime = Math.min(onlineVideo.duration || Infinity, onlineVideo.currentTime + 5);
      } else if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        nextEpisode();
      } else if (event.key === "f" || event.key === "F") {
        event.preventDefault();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(error => {
            console.warn("[Player] Could not exit fullscreen:", error.message);
          });
        } else if (player.requestFullscreen) {
          player.requestFullscreen().catch(error => {
            console.warn("[Player] Could not enter fullscreen:", error.message);
          });
        }
      } else if (event.key === "Escape" && isCinemaOn()) {
        event.preventDefault();
        event.stopPropagation();
        setCinema(false);
      }
    }
    player.__handlePlayerKeydown = handlePlayerKeydown;
    player.__prepareForClose = () => {
      persistProgress(true);
      setCinema(false);
    };

    tabs.append(kodikTab, onlineTab, trailerTab);
    playerTopbar.append(playerIdentity, tabs);
    onlinePanel.append(
      onlineMessage,
      noReleasePanel,
      qualityLabel,
      onlineStage,
      quickControls,
      onlineEpisodeRangeTabs,
      onlineEpisodeGrid
    );
    kodikPanel.append(kodikFrameBox, kodikMissingIdPanel);
    if (currentMode === "kodik") kodikPanel.appendChild(quickControls);
    player.append(playerTopbar, onlinePanel, kodikPanel, trailerPanel);
    renderKodikPlayer();
    if (initialMode === "online" || initialMode === "trailer") {
      selectPlayerMode(initialMode);
    }
    modalOnlineEpisodeRenderer = renderOnlineEpisodes;

    if (typeof window.findAnilibriaReleases !== "function") {
      showNoRelease();
    } else {
      Promise.resolve(relatedInfoPromise).then(() => window.findAnilibriaReleases(anime)).then(async releases => {
        if (modalPlayer !== player) return;
        if (!Array.isArray(releases) || !releases.length) {
          showNoRelease();
          return;
        }
        const selected = releases.find(release =>
          anime.malId && String(release.malId) === String(anime.malId)
        ) || releases.find(release =>
          [anime.title, anime.titleEn, anime.titleRomaji]
            .some(title => normalizePlayerTitle(title) === normalizePlayerTitle(release.title))
        );
        if (!selected) {
          showNoRelease();
          return;
        }
        const release = await window.loadAnilibriaEpisodes(selected);
        if (modalPlayer !== player) return;
        if (!release || !Array.isArray(release.episodes) || !release.episodes.length) {
          showNoRelease();
          return;
        }
        setRelease(release);
      }).catch(error => {
        if (modalPlayer !== player) return;
        console.warn("[AniLibria] release lookup failed:", error.message);
        showNoRelease();
      });
    }
    return player;
  }

  function createSeasonsSection(anime) {
    const section = document.createElement("section");
    section.className = "watch-seasons";
    section.hidden = true;
    const heading = document.createElement("h3");
    heading.textContent = "Сезоны";
    const buttons = document.createElement("div");
    buttons.className = "watch-season-list";
    function render(seasons) {
      const entries = Array.isArray(seasons) ? seasons : [];
      section.hidden = entries.length < 2;
      buttons.replaceChildren();
      if (entries.length < 2) return;

      entries.forEach((season, index) => {
        const isCurrent = (season.anilistId && anime.anilistId &&
          String(season.anilistId) === String(anime.anilistId)) ||
          (season.malId && anime.malId && String(season.malId) === String(anime.malId));
        const button = document.createElement("button");
        button.type = "button";
        button.className = "watch-season-button";
        button.classList.toggle("active", isCurrent);
        button.setAttribute("aria-pressed", String(isCurrent));
        button.title = season.title || "";
        const partLabel = season.partNumber ? ` · часть ${season.partNumber}` : "";
        button.textContent = `${season.seasonNumber || index + 1} сезон${partLabel}${season.year ? ` (${season.year})` : ""}`;
        button.addEventListener("click", () => {
          if (isCurrent || activeModalAnime !== anime || !modalBackdrop.classList.contains("open")) return;
          const previousPlayer = modalPlayer;
          const sourceMode = previousPlayer && typeof previousPlayer.__getMode === "function"
            ? previousPlayer.__getMode()
            : "kodik";
          openModal(season, { sourceMode: sourceMode });
        });
        buttons.appendChild(button);
      });
    }

    section.append(heading, buttons);
    return { element: section, update: render };
  }

  function openModal(anime, options) {
    if (!modalBackdrop || !modalBody) return;
    if (typeof window.applyCachedRussianTitle === "function") {
      window.applyCachedRussianTitle(anime);
    }
    if (typeof window.applyCachedShikimoriAnime === "function") {
      window.applyCachedShikimoriAnime(anime);
    }
    stopModalMedia();
    activeModalAnime = anime;
    startCharacterVisit(anime);
    modalBody.replaceChildren();

    const hero = document.createElement("section");
    hero.className = "watch-hero";
    const backgroundUrl = safeHttpUrl(anime.bannerImage || anime.image);
    if (backgroundUrl) {
      const background = document.createElement("img");
      background.className = "watch-hero-background";
      background.src = backgroundUrl.href;
      background.alt = "";
      background.setAttribute("aria-hidden", "true");
      background.onerror = () => background.remove();
      hero.appendChild(background);
    }

    const heroLayout = document.createElement("div");
    heroLayout.className = "watch-hero-layout";
    const poster = document.createElement("img");
    poster.className = "watch-poster";
    poster.src = anime.image || "";
    poster.alt = `Постер: ${anime.title}`;
    poster.loading = "eager";
    poster.onerror = () => poster.remove();

    const details = document.createElement("div");
    details.className = "watch-details";
    const title = document.createElement("h1");
    title.className = "watch-title";
    title.textContent = anime.title;
    const meta = document.createElement("p");
    meta.className = "watch-meta";
    const genres = document.createElement("div");
    genres.className = "watch-genres";
    const synopsis = document.createElement("p");
    synopsis.className = "watch-synopsis";
    let shikimoriLookupComplete = false;
    const renderWatchMetadata = () => {
      meta.replaceChildren();
      const studio = Array.isArray(anime.studios) ? anime.studios[0] : "";
      const formatLabel = typeof window.getAnimeFormatLabel === "function"
        ? window.getAnimeFormatLabel(anime)
        : anime.type;
      const statusLabel = typeof window.getAnimeStatusLabel === "function"
        ? window.getAnimeStatusLabel(anime.status)
        : anime.status;
      [
        [anime.score ? `★ ${Number(anime.score).toFixed(1)}` : "", "rating"],
        [anime.year, "year"],
        [anime.seasonLabel, "season"],
        [formatLabel, "format"],
        [formatAnimeRuntime(anime), "runtime"],
        [statusLabel, "status"],
        [studio, "studio"]
      ].filter(item => item[0]).forEach(item => {
        const badge = document.createElement("span");
        badge.className = `watch-meta-badge watch-meta-${item[1]}`;
        badge.textContent = String(item[0]);
        meta.appendChild(badge);
      });
      genres.replaceChildren();
      (Array.isArray(anime.genres) ? anime.genres : []).forEach(genre => {
        const tag = document.createElement("span");
        tag.className = "watch-genre";
        tag.textContent = typeof window.getAnimeGenreLabel === "function"
          ? window.getAnimeGenreLabel(genre)
          : genre;
        genres.appendChild(tag);
      });
      synopsis.textContent = anime.synopsisRussian || (
        !shikimoriLookupComplete && Number(anime.malId || anime.idMal) > 0
          ? "Загружаем русское описание…"
          : anime.synopsis || "Описание отсутствует."
      );
    };
    renderWatchMetadata();

    const actions = document.createElement("div");
    actions.className = "watch-status-actions";
    modalStatusButtons = {};
    statuses.forEach(status => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "watch-status-button";
      button.textContent = status;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        animeStorage.setAnimeStatus(anime, status);
        if (modalFeedback) modalFeedback.textContent = `Статус изменён: «${status}».`;
      });
      modalStatusButtons[status] = button;
      actions.appendChild(button);
    });

    modalRemoveButton = document.createElement("button");
    modalRemoveButton.type = "button";
    modalRemoveButton.className = "watch-status-button modal-remove";
    modalRemoveButton.textContent = "Убрать из списка";
    modalRemoveButton.hidden = true;
    modalRemoveButton.addEventListener("click", () => {
      animeStorage.removeAnime(anime.id);
      if (modalFeedback) modalFeedback.textContent = "Аниме убрано из списка.";
    });
    actions.appendChild(modalRemoveButton);

    const externalLinks = document.createElement("div");
    externalLinks.className = "watch-external-links";
    const trailerLink = makeExternalLink(anime.trailerUrl, "Смотреть трейлер");
    const malLink = makeExternalLink(anime.malUrl, "Открыть страницу рейтинга");
    if (trailerLink) externalLinks.appendChild(trailerLink);
    if (malLink) externalLinks.appendChild(malLink);

    const seasons = createSeasonsSection(anime);
    const characters = createCharactersSection(anime);
    const relatedInfoPromise = Promise.all([
      enrichAnimeRelations(anime),
      typeof window.enrichShikimoriAnime === "function"
        ? window.enrichShikimoriAnime(anime)
        : Promise.resolve(anime)
    ]).then(async () => {
      if (typeof window.enrichShikimoriAnime === "function") {
        await window.enrichShikimoriAnime(anime);
      }
      if (typeof window.enrichRussianTitles === "function") {
        await window.enrichRussianTitles([anime]);
      }
      shikimoriLookupComplete = true;
      if (characterVisit && characterVisit.anime === anime) {
        characterVisit.charactersReady = true;
      }
      rememberLocalizedMetCharacterNames(anime);
      return anime;
    });
    Promise.resolve(relatedInfoPromise).then(() =>
      typeof window.getFranchiseSeasons === "function"
        ? window.getFranchiseSeasons(anime)
        : []
    ).then(seasons.update).catch(error => {
      if (activeModalAnime !== anime) return;
      console.warn("[Anime] Could not load franchise seasons:", error.message);
    });
    relatedInfoPromise.then(() => {
      if (activeModalAnime === anime) {
        title.textContent = anime.title;
        poster.alt = `Постер: ${anime.title}`;
        modal.setAttribute("aria-label", `Просмотр: ${anime.title}`);
        const currentEpisode = modalPlayer && modalPlayer.querySelector(".watch-player-current");
        if (currentEpisode && !/·\s*\d+\s+серия$/.test(currentEpisode.textContent)) {
          currentEpisode.textContent = anime.title;
        }
        renderWatchMetadata();
        characters.update();
        renderMetCharactersCollection();
        if (characterVisit && characterVisit.anime === anime &&
            (characterVisit.playerTriggered || characterVisit.fallbackElapsed)) {
          tryMeetCharacterForVisit();
        }
      }
    });
    const player = createModalPlayer(
      anime,
      relatedInfoPromise,
      options && options.sourceMode
    );
    details.append(title, meta, genres, synopsis, actions);
    if (externalLinks.childElementCount) details.appendChild(externalLinks);
    heroLayout.append(poster, details);
    hero.appendChild(heroLayout);
    modalFeedback = document.createElement("p");
    modalFeedback.className = "watch-feedback";
    modalFeedback.setAttribute("aria-live", "polite");
    modalBody.append(hero, seasons.element, player, characters.element, modalFeedback);
    modal.setAttribute("aria-label", `Просмотр: ${anime.title}`);
    syncModalListControls();
    modalBackdrop.classList.add("open");
    document.body.classList.add("watch-open");
  }

  if (modalClose) modalClose.addEventListener("click", () => {
    closeModal();
    if (catalogTab) catalogTab.click();
  });
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", event => {
      if (event.target === modalBackdrop) closeModal();
    });
  }
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !event.defaultPrevented) closeModal();
  });

  function cardStatusClass(status) {
    if (status === "Смотрю") return "watching";
    if (status === "Хочу посмотреть") return "planned";
    return "completed";
  }

  function isBaseAnime(anime) {
    return anime && (typeof window.isAnimeFranchiseSequel !== "function" ||
      !window.isAnimeFranchiseSequel(anime));
  }

  function filterBaseAnimeCollection(data) {
    const seen = new Set();
    return (Array.isArray(data) ? data : []).filter(anime => {
      if (!isBaseAnime(anime)) return false;
      const malId = Number(anime.malId);
      const key = Number.isSafeInteger(malId) && malId > 0
        ? `mal-${malId}`
        : anime.id !== undefined && anime.id !== null
          ? `id-${anime.id}`
          : `title-${String(anime.title || "").toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function getCardDisplayTitle(anime) {
    const cleaned = typeof window.cleanAnimeDisplayTitle === "function"
      ? window.cleanAnimeDisplayTitle(anime.title)
      : anime.title;
    return cleaned || anime.title || "Без названия";
  }

  function makeCard(anime) {
    if (typeof window.applyCachedRussianTitle === "function") {
      window.applyCachedRussianTitle(anime);
    }
    if (typeof window.applyCachedShikimoriAnime === "function") {
      window.applyCachedShikimoriAnime(anime);
    }
    const displayTitle = getCardDisplayTitle(anime);
    const card = document.createElement("div");
    card.className = "card";
    card.tabIndex = 0;
    card.dataset.animeId = String(anime.id);
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Подробнее: ${displayTitle}`);
    card.addEventListener("click", () => openModal(anime));
    card.addEventListener("keydown", event => {
      if (event.target !== card && event.target.closest(".list-card-controls")) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openModal(anime);
      }
    });

    const poster = document.createElement("div");
    poster.className = "card-poster";
    const fallbackAnime = Array.isArray(window.FALLBACK_ANIME)
      ? window.FALLBACK_ANIME.find(item =>
        (item.malId && String(item.malId) === String(anime.malId || anime.id)) ||
        String(item.id) === String(anime.id)
      )
      : null;
    const posterUrl = anime.image || (fallbackAnime && fallbackAnime.image);
    if (posterUrl) {
      const image = document.createElement("img");
      image.className = "poster-image";
      image.alt = displayTitle;
      image.loading = "lazy";
      image.decoding = "async";
      poster.classList.add("poster-loading");
      image.addEventListener("load", () => poster.classList.remove("poster-loading"), { once: true });
      image.onerror = () => {
        poster.classList.remove("poster-loading");
        image.remove();
      };
      image.src = posterUrl;
      poster.appendChild(image);
    }

    const playIndicator = document.createElement("span");
    playIndicator.className = "card-play-indicator";
    playIndicator.setAttribute("aria-hidden", "true");
    const playIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    playIcon.setAttribute("viewBox", "0 0 24 24");
    const playPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    playPath.setAttribute("d", "M8 5v14l11-7z");
    playPath.setAttribute("fill", "currentColor");
    playIcon.appendChild(playPath);
    playIndicator.appendChild(playIcon);

    const scoreValue = Number(anime.score);
    const rating = document.createElement("span");
    rating.className = "card-rating-badge";
    rating.textContent = Number.isFinite(scoreValue) && scoreValue > 0
      ? `★ ${scoreValue.toFixed(1)}`
      : "";
    rating.hidden = !rating.textContent;

    const posterCopy = document.createElement("div");
    posterCopy.className = "poster-copy";
    const posterTitle = document.createElement("h3");
    posterTitle.className = "poster-title";
    posterTitle.textContent = displayTitle;
    const posterMeta = document.createElement("div");
    posterMeta.className = "poster-meta";
    const formatLabel = typeof window.getAnimeFormatLabel === "function"
      ? window.getAnimeFormatLabel(anime)
      : anime.type;
    const episodeLabel = isMovie(anime)
      ? "Фильм"
      : (anime.episodes ? `${anime.episodes} сер.` : formatLabel || "Сериал");
    posterMeta.textContent = [anime.year || "Год неизвестен", episodeLabel].join(" · ");
    posterCopy.append(posterTitle, posterMeta);
    poster.append(rating, playIndicator, posterCopy);

    const info = document.createElement("div");
    info.className = "card-info";
    card.appendChild(poster);
    card.appendChild(info);
    updateCardBadge(card);
    return card;
  }

  function setHeroBanner(anime) {
    if (!heroBannerImage) return;
    const fallbackAnime = anime && Array.isArray(window.FALLBACK_ANIME)
      ? window.FALLBACK_ANIME.find(item =>
        (item.malId && String(item.malId) === String(anime.malId || anime.id)) ||
        String(item.id) === String(anime.id)
      )
      : null;
    const imageUrl = anime && anime.bannerImage
      ? anime.bannerImage
      : (fallbackAnime && fallbackAnime.bannerImage) || (anime && anime.image) ||
        (fallbackAnime && fallbackAnime.image);

    if (!imageUrl) {
      heroBannerImage.removeAttribute("src");
      heroBannerImage.classList.remove("loaded");
      return;
    }
    if (heroBannerImage.getAttribute("src") === imageUrl) {
      if (heroBannerImage.complete && heroBannerImage.naturalWidth > 0) {
        heroBannerImage.classList.add("loaded");
      }
      return;
    }

    heroBannerImage.classList.remove("loaded");
    heroBannerImage.onload = () => heroBannerImage.classList.add("loaded");
    heroBannerImage.onerror = () => heroBannerImage.classList.remove("loaded");
    heroBannerImage.src = imageUrl;
  }

  function updateCardBadge(card) {
    const poster = card.querySelector(".card-poster");
    if (!poster) return;
    const existing = poster.querySelector(".card-status-badge");
    const entry = animeStorage.getAnime(card.dataset.animeId);
    if (!entry) {
      if (existing) existing.remove();
      return;
    }
    const badge = existing || document.createElement("span");
    badge.className = `card-status-badge status-${cardStatusClass(entry.status)}`;
    badge.textContent = entry.status;
    if (!existing) poster.appendChild(badge);
  }

  function refreshCardBadges() {
    document.querySelectorAll(".card[data-anime-id]").forEach(updateCardBadge);
  }

  function renderGrid(grid, data) {
    if (!grid) return;
    grid.setAttribute("aria-busy", "false");
    grid.replaceChildren();
    filterBaseAnimeCollection(data).forEach(anime => grid.appendChild(makeCard(anime)));
  }

  function renderNewsTicker(items) {
    if (!newsTicker || !newsTickerBody) return;
    const titles = Array.isArray(items) ? items : [];
    const isOngoing = anime => anime && (
      typeof window.getAnimeStatusLabel !== "function"
        ? anime.status === "Выходит" || anime.status === "Онгоинг"
        : window.getAnimeStatusLabel(anime.status) === "Онгоинг"
    );
    tickerAnime = titles.find(anime => isOngoing(anime) && Number(anime.latestEpisode) > 0) ||
      titles.find(isOngoing) || null;
    if (!tickerAnime) {
      newsTicker.hidden = true;
      return;
    }

    const latestEpisode = Number(tickerAnime.latestEpisode);
    newsTickerBody.textContent = latestEpisode > 0
      ? `Новая серия: ${tickerAnime.title} · ${latestEpisode} серия`
      : `Онгоинг сезона: ${tickerAnime.title}`;
    newsTickerBody.setAttribute("aria-label", `Открыть ${tickerAnime.title}`);
    newsTicker.hidden = newsTickerDismissed;
  }

  function findAnimeForProgress(progress) {
    const savedEntry = animeStorage.getAnime(progress.id);
    if (savedEntry) {
      if (typeof window.applyCachedRussianTitle === "function") {
        window.applyCachedRussianTitle(savedEntry.anime);
      }
      return savedEntry.anime;
    }
    const knownAnime = catalogData.concat(window.FALLBACK_ANIME || []).find(anime =>
      String(anime.id) === String(progress.id) ||
      String(anime.malId || "") === String(progress.id)
    );
    if (knownAnime) {
      if (typeof window.applyCachedRussianTitle === "function") {
        window.applyCachedRussianTitle(knownAnime);
      }
      return knownAnime;
    }
    return {
      id: progress.id,
      malId: Number(progress.id) || null,
      title: progress.title || "Продолжить просмотр",
      titleEn: null,
      titleRomaji: null,
      year: null,
      type: "Сериал",
      episodes: progress.totalEpisodes || null,
      status: "Выходит",
      score: 0,
      genres: [],
      image: progress.image || null,
      synopsis: "Описание отсутствует.",
      relations: []
    };
  }

  function renderContinueWatching() {
    if (!continueWatching || !continueRail) return;
    const progressItems = animeStorage.getAllWatchProgress().slice(0, 8);
    continueRail.replaceChildren();
    continueWatching.hidden = progressItems.length === 0;
    if (continueWatchingAll) continueWatchingAll.hidden = progressItems.length === 0;
    if (!progressItems.length) return;

    progressItems.forEach(progress => {
      const anime = findAnimeForProgress(progress);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "continue-card";
      card.dataset.animeId = String(progress.id);
      card.setAttribute("aria-label", `Продолжить ${anime.title}, серия ${progress.episode}`);
      const poster = document.createElement("span");
      poster.className = "continue-poster";
      const posterUrl = progress.image || anime.image;
      if (posterUrl) {
        const image = document.createElement("img");
        image.src = posterUrl;
        image.alt = "";
        image.loading = "lazy";
        image.onerror = () => image.remove();
        poster.appendChild(image);
      }

      const copy = document.createElement("span");
      copy.className = "continue-copy";
      const title = document.createElement("strong");
      title.className = "continue-title";
      title.textContent = anime.title;
      const seconds = Math.max(0, Math.floor(progress.time || 0));
      const minutes = Math.floor(seconds / 60);
      const timestamp = `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
      const meta = document.createElement("span");
      meta.className = "continue-meta";
      meta.textContent = `Серия ${progress.episode} · ${timestamp}`;
      const percent = progress.duration > 0
        ? Math.min(100, Math.round((progress.time / progress.duration) * 100))
        : 0;
      const progressTrack = document.createElement("span");
      progressTrack.className = "continue-progress";
      progressTrack.setAttribute("role", "progressbar");
      progressTrack.setAttribute("aria-label", `Просмотрено ${percent}% серии`);
      progressTrack.setAttribute("aria-valuemin", "0");
      progressTrack.setAttribute("aria-valuemax", "100");
      progressTrack.setAttribute("aria-valuenow", String(percent));
      const progressFill = document.createElement("span");
      progressFill.style.width = `${percent}%`;
      progressTrack.appendChild(progressFill);
      copy.append(title, meta, progressTrack);
      card.append(poster, copy);
      card.addEventListener("click", () => openModal(anime));
      continueRail.appendChild(card);
    });
  }

  if (newsTickerBody) {
    newsTickerBody.addEventListener("click", () => {
      if (tickerAnime) openModal(tickerAnime);
    });
  }
  if (newsTickerClose) {
    newsTickerClose.addEventListener("click", () => {
      newsTickerDismissed = true;
      if (newsTicker) newsTicker.hidden = true;
    });
  }
  if (continueWatchingAll) {
    continueWatchingAll.addEventListener("click", () => {
      activeListStatus = "Смотрю";
      const listTab = document.getElementById("tab-list");
      if (listTab) listTab.click();
      else renderMyList();
    });
  }

  function renderSkeletons(grid, count) {
    if (!grid) return;
    grid.replaceChildren();
    grid.setAttribute("aria-busy", "true");
    for (let index = 0; index < count; index += 1) {
      const card = document.createElement("div");
      card.className = "card skeleton-card";
      card.setAttribute("aria-hidden", "true");
      const poster = document.createElement("div");
      poster.className = "card-poster skeleton-poster";
      const info = document.createElement("div");
      info.className = "card-info";
      ["skeleton-line skeleton-line-wide", "skeleton-line skeleton-line-short", "skeleton-line skeleton-line-score"]
        .forEach(className => {
          const line = document.createElement("div");
          line.className = className;
          info.appendChild(line);
        });
      card.append(poster, info);
      grid.appendChild(card);
    }
  }

  function renderFilterChips() {
    if (!catalogChips) return;
    catalogChips.replaceChildren();
    const activeFilters = [];
    if (catalogState.query) {
      activeFilters.push({ key: "query", label: `Поиск: ${catalogState.query}` });
    }
    if (catalogState.genreId) {
      activeFilters.push({ key: "genreId", label: `Жанр: ${getCustomSelectLabel("catalog-genre")}` });
    }
    if (catalogState.status) {
      activeFilters.push({ key: "status", label: `Статус: ${catalogState.status}` });
    }
    if (catalogState.sort !== "score") {
      const sortLabels = {
        "year-desc": "Сначала новые",
        "year-asc": "Сначала старые",
        title: "По названию"
      };
      activeFilters.push({ key: "sort", label: `Сортировка: ${sortLabels[catalogState.sort]}` });
    }

    activeFilters.forEach(filter => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "filter-chip";
      chip.textContent = `${filter.label} ×`;
      chip.setAttribute("aria-label", `Убрать фильтр: ${filter.label}`);
      chip.addEventListener("click", () => {
        catalogState[filter.key] = filter.key === "sort" ? "score" : "";
        if (filter.key === "query") {
          heroSearch.value = "";
          catalogSearch.value = "";
        }
        if (filter.key === "genreId") setCustomSelectValue("catalog-genre", "", false);
        if (filter.key === "status") catalogStatus.value = "";
        setCustomSelectValue("catalog-sort", catalogState.sort, false);
        renderFilterChips();
        scheduleCatalogSearch();
      });
      catalogChips.appendChild(chip);
    });
  }

  function sortCatalog(data) {
    const sorted = data.slice();
    if (catalogState.query && catalogState.sort === "score") {
      const normalize = value => String(value || "").toLowerCase().replace(/ё/g, "е")
        .replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
      const query = normalize(catalogState.query);
      sorted.sort((a, b) => {
        const aExact = [a.title, a.titleEn, a.titleRomaji]
          .some(title => normalize(title) === query);
        const bExact = [b.title, b.titleEn, b.titleRomaji]
          .some(title => normalize(title) === query);
        if (aExact !== bExact) return aExact ? -1 : 1;
        return (b.score || 0) - (a.score || 0);
      });
      return sorted;
    }
    if (catalogState.sort === "year-desc") {
      sorted.sort((a, b) => (b.year || 0) - (a.year || 0));
    } else if (catalogState.sort === "year-asc") {
      sorted.sort((a, b) => (a.year || 0) - (b.year || 0));
    } else if (catalogState.sort === "title") {
      sorted.sort((a, b) => a.title.localeCompare(b.title, "ru"));
    } else {
      sorted.sort((a, b) => (b.score || 0) - (a.score || 0));
    }
    return sorted;
  }

  function filterCatalogResults(data) {
    const genreName = window.JIKAN_GENRE_NAMES_BY_ID[catalogState.genreId];
    return filterBaseAnimeCollection(data).filter(anime =>
      (!genreName || (Array.isArray(anime.genres) && anime.genres.includes(genreName))) &&
      (!catalogState.status || (
        typeof window.getAnimeStatusLabel !== "function"
          ? anime.status === catalogState.status
          : window.getAnimeStatusLabel(anime.status) ===
            window.getAnimeStatusLabel(catalogState.status)
      ))
    );
  }

  function updateCatalogPagination() {
    if (!catalogLoadMoreButton) return;
    catalogLoadMoreButton.hidden = !catalogState.hasNextPage;
    catalogLoadMoreButton.disabled = catalogState.loadingMore;
    catalogLoadMoreButton.textContent = catalogState.loadingMore ? "Загрузка..." : "Загрузить ещё";
  }

  function renderCatalog(data) {
    if (!catalogGrid || !catalogEmpty || !catalogCount) return;
    const sorted = sortCatalog(filterCatalogResults(data));
    renderGrid(catalogGrid, sorted);
    catalogEmpty.hidden = sorted.length > 0;
    catalogGrid.hidden = sorted.length === 0;
    catalogCount.textContent = `Найдено: ${sorted.length}`;
    renderFilterChips();
    updateCatalogPagination();
  }

  async function loadCatalogResults(requestId) {
    const hasFilters = catalogState.query || catalogState.genreId || catalogState.status;
    if (!hasFilters) {
      catalogState.page = 1;
      catalogState.hasNextPage = false;
      renderCatalog(catalogData);
      return;
    }

    renderSkeletons(catalogGrid, 6);
    if (catalogGrid) catalogGrid.hidden = false;
    if (catalogEmpty) catalogEmpty.hidden = true;
    if (catalogCount) catalogCount.textContent = "Загружаем результаты…";
    let results;
    try {
      results = await window.searchAnime(
        catalogState.query,
        catalogState.genreId || null,
        catalogState.status || null,
        1
      );
    } catch (error) {
      console.warn("[Anime] Catalog search fallback:", error.message);
      results = {
        items: window.searchFallbackAnime(
          catalogState.query,
          catalogState.genreId || null,
          catalogState.status || null
        ),
        hasNextPage: false
      };
    }
    if (requestId !== searchRequest) return;
    catalogState.page = 1;
    catalogState.hasNextPage = Boolean(results && results.hasNextPage);
    renderCatalog(results && results.items);
  }

  async function loadMoreCatalogResults() {
    if (!catalogLoadMoreButton || catalogState.loadingMore || !catalogState.hasNextPage) return;
    const requestId = searchRequest;
    const nextPage = catalogState.page + 1;
    catalogState.loadingMore = true;
    updateCatalogPagination();
    try {
      const results = await window.searchAnime(
        catalogState.query,
        catalogState.genreId || null,
        catalogState.status || null,
        nextPage
      );
      if (requestId !== searchRequest) return;

      const existingIds = new Set(
        Array.from(catalogGrid.querySelectorAll(".card[data-anime-id]"))
          .map(card => card.dataset.animeId)
      );
      const additions = sortCatalog(filterCatalogResults(results && results.items))
        .filter(anime => {
          const id = String(anime.id);
          if (existingIds.has(id)) return false;
          existingIds.add(id);
          return true;
        });
      additions.forEach(anime => catalogGrid.appendChild(makeCard(anime)));
      catalogState.page = nextPage;
      catalogState.hasNextPage = Boolean(results && results.hasNextPage);
      const total = catalogGrid.querySelectorAll(".card[data-anime-id]").length;
      catalogGrid.hidden = total === 0;
      catalogEmpty.hidden = total > 0;
      catalogCount.textContent = `Найдено: ${total}`;
      updateCatalogPagination();
    } catch (error) {
      if (requestId === searchRequest) {
        console.warn("[Anime] Could not load next catalog page:", error.message);
        document.dispatchEvent(new CustomEvent("animehub:notification", {
          detail: { message: "Не удалось загрузить следующую страницу каталога." }
        }));
      }
    } finally {
      if (requestId === searchRequest) {
        catalogState.loadingMore = false;
        updateCatalogPagination();
      }
    }
  }

  function scheduleCatalogSearch() {
    window.clearTimeout(searchTimer);
    catalogState.page = 1;
    catalogState.hasNextPage = false;
    catalogState.loadingMore = false;
    const requestId = ++searchRequest;
    updateCatalogPagination();
    searchTimer = window.setTimeout(() => loadCatalogResults(requestId), 450);
  }

  if (catalogLoadMoreButton) {
    catalogLoadMoreButton.addEventListener("click", loadMoreCatalogResults);
  }

  function syncSearch(value) {
    catalogState.query = value.trim();
    if (heroSearch.value !== value) heroSearch.value = value;
    if (catalogSearch.value !== value) catalogSearch.value = value;
    renderFilterChips();
    scheduleCatalogSearch();
  }

  if (heroSearch && catalogSearch) {
    heroSearch.addEventListener("input", () => syncSearch(heroSearch.value));
    catalogSearch.addEventListener("input", () => syncSearch(catalogSearch.value));
    heroSearch.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        catalogTab.click();
        heroSearch.blur();
      }
    });
  }

  if (catalogGenre) {
    catalogGenre.addEventListener("change", () => {
      catalogState.genreId = catalogGenre.value;
      renderFilterChips();
      scheduleCatalogSearch();
    });
  }
  if (catalogStatus) {
    catalogStatus.addEventListener("change", () => {
      catalogState.status = catalogStatus.value;
      renderFilterChips();
      scheduleCatalogSearch();
    });
  }
  if (catalogSort) {
    catalogSort.addEventListener("change", () => {
      catalogState.sort = catalogSort.value;
      renderFilterChips();
      scheduleCatalogSearch();
    });
  }

  function resetCatalog() {
    catalogState.query = "";
    catalogState.genreId = "";
    catalogState.status = "";
    catalogState.sort = "score";
    heroSearch.value = "";
    catalogSearch.value = "";
    setCustomSelectValue("catalog-genre", "", false);
    catalogStatus.value = "";
    setCustomSelectValue("catalog-sort", "score", false);
    renderFilterChips();
    scheduleCatalogSearch();
  }

  const resetCatalogButton = document.getElementById("catalog-reset");
  const emptyCatalogButton = document.getElementById("catalog-empty-reset");
  if (resetCatalogButton) resetCatalogButton.addEventListener("click", resetCatalog);
  if (emptyCatalogButton) emptyCatalogButton.addEventListener("click", resetCatalog);

  function makeProgressControls(entry) {
    const anime = entry.anime;
    const id = anime.id;
    const total = typeof anime.episodes === "number" && anime.episodes > 0 ? anime.episodes : null;
    const progress = document.createElement("div");
    progress.className = "episode-progress";

    const label = document.createElement("label");
    label.textContent = total
      ? `Серии: ${entry.watchedEpisodes} из ${total}`
      : `Просмотрено серий: ${entry.watchedEpisodes} (общее число неизвестно)`;
    const controls = document.createElement("div");
    controls.className = "episode-controls";
    const decrease = document.createElement("button");
    decrease.type = "button";
    decrease.className = "step-button";
    decrease.textContent = "−";
    decrease.setAttribute("aria-label", `Уменьшить число просмотренных серий: ${anime.title}`);
    const input = document.createElement("input");
    input.type = "number";
    input.min = "0";
    input.step = "1";
    input.value = String(entry.watchedEpisodes);
    input.setAttribute("aria-label", `Просмотренные серии: ${anime.title}`);
    if (total) input.max = String(total);
    const increase = document.createElement("button");
    increase.type = "button";
    increase.className = "step-button";
    increase.textContent = "+";
    increase.setAttribute("aria-label", `Увеличить число просмотренных серий: ${anime.title}`);

    decrease.addEventListener("click", () => {
      const current = animeStorage.getAnime(id);
      if (current) animeStorage.setWatchedEpisodes(id, Math.max(0, current.watchedEpisodes - 1));
    });
    increase.addEventListener("click", () => {
      const current = animeStorage.getAnime(id);
      if (!current) return;
      const next = current.watchedEpisodes + 1;
      animeStorage.setWatchedEpisodes(id, total ? Math.min(total, next) : next);
    });
    input.addEventListener("change", () => {
      const count = input.value.trim() ? Number(input.value) : NaN;
      if (!animeStorage.setWatchedEpisodes(id, count)) {
        const current = animeStorage.getAnime(id);
        input.value = current ? String(current.watchedEpisodes) : "0";
      }
    });

    controls.appendChild(decrease);
    controls.appendChild(input);
    controls.appendChild(increase);
    const bar = document.createElement("div");
    bar.className = "episode-progress-bar";
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", `Прогресс просмотра: ${anime.title}`);
    bar.setAttribute("aria-valuemin", "0");
    const fill = document.createElement("span");
    fill.className = "episode-progress-fill";
    if (total) {
      const percent = Math.min(100, Math.round(entry.watchedEpisodes / total * 100));
      bar.setAttribute("aria-valuemax", String(total));
      bar.setAttribute("aria-valuenow", String(entry.watchedEpisodes));
      fill.style.width = `${percent}%`;
    } else {
      bar.setAttribute("aria-valuemax", "100");
      if (entry.watchedEpisodes > 0) {
        fill.classList.add("indeterminate");
        bar.setAttribute("aria-valuetext", `${entry.watchedEpisodes} серий просмотрено, всего неизвестно`);
      } else {
        fill.style.width = "0%";
      }
    }
    bar.appendChild(fill);
    progress.appendChild(label);
    progress.appendChild(controls);
    progress.appendChild(bar);
    return progress;
  }

  function makeRatingSelect(entry) {
    const wrapper = document.createElement("label");
    wrapper.className = "list-field";
    wrapper.textContent = "Моя оценка";
    const select = document.createElement("select");
    select.className = "list-rating-select";
    select.setAttribute("aria-label", `Личная оценка: ${entry.anime.title}`);
    const noScore = document.createElement("option");
    noScore.value = "";
    noScore.textContent = "Без оценки";
    select.appendChild(noScore);
    for (let score = 1; score <= 10; score += 0.5) {
      const option = document.createElement("option");
      option.value = score.toFixed(1);
      option.textContent = score.toFixed(1);
      select.appendChild(option);
    }
    select.value = entry.userScore === null ? "" : entry.userScore.toFixed(1);
    select.addEventListener("change", () => {
      animeStorage.setUserScore(entry.anime.id, select.value === "" ? null : Number(select.value));
    });
    wrapper.appendChild(select);
    return wrapper;
  }

  function makeListControls(entry) {
    const controls = document.createElement("div");
    controls.className = "list-card-controls";
    controls.addEventListener("click", event => event.stopPropagation());
    controls.addEventListener("keydown", event => event.stopPropagation());
    if (entry.status === "Смотрю" && entry.anime.type !== "Фильм" && entry.anime.type !== "Movie") {
      controls.appendChild(makeProgressControls(entry));
    }

    const statusLabel = document.createElement("label");
    statusLabel.className = "list-field";
    statusLabel.textContent = "Статус";
    const statusSelect = document.createElement("select");
    statusSelect.className = "list-status-select";
    statusSelect.setAttribute("aria-label", `Статус: ${entry.anime.title}`);
    statuses.forEach(status => {
      const option = document.createElement("option");
      option.value = status;
      option.textContent = status;
      statusSelect.appendChild(option);
    });
    statusSelect.value = entry.status;
    statusSelect.addEventListener("change", () => {
      animeStorage.setStatus(entry.anime.id, statusSelect.value);
    });
    statusLabel.appendChild(statusSelect);
    controls.appendChild(statusLabel);
    controls.appendChild(makeRatingSelect(entry));

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "btn btn-secondary list-remove-button";
    removeButton.textContent = "Убрать из списка";
    removeButton.addEventListener("click", () => animeStorage.removeAnime(entry.anime.id));
    controls.appendChild(removeButton);
    return controls;
  }

  function renderMyList() {
    if (!myListGrid || !myListEmpty) return;
    const list = animeStorage.getState().list;
    const entries = Object.keys(list).map(key => list[key]);
    listTabs.forEach(tab => {
      const button = document.getElementById(tab.id);
      const count = document.getElementById(tab.countId);
      const total = entries.filter(entry => entry.status === tab.status).length;
      if (count) count.textContent = String(total);
      if (button) {
        const selected = activeListStatus === tab.status;
        button.classList.toggle("active", selected);
        button.setAttribute("aria-selected", String(selected));
      }
    });
    const visible = entries
      .filter(entry => entry.status === activeListStatus)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    myListGrid.replaceChildren();
    visible.forEach(entry => {
      if (typeof window.applyCachedRussianTitle === "function") {
        window.applyCachedRussianTitle(entry.anime);
      }
      const card = makeCard(entry.anime);
      card.classList.add("list-card");
      const cardInfo = card.querySelector(".card-info");
      if (typeof entry.note === "string" && entry.note.trim()) {
        const notePreview = document.createElement("p");
        notePreview.className = "list-note-preview";
        notePreview.textContent = entry.note.trim();
        notePreview.title = entry.note.trim();
        const score = cardInfo.querySelector(".card-score");
        if (score) cardInfo.insertBefore(notePreview, score);
        else cardInfo.appendChild(notePreview);
      }
      cardInfo.appendChild(makeListControls(entry));
      myListGrid.appendChild(card);
    });
    myListGrid.hidden = visible.length === 0;
    myListEmpty.hidden = visible.length > 0;
    if (visible.length === 0) {
      const messages = {
        "Смотрю": "Здесь появятся аниме, которые вы сейчас смотрите.",
        "Хочу посмотреть": "Список пока пуст. Добавьте сюда аниме из каталога или подборки.",
        "Посмотрел": "Здесь будут завершённые аниме."
      };
      myListEmpty.textContent = messages[activeListStatus];
    }
  }

  function isMovie(anime) {
    return anime && (anime.type === "Фильм" || anime.type === "Movie" || anime.format === "MOVIE");
  }

  function getProfileMetrics(state) {
    const entries = Object.keys(state.list).map(key => state.list[key]);
    const seriesEntries = entries.filter(entry => !isMovie(entry.anime));
    const watchedEpisodes = seriesEntries.reduce((total, entry) => total + entry.watchedEpisodes, 0);
    const completed = entries.filter(entry => entry.status === "Посмотрел");
    const completedFilms = completed.filter(entry => isMovie(entry.anime)).length;
    const ratings = entries
      .map(entry => entry.userScore)
      .filter(score => score !== null);
    const genreCounts = Object.create(null);

    entries.forEach(entry => {
      const uniqueGenres = new Set();
      (Array.isArray(entry.anime.genres) ? entry.anime.genres : []).forEach(genre => {
        const name = typeof genre === "string" ? genre : genre && genre.name;
        if (typeof name === "string" && name.trim()) uniqueGenres.add(name.trim());
      });
      uniqueGenres.forEach(name => {
        genreCounts[name] = (genreCounts[name] || 0) + 1;
      });
    });

    const unlocked = new Set(
      state.meta.unlockedAchievements.filter(id => achievements.some(item => item.id === id))
    );
    const xp = watchedEpisodes * 10 + completed.length * 50 + unlocked.size * 100;
    return {
      entries: entries,
      watchedEpisodes: watchedEpisodes,
      completed: completed,
      completedFilms: completedFilms,
      averageScore: ratings.length
        ? ratings.reduce((total, score) => total + score, 0) / ratings.length
        : null,
      genreCounts: genreCounts,
      unlocked: unlocked,
      xp: xp
    };
  }

  function getReachedAchievements(state, metrics) {
    const hasRating = metrics.entries.some(entry => entry.userScore !== null);
    const hasFilm = metrics.entries.some(entry => isMovie(entry.anime));
    const genreTotal = Object.keys(metrics.genreCounts).length;
    const reached = {
      "first-step": metrics.entries.length >= 1,
      "in-the-flow": metrics.watchedEpisodes >= 10,
      "marathon-runner": metrics.watchedEpisodes >= 50,
      "final-credits": metrics.completed.length >= 1,
      collector: metrics.entries.length >= 5,
      omnivore: genreTotal >= 4,
      "movie-fan": hasFilm,
      critic: hasRating,
      "trusted-chance": state.meta.usedRoulette === true,
      guardian: state.meta.exportedBackup === true,
      curator: metrics.entries.length >= 10,
      "film-collector": metrics.completedFilms >= 3,
      "binge-watcher": state.meta.bestStreak >= 5,
      "night-owl": state.meta.nightWatch === true
    };
    return achievements.filter(item => reached[item.id]).map(item => item.id);
  }

  function makeAchievementIcon(paths) {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.7");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    paths.forEach(data => {
      const path = document.createElementNS(namespace, "path");
      path.setAttribute("d", data);
      svg.appendChild(path);
    });
    return svg;
  }

  function makePlayerIcon(paths) {
    const icon = makeAchievementIcon(paths);
    icon.classList.add("player-icon");
    return icon;
  }

  function formatWatchTime(minutes) {
    if (!minutes) return "0 мин";
    const days = Math.floor(minutes / 1440);
    const hours = Math.floor((minutes % 1440) / 60);
    const remainingMinutes = minutes % 60;
    if (days) return `${days} д ${hours} ч${remainingMinutes ? ` ${remainingMinutes} мин` : ""}`;
    if (hours) return `${hours} ч${remainingMinutes ? ` ${remainingMinutes} мин` : ""}`;
    return `${minutes} мин`;
  }

  function formatAnimeRuntime(anime) {
    if (isMovie(anime)) {
      const minutes = Number(anime.duration);
      if (!Number.isFinite(minutes) || minutes <= 0) return "";
      const totalMinutes = Math.round(minutes);
      const hours = Math.floor(totalMinutes / 60);
      const remainingMinutes = totalMinutes % 60;
      if (hours && remainingMinutes) return `${hours} ч ${remainingMinutes} мин`;
      if (hours) return `${hours} ч`;
      return `${remainingMinutes} мин`;
    }
    const episodeMinutes = Number(anime.duration);
    const minutes = Number.isFinite(episodeMinutes) && episodeMinutes > 0
      ? Math.round(episodeMinutes)
      : 24;
    return `~${minutes} мин / серия`;
  }

  function showAchievementToast(earnedAchievements, contextAnime) {
    const items = (Array.isArray(earnedAchievements) ? earnedAchievements : [earnedAchievements])
      .filter(Boolean);
    if (!toastRegion || !items.length) return;
    const now = Date.now();
    if (now - lastAchievementToastAt < achievementToastCooldownMs) return;
    lastAchievementToastAt = now;
    const toast = document.createElement("div");
    toast.className = "toast achievement-toast";
    const icon = document.createElement("span");
    icon.className = "achievement-toast-icon";
    const imageUrl = safeHttpUrl(contextAnime && contextAnime.image);
    if (imageUrl) {
      const image = document.createElement("img");
      image.src = imageUrl.href;
      image.alt = "";
      image.loading = "lazy";
      image.onerror = () => {
        image.replaceWith(makeAchievementIcon(items[0].icon));
      };
      icon.appendChild(image);
    } else {
      icon.appendChild(makeAchievementIcon(items[0].icon));
    }
    const text = document.createElement("div");
    text.className = "achievement-toast-copy";
    const heading = document.createElement("strong");
    heading.textContent = "Достижение открыто";
    const name = document.createElement("span");
    name.textContent = items.map(item => item.name).join(" · ");
    const description = document.createElement("small");
    description.textContent = items.length === 1
      ? items[0].description
      : `Открыто достижений: ${items.length}`;
    text.append(heading, name, description);
    toast.append(icon, text);
    toastRegion.classList.add("toast-region-rewards");
    toastRegion.appendChild(toast);
    window.setTimeout(() => toast.classList.add("toast-leaving"), 4100);
    window.setTimeout(() => {
      toast.remove();
      if (!toastRegion.querySelector(".achievement-toast, .character-met-toast")) {
        toastRegion.classList.remove("toast-region-rewards");
      }
    }, 4500);
  }

  function syncAchievements(silent, contextAnime) {
    if (syncingAchievements) return;
    const state = animeStorage.getState();
    const metrics = getProfileMetrics(state);
    const unlocked = new Set(state.meta.unlockedAchievements);
    const newlyReached = getReachedAchievements(state, metrics)
      .filter(id => !unlocked.has(id));
    if (newlyReached.length === 0) return;

    syncingAchievements = true;
    const savedIds = [];
    try {
      newlyReached.forEach(id => {
        if (animeStorage.unlockAchievement(id)) savedIds.push(id);
      });
    } finally {
      syncingAchievements = false;
    }

    if (!silent) {
      const earned = savedIds.map(id => achievements.find(item => item.id === id)).filter(Boolean);
      showAchievementToast(earned, contextAnime);
    }
  }

  function getAchievementAction(previousState, nextState) {
    if (!previousState || !nextState) return { occurred: false, anime: null };
    const previousList = previousState.list || {};
    const nextList = nextState.list || {};
    const keys = new Set(Object.keys(previousList).concat(Object.keys(nextList)));
    for (const key of keys) {
      const before = previousList[key];
      const after = nextList[key];
      if (!before && after) return { occurred: true, anime: after.anime || null };
      if (!before || !after) continue;
      if (after.watchedEpisodes > before.watchedEpisodes ||
          after.status !== before.status ||
          after.userScore !== before.userScore) {
        return { occurred: true, anime: after.anime || before.anime || null };
      }
    }
    const previousMeta = previousState.meta || {};
    const nextMeta = nextState.meta || {};
    const metaAction = nextMeta.usedRoulette === true && previousMeta.usedRoulette !== true ||
      nextMeta.exportedBackup === true && previousMeta.exportedBackup !== true ||
      nextMeta.bestStreak > (previousMeta.bestStreak || 0) ||
      nextMeta.nightWatch === true && previousMeta.nightWatch !== true;
    return { occurred: metaAction, anime: null };
  }

  function getMetCharactersSection() {
    let section = document.getElementById("profile-met-characters-panel");
    if (section) {
      return {
        count: document.getElementById("profile-met-characters-count"),
        grid: document.getElementById("profile-met-characters"),
        empty: document.getElementById("profile-met-characters-empty")
      };
    }

    const layout = document.querySelector("#tab-profile-section .profile-layout");
    if (!layout) return null;
    section = document.createElement("section");
    section.id = "profile-met-characters-panel";
    section.className = "profile-panel profile-met-characters-panel";
    section.setAttribute("aria-labelledby", "profile-met-characters-heading");
    const header = document.createElement("div");
    header.className = "profile-section-heading-row";
    const heading = document.createElement("h2");
    heading.className = "profile-section-heading";
    heading.id = "profile-met-characters-heading";
    heading.textContent = "Знакомые персонажи";
    const count = document.createElement("span");
    count.className = "profile-achievement-count";
    count.id = "profile-met-characters-count";
    const grid = document.createElement("div");
    grid.className = "met-characters-grid";
    grid.id = "profile-met-characters";
    const empty = document.createElement("p");
    empty.className = "met-characters-empty";
    empty.id = "profile-met-characters-empty";
    empty.textContent = "Здесь появятся персонажи, с которыми вы познакомились во время просмотра.";
    header.append(heading, count);
    section.append(header, grid, empty);
    const backupPanel = layout.querySelector(".profile-backup-panel");
    layout.insertBefore(section, backupPanel || null);
    return { count: count, grid: grid, empty: empty };
  }

  function rememberLocalizedMetCharacterNames(anime) {
    const characters = Array.isArray(anime && anime.characters) ? anime.characters : [];
    const titleAliases = [anime && anime.title, anime && anime.titleEn, anime && anime.titleRomaji]
      .map(normalizePlayerTitle).filter(Boolean);
    if (!characters.length || !titleAliases.length) return;
    animeStorage.getMetCharacters().forEach(entry => {
      if (!titleAliases.includes(normalizePlayerTitle(entry.animeTitle))) return;
      const savedId = String(entry.id);
      const matched = characters.find(character =>
        String(character.id) === savedId ||
        (Array.isArray(character.aliases) && character.aliases
          .some(alias => normalizePlayerTitle(alias) === normalizePlayerTitle(entry.name))) ||
        normalizePlayerTitle(character.titleEn) === normalizePlayerTitle(entry.name)
      );
      if (matched && matched.name) {
        localizedMetCharacterNames[savedId] = matched.name;
        if (typeof animeStorage.updateMetCharacterLocalization === "function") {
          const animeTitle = /\p{Script=Cyrillic}/u.test(String(anime.title || ""))
            ? anime.title
            : entry.animeTitle;
          animeStorage.updateMetCharacterLocalization(savedId, matched.name, animeTitle);
        }
      }
    });
  }

  function localizeSavedMetCharacter(entry) {
    const requestKey = String(entry && entry.id || "");
    if (!requestKey || metCharacterLocalizationRequests.has(requestKey) ||
        /\p{Script=Cyrillic}/u.test(String(entry.name || "")) ||
        typeof window.enrichShikimoriAnime !== "function") return;
    const state = animeStorage.getState();
    const savedAnime = Object.keys(state.list || {}).map(key =>
      state.list[key] && state.list[key].anime
    ).filter(Boolean);
    const candidates = (Array.isArray(catalogData) ? catalogData : [])
      .concat(Array.isArray(window.FALLBACK_ANIME) ? window.FALLBACK_ANIME : [], savedAnime);
    const savedTitle = normalizePlayerTitle(entry.animeTitle);
    const anime = candidates.find(candidate =>
      [candidate.title, candidate.titleEn, candidate.titleRomaji]
        .some(title => normalizePlayerTitle(title) === savedTitle)
    );
    if (!anime || !Number(anime.malId || anime.idMal)) return;

    metCharacterLocalizationRequests.add(requestKey);
    const localizedAnime = Object.assign({}, anime, {
      characters: [{
        id: entry.id,
        name: entry.name,
        image: entry.image
      }]
    });
    window.enrichShikimoriAnime(localizedAnime).then(() => {
      const localizedCharacter = (Array.isArray(localizedAnime.characters)
        ? localizedAnime.characters
        : []).find(character =>
        String(character.id) === requestKey &&
        character.name &&
        character.name !== entry.name
      );
      if (!localizedCharacter) return;
      localizedMetCharacterNames[requestKey] = localizedCharacter.name;
      const animeTitle = /\p{Script=Cyrillic}/u.test(String(localizedAnime.title || ""))
        ? localizedAnime.title
        : entry.animeTitle;
      if (animeStorage.updateMetCharacterLocalization(
        requestKey,
        localizedCharacter.name,
        animeTitle
      )) {
        renderMetCharactersCollection();
      }
    }).catch(error => {
      console.warn("[Characters] Could not localize saved character:", error.message);
    });
  }

  function renderMetCharactersCollection() {
    const section = getMetCharactersSection();
    if (!section) return;
    const characters = animeStorage.getMetCharacters();
    section.count.textContent = String(characters.length);
    section.grid.replaceChildren();
    section.empty.hidden = characters.length > 0;
    characters.forEach(localizeSavedMetCharacter);
    characters.forEach(character => {
      const displayName = localizedMetCharacterNames[String(character.id)] || character.name;
      const card = document.createElement("article");
      card.className = "met-character-card";
      const avatar = makeCharacterAvatar(character.image, displayName, "met-character-avatar");
      const copy = document.createElement("div");
      copy.className = "met-character-copy";
      const name = document.createElement("h3");
      name.className = "met-character-name";
      name.textContent = displayName;
      name.title = displayName;
      const animeTitle = document.createElement("p");
      animeTitle.className = "met-character-anime";
      animeTitle.textContent = character.animeTitle;
      animeTitle.title = character.animeTitle;
      copy.append(name, animeTitle);
      card.append(avatar, copy);
      section.grid.appendChild(card);
    });
  }

  function renderProfile() {
    const state = animeStorage.getState();
    const metrics = getProfileMetrics(state);
    let rankIndex = 0;
    for (let index = 1; index < ranks.length; index += 1) {
      if (metrics.xp >= ranks[index].xp) rankIndex = index;
    }
    const currentRank = ranks[rankIndex];
    const nextRank = ranks[rankIndex + 1] || null;
    const progressRange = nextRank ? nextRank.xp - currentRank.xp : 1;
    const progressValue = nextRank ? Math.min(metrics.xp - currentRank.xp, progressRange) : 1;
    const progressPercent = nextRank ? (progressValue / progressRange) * 100 : 100;
    const rankBadge = document.getElementById("rank-badge");
    const rankName = document.getElementById("profile-rank-name");
    const xpLabel = document.getElementById("profile-xp-label");
    const progress = document.getElementById("profile-rank-progress");
    const progressFill = document.getElementById("profile-rank-fill");
    const rankCaption = document.getElementById("profile-rank-caption");

    if (rankBadge) {
      rankBadge.textContent = currentRank.name;
      rankBadge.title = `${metrics.xp} опыта`;
      rankBadge.setAttribute("aria-label", `Ранг ${currentRank.name}, ${metrics.xp} опыта`);
    }
    if (rankName) rankName.textContent = currentRank.name;
    if (xpLabel) xpLabel.textContent = `${metrics.xp} опыта`;
    if (progress) {
      progress.setAttribute("aria-valuemax", String(progressRange));
      progress.setAttribute("aria-valuenow", String(progressValue));
      progress.setAttribute("aria-valuetext", nextRank
        ? `${metrics.xp - currentRank.xp} из ${progressRange} опыта`
        : "Максимальный ранг достигнут");
    }
    if (progressFill) progressFill.style.width = `${progressPercent}%`;
    if (rankCaption) {
      rankCaption.textContent = nextRank
        ? `До ранга «${nextRank.name}»: ${nextRank.xp - metrics.xp} опыта`
        : "Максимальный ранг достигнут";
    }

    const totalTitles = document.getElementById("profile-total-titles");
    const episodeCount = document.getElementById("profile-watched-episodes");
    const watchTime = document.getElementById("profile-watch-time");
    const averageScore = document.getElementById("profile-average-score");
    if (totalTitles) totalTitles.textContent = String(metrics.entries.length);
    if (episodeCount) episodeCount.textContent = String(metrics.watchedEpisodes);
    if (watchTime) {
      watchTime.textContent = formatWatchTime(metrics.watchedEpisodes * 24 + metrics.completedFilms * 110);
    }
    if (averageScore) {
      averageScore.textContent = metrics.averageScore === null ? "—" : metrics.averageScore.toFixed(1);
    }

    const genresContainer = document.getElementById("profile-genres");
    if (genresContainer) {
      genresContainer.replaceChildren();
      const topGenres = Object.keys(metrics.genreCounts)
        .map(name => ({ name: name, count: metrics.genreCounts[name] }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "ru"))
        .slice(0, 5);
      if (topGenres.length === 0) {
        const empty = document.createElement("p");
        empty.className = "profile-empty";
        empty.textContent = "Добавьте аниме в список, чтобы увидеть любимые жанры.";
        genresContainer.appendChild(empty);
      } else {
        const maxCount = topGenres[0].count;
        topGenres.forEach(genre => {
          const row = document.createElement("div");
          row.className = "genre-stat";
          const heading = document.createElement("div");
          heading.className = "genre-stat-heading";
          const name = document.createElement("span");
          name.textContent = genre.name;
          const count = document.createElement("span");
          count.textContent = String(genre.count);
          heading.append(name, count);
          const track = document.createElement("div");
          track.className = "genre-stat-track";
          track.setAttribute("role", "img");
          track.setAttribute("aria-label", `${genre.name}: ${genre.count} тайтлов`);
          const fill = document.createElement("span");
          fill.style.width = `${(genre.count / maxCount) * 100}%`;
          track.appendChild(fill);
          row.append(heading, track);
          genresContainer.appendChild(row);
        });
      }
    }

    const achievementGrid = document.getElementById("profile-achievements");
    const achievementCount = document.getElementById("profile-achievement-count");
    if (achievementGrid) {
      achievementGrid.replaceChildren();
      achievements.forEach(achievement => {
        const isUnlocked = metrics.unlocked.has(achievement.id);
        const card = document.createElement("article");
        card.className = `achievement-card${isUnlocked ? " unlocked" : ""}`;
        const icon = document.createElement("span");
        icon.className = "achievement-icon";
        icon.appendChild(makeAchievementIcon(achievement.icon));
        const copy = document.createElement("div");
        copy.className = "achievement-copy";
        const name = document.createElement("h3");
        name.textContent = achievement.name;
        const description = document.createElement("p");
        description.textContent = achievement.description;
        const status = document.createElement("span");
        status.className = "achievement-status";
        status.textContent = isUnlocked ? "Открыто" : "Закрыто";
        copy.append(name, description, status);
        card.append(icon, copy);
        achievementGrid.appendChild(card);
      });
    }
    if (achievementCount) achievementCount.textContent = `${metrics.unlocked.size} / ${achievements.length}`;
    renderMetCharactersCollection();
  }

  const profileExportButton = document.getElementById("profile-export");
  const profileImportButton = document.getElementById("profile-import");
  const profileImportFile = document.getElementById("profile-import-file");
  if (profileExportButton) {
    profileExportButton.addEventListener("click", () => animeStorage.exportData());
  }
  if (profileImportButton && profileImportFile) {
    profileImportButton.addEventListener("click", () => profileImportFile.click());
    profileImportFile.addEventListener("change", async () => {
      const file = profileImportFile.files && profileImportFile.files[0];
      if (!file) {
        profileImportFile.value = "";
        return;
      }
      try {
        await animeStorage.importData(file);
      } catch (error) {
        console.error("[Profile] Backup import failed:", error);
        document.dispatchEvent(new CustomEvent("animehub:notification", {
          detail: { message: "Не удалось загрузить резервную копию." }
        }));
      } finally {
        profileImportFile.value = "";
      }
    });
  }

  listTabs.forEach(tab => {
    const button = document.getElementById(tab.id);
    if (!button) return;
    button.addEventListener("click", () => {
      activeListStatus = tab.status;
      renderMyList();
    });
  });

  document.addEventListener("animehub:storagechange", event => {
    const nextAchievementState = event.detail && event.detail.list
      ? event.detail
      : animeStorage.getState();
    const achievementAction = event.detail && event.detail.source === "import"
      ? { occurred: false, anime: null }
      : getAchievementAction(achievementStateSnapshot, nextAchievementState);
    achievementStateSnapshot = nextAchievementState;
    refreshCardBadges();
    renderMyList();
    renderContinueWatching();
    syncModalListControls();
    if (modalOnlineEpisodeRenderer) modalOnlineEpisodeRenderer();
    if (!syncingAchievements) {
      syncAchievements(!achievementAction.occurred, achievementAction.anime);
    }
    renderProfile();
  });

  function syncPickMode(mode) {
    const roulette = mode === "roulette";
    moodPanel.hidden = roulette;
    roulettePanel.hidden = !roulette;
    moodModeButton.classList.toggle("active", !roulette);
    rouletteModeButton.classList.toggle("active", roulette);
    moodModeButton.setAttribute("aria-selected", String(!roulette));
    rouletteModeButton.setAttribute("aria-selected", String(roulette));
  }

  if (moodModeButton) moodModeButton.addEventListener("click", () => syncPickMode("mood"));
  if (rouletteModeButton) rouletteModeButton.addEventListener("click", () => syncPickMode("roulette"));

  function matchesDuration(anime, duration) {
    if (!duration) return true;
    const episodes = typeof anime.episodes === "number" ? anime.episodes : null;
    const isMovie = anime.type === "Фильм" || anime.type === "Movie";
    if (duration === "short") return isMovie || (episodes !== null && episodes > 0 && episodes <= 13);
    if (duration === "medium") return !isMovie && episodes !== null && episodes >= 14 && episodes <= 26;
    if (duration === "long") return !isMovie && episodes !== null && episodes > 26;
    return true;
  }

  function pickByMood() {
    const mood = pickMood.value;
    const moodLabel = pickMood.options[pickMood.selectedIndex].textContent;
    const genre = pickGenre.value;
    const duration = pickDuration.value;
    const matches = window.FALLBACK_ANIME
      .filter(anime =>
        Array.isArray(anime.moods) && anime.moods.includes(mood) &&
        (!genre || anime.genres.includes(genre)) &&
        matchesDuration(anime, duration)
      )
      .sort((a, b) => (b.score || 0) - (a.score || 0))
      .slice(0, 3);

    pickResults.replaceChildren();
    pickReset.hidden = matches.length > 0;
    if (matches.length === 0) {
      pickMessage.textContent = "Точных совпадений не нашлось. Сбросьте параметры и попробуйте ещё раз.";
      pickReset.hidden = false;
      return;
    }

    pickMessage.textContent = `Подходящих вариантов: ${matches.length}.`;
    matches.forEach(anime => {
      const card = makeCard(anime);
      const reason = document.createElement("p");
      reason.className = "pick-reason";
      const reasons = [`Подходит под настроение «${moodLabel.toLowerCase()}»`];
      if (genre) reasons.push(`жанр: ${genre.toLowerCase()}`);
      if (duration) {
        const durationLabels = {
          short: "короткий формат",
          medium: "средняя длительность",
          long: "длинный сериал"
        };
        reasons.push(durationLabels[duration]);
      }
      reason.textContent = `${reasons.join(" · ")}.`;
      card.querySelector(".card-info").appendChild(reason);
      pickResults.appendChild(card);
    });
  }

  function resetMoodFilters() {
    pickMood.value = "relax";
    setCustomSelectValue("pick-genre", "", false);
    pickDuration.value = "";
    pickResults.replaceChildren();
    pickMessage.textContent = "Задайте настроение и нажмите «Подобрать».";
    pickReset.hidden = true;
  }

  const pickSubmit = document.getElementById("pick-submit");
  if (pickSubmit) pickSubmit.addEventListener("click", pickByMood);
  if (pickReset) pickReset.addEventListener("click", resetMoodFilters);

  function spinRoulette() {
    if (rouletteRunning || !rouletteButton) return;
    rouletteRunning = true;
    rouletteButton.disabled = true;
    animeStorage.setMeta("usedRoulette", true);
    rouletteResult.replaceChildren();
    rouletteDisplay.classList.add("spinning");

    const planned = Object.values(animeStorage.getState().list)
      .filter(entry => entry.status === "Хочу посмотреть")
      .map(entry => entry.anime);
    const fromFallback = planned.length === 0;
    const candidates = fromFallback ? window.FALLBACK_ANIME.slice() : planned;
    rouletteSource.textContent = fromFallback
      ? "Список «Хочу посмотреть» пуст — выбираем из резервного каталога."
      : "Выбираем из вашего списка «Хочу посмотреть».";
    const chooseRandom = () => candidates[Math.floor(Math.random() * candidates.length)];
    rouletteDisplay.textContent = chooseRandom().title;
    const animation = window.setInterval(() => {
      rouletteDisplay.textContent = chooseRandom().title;
    }, 110);

    window.setTimeout(() => {
      window.clearInterval(animation);
      const winner = chooseRandom();
      rouletteDisplay.textContent = winner.title;
      rouletteDisplay.classList.remove("spinning");
      rouletteResult.replaceChildren(makeCard(winner));
      rouletteRunning = false;
      rouletteButton.disabled = false;
    }, 1700);
  }

  if (rouletteButton) rouletteButton.addEventListener("click", spinRoulette);

  const rouletteHomeButton = document.getElementById("hero-roulette");
  const pickTab = document.getElementById("tab-pick");
  if (rouletteHomeButton) {
    rouletteHomeButton.addEventListener("click", () => {
      if (pickTab) pickTab.click();
      syncPickMode("roulette");
      spinRoulette();
    });
  }

  renderCatalog(catalogData);
  renderMyList();
  renderContinueWatching();
  renderNewsTicker(window.FALLBACK_ANIME);
  syncAchievements(true);
  achievementStateSnapshot = animeStorage.getState();
  renderProfile();
  setHeroBanner(window.FALLBACK_ANIME[0]);
  renderSkeletons(nowAiringGrid, 12);
  renderSkeletons(popularGrid, 12);
  renderSkeletons(classicsGrid, 12);

  if (typeof window.enrichRussianTitles === "function") {
    const storedState = animeStorage.getState();
    const storedAnime = Object.keys(storedState.list).map(key => storedState.list[key].anime);
    window.enrichRussianTitles((window.FALLBACK_ANIME || []).concat(storedAnime))
      .then(() => {
        renderMyList();
        renderContinueWatching();
        renderProfile();
      });
  }

  function fillHomeCollection(items, fallback) {
    return filterBaseAnimeCollection(
      (Array.isArray(items) ? items : []).concat(Array.isArray(fallback) ? fallback : [])
    ).slice(0, 12);
  }

  (async () => {
    let nowData = filterBaseAnimeCollection(window.FALLBACK_ANIME).slice(0, 12);
    let popularData = filterBaseAnimeCollection(window.FALLBACK_ANIME).slice(0, 12);
    const classicsFallback = filterBaseAnimeCollection(window.FALLBACK_ANIME)
      .sort((left, right) => (right.score || 0) - (left.score || 0))
      .slice(0, 12);
    let classicsData = classicsFallback;
    try {
      const feeds = await Promise.all([
        window.getSeasonNow(),
        window.getTopAnime(),
        window.getClassicsAnime()
      ]);
      nowData = fillHomeCollection(feeds[0], window.FALLBACK_ANIME);
      popularData = fillHomeCollection(feeds[1], window.FALLBACK_ANIME);
      classicsData = fillHomeCollection(feeds[2], classicsFallback);
      if (typeof window.enrichRussianTitles === "function") {
        await window.enrichRussianTitles(nowData.concat(popularData, classicsData));
      }
    } catch (error) {
      console.warn("[Anime] Home feed fallback:", error.message);
    }
    setHeroBanner(popularData[0]);
    renderGrid(nowAiringGrid, nowData);
    renderGrid(popularGrid, popularData);
    renderGrid(classicsGrid, classicsData);
    renderNewsTicker(nowData);
    const uniqueByTitle = new Map();
    window.FALLBACK_ANIME.concat(nowData, popularData, classicsData).forEach(anime => {
      if (!isBaseAnime(anime)) return;
      const malId = Number(anime.malId);
      const key = Number.isSafeInteger(malId) && malId > 0
        ? `mal-${malId}`
        : String(anime.title || "").toLowerCase();
      uniqueByTitle.set(key, anime);
    });
    catalogData = filterBaseAnimeCollection(Array.from(uniqueByTitle.values()));
    renderContinueWatching();
    if (!catalogState.query && !catalogState.genreId && !catalogState.status) {
      renderCatalog(catalogData);
    }
  })();
});
