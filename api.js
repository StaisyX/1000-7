// api.js — AniList GraphQL API with Jikan and local fallbacks

// Словарь перевода жанров и статусов с английского на русский
window.JIKAN_TRANSLATIONS = {
  "Currently Airing": "Онгоинг",
  "Finished Airing": "Вышел",
  "Not yet aired": "Анонс",
  "Action": "Экшен",
  "Adventure": "Приключения",
  "Avant Garde": "Авангард",
  "Award Winning": "Отмеченный наградами",
  "Boys Love": "Сёнен-ай",
  "Comedy": "Комедия",
  "Drama": "Драма",
  "Ecchi": "Этти",
  "Fantasy": "Фэнтези",
  "Girls Love": "Юри",
  "Gourmet": "Гурман",
  "Harem": "Гарем",
  "Hentai": "Хентай",
  "Historical": "Исторический",
  "Horror": "Ужасы",
  "Isekai": "Исекай",
  "Josei": "Дзёсэй",
  "Kids": "Для детей",
  "Love Polygon": "Любовный многоугольник",
  "Mahou Shoujo": "Махо-сёдзё",
  "Martial Arts": "Боевые искусства",
  "Mecha": "Меха",
  "Military": "Военное",
  "Music": "Музыка",
  "Mystery": "Детектив",
  "Parody": "Пародия",
  "Police": "Полиция",
  "Psychological": "Психологический",
  "Reverse Harem": "Обратный гарем",
  "Romance": "Романтика",
  "Samurai": "Самураи",
  "School": "Школа",
  "Sci-Fi": "Фантастика",
  "Seinen": "Сэйнэн",
  "Shoujo": "Сёдзё",
  "Shounen": "Сёнэн",
  "Slice of Life": "Повседневность",
  "Space": "Космос",
  "Sports": "Спорт",
  "Strategy Game": "Стратегия",
  "Super Power": "Сверхспособности",
  "Supernatural": "Сверхъестественное",
  "Survival": "Выживание",
  "Suspense": "Саспенс",
  "Thriller": "Триллер",
  "Vampire": "Вампиры",
  "Workplace": "Работа"
};

const ANIME_FORMAT_LABELS = {
  TV: "Сериал",
  MOVIE: "Фильм",
  OVA: "OVA",
  ONA: "ONA",
  SPECIAL: "Спешл",
  TV_SHORT: "Короткометражка"
};

const ANIME_STATUS_LABELS = {
  RELEASING: "Онгоинг",
  FINISHED: "Вышел",
  NOT_YET_RELEASED: "Анонс",
  CANCELLED: "Отменён",
  HIATUS: "На паузе",
  "Currently Airing": "Онгоинг",
  "Finished Airing": "Вышел",
  "Not yet aired": "Анонс",
  ongoing: "Онгоинг",
  released: "Вышел",
  anons: "Анонс",
  "Выходит": "Онгоинг",
  "Завершено": "Вышел",
  "Анонсировано": "Анонс"
};

const ANIME_SEASON_LABELS = {
  WINTER: "Зима",
  SPRING: "Весна",
  SUMMER: "Лето",
  FALL: "Осень"
};

window.getAnimeFormatLabel = function(anime) {
  const value = typeof anime === "string" ? anime : anime && (anime.format || anime.type);
  const key = String(value || "").toUpperCase();
  if (ANIME_FORMAT_LABELS[key]) return ANIME_FORMAT_LABELS[key];
  if (key === "MOVIE") return ANIME_FORMAT_LABELS.MOVIE;
  return value === "Фильм" || value === "Сериал" || value === "OVA" ||
    value === "ONA" || value === "Спешл" || value === "Короткометражка"
    ? value
    : ANIME_FORMAT_LABELS.TV;
};

window.getAnimeStatusLabel = function(value) {
  return ANIME_STATUS_LABELS[value] || value || "";
};

window.getAnimeSeasonLabel = function(value) {
  return ANIME_SEASON_LABELS[value] || value || "";
};

window.getAnimeGenreLabel = function(value) {
  return window.JIKAN_TRANSLATIONS[value] || value || "";
};

// Обратный маппинг статусов для параметров запроса к Jikan API
window.JIKAN_STATUS_REVERSE = {
  "Онгоинг": "airing",
  "Вышел": "complete",
  "Анонс": "upcoming",
  "Выходит": "airing",
  "Завершено": "complete",
  "Анонсировано": "upcoming"
};

window.JIKAN_GENRE_NAMES_BY_ID = {
  1: "Экшен",
  2: "Приключения",
  4: "Комедия",
  7: "Детектив",
  8: "Драма",
  10: "Фэнтези",
  22: "Романтика",
  24: "Фантастика",
  36: "Повседневность",
  37: "Сверхъестественное"
};

// Мини-словарь из 20 популярных русских запросов для поиска
window.JIKAN_RU_QUERIES = {
  "атака титанов": "Attack on Titan",
  "магическая битва": "Jujutsu Kaisen",
  "черный клевер": "Black Clover",
  "чёрный клевер": "Black Clover",
  "токийский гуль": "Tokyo Ghoul",
  "стальной алхимик братство": "Fullmetal Alchemist: Brotherhood",
  "стальной алхимик": "Fullmetal Alchemist",
  "стальной алхимик: братство": "Fullmetal Alchemist: Brotherhood",
  "хантер": "Hunter x Hunter",
  "наруто": "Naruto",
  "ван пис": "One Piece",
  "тетрадь смерти": "Death Note",
  "клинок": "Demon Slayer",
  "человек бензопила": "Chainsaw Man",
  "фрирен": "Frieren",
  "берсерк": "Berserk",
  "фуллметал": "Fullmetal Alchemist",
  "мой герой": "My Hero Academia",
  "геройская академия": "My Hero Academia",
  "евангелион": "Evangelion",
  "стайнс гейт": "Steins Gate",
  "стэймс гейт": "Steins Gate",
  "психо пасс": "Psycho Pass",
  "ваш покой": "Violet Evergarden",
  "виолет эвергарден": "Violet Evergarden"
};

// Очередь запросов, чтобы выдерживать интервал и при быстром поиске.
let _lastApiCall = 0;
let _apiRequestQueue = Promise.resolve();

const SHIKIMORI_RUSSIAN_CACHE_KEY = "kitsunehub_shikimori_russian_v1";
const SHIKIMORI_DETAILS_CACHE_KEY = "kitsunehub_shikimori_details_v1";
const SHIKIMORI_ROLES_CACHE_KEY = "kitsunehub_shikimori_roles_v1";
const _russianTitleCache = Object.create(null);
const _russianTitleRequests = new Map();
const _shikimoriDetailsCache = Object.create(null);
const _shikimoriRolesCache = Object.create(null);
const _shikimoriRequests = new Map();
const SHIKIMORI_CACHE_TTL = 30 * 24 * 60 * 60 * 1000;
let _lastShikimoriRequest = 0;
let _shikimoriRequestQueue = Promise.resolve();

function throttleShikimoriRequest() {
  const queuedRequest = _shikimoriRequestQueue.then(async () => {
    const delay = Math.max(0, 650 - (Date.now() - _lastShikimoriRequest));
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    _lastShikimoriRequest = Date.now();
  });
  _shikimoriRequestQueue = queuedRequest.catch(() => {});
  return queuedRequest;
}

