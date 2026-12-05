// storage.js — Состояние приложения и резервные копии
(function() {
  const STORAGE_KEY = "kitsunehub_state_v1";
  const STATUSES = ["Смотрю", "Хочу посмотреть", "Посмотрел"];
  let state = createEmptyState();
  let initialized = false;

  function createEmptyState() {
    return {
      list: Object.create(null),
      meta: {
        usedRoulette: false,
        exportedBackup: false,
        unlockedAchievements: [],
        watchProgress: Object.create(null),
        bestStreak: 0,
        episodeStreak: 0,
        lastEpisodeAt: "",
        nightWatch: false,
        fateChosen: false,
        cinemaUsed: false
      }
    };
  }

  function isObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function isValidScore(value) {
    return value === null ||
      (typeof value === "number" && Number.isFinite(value) &&
        value >= 1 && value <= 10 && Number.isInteger(value * 2));
  }

  function isValidEntry(key, entry) {
    if (!isObject(entry) || !isObject(entry.anime)) return false;
    if (entry.anime.id === undefined || entry.anime.id === null) return false;
    if (typeof entry.anime.id !== "string" && typeof entry.anime.id !== "number") return false;
    if (typeof entry.anime.id === "number" && !Number.isFinite(entry.anime.id)) return false;
    if (typeof entry.anime.id === "string" && !entry.anime.id) return false;
    if (String(entry.anime.id) !== key || typeof entry.anime.title !== "string" ||
        !entry.anime.title.trim()) return false;
    if (STATUSES.indexOf(entry.status) === -1) return false;
    if (!Number.isInteger(entry.watchedEpisodes) || entry.watchedEpisodes < 0) return false;
    if (typeof entry.anime.episodes === "number" && entry.anime.episodes > 0 &&
        entry.watchedEpisodes > entry.anime.episodes) return false;
    if (!isValidScore(entry.userScore)) return false;
    if (entry.note !== undefined && typeof entry.note !== "string") return false;
    return typeof entry.updatedAt === "string" && entry.updatedAt.length > 0;
  }

  function isValidProgress(entry) {
    if (!isObject(entry)) return false;
    if (!Number.isInteger(entry.episode) || entry.episode < 1) return false;
    if (typeof entry.time !== "number" || !Number.isFinite(entry.time) || entry.time < 0) return false;
    if (typeof entry.duration !== "number" || !Number.isFinite(entry.duration) || entry.duration < 0) return false;
    if (typeof entry.title !== "string" || !entry.title.trim()) return false;
    return typeof entry.updatedAt === "string" && entry.updatedAt.length > 0;
  }

  function isValidState(value) {
    if (!isObject(value) || !isObject(value.list) || !isObject(value.meta)) return false;
    if (typeof value.meta.usedRoulette !== "boolean" ||
        typeof value.meta.exportedBackup !== "boolean" ||
        !Array.isArray(value.meta.unlockedAchievements) ||
        !value.meta.unlockedAchievements.every(item => typeof item === "string")) return false;
    const meta = value.meta;
    if (meta.watchProgress !== undefined) {
      if (!isObject(meta.watchProgress)) return false;
      if (!Object.keys(meta.watchProgress).every(key => isValidProgress(meta.watchProgress[key]))) return false;
    }
    if (meta.bestStreak !== undefined && (!Number.isInteger(meta.bestStreak) || meta.bestStreak < 0)) return false;
    if (meta.episodeStreak !== undefined && (!Number.isInteger(meta.episodeStreak) || meta.episodeStreak < 0)) return false;
    if (meta.lastEpisodeAt !== undefined && typeof meta.lastEpisodeAt !== "string") return false;
    if (meta.nightWatch !== undefined && typeof meta.nightWatch !== "boolean") return false;
    if (meta.fateChosen !== undefined && typeof meta.fateChosen !== "boolean") return false;
    if (meta.cinemaUsed !== undefined && typeof meta.cinemaUsed !== "boolean") return false;
    return Object.keys(value.list).every(key => isValidEntry(key, value.list[key]));
  }

  function notify(message) {
    document.dispatchEvent(new CustomEvent("animehub:notification", {
      detail: { message: message }
    }));
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function cloneState() {
    const copy = clone(state);
    copy.list = Object.assign(Object.create(null), copy.list);
    return copy;
  }

  function emitChange(source) {
    const detail = cloneState();
    detail.source = source || "mutation";
    document.dispatchEvent(new CustomEvent("animehub:storagechange", {
      detail: detail
    }));
  }

  function normalizeState(value) {
    const normalized = createEmptyState();
    const meta = value.meta;
    normalized.meta.usedRoulette = meta.usedRoulette;
    normalized.meta.exportedBackup = meta.exportedBackup;
    normalized.meta.unlockedAchievements = meta.unlockedAchievements.slice();
    normalized.meta.watchProgress = Object.create(null);
    if (isObject(meta.watchProgress)) {
      Object.keys(meta.watchProgress).forEach(key => {
        normalized.meta.watchProgress[key] = clone(meta.watchProgress[key]);
      });
    }
    normalized.meta.bestStreak = Number.isInteger(meta.bestStreak) && meta.bestStreak > 0 ? meta.bestStreak : 0;
    normalized.meta.episodeStreak = Number.isInteger(meta.episodeStreak) && meta.episodeStreak > 0 ? meta.episodeStreak : 0;
    normalized.meta.lastEpisodeAt = typeof meta.lastEpisodeAt === "string" ? meta.lastEpisodeAt : "";
    normalized.meta.nightWatch = meta.nightWatch === true;
    normalized.meta.fateChosen = meta.fateChosen === true;
    normalized.meta.cinemaUsed = meta.cinemaUsed === true;
    Object.keys(value.list).forEach(key => {
      const entry = value.list[key];
      normalized.list[key] = {
        anime: clone(entry.anime),
        status: entry.status,
        watchedEpisodes: entry.watchedEpisodes,
        userScore: entry.userScore,
        note: typeof entry.note === "string" ? entry.note : "",
        updatedAt: entry.updatedAt
      };
    });
    return normalized;
  }

  function ensureLoaded() {
    if (initialized) return;
    initialized = true;
    let stored;
    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      state = createEmptyState();
      console.warn("[Storage] Could not read saved state:", error.message);
      notify("Браузер не разрешил прочитать локальные данные.");
      return;
    }
    if (stored === null) {
      state = createEmptyState();
      return;
    }
    try {
      const parsed = JSON.parse(stored);
      if (!isValidState(parsed)) throw new Error("Invalid saved state");
      state = normalizeState(parsed);
    } catch (error) {
      state = createEmptyState();
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch (removeError) {
        console.warn("[Storage] Could not remove invalid saved state:", removeError.message);
      }
      console.warn("[Storage] Saved state was reset:", error.message);
      notify("Локальные данные были повреждены и сброшены.");
    }
  }

  function persist() {
    ensureLoaded();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.warn("[Storage] Could not save state:", error.message);
      notify("Не удалось сохранить изменения в браузере.");
      return false;
    }
  }

  function getState() {
    ensureLoaded();
    return cloneState();
  }

  function getAnime(id) {
    ensureLoaded();
    const entry = state.list[String(id)];
    return entry ? clone(entry) : null;
  }

  function setAnimeStatus(anime, status) {
    ensureLoaded();
    if (!isObject(anime) || anime.id === undefined || anime.id === null ||
        (typeof anime.id !== "string" && typeof anime.id !== "number") ||
        (typeof anime.id === "number" && !Number.isFinite(anime.id)) ||
        (typeof anime.id === "string" && !anime.id) ||
        typeof anime.title !== "string" || !anime.title.trim() ||
        STATUSES.indexOf(status) === -1) {
      notify("Не удалось обновить аниме: некорректные данные.");
      return false;
    }

    let animeCopy;
    try {
      animeCopy = clone(anime);
    } catch (error) {
      notify("Не удалось сохранить данные этого аниме.");
      return false;
    }

    const key = String(animeCopy.id);
    const previous = state.list[key];
    const episodes = typeof animeCopy.episodes === "number" && animeCopy.episodes > 0
      ? animeCopy.episodes
      : null;
    let watchedEpisodes = previous ? previous.watchedEpisodes : 0;
    if (status === "Посмотрел" && episodes !== null) watchedEpisodes = episodes;
    if (episodes !== null && watchedEpisodes > episodes) watchedEpisodes = episodes;

    state.list[key] = {
      anime: animeCopy,
      status: status,
      watchedEpisodes: watchedEpisodes,
      userScore: previous ? previous.userScore : null,
      note: previous && typeof previous.note === "string" ? previous.note : "",
      updatedAt: new Date().toISOString()
    };
    const saved = persist();
    emitChange();
    return saved;
  }

  function setStatus(id, status) {
    ensureLoaded();
    const entry = state.list[String(id)];
    if (!entry || STATUSES.indexOf(status) === -1) {
      notify("Не удалось изменить статус аниме.");
      return false;
    }
    entry.status = status;
    if (status === "Посмотрел" && typeof entry.anime.episodes === "number" && entry.anime.episodes > 0) {
      entry.watchedEpisodes = entry.anime.episodes;
    }
    entry.updatedAt = new Date().toISOString();
    const saved = persist();
    emitChange();
    return saved;
  }

  function setWatchedEpisodes(id, count) {
    ensureLoaded();
    const entry = state.list[String(id)];
    if (!entry || !Number.isInteger(count) || count < 0 ||
        (typeof entry.anime.episodes === "number" && entry.anime.episodes > 0 &&
          count > entry.anime.episodes)) {
      notify("Укажите целое число серий в допустимом диапазоне.");
      return false;
    }
    entry.watchedEpisodes = count;
    entry.updatedAt = new Date().toISOString();
    const saved = persist();
    emitChange();
    return saved;
  }

  function setNote(id, note) {
    ensureLoaded();
    const entry = state.list[String(id)];
    if (!entry || typeof note !== "string") {
      notify("Не удалось сохранить личную заметку.");
      return false;
    }
    entry.note = note;
    entry.updatedAt = new Date().toISOString();
    const saved = persist();
    emitChange();
    return saved;
  }

  function setUserScore(id, score) {
    ensureLoaded();
    const entry = state.list[String(id)];
    if (!entry || !isValidScore(score)) {
      notify("Оценка должна быть от 1 до 10 с шагом 0,5.");
      return false;
    }
    entry.userScore = score;
    entry.updatedAt = new Date().toISOString();
    const saved = persist();
    emitChange();
    return saved;
  }

  function removeAnime(id) {
    ensureLoaded();
    const key = String(id);
    if (!Object.prototype.hasOwnProperty.call(state.list, key)) return false;
    delete state.list[key];
    const saved = persist();
    emitChange();
    return saved;
  }

  function setMeta(key, value) {
    ensureLoaded();
    const booleanKeys = ["usedRoulette", "exportedBackup", "nightWatch", "fateChosen", "cinemaUsed"];
    if (booleanKeys.indexOf(key) === -1 || typeof value !== "boolean") {
      notify("Не удалось обновить настройки состояния.");
      return false;
    }
    state.meta[key] = value;
    const saved = persist();
    emitChange();
    return saved;
  }

  function saveWatchProgress(animeId, progress) {
    ensureLoaded();
    const key = String(animeId);
    if (!key || !isObject(progress) ||
        !Number.isInteger(progress.episode) || progress.episode < 1 ||
        typeof progress.time !== "number" || !Number.isFinite(progress.time) || progress.time < 0 ||
        typeof progress.title !== "string" || !progress.title.trim()) {
      return false;
    }
    const duration = typeof progress.duration === "number" && Number.isFinite(progress.duration) && progress.duration > 0
      ? progress.duration
      : 0;
    state.meta.watchProgress[key] = {
      episode: progress.episode,
      time: Math.max(0, progress.time),
      duration: duration,
      title: progress.title.trim(),
      image: typeof progress.image === "string" ? progress.image : "",
      totalEpisodes: typeof progress.totalEpisodes === "number" && progress.totalEpisodes > 0
        ? Math.floor(progress.totalEpisodes)
        : null,
      updatedAt: new Date().toISOString()
    };
    const saved = persist();
    emitChange("progress");
    return saved;
  }

  function getWatchProgress(animeId) {
    ensureLoaded();
    const entry = state.meta.watchProgress[String(animeId)];
    return entry ? clone(entry) : null;
  }

  function getAllWatchProgress() {
    ensureLoaded();
    return Object.keys(state.meta.watchProgress).map(key => {
      const progress = clone(state.meta.watchProgress[key]);
      progress.id = key;
      return progress;
    }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  function clearWatchProgress(animeId) {
    ensureLoaded();
    const key = String(animeId);
    if (!Object.prototype.hasOwnProperty.call(state.meta.watchProgress, key)) return false;
    delete state.meta.watchProgress[key];
    const saved = persist();
    emitChange("progress");
    return saved;
  }

  function recordEpisodeStreak() {
    ensureLoaded();
    const previous = state.meta.lastEpisodeAt ? new Date(state.meta.lastEpisodeAt).getTime() : 0;
    const now = Date.now();
    const withinWindow = previous && (now - previous) <= 6 * 60 * 60 * 1000;
    state.meta.episodeStreak = withinWindow ? state.meta.episodeStreak + 1 : 1;
    state.meta.lastEpisodeAt = new Date(now).toISOString();
    if (state.meta.episodeStreak > state.meta.bestStreak) {
      state.meta.bestStreak = state.meta.episodeStreak;
    }
    const saved = persist();
    emitChange("streak");
    return saved ? state.meta.bestStreak : 0;
  }

  function getMeta() {
    ensureLoaded();
    return clone(state.meta);
  }

  function unlockAchievement(id) {
    ensureLoaded();
    if (typeof id !== "string" || !id) return false;
    if (state.meta.unlockedAchievements.indexOf(id) === -1) {
      state.meta.unlockedAchievements.push(id);
      const saved = persist();
      emitChange();
      return saved;
    }
    return true;
  }

  function readFile(file) {
    if (!file || typeof file !== "object") {
      return Promise.reject(new Error("Выберите файл резервной копии."));
    }
    if (typeof file.text === "function") return file.text();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error || new Error("Не удалось прочитать файл."));
      reader.readAsText(file);
    });
  }

  function exportData() {
    ensureLoaded();
    state.meta.exportedBackup = true;
    persist();
    emitChange();
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "kitsunehub-backup.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify("Резервная копия скачана.");
      return true;
    } catch (error) {
      console.warn("[Storage] Could not export backup:", error.message);
      notify("Не удалось скачать резервную копию.");
      return false;
    }
  }

  async function importData(file) {
    ensureLoaded();
    try {
      const parsed = JSON.parse(await readFile(file));
      if (!isValidState(parsed)) throw new Error("Структура файла не соответствует резервной копии KitsuneHub.");
      state = normalizeState(parsed);
      const saved = persist();
      emitChange("import");
      if (!saved) return false;
      notify("Резервная копия успешно загружена.");
      return true;
    } catch (error) {
      console.warn("[Storage] Backup import failed:", error.message);
      notify(`Не удалось загрузить резервную копию: ${error.message}`);
      return false;
    }
  }

  window.AnimeStorage = {
    getState: getState,
    getAnime: getAnime,
    setAnimeStatus: setAnimeStatus,
    setStatus: setStatus,
    setWatchedEpisodes: setWatchedEpisodes,
    setNote: setNote,
    setUserScore: setUserScore,
    removeAnime: removeAnime,
    setMeta: setMeta,
    getMeta: getMeta,
    saveWatchProgress: saveWatchProgress,
    getWatchProgress: getWatchProgress,
    getAllWatchProgress: getAllWatchProgress,
    clearWatchProgress: clearWatchProgress,
    recordEpisodeStreak: recordEpisodeStreak,
    unlockAchievement: unlockAchievement,
    exportData: exportData,
    importData: importData
  };
  window.exportData = exportData;
  window.importData = importData;
})();