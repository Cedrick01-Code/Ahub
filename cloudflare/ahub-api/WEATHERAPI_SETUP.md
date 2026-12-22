# WeatherAPI Agriculture integration

AHub's Farmer Portal uses WeatherAPI for field-level crop intelligence. The browser calls the authenticated AHub Worker; the WeatherAPI credential is never sent to the browser.

## Required WeatherAPI subscription

- `/agriculture.json` and forecast ET0 are available on WeatherAPI Business and above. A lower plan returns WeatherAPI error 2009.
- Agriculture forecasts support 1–14 days and crop presets including maize, wheat, beans/custom, rice, potato, tomato and others. The API's supported crop list does not include beans; select **Other / custom** for beans and use the crop's own agronomy settings separately.
- `season_start` adds season-to-date GDD, rainfall, ET0, crop water use and water balance for a start date within the previous 366 days.
- `/history.json` is used for past-season weather. Access to the full archive from 2010 depends on the Business/Enterprise subscription and plan limits. AHub currently requests up to 366 days per history query.

## Configure the Worker secret

1. In WeatherAPI, revoke/rotate any key that has been exposed and copy the replacement.
2. From the repository root, run:

   ```bash
   cd cloudflare/ahub-api
   npx wrangler secret put WEATHERAPI_KEY
   ```

3. Paste the replacement key into the hidden prompt. Do not commit it to Git or add it to a `VITE_*` variable.
4. Deploy the Worker:

   ```bash
   npx wrangler deploy
   ```

The Worker must already have its D1 binding and `JWT_SECRET` configured.

## Farmer Portal usage

Open **Farmer Portal → Weather → Field & crop intelligence**. Enter the field's GPS latitude and longitude, select the crop and forecast range, and optionally set the season start date. Click **Analyze this field**.

To compare a prior season, use **Past-season weather history**, choose a date range (from 2010 onward; maximum 366 days per request), and click **Load history**.

## API routes

- `GET /api/operations/weather/agriculture?lat=<lat>&lon=<lon>&crop=maize&days=7&season_start=2026-01-01`
- `GET /api/operations/weather/history?lat=<lat>&lon=<lon>&start=2020-01-01&end=2020-12-31`

Both routes require an authenticated Farmer Portal session. The Worker validates coordinates and parameters, calls WeatherAPI server-side, and returns normalized JSON. The API key is never returned to clients.

## Interpretation and safety

ET0 is reference evapotranspiration; ETc is estimated crop water use (ET0 × crop coefficient). A negative water balance indicates rainfall is below estimated crop water use. WeatherAPI disease risk is a generic weather-pressure signal, not a crop-specific diagnosis. Spray windows are decision support only: farmers must follow the pesticide label, local regulations and agronomist guidance.