try {
  const cachedRussianTitles = window.localStorage.getItem(SHIKIMORI_RUSSIAN_CACHE_KEY);
  const parsedRussianTitles = cachedRussianTitles ? JSON.parse(cachedRussianTitles) : null;
  if (parsedRussianTitles && typeof parsedRussianTitles === "object" &&
      !Array.isArray(parsedRussianTitles)) {
    Object.keys(parsedRussianTitles).forEach(id => {
      if (/^\d+$/.test(id) && typeof parsedRussianTitles[id] === "string" &&
          parsedRussianTitles[id].trim()) {
        _russianTitleCache[id] = parsedRussianTitles[id].trim();
      }
    });
  }
} catch (error) {
  console.warn("[Shikimori] Russian title cache read failed:", error.message);
}

function loadShikimoriCache(cacheKey, target) {
  try {
    const raw = window.localStorage.getItem(cacheKey);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return;
    Object.keys(parsed).forEach(id => {
      const entry = parsed[id];
      if (/^\d+$/.test(id) && entry && typeof entry === "object" &&
          Number.isFinite(entry.timestamp) && Date.now() - entry.timestamp < SHIKIMORI_CACHE_TTL) {
        target[id] = entry;
      }
    });
  } catch (error) {
    console.warn("[Shikimori] data cache read failed:", error.message);
  }
}

loadShikimoriCache(SHIKIMORI_DETAILS_CACHE_KEY, _shikimoriDetailsCache);
loadShikimoriCache(SHIKIMORI_ROLES_CACHE_KEY, _shikimoriRolesCache);

function persistShikimoriCache(cacheKey, cache) {
  const cachedIds = Object.keys(cache).sort((left, right) =>
    cache[left].timestamp - cache[right].timestamp
  );
  while (cachedIds.length > 80) {
    delete cache[cachedIds.shift()];
  }
  try {
    window.localStorage.setItem(cacheKey, JSON.stringify(cache));
  } catch (error) {
    console.warn("[Shikimori] data cache write failed:", error.message);
  }
}

