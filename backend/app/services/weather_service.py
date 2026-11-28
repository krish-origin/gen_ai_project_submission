from __future__ import annotations

import httpx

from ..schemas import DailyAdvisoryRequest, WeatherSnapshot

WMO_CODE_LABELS: dict[int, str] = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    80: "Rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
}


async def resolve_weather(req: DailyAdvisoryRequest) -> WeatherSnapshot:
    """Resolve weather from manual override, Open-Meteo live API, or safe fallback."""
    has_manual = any(
        val is not None
        for val in (
            req.manual_temperature_c,
            req.manual_humidity_pct,
            req.manual_wind_kmh,
            req.manual_precipitation_mm,
        )
    )
    if has_manual or not req.use_live_weather:
        temp = req.manual_temperature_c if req.manual_temperature_c is not None else 29.0
        hum = req.manual_humidity_pct if req.manual_humidity_pct is not None else 62.0
        wind = req.manual_wind_kmh if req.manual_wind_kmh is not None else 14.0
        rain = req.manual_precipitation_mm if req.manual_precipitation_mm is not None else 0.0
        summary = "Dry & workable" if rain == 0 else ("Heavy precipitation" if rain >= 10 else "Light rain")
        return WeatherSnapshot(
            location=req.location,
            source="manual_input" if has_manual else "simulated_fallback",
            temperature_c=temp,
            humidity_pct=hum,
            wind_speed_kmh=wind,
            precipitation_mm=rain,
            condition_summary=summary,
        )

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            geo_resp = await client.get(
                "https://geocoding-api.open-meteo.com/v1/search",
                params={"name": req.location.split(",")[0].strip(), "count": 1, "language": "en"},
            )
            geo_resp.raise_for_status()
            geo_data = geo_resp.json()
            results = geo_data.get("results") or []
            if not results:
                raise ValueError("Location not found")
            lat = results[0]["latitude"]
            lon = results[0]["longitude"]
            resolved_name = f"{results[0].get('name', req.location)}, {results[0].get('country', '')}".strip(", ")

            wx_resp = await client.get(
                "https://api.open-meteo.com/v1/forecast",
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code",
                },
            )
            wx_resp.raise_for_status()
            current = wx_resp.json().get("current", {})
            code = int(current.get("weather_code", 0))
            return WeatherSnapshot(
                location=resolved_name,
                source="open_meteo_live",
                temperature_c=float(current.get("temperature_2m", 28.0)),
                humidity_pct=float(current.get("relative_humidity_2m", 60.0)),
                wind_speed_kmh=float(current.get("wind_speed_10m", 12.0)),
                precipitation_mm=float(current.get("precipitation", 0.0)),
                condition_summary=WMO_CODE_LABELS.get(code, "Variable conditions"),
            )
    except Exception:
        return WeatherSnapshot(
            location=req.location,
            source="simulated_fallback",
            temperature_c=28.5,
            humidity_pct=64.0,
            wind_speed_kmh=13.5,
            precipitation_mm=0.0,
            condition_summary="Simulated clear tropical/temperate site conditions (live API unreachable)",
        )
