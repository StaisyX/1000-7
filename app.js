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
    toast.className = "toast";
    toast.textContent = event.detail.message;
    toastRegion.appendChild(toast);
    window.setTimeout(() => toast.remove(), 4200);
  });

  function closeModal() {
    if (!modalBackdrop) return;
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
        anime.bannerImage = anime.bannerImage || relatedInfo.bannerImage || null;
        anime.trailerUrl = anime.trailerUrl || relatedInfo.trailerUrl || null;
        anime.trailerEmbedUrl = anime.trailerEmbedUrl || relatedInfo.trailerEmbedUrl || null;
        if (!Array.isArray(anime.genres) || !anime.genres.length) anime.genres = relatedInfo.genres || [];
        if (!anime.synopsis || anime.synopsis === "Описание отсутствует.") {
          anime.synopsis = relatedInfo.synopsis || anime.synopsis;
        }
        if (!anime.score) anime.score = relatedInfo.score || 0;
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
        const portrait = document.createElement("img");
        portrait.className = "watch-character-portrait";
        portrait.src = safeHttpUrl(character.image).href;
        portrait.alt = "";
        portrait.loading = "lazy";
        portrait.decoding = "async";
        portrait.onerror = () => portrait.remove();
        const details = document.createElement("div");
        details.className = "watch-character-details";
        const name = document.createElement("h3");
        name.className = "watch-character-name";
        name.textContent = character.name;
        const role = document.createElement("span");
        role.className = "watch-character-role";
        role.textContent = character.role === "MAIN" ? "Главный" : "Второстепенный";
        details.append(name, role);
        card.append(portrait, details);
        list.appendChild(card);
      });
    }

    section.append(heading, list);
    update();
    return { element: section, update: update };
  }

  function createModalPlayer(anime, onReleases, relatedInfoPromise) {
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
    onlineTab.className = "modal-player-tab watch-source-button active";
    onlineTab.append(makePlayerIcon(["M5 4v16l14-8z"]), document.createTextNode("AniLibria"));
    onlineTab.setAttribute("role", "tab");
    onlineTab.setAttribute("aria-selected", "true");
    const kodikTab = document.createElement("button");
    kodikTab.type = "button";
    kodikTab.className = "modal-player-tab watch-source-button";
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
    kodikTab.setAttribute("aria-selected", "false");
    const trailerTab = document.createElement("button");
    trailerTab.type = "button";
    trailerTab.className = "modal-player-tab watch-source-button";
    trailerTab.append(makePlayerIcon(["M4 6h16M4 12h16M4 18h16"]), document.createTextNode("Трейлер"));
    trailerTab.setAttribute("role", "tab");
    trailerTab.setAttribute("aria-selected", "false");

    const onlinePanel = document.createElement("div");
    onlinePanel.className = "modal-player-panel online-player-panel";
    onlinePanel.setAttribute("role", "tabpanel");
    const kodikPanel = document.createElement("div");
    kodikPanel.className = "modal-player-panel kodik-player-panel";
    kodikPanel.setAttribute("role", "tabpanel");
    kodikPanel.hidden = true;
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

    const skipButton = document.createElement("button");
    skipButton.type = "button";
    skipButton.className = "player-overlay-btn player-skip-btn watch-player-button";
    skipButton.hidden = true;
    skipButton.append(makePlayerIcon(["M5 5v14l11-7z", "M19 5v14"]), document.createTextNode("Пропустить опенинг +85с"));

    const nextButton = document.createElement("button");
    nextButton.type = "button";
    nextButton.className = "player-overlay-btn player-next-btn watch-player-button";
    nextButton.hidden = true;
    nextButton.append(makePlayerIcon(["M5 5v14l11-7z", "M19 5v14"]), document.createTextNode("Следующая серия"));

    onlineStage.append(onlineVideo, cinemaButton, skipButton, nextButton);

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
          ? "Встроенный трейлер недоступен. Его можно открыть на YouTube по ссылке выше."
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

    const kodikForm = document.createElement("form");
    kodikForm.className = "kodik-token-form";
    const kodikTokenLabel = document.createElement("label");
    kodikTokenLabel.className = "watch-control-label";
    kodikTokenLabel.textContent = "Токен Kodik";
    const kodikTokenInput = document.createElement("input");
    kodikTokenInput.type = "password";
    kodikTokenInput.className = "watch-player-input";
    kodikTokenInput.autocomplete = "new-password";
    kodikTokenInput.placeholder = "Вставьте API-токен Kodik";
    kodikTokenInput.setAttribute("aria-label", "API-токен Kodik");
    const kodikSaveButton = document.createElement("button");
    kodikSaveButton.type = "submit";
    kodikSaveButton.className = "watch-player-button";
    kodikSaveButton.textContent = "Сохранить токен и загрузить";
    kodikTokenLabel.appendChild(kodikTokenInput);
    kodikForm.append(kodikTokenLabel, kodikSaveButton);
    const kodikHint = document.createElement("p");
    kodikHint.className = "watch-player-hint";
    kodikHint.textContent = "Введите API-токен Kodik. Сервис надёжнее работает по HTTPS, например на GitHub Pages.";
    const kodikMessage = document.createElement("p");
    kodikMessage.className = "online-player-message";
    kodikMessage.setAttribute("aria-live", "polite");
    kodikMessage.hidden = true;
    const kodikVoiceSelect = document.createElement("select");
    kodikVoiceSelect.className = "watch-player-select";
    kodikVoiceSelect.setAttribute("aria-label", "Озвучка Kodik");
    kodikVoiceSelect.hidden = true;
    const kodikFrameBox = document.createElement("div");
    kodikFrameBox.className = "kodik-frame-box";
    let kodikRequestId = 0;
    let kodikLoadedToken = "";
    let kodikVoiceovers = [];

    function renderKodikVoiceover() {
      const voiceover = kodikVoiceovers[Number(kodikVoiceSelect.value)];
      if (!voiceover) return;
      const frame = document.createElement("iframe");
      frame.src = voiceover.url;
      frame.title = `${anime.title}: ${voiceover.label}`;
      frame.allow = "autoplay; fullscreen; picture-in-picture";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      kodikFrameBox.replaceChildren(frame);
    }

    kodikVoiceSelect.addEventListener("change", renderKodikVoiceover);

    async function loadKodik(token) {
      const requestId = ++kodikRequestId;
      const malId = Number(anime.malId || anime.id);
      kodikFrameBox.replaceChildren();
      kodikVoiceSelect.replaceChildren();
      kodikVoiceSelect.hidden = true;
      kodikMessage.hidden = false;
      if (!Number.isInteger(malId) || malId <= 0) {
        kodikMessage.textContent = "Для поиска в Kodik не найден ID MyAnimeList этого тайтла.";
        return;
      }

      kodikMessage.textContent = "Ищем доступные озвучки...";
      const url = new URL("https://kodikapi.com/search");
      url.searchParams.set("token", token);
      url.searchParams.set("shikimori_id", String(malId));
      url.searchParams.set("with_episodes", "true");
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 10000);
      try {
        const response = await fetch(url.href, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (requestId !== kodikRequestId || modalPlayer !== player) return;
        const results = Array.isArray(data.results) ? data.results : [];
        const voiceovers = results.map(result => {
          const rawUrl = result && (result.link || result.iframe_url || result.url);
          const playerUrl = safeHttpUrl(typeof rawUrl === "string" && rawUrl.indexOf("//") === 0
            ? `https:${rawUrl}`
            : rawUrl);
          if (!playerUrl || playerUrl.protocol !== "https:" ||
              !/^([a-z0-9-]+\.)*kodik\.(info|biz|cc|com|online|co|tv)$/i.test(playerUrl.hostname)) return null;
          const translation = result.translation;
          const label = typeof translation === "string"
            ? translation
            : translation && (translation.title || translation.name) || result.title || result.title_orig;
          return { url: playerUrl.href, label: label || "Озвучка" };
        }).filter(Boolean);
        if (!voiceovers.length) {
          kodikMessage.textContent = "Для этого тайтла не найдено доступных озвучек.";
          return;
        }
        voiceovers.forEach((voiceover, index) => {
          const option = document.createElement("option");
          option.value = String(index);
          option.textContent = voiceover.label;
          kodikVoiceSelect.appendChild(option);
        });
        kodikVoiceovers = voiceovers;
        kodikVoiceSelect.hidden = false;
        kodikVoiceSelect.value = "0";
        renderKodikVoiceover();
        kodikMessage.textContent = `Доступно озвучек: ${voiceovers.length}.`;
      } catch (error) {
        if (requestId === kodikRequestId && modalPlayer === player) {
          kodikMessage.textContent = `Не удалось загрузить Kodik: ${error.message}`;
        }
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    kodikForm.addEventListener("submit", event => {
      event.preventDefault();
      kodikMessage.hidden = false;
      const token = kodikTokenInput.value.trim();
      if (!token) {
        kodikMessage.textContent = "Введите токен Kodik.";
        return;
      }
      try {
        window.localStorage.setItem("kitsunehub_kodik_token", token);
        kodikTokenInput.value = "";
        kodikLoadedToken = token;
        loadKodik(token);
      } catch (error) {
        kodikMessage.textContent = `Не удалось сохранить токен в браузере: ${error.message}`;
      }
    });

    let releaseEpisodes = [];
    let activeEpisode = null;
    let currentRelease = null;
    let currentRange = 0;
    let currentMode = "online";
    const rangeSize = 60;
    let pendingResume = null;
    let lastSavedAt = 0;
    let nightWatchRecorded = Boolean(animeStorage.getMeta().nightWatch);

    function formatTimeLabel(totalSeconds) {
      const seconds = Math.max(0, Math.round(totalSeconds || 0));
      const minutes = Math.floor(seconds / 60);
      const rest = seconds % 60;
      return `${minutes}:${String(rest).padStart(2, "0")}`;
    }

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
    }

    function updateOverlays() {
      const duration = onlineVideo.duration;
      const current = onlineVideo.currentTime;
      const hasDuration = Number.isFinite(duration) && duration > 0;
      skipButton.hidden = !hasDuration || current > 180;
      const isLast = activeEpisode && currentRelease &&
        activeEpisode.episode >= releaseEpisodes[releaseEpisodes.length - 1].episode;
      nextButton.hidden = !hasDuration || isLast || (duration - current) > 90;
    }

    function playEpisode(episode, resumeFrom) {
      if (!currentRelease || !episode) return;
      stopOnlineStream();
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
        onlineMessage.textContent = "В этом браузере не поддерживается воспроизведение HLS.";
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
      if (mode === "kodik") {
        let token = "";
        try {
          token = window.localStorage.getItem("kitsunehub_kodik_token") || "";
        } catch (error) {
          kodikMessage.textContent = `Не удалось прочитать токен Kodik: ${error.message}`;
          return;
        }
        if (!token) {
          kodikMessage.hidden = true;
        } else if (token !== kodikLoadedToken || !kodikFrameBox.querySelector("iframe")) {
          kodikMessage.hidden = false;
          kodikLoadedToken = token;
          loadKodik(token);
        }
      }
    }

    function nextEpisode() {
      if (!activeEpisode || !releaseEpisodes.length) return;
      const index = releaseEpisodes.indexOf(activeEpisode);
      const upcoming = releaseEpisodes[index + 1];
      if (!upcoming) return;
      persistProgress(true);
      activeEpisode = upcoming;
      const newIndex = releaseEpisodes.indexOf(upcoming);
      if (Math.floor(newIndex / rangeSize) !== currentRange) {
        currentRange = Math.floor(newIndex / rangeSize);
      }
      trackStreamEpisode(upcoming.episode);
      playEpisode(upcoming);
      renderOnlineEpisodes();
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
    }

    onlineTab.addEventListener("click", () => selectPlayerMode("online"));
    kodikTab.addEventListener("click", () => selectPlayerMode("kodik"));
    trailerTab.addEventListener("click", () => selectPlayerMode("trailer"));
    openKodikButton.addEventListener("click", () => selectPlayerMode("kodik"));
    watchTrailerButton.addEventListener("click", () => selectPlayerMode("trailer"));
    qualitySelect.addEventListener("change", () => {
      if (activeEpisode) {
        persistProgress(true);
        playEpisode(activeEpisode);
      }
    });
    cinemaButton.addEventListener("click", () => setCinema(!isCinemaOn()));
    nextButton.addEventListener("click", nextEpisode);
    skipButton.addEventListener("click", () => {
      if (!Number.isFinite(onlineVideo.duration)) return;
      onlineVideo.currentTime = Math.min(onlineVideo.duration - 1, onlineVideo.currentTime + 85);
      updateOverlays();
    });

    onlineVideo.addEventListener("timeupdate", () => {
      updateOverlays();
      const currentHour = new Date().getHours();
      if (!nightWatchRecorded && (currentHour >= 22 || currentHour < 5)) {
        nightWatchRecorded = true;
        animeStorage.setMeta("nightWatch", true);
      }
      persistProgress(false);
    });
    onlineVideo.addEventListener("durationchange", updateOverlays);
    onlineVideo.addEventListener("loadedmetadata", updateOverlays);
    onlineVideo.addEventListener("pause", () => persistProgress(true));
    onlineVideo.addEventListener("ended", () => {
      if (activeEpisode && releaseEpisodes.length) {
        const index = releaseEpisodes.indexOf(activeEpisode);
        if (index !== -1 && index < releaseEpisodes.length - 1) {
          nextEpisode();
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
          document.exitFullscreen().catch(() => {});
        } else if (player.requestFullscreen) {
          player.requestFullscreen().catch(() => {});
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

    tabs.append(onlineTab, kodikTab, trailerTab);
    playerTopbar.append(playerIdentity, tabs);
    onlinePanel.append(
      onlineMessage,
      noReleasePanel,
      qualityLabel,
      onlineStage,
      onlineEpisodeRangeTabs,
      onlineEpisodeGrid
    );
    kodikPanel.append(kodikForm, kodikHint, kodikMessage, kodikVoiceSelect, kodikFrameBox);
    player.append(playerTopbar, onlinePanel, kodikPanel, trailerPanel);
    modalOnlineEpisodeRenderer = renderOnlineEpisodes;

    if (typeof window.findAnilibriaReleases !== "function") {
      showNoRelease();
    } else {
      Promise.resolve(relatedInfoPromise).then(() => window.findAnilibriaReleases(anime)).then(async releases => {
        if (modalPlayer !== player) return;
        if (typeof onReleases === "function") onReleases(releases);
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
    const heading = document.createElement("h3");
    heading.textContent = "Сезоны";
    const buttons = document.createElement("div");
    buttons.className = "watch-season-list";
    const seasonEntries = new Map();
    const formatLabels = {
      TV: "Сериал",
      MOVIE: "Фильм",
      OVA: "OVA",
      ONA: "ONA",
      SPECIAL: "Спецвыпуск"
    };

    function addEntry(entry, kind) {
      const key = entry.malId
        ? `mal-${entry.malId}`
        : (entry.anilistId || entry.id
          ? `anilist-${entry.anilistId || entry.id}`
          : `title-${normalizePlayerTitle(entry.title)}-${entry.year || ""}`);
      const existing = seasonEntries.get(key);
      if (existing) {
        if (kind === "release") existing.release = entry;
        if (kind === "relation") existing.relation = entry;
        return;
      }
      seasonEntries.set(key, {
        anime: entry,
        relation: kind === "relation" ? entry : null,
        release: kind === "release" ? entry : null
      });
    }

    function render(releases) {
      addEntry(anime, "current");
      (Array.isArray(anime.relations) ? anime.relations : []).forEach(relation => addEntry({
        id: relation.id,
        anilistId: relation.anilistId || relation.id,
        malId: relation.idMal,
        title: relation.title,
        year: relation.year,
        format: relation.format,
        episodes: relation.episodes,
        image: relation.image
      }, "relation"));
      (Array.isArray(releases) ? releases : []).forEach(release => addEntry(release, "release"));
      buttons.replaceChildren();
      const entries = Array.from(seasonEntries.values()).sort((left, right) =>
        (left.anime.year || 0) - (right.anime.year || 0) ||
        String(left.anime.title).localeCompare(String(right.anime.title), "ru")
      );
      entries.forEach(entry => {
        const seasonAnime = entry.anime;
        const isCurrent = String(seasonAnime.id) === String(anime.id) ||
          (anime.malId && String(seasonAnime.malId) === String(anime.malId));
        const button = document.createElement("button");
        button.type = "button";
        button.className = "watch-season-button";
        button.classList.toggle("active", isCurrent);
        button.disabled = isCurrent;
        button.textContent = [
          seasonAnime.title,
          seasonAnime.year,
          formatLabels[seasonAnime.format] || seasonAnime.format || "Сериал"
        ].filter(Boolean).join(" · ");
        button.addEventListener("click", async () => {
          if (isCurrent) return;
          button.disabled = true;
          const originalText = button.textContent;
          const previousAnime = activeModalAnime;
          const previousPlayer = modalPlayer;
          button.textContent = "Загрузка...";
          buttons.querySelectorAll("button").forEach(seasonButton => {
            seasonButton.disabled = true;
          });
          if (previousPlayer) {
            stopModalMedia();
            previousPlayer.hidden = true;
          }
          try {
            let relatedAnime = entry.relation
              ? await window.getAnimeById({
                anilistId: entry.relation.anilistId || entry.relation.id,
                idMal: entry.relation.idMal
              })
              : null;
            if (!relatedAnime) relatedAnime = entry.release || seasonAnime;
            if (!relatedAnime) throw new Error("Season details are unavailable");
            if (activeModalAnime !== previousAnime || !modalBackdrop.classList.contains("open")) return;
            if (!Array.isArray(relatedAnime.relations) || !relatedAnime.relations.length) {
              relatedAnime.relations = anime.relations || [];
            }
            openModal(relatedAnime);
          } catch (error) {
            console.warn("[Anime] Could not open season:", error.message);
            if (activeModalAnime === previousAnime && modalBackdrop.classList.contains("open")) {
              openModal(previousAnime);
              if (modalFeedback) modalFeedback.textContent = "Не удалось открыть выбранный сезон.";
            }
            button.disabled = false;
            button.textContent = originalText;
          }
        });
        buttons.appendChild(button);
      });
      if (entries.length === 1) {
        const empty = document.createElement("p");
        empty.className = "watch-season-empty";
        empty.textContent = "Другие сезоны не найдены.";
        buttons.appendChild(empty);
      }
    }

    section.append(heading, buttons);
    render([]);
    return { element: section, update: render };
  }

  function openModal(anime) {
    if (!modalBackdrop || !modalBody) return;
    stopModalMedia();
    activeModalAnime = anime;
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
    const renderWatchMetadata = () => {
      meta.replaceChildren();
      const studio = Array.isArray(anime.studios) ? anime.studios[0] : "";
      [
        [anime.score ? `★ ${Number(anime.score).toFixed(1)}` : "", "rating"],
        [anime.year, "year"],
        [anime.type, "format"],
        [anime.status, "status"],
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
        tag.textContent = genre;
        genres.appendChild(tag);
      });
      synopsis.textContent = anime.synopsis || "Описание отсутствует.";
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
    const trailerLink = makeExternalLink(anime.trailerUrl, "YouTube");
    const malLink = makeExternalLink(anime.malUrl, "Открыть на MAL");
    if (trailerLink) externalLinks.appendChild(trailerLink);
    if (malLink) externalLinks.appendChild(malLink);

    const seasons = createSeasonsSection(anime);
    const characters = createCharactersSection(anime);
    const relatedInfoPromise = enrichAnimeRelations(anime);
    relatedInfoPromise.then(() => {
      if (activeModalAnime === anime) {
        renderWatchMetadata();
        seasons.update([]);
        characters.update();
      }
    });
    const player = createModalPlayer(anime, seasons.update, relatedInfoPromise);
    details.append(title, meta, genres, synopsis, actions);
    if (externalLinks.childElementCount) details.appendChild(externalLinks);
    details.appendChild(seasons.element);
    heroLayout.append(poster, details);
    hero.appendChild(heroLayout);
    modalFeedback = document.createElement("p");
    modalFeedback.className = "watch-feedback";
    modalFeedback.setAttribute("aria-live", "polite");
    modalBody.append(hero, player, characters.element, modalFeedback);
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

  function makeCard(anime) {
    const card = document.createElement("div");
    card.className = "card";
    card.tabIndex = 0;
    card.dataset.animeId = String(anime.id);
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Подробнее: ${anime.title}`);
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
      image.src = posterUrl;
      image.alt = anime.title;
      image.loading = "lazy";
      image.decoding = "async";
      image.onerror = () => image.remove();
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
    posterTitle.textContent = anime.title;
    const posterMeta = document.createElement("div");
    posterMeta.className = "poster-meta";
    const episodeLabel = isMovie(anime)
      ? "Фильм"
      : (anime.episodes ? `${anime.episodes} сер.` : "Сериал");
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
    data.forEach(anime => grid.appendChild(makeCard(anime)));
  }

  function renderNewsTicker(items) {
    if (!newsTicker || !newsTickerBody) return;
    const titles = Array.isArray(items) ? items : [];
    tickerAnime = titles.find(anime =>
      anime && anime.status === "Выходит" && Number(anime.latestEpisode) > 0
    ) || titles.find(anime => anime && anime.status === "Выходит") || null;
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
    if (savedEntry) return savedEntry.anime;
    const knownAnime = catalogData.concat(window.FALLBACK_ANIME || []).find(anime =>
      String(anime.id) === String(progress.id) ||
      String(anime.malId || "") === String(progress.id)
    );
    if (knownAnime) return knownAnime;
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
      const option = catalogGenre.options[catalogGenre.selectedIndex];
      activeFilters.push({ key: "genreId", label: `Жанр: ${option.textContent}` });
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
        if (filter.key === "genreId") catalogGenre.value = "";
        if (filter.key === "status") catalogStatus.value = "";
        catalogSort.value = catalogState.sort;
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
    return (Array.isArray(data) ? data : []).filter(anime =>
      (!genreName || (Array.isArray(anime.genres) && anime.genres.includes(genreName))) &&
      (!catalogState.status || anime.status === catalogState.status)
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
    catalogGenre.value = "";
    catalogStatus.value = "";
    catalogSort.value = "score";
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
    return anime && (anime.type === "Фильм" || anime.type === "Movie");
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

  function showAchievementToast(achievement) {
    if (!toastRegion) return;
    const toast = document.createElement("div");
    toast.className = "toast achievement-toast";
    const icon = document.createElement("span");
    icon.className = "achievement-toast-icon";
    icon.appendChild(makeAchievementIcon(achievement.icon));
    const text = document.createElement("div");
    text.className = "achievement-toast-copy";
    const heading = document.createElement("strong");
    heading.textContent = "Достижение открыто";
    const name = document.createElement("span");
    name.textContent = achievement.name;
    const description = document.createElement("small");
    description.textContent = achievement.description;
    text.append(heading, name, description);
    toast.append(icon, text);
    toastRegion.appendChild(toast);
    window.setTimeout(() => toast.classList.add("toast-leaving"), 3700);
    window.setTimeout(() => toast.remove(), 4000);
  }

  function syncAchievements(silent) {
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
      savedIds.forEach(id => {
        const achievement = achievements.find(item => item.id === id);
        if (achievement) showAchievementToast(achievement);
      });
    }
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
      rankBadge.title = `${metrics.xp} XP`;
      rankBadge.setAttribute("aria-label", `Ранг ${currentRank.name}, ${metrics.xp} XP`);
    }
    if (rankName) rankName.textContent = currentRank.name;
    if (xpLabel) xpLabel.textContent = `${metrics.xp} XP`;
    if (progress) {
      progress.setAttribute("aria-valuemax", String(progressRange));
      progress.setAttribute("aria-valuenow", String(progressValue));
      progress.setAttribute("aria-valuetext", nextRank
        ? `${metrics.xp - currentRank.xp} из ${progressRange} XP`
        : "Максимальный ранг достигнут");
    }
    if (progressFill) progressFill.style.width = `${progressPercent}%`;
    if (rankCaption) {
      rankCaption.textContent = nextRank
        ? `До ранга «${nextRank.name}»: ${nextRank.xp - metrics.xp} XP`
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
    refreshCardBadges();
    renderMyList();
    renderContinueWatching();
    syncModalListControls();
    if (modalOnlineEpisodeRenderer) modalOnlineEpisodeRenderer();
    if (!syncingAchievements) {
      syncAchievements(Boolean(event.detail && event.detail.source === "import"));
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
    pickGenre.value = "";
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
  renderProfile();
  setHeroBanner(window.FALLBACK_ANIME[0]);
  renderSkeletons(nowAiringGrid, 12);
  renderSkeletons(popularGrid, 12);
  renderSkeletons(classicsGrid, 12);

  function fillHomeCollection(items, fallback) {
    const collection = [];
    const seen = new Set();
    (Array.isArray(items) ? items : []).concat(fallback).forEach(anime => {
      if (!anime || seen.has(String(anime.id))) return;
      seen.add(String(anime.id));
      collection.push(anime);
    });
    return collection.slice(0, 12);
  }

  (async () => {
    let nowData = window.FALLBACK_ANIME.slice(0, 12);
    let popularData = window.FALLBACK_ANIME.slice(0, 12);
    const classicsFallback = window.FALLBACK_ANIME.slice()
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
      uniqueByTitle.set(anime.title.toLowerCase(), anime);
    });
    catalogData = Array.from(uniqueByTitle.values());
    renderContinueWatching();
    if (!catalogState.query && !catalogState.genreId && !catalogState.status) {
      renderCatalog(catalogData);
    }
  })();
});