function cleanAnimeDescription(value) {
  return String(value || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\[(character|anime|url)=([^\]]*)\]([\s\S]*?)\[\/\1\]/gi, "$3")
    .replace(/\[url\]([\s\S]*?)\[\/url\]/gi, "$1")
    .replace(/\[\/?[a-z][a-z0-9_-]*(?:=[^\]]*)?\]/gi, "")
    .replace(/\[[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\s　-]+\]/gu, "")
    .replace(/\(\s*(?:source|источник)\s*:[^)]*\)/gi, "")
    .replace(/\bNote:\s*[\s\S]*$/i, "")
    .replace(/\bПримечание:\s*[\s\S]*$/i, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchShikimoriCached(kind, malId) {
  const id = String(malId);
  const cache = kind === "details" ? _shikimoriDetailsCache : _shikimoriRolesCache;
  const storageKey = kind === "details" ? SHIKIMORI_DETAILS_CACHE_KEY : SHIKIMORI_ROLES_CACHE_KEY;
  const cached = cache[id];
  if (cached && Date.now() - cached.timestamp < SHIKIMORI_CACHE_TTL) return cached.data;
  const requestKey = `${kind}:${id}`;
  if (_shikimoriRequests.has(requestKey)) return _shikimoriRequests.get(requestKey);

  const request = (async function() {
    const suffix = kind === "details" ? "" : "/roles";
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);
    let response;
    try {
      response = await fetch(`https://shikimori.one/api/animes/${id}${suffix}`, {
        headers: { Accept: "application/json" },
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeoutId);
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (kind === "details" && (!data || typeof data !== "object" || Array.isArray(data))) {
      throw new Error("Shikimori returned invalid anime details");
    }
    if (kind === "roles" && !Array.isArray(data)) {
      throw new Error("Shikimori returned invalid character roles");
    }
    cache[id] = { timestamp: Date.now(), data: data };
    persistShikimoriCache(storageKey, cache);
    return data;
  })().finally(() => _shikimoriRequests.delete(requestKey));
  _shikimoriRequests.set(requestKey, request);
  return request;
}

function normalizeShikimoriCharacterRoles(roles, currentCharacters) {
  if (!Array.isArray(roles)) return null;
  const existingCharacters = Array.isArray(currentCharacters) ? currentCharacters : [];
  return roles.map(entry => {
    const character = entry && entry.character;
    if (!character) return null;
    const russianName = String(character.russian || character.name || "").trim();
    if (!russianName) return null;
    const aliases = [character.name, character.russian].filter(Boolean).map(normalizeTitle);
    const matched = existingCharacters.find(current => {
      const currentAliases = [current && current.name, current && current.russian]
        .filter(Boolean).map(normalizeTitle);
      return currentAliases.some(alias => aliases.includes(alias));
    });
    const imagePath = character.image && (
      character.image.original || character.image.preview || character.image.x96
    );
    let image = null;
    if (typeof imagePath === "string" && imagePath) {
      try {
        image = new URL(imagePath, "https://shikimori.one").href;
      } catch (error) {
        image = null;
      }
    }
    const characterRoles = Array.isArray(entry.roles) ? entry.roles : [];
    return {
      id: matched && matched.id || character.id || null,
      name: russianName,
      russian: character.russian || null,
      titleEn: character.name || null,
      aliases: aliases,
      image: image || matched && matched.image || null,
      role: characterRoles.some(role => String(role).toLowerCase() === "main")
        ? "MAIN"
        : "SUPPORTING"
    };
  }).filter(character => character && character.image);
}

function normalizeAnimeStatus(value) {
  return window.getAnimeStatusLabel(value) || "Вышел";
}

function normalizeAnimeFormat(value) {
  const key = String(value || "").toUpperCase();
  if (ANIME_FORMAT_LABELS[key]) return ANIME_FORMAT_LABELS[key];
  const shikimoriKinds = {
    TV: "TV",
    MOVIE: "MOVIE",
    OVA: "OVA",
    ONA: "ONA",
    SPECIAL: "SPECIAL",
    TV_SHORT: "TV_SHORT"
  };
  return ANIME_FORMAT_LABELS[shikimoriKinds[key]] || "Сериал";
}

function isCyrillicTitle(value) {
  return typeof value === "string" && /\p{Script=Cyrillic}/u.test(value);
}

function saveRussianTitleCache() {
  const ids = Object.keys(_russianTitleCache);
  ids.slice(0, Math.max(0, ids.length - 1000)).forEach(id => {
    delete _russianTitleCache[id];
  });
  try {
    window.localStorage.setItem(SHIKIMORI_RUSSIAN_CACHE_KEY, JSON.stringify(_russianTitleCache));
  } catch (error) {
    console.warn("[Shikimori] Russian title cache write failed:", error.message);
  }
}

function rememberRussianTitle(malId, title) {
  const id = Number(malId);
  if (!Number.isSafeInteger(id) || id <= 0 ||
      typeof title !== "string" || !title.trim()) return;
  _russianTitleCache[String(id)] = title.trim();
  saveRussianTitleCache();
}

window.applyCachedRussianTitle = function(anime) {
  if (!anime || typeof anime !== "object") return anime;
  const malId = Number(anime.malId || anime.idMal);
  if (!Number.isSafeInteger(malId) || malId <= 0) return anime;
  const russianTitle = anime.russian || anime.titleRussian || _russianTitleCache[String(malId)];
  if (typeof russianTitle === "string" && russianTitle.trim()) {
    anime.russian = russianTitle.trim();
    anime.titleRussian = russianTitle.trim();
    anime.title = russianTitle.trim();
  }
  return anime;
};

async function fetchRussianTitleBatch(malIds) {
  const url = new URL("https://shikimori.one/api/animes");
  url.searchParams.set("ids", malIds.join(","));
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  let response;
  try {
    await throttleShikimoriRequest();
    response = await fetch(url.href, {
      headers: { Accept: "application/json" },
      signal: controller.signal
    });
  } finally {
    clearTimeout(timeoutId);
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const results = await response.json();
  if (!Array.isArray(results)) throw new Error("Shikimori returned an invalid response");
  results.forEach(item => rememberRussianTitle(item && item.id, item && item.russian));
}

window.enrichRussianTitles = async function(items) {
  const list = (Array.isArray(items) ? items : [items]).filter(item =>
    item && typeof item === "object"
  );
  const idsToRequest = new Set();
  list.forEach(anime => {
    window.applyCachedRussianTitle(anime);
    const malId = Number(anime.malId || anime.idMal);
    if (!Number.isSafeInteger(malId) || malId <= 0) return;
    const id = String(malId);
    if (anime.russian || anime.titleRussian) {
      rememberRussianTitle(malId, anime.russian || anime.titleRussian);
      return;
    }
    if (isCyrillicTitle(anime.title)) {
      rememberRussianTitle(malId, anime.title);
      window.applyCachedRussianTitle(anime);
      return;
    }
    if (!_russianTitleCache[id]) idsToRequest.add(id);
  });

  const newIds = Array.from(idsToRequest).filter(id => !_russianTitleRequests.has(id));
  const pendingRequests = Array.from(idsToRequest)
    .filter(id => _russianTitleRequests.has(id))
    .map(id => _russianTitleRequests.get(id));
  for (let index = 0; index < newIds.length; index += 50) {
    const batch = newIds.slice(index, index + 50);
    const request = fetchRussianTitleBatch(batch)
      .catch(error => {
        console.warn("[Shikimori] Russian title lookup failed:", error.message);
      })
      .finally(() => {
        batch.forEach(id => _russianTitleRequests.delete(id));
      });
    batch.forEach(id => _russianTitleRequests.set(id, request));
    pendingRequests.push(request);
  }
  await Promise.all(pendingRequests);
  list.forEach(anime => window.applyCachedRussianTitle(anime));
  return Array.isArray(items) ? list : (list[0] || null);
};

function getNormalizedShikimoriAnimeData(anime, details, roles) {
  const localizedGenres = Array.isArray(details && details.genres)
    ? details.genres.map(genre => {
      const name = genre && (genre.russian || genre.name);
      return window.getAnimeGenreLabel(name);
    }).filter(Boolean)
    : [];
  return {
    title: details && (details.russian || null),
    synopsis: cleanAnimeDescription(details && details.description),
    genres: localizedGenres,
    format: details && normalizeAnimeFormat(details.kind),
    status: details && normalizeAnimeStatus(details.status),
    year: details && getYearFromDate(details.aired_on || details.released_on),
    characters: roles === null ? null : normalizeShikimoriCharacterRoles(roles, anime.characters)
  };
}

function applyShikimoriAnimeData(anime, details, roles) {
  if (!anime || !details && !Array.isArray(roles)) return anime;
  const localized = getNormalizedShikimoriAnimeData(anime, details, roles);
  const malId = Number(anime.malId || anime.idMal);
  if (localized.title) {
    anime.russian = localized.title;
    anime.titleRussian = localized.title;
    anime.title = localized.title;
    rememberRussianTitle(malId, localized.title);
  }
  if (localized.synopsis) {
    anime.synopsisRussian = localized.synopsis;
    anime.synopsis = localized.synopsis;
  } else if (anime.synopsis) {
    anime.synopsis = cleanAnimeDescription(anime.synopsis) || "Описание отсутствует.";
  }
  if (localized.genres.length) anime.genres = localized.genres;
  if (localized.format) {
    anime.type = localized.format;
    anime.format = String(details.kind || anime.format || "TV").toUpperCase();
  }
  if (localized.status) anime.status = localized.status;
  if (localized.year) anime.year = localized.year;
  if (localized.characters && localized.characters.length) anime.characters = localized.characters;
  return anime;
}

window.applyCachedShikimoriAnime = function(anime) {
  if (!anime || typeof anime !== "object") return anime;
  const malId = Number(anime.malId || anime.idMal);
  if (!Number.isSafeInteger(malId) || malId <= 0) return anime;
  const id = String(malId);
  const details = _shikimoriDetailsCache[id] && _shikimoriDetailsCache[id].data;
  const roles = _shikimoriRolesCache[id] && _shikimoriRolesCache[id].data;
  if (details || Array.isArray(roles)) applyShikimoriAnimeData(anime, details, roles);
  return anime;
};

window.enrichShikimoriAnime = async function(anime) {
  if (!anime || typeof anime !== "object") return anime;
  const malId = Number(anime.malId || anime.idMal);
  if (!Number.isSafeInteger(malId) || malId <= 0) return anime;
  const [details, roles] = await Promise.all([
    fetchShikimoriCached("details", malId).catch(error => {
      console.warn("[Shikimori] Anime details lookup failed:", error.message);
      return null;
    }),
    fetchShikimoriCached("roles", malId).catch(error => {
      console.warn("[Shikimori] Character roles lookup failed:", error.message);
      return null;
    })
  ]);
  return applyShikimoriAnimeData(anime, details, roles);
};

function parseRuntimeMinutes(value) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
  if (typeof value !== "string") return null;
  const hours = value.match(/(\d+)\s*(?:h|hr|hour)/i);
  const minutes = value.match(/(\d+)\s*min/i);
  const total = (hours ? Number(hours[1]) * 60 : 0) + (minutes ? Number(minutes[1]) : 0);
  return total > 0 ? total : null;
}

const ANILIST_MEDIA_FIELDS = `
  id
  idMal
  title { romaji english native }
  coverImage { extraLarge large }
  bannerImage
  averageScore
  episodes
  duration
  season
  seasonYear
  format
  status
  genres
  description
  nextAiringEpisode {
    episode
    airingAt
  }
  trailer { id site }
  relations {
    edges {
      relationType
      node {
        id
        idMal
        title { romaji english }
        format
        seasonYear
        episodes
        coverImage { medium }
      }
    }
  }
`;

const ANILIST_MEDIA_DETAIL_FIELDS = `
  ${ANILIST_MEDIA_FIELDS}
  characters(sort: [ROLE, RELEVANCE], perPage: 8) {
    edges {
      role
      node {
        id
        name { full }
        image { large }
      }
    }
  }
  studios(isMain: true) {
    nodes {
      name
    }
  }
`;

function buildAniListRequest(input) {
  const definitions = ["$page: Int!", "$perPage: Int!", "$sort: [MediaSort!]!"];
  const args = ["type: ANIME", "isAdult: false", "sort: $sort"];
  const variables = {
    page: input.page,
    perPage: input.perPage,
    sort: input.sort
  };

  if (input.search) {
    definitions.push("$search: String!");
    args.push("search: $search");
    variables.search = input.search;
  }
  if (Array.isArray(input.genreIn) && input.genreIn.length) {
    definitions.push("$genreIn: [String!]!");
    args.push("genre_in: $genreIn");
    variables.genreIn = input.genreIn;
  }
  if (input.status) {
    definitions.push("$status: MediaStatus!");
    args.push("status: $status");
    variables.status = input.status;
  }
  if (input.season) {
    definitions.push("$season: MediaSeason!");
    args.push("season: $season");
    variables.season = input.season;
  }
  if (input.seasonYear) {
    definitions.push("$seasonYear: Int!");
    args.push("seasonYear: $seasonYear");
    variables.seasonYear = input.seasonYear;
  }

  return {
    query: `query (${definitions.join(", ")}) { Page(page: $page, perPage: $perPage) { pageInfo { hasNextPage } media(${args.join(", ")}) { ${ANILIST_MEDIA_FIELDS} } } }`,
    variables: variables
  };
}

const ANILIST_GENRES_BY_JIKAN_ID = {
  1: "Action",
  2: "Adventure",
  4: "Comedy",
  7: "Mystery",
  8: "Drama",
  10: "Fantasy",
  22: "Romance",
  24: "Sci-Fi",
  36: "Slice of Life",
  37: "Supernatural"
};

const ANILIST_STATUSES_BY_RUSSIAN = {
  "Онгоинг": "RELEASING",
  "Вышел": "FINISHED",
  "Анонс": "NOT_YET_RELEASED",
  "Выходит": "RELEASING",
  "Завершено": "FINISHED",
  "Анонсировано": "NOT_YET_RELEASED"
};

const ANILIST_STATUS_LABELS = {
  RELEASING: "Онгоинг",
  FINISHED: "Вышел",
  NOT_YET_RELEASED: "Анонс",
  CANCELLED: "Отменён",
  HIATUS: "На паузе"
};

function getCurrentAniListSeason(date) {
  const month = (date || new Date()).getMonth();
  if (month < 3) return "WINTER";
  if (month < 6) return "SPRING";
  if (month < 9) return "SUMMER";
  return "FALL";
}

function getStableAnimeId(malId, fallbackAnime, apiId) {
  const storage = window.AnimeStorage;
  const savedFallback = fallbackAnime && storage && storage.getAnime(fallbackAnime.id);
  if (savedFallback) return fallbackAnime.id;
  const savedMalId = malId && storage && storage.getAnime(malId);
  if (savedMalId) return malId;
  return fallbackAnime ? fallbackAnime.id : (malId || `anilist-${apiId}`);
}

async function fetchAniList(variables) {
  const cacheKey = `anilist_v3_${JSON.stringify(variables)}`;
  const request = buildAniListRequest(variables);
  try {
    const cached = window.sessionStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed.timestamp && Date.now() - parsed.timestamp < 3600000) {
        return parsed.data;
      }
    }
  } catch (error) {
    console.warn("[AniList] cache read failed:", error.message);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  let response;
  try {
    await throttleShikimoriRequest();
    response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(request),
      signal: controller.signal
    });
  } finally {
    clearTimeout(timeoutId);
  }

  const json = await response.json();
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  if (json.errors && json.errors.length) {
    throw new Error(json.errors.map(error => error.message).join("; "));
  }
  const page = json.data && json.data.Page;
  if (!page || !Array.isArray(page.media)) {
    throw new Error("AniList returned an invalid response");
  }

  try {
    window.sessionStorage.setItem(cacheKey, JSON.stringify({
      data: page,
      timestamp: Date.now()
    }));
  } catch (error) {
    console.warn("[AniList] cache write failed:", error.message);
  }

  return page;
}

