# ChopLife — Nigerian Foods Explorer

A responsive, single-page Nigerian food discovery app built with HTML, CSS and beginner-level JavaScript.

## Run locally

1. Clone the repository.
2. Open the project folder.
3. Start a local server from that folder:

   `python3 -m http.server 8100`

4. Visit `http://localhost:8100` in your browser.

You can also open `index.html` directly, but a local server is recommended when testing API requests.

## API

Base URL: https://mongotest2026.vercel.app

- `GET /api/foods` loads the food collection.
- `GET /api/foods/:id` loads the selected dish's full details.

Category, region, vegetarian and spicy filters are applied to the collection already loaded in the browser. This allows the filters to work together without making repeated API requests.

## Features

- Responsive food directory with loading, error, retry and empty states.
- Search by dish name or description.
- Combined category, region, vegetarian and spicy filters.
- Dish detail modal with ingredients and food information.
- Save and remove favourites with browser local storage.
- Separate saved-dishes view and remove-all confirmation.
- Food image fallback when an API image is unavailable.

## Project files

- `index.html` — page structure.
- `style.css` — responsive design and visual styling.
- `script.js` — API requests, search, filters, details and favourites.

The project is on `feat/nigerian-foods-explorer` for review. It has not been merged into `main`.
