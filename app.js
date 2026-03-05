
// API elegida: TheMealDB
// - Aleatorio: https://www.themealdb.com/api/json/v1/1/random.php
// - Lookup por ID: https://www.themealdb.com/api/json/v1/1/lookup.php?i=ID

const PLACEHOLDER_IMG = "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%221200%22%20height%3D%22675%22%20viewBox%3D%220%200%201200%20675%22%3E%0A%3Cdefs%3E%0A%20%20%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20x2%3D%221%22%20y1%3D%220%22%20y2%3D%220%22%3E%0A%20%20%20%20%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23e9ecef%22/%3E%0A%20%20%20%20%3Cstop%20offset%3D%2250%25%22%20stop-color%3D%22%23f8f9fa%22/%3E%0A%20%20%20%20%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23e9ecef%22/%3E%0A%20%20%3C/linearGradient%3E%0A%3C/defs%3E%0A%3Crect%20width%3D%221200%22%20height%3D%22675%22%20fill%3D%22url%28%23g%29%22/%3E%0A%3Cg%20fill%3D%22%23adb5bd%22%20font-family%3D%22Arial%2C%20Helvetica%2C%20sans-serif%22%20font-size%3D%2244%22%3E%0A%20%20%3Ctext%20x%3D%2250%25%22%20y%3D%2250%25%22%20dominant-baseline%3D%22middle%22%20text-anchor%3D%22middle%22%3ECargando%20imagen%E2%80%A6%3C/text%3E%0A%3C/g%3E%0A%3C/svg%3E";
let imageLoadToken = 0;

function loadMealImage(url, altText) {
  
  const token = ++imageLoadToken;

  
  mealImg.classList.add("img-loading");
  mealImg.src = PLACEHOLDER_IMG;
  mealImg.alt = altText || "Imagen del plato";

  if (!url) {
    mealImg.classList.remove("img-loading");
    return;
  }

  const img = new Image();
  img.onload = () => {
    if (token !== imageLoadToken) return;
    mealImg.src = url;
    mealImg.classList.remove("img-loading");
  };
  img.onerror = () => {
    if (token !== imageLoadToken) return;
    mealImg.src = PLACEHOLDER_IMG;
    mealImg.classList.remove("img-loading");
  };
  img.src = url;
}

const API_RANDOM = "https://www.themealdb.com/api/json/v1/1/random.php";
const API_LOOKUP = (id) => `https://www.themealdb.com/api/json/v1/1/lookup.php?i=${encodeURIComponent(id)}`;

const LS_KEY = "favorites";

// DOM
const loader = document.querySelector("#loader");
const message = document.querySelector("#message");

const btnRandom = document.querySelector("#btnRandom");
const btnToggleFav = document.querySelector("#btnToggleFav");

const mealDetail = document.querySelector("#mealDetail");
const mealImg = document.querySelector("#mealImg");
const mealId = document.querySelector("#mealId");
const mealName = document.querySelector("#mealName");
const mealCategory = document.querySelector("#mealCategory");
const ingredientsUl = document.querySelector("#ingredients");
const instructionsP = document.querySelector("#instructions");

const favList = document.querySelector("#favList");
const favEmpty = document.querySelector("#favEmpty");
const favCount = document.querySelector("#favCount");

// Estado
let currentMeal = null;
let favorites = [];

function setLoading(isLoading) {
  loader.hidden = !isLoading;
  
  btnRandom.disabled = isLoading;
  btnToggleFav.disabled = isLoading || !currentMeal;
}

function setMessage(text, kind = "info") {
  
  message.textContent = text || "";
  message.dataset.kind = kind;
}

function safeParseFavorites(raw) {
  
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];

    return arr
      .filter((x) => x && typeof x === "object")
      .map((x) => ({
        id: String(x.id ?? "").trim(),
        nombre: String(x.nombre ?? "").trim(),
      }))
      .filter((x) => x.id && x.nombre);
  } catch {
    return [];
  }
}

function loadFavorites() {
  const raw = localStorage.getItem(LS_KEY);
  favorites = raw ? safeParseFavorites(raw) : [];
}

function saveFavorites() {
  
  const minimal = favorites.map((f) => ({ id: String(f.id), nombre: String(f.nombre) }));
  localStorage.setItem(LS_KEY, JSON.stringify(minimal));
}

function isFavorite(id) {
  return favorites.some((f) => String(f.id) === String(id));
}