window.normalizeAniListAnime = function(item) {
  if (!item) return null;
  const titles = item.title || {};
  const format = item.format || "TV";
  const parsedMalId = Number(item.idMal);
  const malId = Number.isSafeInteger(parsedMalId) && parsedMalId > 0 ? parsedMalId : null;
  const fallbackAnime = malId && Array.isArray(window.FALLBACK_ANIME)
    ? window.FALLBACK_ANIME.find(anime => Number(anime.malId) === malId)
    : null;
  const trailerId = item.trailer && item.trailer.id ? String(item.trailer.id).trim() : "";
  const isYouTubeTrailer = item.trailer && String(item.trailer.site).toLowerCase() === "youtube";
  const allowedRelationTypes = ["PREQUEL", "SEQUEL", "SIDE_STORY", "PARENT"];
  const allowedRelationFormats = ["TV", "TV_SHORT", "MOVIE", "OVA", "ONA"];
  const description = cleanAnimeDescription(item.description) || "Описание отсутствует.";
  const nextAiring = item.nextAiringEpisode || null;
  const latestEpisode = nextAiring && Number.isFinite(nextAiring.episode) && nextAiring.episode > 1
    ? nextAiring.episode - 1
    : null;

  const anime = {
    id: getStableAnimeId(malId, fallbackAnime, item.id),
    malId: malId,
    anilistId: item.id || null,
    title: fallbackAnime
      ? fallbackAnime.title
      : (titles.english || titles.romaji || titles.native || "Без названия"),
    titleEn: titles.english || null,
    titleRomaji: titles.romaji || null,
    russian: fallbackAnime && isCyrillicTitle(fallbackAnime.title) ? fallbackAnime.title : null,
    titleRussian: fallbackAnime && isCyrillicTitle(fallbackAnime.title) ? fallbackAnime.title : null,
    year: item.seasonYear || null,
    season: item.season || null,
    seasonLabel: window.getAnimeSeasonLabel(item.season),
    type: normalizeAnimeFormat(format),
    format: format,
    episodes: item.episodes || null,
    duration: parseRuntimeMinutes(item.duration) || (fallbackAnime && fallbackAnime.duration) || null,
    latestEpisode: latestEpisode,
    nextEpisode: nextAiring && Number.isFinite(nextAiring.episode) ? nextAiring.episode : null,
    status: ANILIST_STATUS_LABELS[item.status] || "Вышел",
    score: item.averageScore ? item.averageScore / 10 : 0,
    genres: Array.isArray(item.genres)
      ? item.genres.map(window.getAnimeGenreLabel)
      : [],
    moods: [],
    image: item.coverImage && (item.coverImage.extraLarge || item.coverImage.large) || null,
    bannerImage: item.bannerImage || null,
    synopsis: description,
    trailerUrl: isYouTubeTrailer && trailerId
      ? `https://www.youtube.com/watch?v=${encodeURIComponent(trailerId)}`
      : null,
    trailerEmbedUrl: isYouTubeTrailer && trailerId
      ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailerId)}?autoplay=0`
      : null,
    malUrl: malId ? `https://myanimelist.net/anime/${malId}` : null,
    relations: item.relations && Array.isArray(item.relations.edges)
      ? item.relations.edges
        .filter(edge => edge && allowedRelationTypes.indexOf(edge.relationType) !== -1 &&
          edge.node && allowedRelationFormats.indexOf(edge.node.format) !== -1)
        .map(edge => ({
          relationType: edge.relationType,
          id: edge.node.id,
          anilistId: edge.node.id,
          idMal: edge.node.idMal || null,
          title: edge.node.title && (edge.node.title.english || edge.node.title.romaji) || "Без названия",
          format: edge.node.format,
          year: edge.node.seasonYear || null,
          episodes: edge.node.episodes || null,
          image: edge.node.coverImage && edge.node.coverImage.medium || null
        }))
      : [],
    characters: item.characters && Array.isArray(item.characters.edges)
      ? item.characters.edges
        .filter(edge => edge && edge.node && edge.node.name && edge.node.name.full)
        .map(edge => ({
          id: edge.node.id || null,
          name: edge.node.name.full,
          image: edge.node.image && edge.node.image.large || null,
          role: edge.role || "SUPPORTING"
        }))
      : null,
    studios: item.studios && Array.isArray(item.studios.nodes)
      ? item.studios.nodes.map(studio => studio && studio.name).filter(Boolean)
      : null
  };
  return window.applyCachedRussianTitle(anime);
};

const SEQUEL_TITLE_PATTERN =
  /\b(?:season\s*(?:[2-9]|\d{2,})|(?:2nd|3rd|[4-9]th)\s+season|part\s*(?:[2-9]|\d{2,})|final\s+season)\b/i;

window.isAnimeFranchiseSequel = function(anime) {
  if (!anime || typeof anime !== "object") return false;
  const titles = [anime.title, anime.titleEn, anime.titleRomaji].filter(Boolean);
  if (titles.some(title => SEQUEL_TITLE_PATTERN.test(String(title)))) return true;
  return Array.isArray(anime.relations) && anime.relations.some(relation =>
    relation && relation.relationType === "PREQUEL" && relation.format === "TV"
  );
};

