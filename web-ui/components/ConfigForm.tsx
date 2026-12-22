"use client";

import { useState, useEffect } from "react";
import StopSearch from "./StopSearch";
import { getModeColor, getModeIcon } from "@/lib/transitModes";
import type { Config, DisplaySettings, PricesSettings, Route, Screen, WeatherSettings } from "@/lib/types";

interface ConfigFormProps {
    config: Config;
    onSave: (config: Config) => void;
    saving: boolean;
    apiBase: string;
}

export default function ConfigForm({ config, onSave, saving, apiBase }: ConfigFormProps) {
    const [formData, setFormData] = useState<Config>(config);

    // Track if form has changes
    const hasChanges = JSON.stringify(formData) !== JSON.stringify(config);

    useEffect(() => {
        setFormData(config);
    }, [config]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    const addStopFromSearch = (id: string, name: string, routes?: Route[]) => {
        // Don't add if already exists
        if (formData.stops.some(s => s.id === id)) return;

        setFormData({
            ...formData,
            stops: [...formData.stops, { id, name, routes }],
        });
    };

    const removeStop = (index: number) => {
        setFormData({
            ...formData,
            stops: formData.stops.filter((_, i) => i !== index),
        });
    };

    const updateDisplay = <K extends keyof DisplaySettings>(field: K, value: DisplaySettings[K]) => {
        setFormData({
            ...formData,
            display: { ...formData.display, [field]: value },
        });
    };

    const updateWeather = <K extends keyof WeatherSettings>(field: K, value: WeatherSettings[K]) => {
        setFormData({
            ...formData,
            weather: {
                enabled: formData.weather?.enabled ?? true,
                location: formData.weather?.location ?? "Helsinki",
                cache_minutes: formData.weather?.cache_minutes ?? 30,
                [field]: value,
            },
        });
    };

    const updatePrices = <K extends keyof PricesSettings>(field: K, value: PricesSettings[K]) => {
        setFormData({
            ...formData,
            prices: { ...formData.prices, [field]: value },
        });
    };

    const screens: { id: Screen; label: string; hint: string }[] = [
        { id: "transit", label: "🚋 Departures", hint: "HSL stops and routes" },
        { id: "prices", label: "⚡ Spot prices", hint: "Electricity price today and tomorrow" },
    ];
    const isTransit = formData.screen !== "prices";

    const inputClass =
        "w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all";
    const labelClass = "block text-sm font-medium text-zinc-300 mb-2";

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Which screen the panel shows */}
            <section>
                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-4">
                    Screen
                </h3>
                <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Screen">
                    {screens.map((option) => {
                        const active = (formData.screen ?? "transit") === option.id;
                        return (
                            <button
                                key={option.id}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                onClick={() => setFormData({ ...formData, screen: option.id })}
                                className={`p-3 text-left rounded-lg border transition-colors ${
                                    active
                                        ? "bg-blue-500/15 border-blue-500 text-white"
                                        : "bg-zinc-800/50 border-zinc-700 text-zinc-300 hover:border-zinc-500"
                                }`}
                            >
                                <div className="font-medium">{option.label}</div>
                                <div className="text-xs text-zinc-500 mt-0.5">{option.hint}</div>
                            </button>
                        );
                    })}
                </div>
                <p className="text-xs text-zinc-500 mt-2">The panel switches as soon as you save.</p>
            </section>

            {!isTransit && formData.prices && (
                <section>
                    <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-4">
                        ⚡ Spot Prices
                    </h3>
                    <div className="space-y-4">
                        <div>
                            <label className={labelClass}>Price Source URL</label>
                            <input
                                type="url"
                                value={formData.prices.source_url}
                                onChange={(e) => updatePrices("source_url", e.target.value)}
                                className={inputClass}
                            />
                            <p className="text-xs text-zinc-500 mt-1">
                                fingrid-viewer&apos;s /api/prices. It holds the ENTSO-E token, so none is needed here.
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className={labelClass}>VAT (%)</label>
                                <input
                                    type="number"
                                    min="0"
                                    max="50"
                                    step="0.1"
                                    value={formData.prices.vat_percent}
                                    onChange={(e) => updatePrices("vat_percent", parseFloat(e.target.value) || 0)}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Cheapest Window (hours)</label>
                                <input
                                    type="number"
                                    min="1"
                                    max="12"
                                    value={formData.prices.cheapest_window_hours}
                                    onChange={(e) => updatePrices("cheapest_window_hours", parseInt(e.target.value) || 1)}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Cheap At Or Below (c/kWh)</label>
                                <input
                                    type="number"
                                    step="0.5"
                                    value={formData.prices.cheap_threshold}
                                    onChange={(e) => updatePrices("cheap_threshold", parseFloat(e.target.value) || 0)}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Expensive From (c/kWh)</label>
                                <input
                                    type="number"
                                    step="0.5"
                                    value={formData.prices.expensive_threshold}
                                    onChange={(e) => updatePrices("expensive_threshold", parseFloat(e.target.value) || 0)}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Chart Span (hours)</label>
                                <input
                                    type="number"
                                    min="6"
                                    max="48"
                                    value={formData.prices.chart_hours}
                                    onChange={(e) => updatePrices("chart_hours", parseInt(e.target.value) || 6)}
                                    className={inputClass}
                                />
                            </div>
                            <div>
                                <label className={labelClass}>Cache (minutes)</label>
                                <input
                                    type="number"
                                    min="5"
                                    max="120"
                                    value={formData.prices.cache_minutes}
                                    onChange={(e) => updatePrices("cache_minutes", parseInt(e.target.value) || 5)}
                                    className={inputClass}
                                />
                            </div>
                        </div>
                        <p className="text-xs text-zinc-500">
                            VAT is added to positive prices only. On the panel, expensive bars are red and cheap ones are outlined.
                            The panel redraws every quarter-hour.
                        </p>
                    </div>
                </section>
            )}

            {/* HSL settings only matter on the departures screen */}
            {isTransit && (<>
            {/* API Configuration */}
            <section>
                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-4">
                    API Settings
                </h3>
                <div className="space-y-4">
                    {/* API URL hidden as it's static */}
                    <div>
                        <label className={labelClass}>API Key</label>
                        <input
                            type="password"
                            value={formData.hsl_api_key}
                            onChange={(e) => setFormData({ ...formData, hsl_api_key: e.target.value })}
                            className={inputClass}
                        />
                    </div>
                </div>
            </section>

            {/* Stops */}
            <section>
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide">
                        Bus Stops
                    </h3>
                </div>

                {/* Stop Search */}
                <div className="mb-4">
                    <StopSearch
                        apiBase={apiBase}
                        onAddStop={addStopFromSearch}
                        existingStopIds={formData.stops.map(s => s.id)}
                    />
                </div>

                <div className="space-y-3">
                    {formData.stops.map((stop, index) => (
                        <div
                            key={index}
                            className="flex items-start gap-3 p-3 bg-zinc-800/50 rounded-lg border border-zinc-700"
                        >
                            <div className="flex-1 min-w-0">
                                <div className="font-medium">{stop.name}</div>
                                <div className="text-xs text-zinc-500 font-mono">{stop.id}</div>
                                {/* Route badges */}
                                {stop.routes && stop.routes.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                        {stop.routes.map((route, idx) => (
                                            <span
                                                key={idx}
                                                className={`text-xs px-2 py-0.5 rounded border ${getModeColor(route.mode)}`}
                                            >
                                                {getModeIcon(route.mode)} {route.name}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => removeStop(index)}
                                className="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors flex-shrink-0"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </button>
                        </div>
                    ))}
                </div>
            </section>

            {/* Display Settings */}
            <section>
                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-4">
                    Display Settings
                </h3>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className={labelClass}>Refresh Interval (seconds)</label>
                        <input
                            type="number"
                            min="60"
                            max="3600"
                            value={formData.refresh_interval_seconds}
                            onChange={(e) =>
                                setFormData({ ...formData, refresh_interval_seconds: parseInt(e.target.value) })
                            }
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Max Items</label>
                        <input
                            type="number"
                            min="1"
                            max="10"
                            value={formData.display.max_items}
                            onChange={(e) => updateDisplay("max_items", parseInt(e.target.value))}
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Show Minutes Threshold</label>
                        <input
                            type="number"
                            min="1"
                            max="60"
                            value={formData.display.show_arrival_minutes_threshold}
                            onChange={(e) =>
                                updateDisplay("show_arrival_minutes_threshold", parseInt(e.target.value))
                            }
                            className={inputClass}
                        />
                    </div>
                    <div>
                        <label className={labelClass}>Hide Before (minutes)</label>
                        <input
                            type="number"
                            min="0"
                            max="30"
                            value={formData.display.hide_arrival_before_minutes}
                            onChange={(e) =>
                                updateDisplay("hide_arrival_before_minutes", parseInt(e.target.value))
                            }
                            className={inputClass}
                        />
                    </div>
                </div>
            </section>

            </>)}

            {/* Panel settings apply to both screens */}
            <section>
                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-4">
                    Panel
                </h3>
                <div className="flex items-center justify-between gap-4 p-3 bg-zinc-800/50 rounded-lg border border-zinc-700">
                    <div>
                        <div className="font-medium text-sm">Fast refresh</div>
                        <div className="text-xs text-zinc-500 mt-0.5">
                            Shorter redraw. Red may look paler and older panels may not support it.
                        </div>
                    </div>
                    <button
                        type="button"
                        role="switch"
                        aria-label="Fast refresh"
                        aria-checked={formData.display.fast_refresh}
                        onClick={() => updateDisplay("fast_refresh", !formData.display.fast_refresh)}
                        className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
                            formData.display.fast_refresh ? "bg-blue-500" : "bg-zinc-600"
                        }`}
                    >
                        <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                formData.display.fast_refresh ? "translate-x-6" : "translate-x-1"
                            }`}
                        />
                    </button>
                </div>
            </section>

            {/* Weather Settings */}
            <section>
                <h3 className="text-sm font-semibold text-zinc-400 uppercase tracking-wide mb-4">
                    🌡 Weather
                </h3>
                <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-zinc-800/50 rounded-lg border border-zinc-700">
                        <div>
                            <div className="font-medium text-sm">Show temperature on display</div>
                            <div className="text-xs text-zinc-500 mt-0.5">Fetched from FMI Open Data — no API key needed</div>
                        </div>
                        <button
                            type="button"
                            id="weather-enabled-toggle"
                            onClick={() => updateWeather("enabled", !(formData.weather?.enabled ?? true))}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                (formData.weather?.enabled ?? true)
                                    ? "bg-blue-500"
                                    : "bg-zinc-600"
                            }`}
                        >
                            <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                    (formData.weather?.enabled ?? true) ? "translate-x-6" : "translate-x-1"
                                }`}
                            />
                        </button>
                    </div>
                    <div>
                        <label className={labelClass}>Weather Location</label>
                        <input
                            id="weather-location"
                            type="text"
                            placeholder="e.g. Helsinki, Espoo, Tampere"
                            value={formData.weather?.location ?? "Helsinki"}
                            onChange={(e) => updateWeather("location", e.target.value)}
                            className={inputClass}
                            disabled={!(formData.weather?.enabled ?? true)}
                        />
                        <p className="text-xs text-zinc-500 mt-1">Finnish city name used for FMI weather data</p>
                    </div>
                    <div>
                        <label className={labelClass}>Cache Duration (minutes)</label>
                        <input
                            id="weather-cache-minutes"
                            type="number"
                            min="5"
                            max="120"
                            value={formData.weather?.cache_minutes ?? 30}
                            onChange={(e) => updateWeather("cache_minutes", parseInt(e.target.value))}
                            className={inputClass}
                            disabled={!(formData.weather?.enabled ?? true)}
                        />
                    </div>
                </div>
            </section>

            {/* Save Button */}
            <button
                type="submit"
                disabled={saving || !hasChanges}
                className="w-full py-3 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
            >
                {saving ? (
                    <>
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Saving...
                    </>
                ) : (
                    "Save Configuration"
                )}
            </button>
        </form>
    );
}
