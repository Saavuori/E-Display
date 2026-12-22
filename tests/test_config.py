"""Tests for configuration loading, saving, and defaults."""

import json

from config import Config, LayoutConfig, PriceLayoutConfig, PricesConfig, WeatherConfig


def _sample_config() -> Config:
    return Config.from_dict({
        "hsl_api_url": "https://example/api",
        "hsl_api_key": "secret",
        "stops": [{"id": "HSL:1", "name": "Stop One", "routes": [{"name": "9", "mode": "TRAM"}]}],
        "refresh_interval_seconds": 120,
        "epd_driver": "epd7in5_V2",
        "display": {
            "max_items": 4,
            "show_arrival_minutes_threshold": 8,
            "hide_arrival_before_minutes": 2,
            "fast_refresh": True,
        },
        "layout": {"clock_x": 123, "font_clock": 88},
        "weather": {"enabled": False, "location": "Tampere", "cache_minutes": 15},
    })


def test_config_round_trip_preserves_values():
    cfg = _sample_config()
    restored = Config.from_dict(cfg.to_dict())

    assert restored.hsl_api_url == "https://example/api"
    assert restored.refresh_interval_seconds == 120
    assert restored.epd_driver == "epd7in5_V2"
    assert restored.display.max_items == 4
    assert restored.display.fast_refresh is True
    assert restored.stops[0].id == "HSL:1"
    assert restored.layout.clock_x == 123
    assert restored.layout.font_clock == 88
    assert restored.weather.enabled is False
    assert restored.weather.location == "Tampere"


def test_config_to_dict_is_json_serializable():
    cfg = _sample_config()
    # Should not raise
    json.dumps(cfg.to_dict())


def test_epd_driver_defaults_when_missing():
    cfg = Config.from_dict({})
    assert cfg.epd_driver == "epd7in5b_V2"


def test_api_key_env_override(monkeypatch):
    monkeypatch.setenv("HSL_API_KEY", "from-env")
    cfg = Config.from_dict({"hsl_api_key": "from-file"})
    assert cfg.hsl_api_key == "from-env"


def test_layout_from_dict_defaults_match_dataclass():
    """from_dict defaults should agree with the LayoutConfig dataclass defaults."""
    from_dict_defaults = LayoutConfig.from_dict({})
    dataclass_defaults = LayoutConfig()
    assert from_dict_defaults == dataclass_defaults


def test_weather_defaults():
    cfg = Config.from_dict({"weather": {}})
    assert isinstance(cfg.weather, WeatherConfig)
    assert cfg.weather.enabled is True
    assert cfg.weather.location == "Helsinki"
    assert cfg.weather.cache_minutes == 30


def test_partial_display_block_keeps_defaults():
    """A hand-edited config.json with a partial `display` block used to raise
    TypeError in DisplaySettings(**...)."""
    cfg = Config.from_dict({"display": {"max_items": 7, "unknown_key": 1}})
    assert cfg.display.max_items == 7
    assert cfg.display.show_arrival_minutes_threshold == 10
    assert cfg.display.hide_arrival_before_minutes == 10
    assert cfg.display.fast_refresh is False


def test_missing_config_file_still_applies_env_key(monkeypatch, tmp_path):
    import config
    monkeypatch.setattr(config, "CONFIG_FILE", str(tmp_path / "config.json"))
    monkeypatch.setenv("HSL_API_KEY", "from-env")
    assert config.load_config().hsl_api_key == "from-env"


def test_screen_and_prices_round_trip():
    cfg = Config.from_dict({
        "screen": "prices",
        "prices": {"vat_percent": 10.0, "chart_hours": 24},
        "price_layout": {"chart_y": 250},
    })
    restored = Config.from_dict(json.loads(json.dumps(cfg.to_dict())))

    assert restored.screen == "prices"
    assert restored.prices.vat_percent == 10.0
    assert restored.prices.chart_hours == 24
    assert restored.prices.expensive_threshold == PricesConfig().expensive_threshold
    assert restored.price_layout.chart_y == 250
    assert restored.price_layout.chart_x == PriceLayoutConfig().chart_x


def test_old_config_defaults_to_transit_screen():
    cfg = Config.from_dict({"hsl_api_key": "k"})
    assert cfg.screen == "transit"
    assert cfg.prices == PricesConfig()
    assert cfg.price_layout == PriceLayoutConfig()


def test_unknown_screen_falls_back_to_transit():
    assert Config.from_dict({"screen": "stocks"}).screen == "transit"