window.cleanAnimeDisplayTitle = function(value) {
  const cleaned = String(value || "")
    .replace(/^(?:season\s*1|1st\s+season)\s*[:–—-]\s*/i, "")
    .replace(/\s*(?:[-:–—]\s*)?(?:\(?season\s*1\)?|\(?1st\s+season\)?|\(?part\s*1\)?)\s*$/i, "")
    .replace(/[\s:–—-]+$/g, "")
    .trim();
  return /^re:zero\s*[-–—]\s*starting life in another world-?$/i.test(cleaned)
    ? "Re:ZERO"
    : cleaned;
};

function filterBaseAnime(items) {
  return (Array.isArray(items) ? items : []).filter(anime =>
    anime && !window.isAnimeFranchiseSequel(anime)
  );
}

async function fetchAniListMediaById(id, idField) {
  const variableName = idField === "idMal" ? "malId" : "anilistId";
  const query = `query ($${variableName}: Int!) { Media(${idField}: $${variableName}, type: ANIME) { ${ANILIST_MEDIA_DETAIL_FIELDS} } }`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  let response;
  try {
    response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query: query, variables: { [variableName]: id } }),
      signal: controller.signal
    });
  } finally {
    clearTimeout(timeoutId);
  }

  const json = await response.json();
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  if (json.errors && json.errors.length) {
    throw new Error(json.errors.map(error => error.message).join("; "));
  }
  return json.data && json.data.Media || null;
}

window.getAnimeById = async function(idOrAnime) {
  const isObject = idOrAnime !== null && typeof idOrAnime === "object";
  const anilistId = isObject
    ? Number(idOrAnime.anilistId || idOrAnime.id)
    : Number(idOrAnime);
  const malId = isObject ? Number(idOrAnime.malId || idOrAnime.idMal) : NaN;
  const attempts = [];
  if (Number.isInteger(anilistId) && anilistId > 0) attempts.push([anilistId, "id"]);
  if (Number.isInteger(malId) && malId > 0) attempts.push([malId, "idMal"]);

  for (const attempt of attempts) {
    try {
      const item = await fetchAniListMediaById(attempt[0], attempt[1]);
      if (item) return window.enrichRussianTitles(window.normalizeAniListAnime(item));
    } catch (error) {
      console.warn("[AniList] related title request failed:", error.message);
    }
  }
  return null;
};

const _franchiseSeasonCache = new Map();

function getFranchiseAnimeKey(anime) {
  const anilistId = Number(anime && anime.anilistId);
  if (Number.isSafeInteger(anilistId) && anilistId > 0) return `anilist-${anilistId}`;
  const malId = Number(anime && (anime.malId || anime.idMal));
  if (Number.isSafeInteger(malId) && malId > 0) return `mal-${malId}`;
  const id = Number(anime && anime.id);
  if (Number.isSafeInteger(id) && id > 0) return `id-${id}`;
  return anime && anime.id ? `id-${anime.id}` : "";
}

window.getFranchiseSeasons = function(anime) {
  if (!anime || typeof anime !== "object") return Promise.resolve([]);
  const cacheKey = getFranchiseAnimeKey(anime);
  if (!cacheKey) return Promise.resolve([]);
  if (_franchiseSeasonCache.has(cacheKey)) return _franchiseSeasonCache.get(cacheKey);

  const request = (async function() {
    let start = anime;
    if ((!Array.isArray(start.relations) || !start.relations.length) &&
        (start.anilistId || start.malId) && typeof window.getAnimeById === "function") {
      const detailed = await window.getAnimeById({
        anilistId: start.anilistId,
        idMal: start.malId
      });
      if (detailed) start = detailed;
    }

    const allowedFormats = new Set(["TV", "TV_SHORT", "ONA"]);
    const visited = new Set();
    const startKey = getFranchiseAnimeKey(start);
    if (startKey) visited.add(startKey);

    function relationKey(relation) {
      return getFranchiseAnimeKey({
        anilistId: relation.anilistId || relation.id,
        malId: relation.idMal
      });
    }

    async function walk(direction) {
      const found = [];
      let current = start;
      for (let step = 0; step < 10; step += 1) {
        const relation = (Array.isArray(current.relations) ? current.relations : []).find(item =>
          item && item.relationType === direction && allowedFormats.has(item.format) &&
          relationKey(item) && !visited.has(relationKey(item))
        );
        if (!relation) break;

        const key = relationKey(relation);
        visited.add(key);
        let next = typeof window.getAnimeById === "function"
          ? await window.getAnimeById({
            anilistId: relation.anilistId || relation.id,
            idMal: relation.idMal
          })
          : null;
        if (!next) {
          next = {
            id: relation.id || relation.anilistId || relation.idMal,
            anilistId: relation.anilistId || relation.id || null,
            malId: Number(relation.idMal) || null,
            title: relation.title || "Без названия",
            year: relation.year || null,
            format: relation.format || "TV",
            image: relation.image || null,
            relations: []
          };
        }
        found.push(next);
        current = next;
      }
      return found;
    }

    const previousSeasons = await walk("PREQUEL");
    const nextSeasons = await walk("SEQUEL");
    const ordered = previousSeasons.reverse().concat(start, nextSeasons);
    const unique = [];
    const included = new Set();
    ordered.forEach(item => {
      const key = getFranchiseAnimeKey(item);
      if (!key || included.has(key)) return;
      included.add(key);
      unique.push(item);
    });

    const orderedSeasons = unique
      .map((item, index) => ({ anime: item, order: index }))
      .sort((left, right) => {
        const leftYear = left.anime.year == null ? NaN : Number(left.anime.year);
        const rightYear = right.anime.year == null ? NaN : Number(right.anime.year);
        if (Number.isFinite(leftYear) && Number.isFinite(rightYear) && leftYear !== rightYear) {
          return leftYear - rightYear;
        }
        return left.order - right.order;
      });
    let seasonNumber = 0;
    let previousPartGroup = "";
    const seasons = orderedSeasons.map(entry => {
      const title = String(entry.anime.title || "");
      const partMatch = title.match(/\s*(?:[-:–—]\s*)?\(?part\s*([1-9]\d*)\)?\s*$/i);
      const partGroup = title.replace(/\s*(?:[-:–—]\s*)?\(?part\s*[1-9]\d*\)?\s*$/i, "")
        .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      if (partGroup !== previousPartGroup) {
        seasonNumber += 1;
        previousPartGroup = partGroup;
      }
      return Object.assign({}, entry.anime, {
        seasonNumber: seasonNumber,
        partNumber: partMatch ? Number(partMatch[1]) : null
      });
    });

    await window.enrichRussianTitles(seasons);
    seasons.forEach(season => {
      const seasonKey = getFranchiseAnimeKey(season);
      if (seasonKey) _franchiseSeasonCache.set(seasonKey, Promise.resolve(seasons));
    });
    return seasons;
  })();

  const cachedRequest = request.catch(error => {
    _franchiseSeasonCache.delete(cacheKey);
    throw error;
  });
  _franchiseSeasonCache.set(cacheKey, cachedRequest);
  return cachedRequest;
};

// Пауза между запросами (450мс)
function _throttle() {
  const queuedRequest = _apiRequestQueue.then(async () => {
    const delay = Math.max(0, 450 - (Date.now() - _lastApiCall));
    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
    _lastApiCall = Date.now();
  });
  _apiRequestQueue = queuedRequest.catch(() => {});
  return queuedRequest;
}

