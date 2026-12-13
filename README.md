# ChopLife — Nigerian Foods Explorer

ChopLife is a responsive, single-page Nigerian food discovery app built with HTML, CSS and vanilla JavaScript. It uses the public Nigerian Foods API to help visitors search dishes, combine filters, view dish details and save favourites.

## Live demo

**Vercel / Netlify URL:** `[ADD DEPLOYED SITE URL HERE]`

## Screenshots

### Homepage and hero
![ChopLife homepage](./screenshots/homepage.png)

### Food directory and filters
![Food directory and filters](./screenshots/directory.png)

### Dish details
![Dish details modal](./screenshots/dish-modal.png)

### Saved dishes
![Saved favourites](./screenshots/favourites.png)

### Mobile layout
![ChopLife mobile layout](./screenshots/for-mobile.png)

## Features

- Single-page homepage with the hero, food stories, About section and dish directory.
- Search by dish name or description.
- Category, region, vegetarian and spicy filters, combined with client-side search.
- Loading, error, retry and empty states.
- Dish detail modal with ingredients and food information.
- Keyboard-operable dish cards and modal focus management.
- Save and remove favourites using browser local storage.
- Saved-dishes view and remove-all action.
- Responsive layouts, light/dark theme and curated local food images.

## API

Base URL: https://mongotest2026.vercel.app/api/foods

- `GET /api/foods` — load all dishes.
- `GET /api/foods/:id` — load an individual dish.
- `GET /api/foods/category/:category` — category filter.
- `GET /api/foods/region/:region` — region filter.
- `GET /api/foods/filter/vegetarian` — vegetarian filter.
- `GET /api/foods/filter/spicy` — spicy filter.

When more than one server-side filter is selected, the app requests each matching endpoint and intersects the returned IDs. Search is then applied in the browser so the controls can be combined.

## Run locally

1. Clone this repository.
2. Open the project folder.
3. Start a local server:

   `python3 -m http.server 8100`

4. Visit `http://localhost:8100`.

A local server is recommended when testing API requests.

## Challenges & Solutions

- **Combining multiple filters:** Each selected API filter is requested, then the returned food IDs are intersected. Text search is applied to that result set.
- **Unreliable network requests:** Loading, error, retry and empty states make the request lifecycle visible instead of leaving a blank directory.
- **Persistent favourites:** Favourites are stored in local storage with guarded read/write operations so blocked browser storage does not crash the page.
- **Keyboard accessibility:** Dish cards expose keyboard activation, and the details dialog keeps keyboard focus inside while open and restores focus when closed.
- **Local image coverage:** Curated local food images are mapped to known records, with a remote fallback for missing images.

## Project files

- `index.html` — single-page layout and content sections.
- `style.css` — responsive design, themes and visual effects.
- `script.js` — API requests, filtering, details, accessibility and favourites.
- `assets/images/` — curated food photography.
- `screenshots/` — project screenshots used in this README.

## Verification status

The automated API verification and JavaScript syntax checks have passed in the development workflow. Browser-level interaction checks at mobile and desktop sizes, deployment verification and the final browser-console review still need to be completed before submission.
