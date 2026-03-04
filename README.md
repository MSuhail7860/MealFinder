# Meal Finder (React Native)

A complete Expo React Native app that searches [TheMealDB API](https://www.themealdb.com/api.php) and shows rich recipe details.

## What is included

- Expo project configuration (`app.json`, `babel.config.js`, `package.json`).
- Search screen with loading, empty, and error states.
- Pull-to-refresh on results.
- Recipe detail modal with image, parsed ingredients, instructions, and optional YouTube link.
- “Surprise me” random recipe action.
- Retry button for easier recovery after failed API calls.

## Run locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start Expo:
   ```bash
   npm run start
   ```
3. Open on iOS/Android simulator or Expo Go.

## API used

- Search: `https://www.themealdb.com/api/json/v1/1/search.php?s=<query>`
- Random: `https://www.themealdb.com/api/json/v1/1/random.php`