// Нормализация аниме из ответа Jikan к формату FALLBACK_ANIME
window.normalizeJikanAnime = function(item) {
  if (!item) return null;
  const parsedMalId = Number(item.mal_id);
  const malId = Number.isSafeInteger(parsedMalId) && parsedMalId > 0 ? parsedMalId : null;
  const fallbackAnime = malId && Array.isArray(window.FALLBACK_ANIME)
    ? window.FALLBACK_ANIME.find(anime => Number(anime.malId) === malId)
    : null;

  // Год из нескольких возможных полей
  let year = item.year;
  if (!year && item.aired && item.aired.prop && item.aired.prop.from && item.aired.prop.from.year) {
    year = item.aired.prop.from.year;
  } else if (!year && item.aired && item.aired.from) {
    year = new Date(item.aired.from).getFullYear();
  }

  // Постер
  let image = null;
  if (item.images && item.images.jpg) {
    image = item.images.jpg.large_image_url || item.images.jpg.image_url || null;
  }

  // Жанры на русском
  const genres = [];
  if (item.genres && Array.isArray(item.genres)) {
    item.genres.forEach(g => {
      const ru = window.JIKAN_TRANSLATIONS[g.name] || g.name;
      if (!genres.includes(ru)) genres.push(ru);
    });
  }

  // Статус на русском
  const status = window.getAnimeStatusLabel(item.status) || "Вышел";
  const formatValues = {
    TV: "TV",
    Movie: "MOVIE",
    OVA: "OVA",
    ONA: "ONA",
    Special: "SPECIAL",
    "TV Special": "SPECIAL",
    "TV Short": "TV_SHORT"
  };
  const format = formatValues[item.type] || "TV";

  // Moods — эвристика на основе жанров
  const moods = [];
  if (genres.includes("Комедия") || genres.includes("Повседневность")) moods.push("laugh");
  if (genres.includes("Экшен") || genres.includes("Фэнтези") || genres.includes("Приключения")) moods.push("epic");
  if (genres.includes("Повседневность") || genres.includes("Романтика") || genres.includes("Комедия")) moods.push("relax");
  if ((item.episodes && item.episodes <= 13) || item.type === "Movie" || item.type === "OVA" || item.type === "ONA") moods.push("short");
  if (moods.length === 0) moods.push("epic");

  return {
    id: getStableAnimeId(malId, fallbackAnime, item.id || Date.now()),
    malId: malId,
    title: fallbackAnime
      ? fallbackAnime.title
      : (item.title || item.title_english || item.title_japanese || "Без названия"),
    titleEn: item.title_english || item.title || null,
    titleRomaji: item.title_japanese || null,
    year: year || null,
    type: normalizeAnimeFormat(format),
    format: format,
    episodes: item.episodes || null,
    duration: parseRuntimeMinutes(item.duration) || (fallbackAnime && fallbackAnime.duration) || null,
    status: status,
    score: item.score || 0,
    genres: genres,
    moods: moods,
    image: image,
    bannerImage: fallbackAnime ? fallbackAnime.bannerImage || null : null,
    synopsis: cleanAnimeDescription(item.synopsis || item.description) || "Описание отсутствует.",
    trailerUrl: item.trailer && item.trailer.url || null,
    trailerEmbedUrl: item.trailer && item.trailer.embed_url
      ? item.trailer.embed_url.replace("autoplay=1", "autoplay=0")
      : null,
    malUrl: item.url || (malId ? `https://myanimelist.net/anime/${malId}` : null)
  };
};

// Основная функция запроса к Jikan API с кэшированием и fallback
async function _fetchJikan(endpoint, cacheKey) {
  try {
    const cache = window.sessionStorage.getItem(cacheKey);
    if (cache) {
      const parsed = JSON.parse(cache);
      if (parsed.timestamp && Date.now() - parsed.timestamp < 3600000) { // 1 час
        return parsed.data;
      }
    }
  } catch (e) {
    console.warn("[Jikan] cache read failed:", e.message);
  }

  await _throttle();
  const url = `https://api.jikan.moe/v4${endpoint}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);
  let response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error("Rate limit (429)");
    }
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();

  try {
    window.sessionStorage.setItem(cacheKey, JSON.stringify({
      data: data,
      timestamp: Date.now()
    }));
  } catch (e) {
    console.warn("[Jikan] cache write failed:", e.message);
  }

  return data;
}

function normalizeRussianQuery(value) {
  return String(value || "").trim().toLowerCase().replace(/ё/g, "е");
}

function getYearFromDate(value) {
  const match = typeof value === "string" && value.match(/^(\d{4})/);
  return match ? Number(match[1]) : null;
}

window.normalizeShikimoriAnime = function(item) {
  if (!item || !Number.isInteger(Number(item.id)) || Number(item.id) <= 0) return null;
  const malId = Number(item.id);
  const fallbackAnime = Array.isArray(window.FALLBACK_ANIME)
    ? window.FALLBACK_ANIME.find(anime => Number(anime.malId) === malId)
    : null;
  const imagePath = item.image && item.image.original;
  let image = null;
  if (typeof imagePath === "string" && imagePath) {
    try {
      image = new URL(imagePath, "https://shikimori.one").href;
    } catch (error) {
      image = null;
    }
  }
  const genres = Array.isArray(item.genres)
    ? item.genres.map(genre => {
      const name = genre && (genre.russian || genre.name);
      return window.JIKAN_TRANSLATIONS[name] || name;
    }).filter(Boolean)
    : [];
  const format = String(item.kind || "TV").toUpperCase();
  const score = Number(item.score);
  const anime = {
    id: getStableAnimeId(malId, fallbackAnime, malId),
    malId: malId,
    title: item.russian || item.name || "Без названия",
    titleEn: item.name || null,
    titleRomaji: item.name || null,
    russian: item.russian || null,
    titleRussian: item.russian || null,
    year: getYearFromDate(item.aired_on || item.released_on),
    type: normalizeAnimeFormat(format),
    format: format,
    episodes: Number(item.episodes) > 0 ? Number(item.episodes) : null,
    duration: parseRuntimeMinutes(item.duration) || (fallbackAnime && fallbackAnime.duration) || null,
    latestEpisode: Number(item.episodes_aired) > 0 ? Number(item.episodes_aired) : null,
    status: normalizeAnimeStatus(item.status),
    score: Number.isFinite(score) ? score : 0,
    genres: genres,
    moods: [],
    image: image || (fallbackAnime && fallbackAnime.image) || null,
    bannerImage: fallbackAnime && fallbackAnime.bannerImage || null,
    synopsis: cleanAnimeDescription(item.description) || "Описание отсутствует.",
    trailerUrl: null,
    trailerEmbedUrl: null,
    malUrl: `https://myanimelist.net/anime/${malId}`,
    relations: []
  };
  if (item.russian) rememberRussianTitle(malId, item.russian);
  return window.applyCachedRussianTitle(anime);
};

