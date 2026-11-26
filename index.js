
// ======================================
// ELEMENTS
// ======================================

const menuButton = document.querySelector("#menu-button");
const sidebar = document.querySelector("#sidebar");

const homeLink = document.querySelector("#home-link");
const favoriteLink = document.querySelector("#favorite-link");

const searchForm = document.querySelector("#search-form");
const movieSearch = document.querySelector("#movie-search");
const statusMessage = document.querySelector("#status-message");

const sections = {
  featured: document.querySelector("#featured-list"),
  more: document.querySelector("#more-list"),
  discover: document.querySelector("#discover-list"),
  explore: document.querySelector("#explore-list")
};

const viewAllButtons = document.querySelectorAll(
  ".view-all-button"
);

// ======================================
// APPLICATION STATE
// ======================================

const API_URL = "https://api.tvmaze.com/shows?page=0";

let favorites = [];

try {
  favorites = JSON.parse(
    localStorage.getItem("favorites")
  ) || [];

  if (!Array.isArray(favorites)) {
    favorites = [];
  }
} catch (error) {
  favorites = [];
}

let currentFilter = "home";
let searchText = "";
let expandedSections = new Set();

// ======================================
// SIDEBAR
// ======================================

menuButton.addEventListener("click", function () {
  const isClosed = sidebar.classList.toggle("closed");

  menuButton.setAttribute(
    "aria-expanded",
    String(!isClosed)
  );
});

// ======================================
// LOAD SHOWS FROM API
// ======================================

async function loadShows() {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error("Unable to load TV shows");
    }

    const shows = await response.json();

    // Each section has 12 shows.
    // Initially we display only the first 6.
    const groups = {
      featured: shows.slice(0, 12),
      more: shows.slice(12, 24),
      discover: shows.slice(24, 36),
      explore: shows.slice(36, 48)
    };

    for (const sectionName in groups) {
      displayShows(
        sections[sectionName],
        groups[sectionName]
      );
    }

    statusMessage.textContent = "";

    applyFilters();

  } catch (error) {
    console.error(error);

    statusMessage.textContent =
      "Unable to load shows. Please try again later.";
  }
}

// ======================================
// DISPLAY MOVIE CARDS
// ======================================

function displayShows(list, shows) {
  list.innerHTML = "";

  shows.forEach(function (show) {
    const li = document.createElement("li");
    const article = document.createElement("article");

    article.className = "movie-card";
    li.dataset.id = String(show.id);

    // Poster
    if (show.image?.medium || show.image?.original) {
      const image = document.createElement("img");

      image.src = show.image.medium ||
                  show.image.original;

      image.alt = show.name + " poster";
      image.loading = "lazy";

      article.appendChild(image);
    } else {
      const placeholder = document.createElement("div");

      placeholder.className = "poster-placeholder";
      placeholder.textContent = "No poster available";

      article.appendChild(placeholder);
    }

    // Title
    const title = document.createElement("h3");
    title.textContent = show.name;

    // Premiere
    const premiere = document.createElement("p");
    premiere.textContent =
      (show.premiered || "Unknown date") + " | Show";

    // Rating
    const rating = document.createElement("p");
    rating.className = "movie-rating";

    rating.textContent =
      "Rating: " + (show.rating?.average ?? "N/A");

    // Favorite button
    const favoriteButton = document.createElement("button");

    favoriteButton.type = "button";
    favoriteButton.className = "favorite-button";

    updateFavoriteButton(favoriteButton, show.id);

    favoriteButton.addEventListener("click", function () {
      toggleFavorite(show.id);
      updateAllFavoriteButtons();
      applyFilters();
    });

    // Details link
    const details = document.createElement("a");

    details.className = "details-link";
    details.textContent = "View details";

    details.href = show.url ||
      `https://www.tvmaze.com/shows/${show.id}`;

    details.target = "_blank";
    details.rel = "noopener noreferrer";

    article.append(
      title,
      premiere,
      rating,
      favoriteButton,
      details
    );

    li.appendChild(article);
    list.appendChild(li);
  });
}

// ======================================
// FAVORITES
// ======================================

function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter(function (favoriteId) {
      return favoriteId !== id;
    });
  } else {
    favorites.push(id);
  }

  localStorage.setItem(
    "favorites",
    JSON.stringify(favorites)
  );
}

function updateFavoriteButton(button, id) {
  const isFavorite = favorites.includes(id);

  button.textContent = isFavorite ? "♥" : "♡";
  button.classList.toggle("favorite", isFavorite);

  button.setAttribute(
    "aria-label",
    isFavorite ? "Remove from favorites" : "Add to favorites"
  );

  button.setAttribute("aria-pressed", String(isFavorite));
}

function updateAllFavoriteButtons() {
  document.querySelectorAll(".movie-list li").forEach(
    function (li) {
      const id = Number(li.dataset.id);
      const button = li.querySelector(".favorite-button");

      updateFavoriteButton(button, id);
    }
  );
}

// ======================================
// FILTERS
// ======================================

function applyFilters() {
  let visibleCount = 0;

  for (const sectionName in sections) {
    const list = sections[sectionName];
    const cards = Array.from(list.querySelectorAll("li"));

    let matchingCount = 0;

    cards.forEach(function (li) {
      const id = Number(li.dataset.id);

      const name = li.querySelector("h3")
        .textContent.toLowerCase();

      const rating = li.querySelector(".movie-rating")
        .textContent.toLowerCase();

      const matchesSearch =
        name.includes(searchText) ||
        rating.includes(searchText);

      const matchesFavorites =
        currentFilter !== "favorites" ||
        favorites.includes(id);

      const matches = matchesSearch && matchesFavorites;

      if (matches) {
        matchingCount++;
      }

      const expanded = expandedSections.has(sectionName);

      // Show 6 items until "View all" is clicked.
      const withinLimit =
        expanded ||
        currentFilter === "favorites" ||
        searchText !== "" ||
        matchingCount <= 6;

      li.hidden = !(matches && withinLimit);

      if (!li.hidden) {
        visibleCount++;
      }
    });
  }

  statusMessage.textContent =
    visibleCount === 0
      ? "No matching shows found."
      : "";
}

// ======================================
// HOME
// ======================================

homeLink.addEventListener("click", function (event) {
  event.preventDefault();

  currentFilter = "home";
  searchText = "";
  movieSearch.value = "";

  applyFilters();
});

// ======================================
// SHOW FAVORITES
// ======================================

favoriteLink.addEventListener("click", function (event) {
  event.preventDefault();

  currentFilter = "favorites";
  searchText = "";
  movieSearch.value = "";

  applyFilters();
});

// ======================================
// SEARCH
// ======================================

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();

  currentFilter = "home";
  searchText = movieSearch.value.toLowerCase().trim();

  applyFilters();
});

// ======================================
// VIEW ALL
// ======================================

viewAllButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    const sectionName = button.dataset.section;

    if (expandedSections.has(sectionName)) {
      expandedSections.delete(sectionName);
      button.textContent = "View all";
    } else {
      expandedSections.add(sectionName);
      button.textContent = "Show less";
    }

    applyFilters();
  });
});

// ======================================
// START APPLICATION
// ======================================

loadShows();