function toggleCurrentFavorite() {
  if (!currentMeal) return;

  const id = String(currentMeal.idMeal);
  const nombre = String(currentMeal.strMeal);

  if (isFavorite(id)) {
    favorites = favorites.filter((f) => String(f.id) !== id);
    saveFavorites();
    renderFavorites();
    updateFavButton();
    return;
  }

  
  favorites.push({ id, nombre });
  saveFavorites();
  renderFavorites();
  updateFavButton();
}

function updateFavButton() {
  if (!currentMeal) {
    btnToggleFav.disabled = true;
    btnToggleFav.textContent = "☆ Guardar en favoritos";
    return;
  }

  const fav = isFavorite(currentMeal.idMeal);
  btnToggleFav.disabled = false;
  btnToggleFav.textContent = fav ? "★ Eliminar de favoritos" : "☆ Guardar en favoritos";
}

function renderFavorites() {
  favList.innerHTML = "";

  favCount.textContent = String(favorites.length);
  favEmpty.hidden = favorites.length !== 0;

  favorites.forEach((f) => {
    const li = document.createElement("li");
    li.className = "fav-item";

    li.innerHTML = `
      <div>
        <div class="fav-name">${escapeHtml(f.nombre)}</div>
        <div class="muted" style="font-size:12px; margin-top:4px;">ID: ${escapeHtml(f.id)}</div>
      </div>
      <button class="btn icon-btn" type="button" data-view="${escapeAttr(f.id)}">Ver</button>
      <button class="btn icon-btn" type="button" data-del="${escapeAttr(f.id)}">Eliminar</button>
    `;

    li.querySelector("[data-view]").addEventListener("click", async () => {
      await loadMealById(f.id);
      
      document.querySelector("#detailTitle").scrollIntoView({ behavior: "smooth", block: "start" });
    });

    li.querySelector("[data-del]").addEventListener("click", () => {
      favorites = favorites.filter((x) => String(x.id) !== String(f.id));
      saveFavorites();
      renderFavorites();
      updateFavButton();
    });

    favList.appendChild(li);
  });
}

function extractIngredients(meal) {
  
  const out = [];

  for (let i = 1; i <= 20; i += 1) {
    const ing = String(meal[`strIngredient${i}`] || "").trim();
    const mea = String(meal[`strMeasure${i}`] || "").trim();
    if (!ing) continue;

    out.push({ ingredient: ing, measure: mea || "—" });
  }

  return out;
}

function renderMeal(meal) {
  currentMeal = meal;
  mealDetail.hidden = false;

  loadMealImage(meal.strMealThumb || "", meal.strMeal ? `Imagen de ${meal.strMeal}` : "Imagen del plato");

  mealId.textContent = meal.idMeal || "—";
  mealName.textContent = meal.strMeal || "—";
  mealCategory.textContent = meal.strCategory || "—";

  instructionsP.textContent = meal.strInstructions || "—";

  const ings = extractIngredients(meal);
  ingredientsUl.innerHTML = "";

  ings.forEach(({ ingredient, measure }) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="ing">${escapeHtml(ingredient)}</span>
      <span class="mea">${escapeHtml(measure)}</span>
    `;
    ingredientsUl.appendChild(li);
  });

  updateFavButton();
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

async function loadRandomMeal() {
  setMessage("", "info");
  setLoading(true);

  try {
    const data = await fetchJson(API_RANDOM);
    const meal = data?.meals?.[0];

    if (!meal) {
      throw new Error("Respuesta sin resultados");
    }

    renderMeal(meal);
  } catch (err) {
    mealDetail.hidden = true;
    currentMeal = null;
    updateFavButton();

    
    setMessage(
      "No se pudo cargar el plato. Revisa tu conexión e inténtalo de nuevo.",
      "error"
    );
    console.error(err);
  } finally {
    setLoading(false);
  }
}

async function loadMealById(id) {
  setMessage("", "info");
  setLoading(true);

  try {
    const data = await fetchJson(API_LOOKUP(id));
    const meal = data?.meals?.[0];

    if (!meal) {
      throw new Error("Respuesta sin resultados");
    }

    renderMeal(meal);
  } catch (err) {
    mealDetail.hidden = true;
    currentMeal = null;
    updateFavButton();

    setMessage(
      "No se pudo cargar el detalle del favorito. Intenta de nuevo.",
      "error"
    );
    console.error(err);
  } finally {
    setLoading(false);
  }
}


function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(str) {
  
  return escapeHtml(str);
}


btnRandom.addEventListener("click", loadRandomMeal);
btnToggleFav.addEventListener("click", toggleCurrentFavorite);


(function init() {
  loadFavorites();
  renderFavorites();
  loadRandomMeal();
})();