async function fetchShikimoriSearch(query, page) {
  const url = new URL("https://shikimori.one/api/animes");
  url.searchParams.set("search", query);
  url.searchParams.set("limit", "16");
  url.searchParams.set("page", String(page));
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  let response;
  try {
    await throttleShikimoriRequest();
    response = await fetch(url.href, {
      headers: { Accept: "application/json" },
      signal: controller.signal
    });
  } finally {
    clearTimeout(timeoutId);
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error("Shikimori returned an invalid response");
  return data.map(window.normalizeShikimoriAnime).filter(Boolean);
}

// Получить аниме текущего сезона
window.getSeasonNow = async function() {
  const now = new Date();
  const season = getCurrentAniListSeason(now);
  const seasonYear = now.getFullYear();
  try {
    const page = await fetchAniList({
      page: 1,
      perPage: 20,
      search: null,
      genreIn: null,
      status: null,
      season: season,
      seasonYear: seasonYear,
      sort: ["POPULARITY_DESC"]
    });
    const items = filterBaseAnime(page.media.map(window.normalizeAniListAnime));
    if (items.length) return window.enrichRussianTitles(items);
    throw new Error("AniList returned no seasonal anime");
  } catch (aniListError) {
    console.warn("[AniList] season request failed; trying Jikan:", aniListError.message);
    try {
      const data = await _fetchJikan("/seasons/now?limit=20", "jikan_season_now");
      if (!data.data || !data.data.length) throw new Error("Jikan returned no seasonal anime");
      const items = filterBaseAnime(data.data.map(window.normalizeJikanAnime));
      if (!items.length) throw new Error("Jikan returned no base seasonal anime");
      return window.enrichRussianTitles(items);
    } catch (jikanError) {
      console.warn("[Jikan] season request failed; using local data:", jikanError.message);
      return window.enrichRussianTitles(filterBaseAnime(window.FALLBACK_ANIME).slice(0, 12));
    }
  }
};

// Получить популярные аниме
window.getTopAnime = async function() {
  try {
    const page = await fetchAniList({
      page: 1,
      perPage: 20,
      search: null,
      genreIn: null,
      status: null,
      season: null,
      seasonYear: null,
      sort: ["POPULARITY_DESC"]
    });
    const items = filterBaseAnime(page.media.map(window.normalizeAniListAnime));
    if (items.length) return window.enrichRussianTitles(items);
    throw new Error("AniList returned no popular anime");
  } catch (aniListError) {
    console.warn("[AniList] popular request failed; trying Jikan:", aniListError.message);
    try {
      const data = await _fetchJikan("/top/anime?limit=20&filter=bypopularity", "jikan_top_anime");
      if (!data.data || !data.data.length) throw new Error("Jikan returned no popular anime");
      const items = filterBaseAnime(data.data.map(window.normalizeJikanAnime));
      if (!items.length) throw new Error("Jikan returned no base popular anime");
      return window.enrichRussianTitles(items);
    } catch (jikanError) {
      console.warn("[Jikan] popular request failed; using local data:", jikanError.message);
      return window.enrichRussianTitles(filterBaseAnime(window.FALLBACK_ANIME).slice(0, 12));
    }
  }
};

window.getClassicsAnime = async function() {
  try {
    const page = await fetchAniList({
      page: 1,
      perPage: 20,
      search: null,
      genreIn: null,
      status: null,
      season: null,
      seasonYear: null,
      sort: ["SCORE_DESC"]
    });
    const items = filterBaseAnime(page.media.map(window.normalizeAniListAnime));
    if (items.length) return window.enrichRussianTitles(items);
    throw new Error("AniList returned no top-rated anime");
  } catch (aniListError) {
    console.warn("[AniList] classics request failed; using local data:", aniListError.message);
    return window.enrichRussianTitles(filterBaseAnime(window.FALLBACK_ANIME).slice()
      .sort((left, right) => (right.score || 0) - (left.score || 0))
      .slice(0, 20));
  }
};

window.searchFallbackAnime = function(query = "", genreId = null, status = null) {
  const lowerQuery = normalizeRussianQuery(query);
  const englishQuery = window.JIKAN_RU_QUERIES[lowerQuery];
  const genreName = window.JIKAN_GENRE_NAMES_BY_ID[genreId];
  return filterBaseAnime(window.FALLBACK_ANIME).filter(anime => {
    const titles = [anime.title, anime.titleEn, anime.titleRomaji]
      .filter(Boolean)
      .map(normalizeRussianQuery);
    const matchesQuery = !lowerQuery || titles.some(title =>
      title.includes(lowerQuery) || (englishQuery && title.includes(normalizeRussianQuery(englishQuery)))
    );
    const matchesGenre = !genreName || anime.genres.includes(genreName);
    const matchesStatus = !status ||
      window.getAnimeStatusLabel(anime.status) === window.getAnimeStatusLabel(status);
    return matchesQuery && matchesGenre && matchesStatus;
  }).map(window.applyCachedRussianTitle);
};

function normalizeAnilibriaEpisodes(list) {
  const entries = Array.isArray(list) ? list : Object.values(list || {});
  return entries.map(item => {
    const episode = Number(item && (item.episode !== undefined ? item.episode : item.ordinal));
    const hls = item && item.hls ? item.hls : {};
    if (!Number.isInteger(episode) || episode < 1) return null;
    return {
      episode: episode,
      name: item.name || `${episode} серия`,
      hls: {
        fhd: hls.fhd || item.hls_1080 || null,
        hd: hls.hd || item.hls_720 || null,
        sd: hls.sd || item.hls_480 || null
      }
    };
  }).filter(item => item && (item.hls.fhd || item.hls.hd || item.hls.sd))
    .sort((left, right) => left.episode - right.episode);
}

async function fetchAnilibriaJson(url) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 9000);
  let response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

function normalizeTitle(value) {
  return String(value || "").toLowerCase().replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
}

function cleanAnilibriaSearchQuery(value) {
  return String(value || "").replace(/×/g, "x")
    .replace(/[:\u2010-\u2015-]+/g, " ")
    .replace(/\s+/g, " ").trim();
}

function getCurrentAnilibriaTitle(release) {
  const names = release && (release.names || release.name) || {};
  return [names.main, names.ru, names.english, names.en, names.alternative, release && release.title]
    .filter(Boolean);
}

function matchesCurrentAnilibriaRelease(release, anime) {
  const releaseMalId = Number(release && (
    release.mal && release.mal.id ||
    release.shikimori && release.shikimori.id ||
    release.mal_id ||
    release.shikimori_id
  ));
  const animeMalIds = [anime && anime.malId, anime && anime.idMal]
    .map(Number).filter(value => Number.isInteger(value) && value > 0);
  if (animeMalIds.includes(releaseMalId)) return true;

  const wantedTitles = [anime && anime.title, anime && anime.titleEn, anime && anime.titleRomaji]
    .map(normalizeTitle).filter(Boolean);
  const releaseTitles = getCurrentAnilibriaTitle(release).map(normalizeTitle).filter(Boolean);
  return releaseTitles.some(title => wantedTitles.some(wanted => title === wanted));
}

function getAnilibriaResults(data) {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.data)) return data.data;
  if (data && Array.isArray(data.list)) return data.list;
  if (data && Array.isArray(data.results)) return data.results;
  return [];
}

function normalizeAnilibriaRelease(item) {
  if (!item || typeof item !== "object") return null;
  const names = item.names || item.name || {};
  const title = names.main || names.ru || item.title || names.english || names.en || "Без названия";
  const titleEn = names.english || names.en || null;
  const malId = Number(item.mal && item.mal.id || item.shikimori && item.shikimori.id ||
    item.mal_id || item.shikimori_id) || null;
  const kindValue = item.type && (item.type.value || item.type.name) || item.type || "TV";
  const kind = String(kindValue).toUpperCase();
  const posterValue = item.poster && (item.poster.src || item.poster.original || item.poster.optimized && item.poster.optimized.src) ||
    item.image && (item.image.original || item.image.src) || "";
  let image = null;
  if (posterValue) {
    try {
      image = new URL(posterValue, "https://anilibria.top").href;
    } catch (error) {
      image = null;
    }
  }

  return {
    id: malId || `anilibria-${item.id || item.code || normalizeTitle(title)}`,
    malId: malId,
    title: title,
    titleEn: titleEn,
    titleRomaji: titleEn,
    year: Number(item.year) || null,
    type: normalizeAnimeFormat(kind),
    format: kind,
    episodes: Number(item.episodes_count || item.episodes) || null,
    status: item.is_ongoing ? "Онгоинг" : "Вышел",
    score: Number(item.rating && (item.rating.average || item.rating.score) || item.score) || 0,
    genres: [],
    moods: [],
    image: image,
    bannerImage: null,
    synopsis: cleanAnimeDescription(item.description) || "Описание отсутствует.",
    trailerUrl: null,
    trailerEmbedUrl: null,
    malUrl: malId ? `https://myanimelist.net/anime/${malId}` : null,
    relations: [],
    releaseId: item.id || null,
    releaseAlias: item.alias || item.code || null,
    releaseHost: "https://anilibria.top",
    releaseEpisodes: normalizeAnilibriaEpisodes(
      item.episodes || item.player && item.player.list || item.player && item.player.playlist
    )
  };
}

async function searchAnilibriaTitles(query) {
  const cleanedQuery = cleanAnilibriaSearchQuery(query);
  if (!cleanedQuery) return [];
  const currentUrl = `https://anilibria.top/api/v1/app/search/releases?query=${encodeURIComponent(cleanedQuery)}`;
  return getAnilibriaResults(await fetchAnilibriaJson(currentUrl));
}

window.findAnilibriaReleases = async function(anime) {
  if (!anime || typeof anime !== "object") return [];
  const candidates = [anime].concat(Array.isArray(anime.relations) ? anime.relations : []);
  const searchedQueries = new Map();
  const releases = new Map();
  let searchCount = 0;

  for (const candidate of candidates) {
    const variants = [candidate.title, candidate.titleEn, candidate.titleRomaji];
    const uniqueVariants = new Set();
    let candidateMatched = false;

    for (const variant of variants) {
      const query = cleanAnilibriaSearchQuery(variant);
      const queryKey = normalizeTitle(query);
      if (!queryKey || uniqueVariants.has(queryKey)) continue;
      uniqueVariants.add(queryKey);

      let results = searchedQueries.get(queryKey);
      if (!searchedQueries.has(queryKey)) {
        if (searchCount >= 10) break;
        searchCount += 1;
        try {
          results = await searchAnilibriaTitles(query);
        } catch (error) {
          console.warn("[AniLibria] release search failed:", error.message);
          results = [];
        }
        searchedQueries.set(queryKey, results);
      }

      const matches = results.filter(item => matchesCurrentAnilibriaRelease(item, candidate));
      if (!matches.length) continue;

      candidateMatched = true;
      matches.forEach(item => {
        const normalized = normalizeAnilibriaRelease(item);
        if (!normalized) return;
        const key = String(normalized.releaseId || normalized.releaseAlias || normalized.title);
        if (!releases.has(key)) releases.set(key, normalized);
      });
      break;
    }

    if (searchCount >= 10 && !candidateMatched) break;
  }

  return Array.from(releases.values()).sort((left, right) =>
    (left.year || 0) - (right.year || 0) || left.title.localeCompare(right.title, "ru")
  );
};

window.loadAnilibriaEpisodes = async function(release) {
  if (!release || typeof release !== "object") return null;
  if (Array.isArray(release.releaseEpisodes) && release.releaseEpisodes.length) {
    return { host: release.releaseHost || "https://anilibria.top", episodes: release.releaseEpisodes };
  }
  const idOrAlias = release.releaseId || release.releaseAlias;
  if (!idOrAlias) return null;
  const details = await fetchAnilibriaJson(
    `https://anilibria.top/api/v1/anime/releases/${encodeURIComponent(idOrAlias)}`
  );
  const episodes = normalizeAnilibriaEpisodes(
    details && (details.episodes || details.player && details.player.list)
  );
  return episodes.length ? { host: "https://anilibria.top", episodes: episodes } : null;
};

window.findAnilibriaRelease = async function(anime) {
  if (!anime || typeof anime !== "object") return null;
  const releases = await window.findAnilibriaReleases(anime);
  if (!releases.length) return null;
  const selected = releases.find(release =>
    anime.malId && String(release.malId) === String(anime.malId)
  ) || releases.find(release =>
    [anime.title, anime.titleEn, anime.titleRomaji]
      .some(title => normalizeTitle(title) && normalizeTitle(title) === normalizeTitle(release.title))
  );
  if (!selected) return null;
  return window.loadAnilibriaEpisodes(selected);
};

// Поиск аниме
window.searchAnime = async function(query = "", genreId = null, status = null, page = 1) {
  const normalizedQuery = query.trim();
  const lowerQuery = normalizeRussianQuery(normalizedQuery);
  const requestedPage = Number.isInteger(page) && page > 0 ? page : 1;
  const fallbackMatches = () => window.searchFallbackAnime(normalizedQuery, genreId, status);
  const searchQuery = window.JIKAN_RU_QUERIES[lowerQuery] || normalizedQuery;
  const genreName = ANILIST_GENRES_BY_JIKAN_ID[genreId];

  if (/\p{Script=Cyrillic}/u.test(normalizedQuery)) {
    try {
      const items = filterBaseAnime(await fetchShikimoriSearch(normalizedQuery, requestedPage));
      if (items.length) {
        return {
          items: await window.enrichRussianTitles(items),
          hasNextPage: items.length === 16
        };
      }
    } catch (shikimoriError) {
      console.warn("[Shikimori] Russian search failed; trying AniList:", shikimoriError.message);
    }
  }

  try {
    const pageData = await fetchAniList({
      page: requestedPage,
      perPage: 20,
      search: searchQuery || null,
      genreIn: genreName ? [genreName] : null,
      status: ANILIST_STATUSES_BY_RUSSIAN[status] || null,
      season: null,
      seasonYear: null,
      sort: [searchQuery ? "SEARCH_MATCH" : "POPULARITY_DESC"]
    });
    const items = filterBaseAnime(pageData.media.map(window.normalizeAniListAnime));
    const enrichedItems = await window.enrichRussianTitles(items);
    return {
      items: items.length || requestedPage > 1 ? enrichedItems : fallbackMatches(),
      hasNextPage: items.length
        ? Boolean(pageData.pageInfo && pageData.pageInfo.hasNextPage)
        : false
    };
  } catch (aniListError) {
    console.warn("[AniList] search failed; trying Jikan:", aniListError.message);
    try {
      const params = ["limit=20", "sfw=true", `page=${requestedPage}`];
      if (searchQuery) params.unshift(`q=${encodeURIComponent(searchQuery)}`);
      if (status && window.JIKAN_STATUS_REVERSE[status]) {
        params.push(`status=${window.JIKAN_STATUS_REVERSE[status]}`);
      }
      if (genreId) params.push(`genres=${encodeURIComponent(genreId)}`);
      const endpoint = `/anime?${params.join("&")}`;
      const cacheKey = `jikan_search_${searchQuery}_${genreId || ""}_${status || ""}_${requestedPage}`;
      const data = await _fetchJikan(endpoint, cacheKey);
      const items = filterBaseAnime(Array.isArray(data.data)
        ? data.data.map(window.normalizeJikanAnime)
        : []);
      const enrichedItems = await window.enrichRussianTitles(items);
      return {
        items: items.length || requestedPage > 1 ? enrichedItems : fallbackMatches(),
        hasNextPage: items.length ? Boolean(data.pagination && data.pagination.has_next_page) : false
      };
    } catch (jikanError) {
      console.warn("[Jikan] search failed; using local data:", jikanError.message);
      return { items: fallbackMatches(), hasNextPage: false };
    }
  }
};