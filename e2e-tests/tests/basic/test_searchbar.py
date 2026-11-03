"""
Searchbar Tests

Tests the address searchbar (Autocomplete + MapAutocomplete): typing a query,
picking a Nominatim suggestion, having the map fly to the result at street
level, and showing and clearing the search-result pin.

Regression coverage for a bug where Nominatim's response has lat/lon as
strings (e.g. `lat: "52.7365783"`), which failed a `typeof pick.lat !==
'number'` check in MapAutocomplete's onPick handler. Every pick was silently
rejected and the map never moved.
"""

from urllib.parse import parse_qs, urlparse

import pytest
from playwright.sync_api import Page, Route, expect

from tests.conftest import BASE_URL, FLY_TO_TIMEOUT, TEST_LOCATIONS

SEARCH_TERM = "Rynek Wrocław"

# Mirrors an actual Nominatim /search response: lat/lon come back as strings,
# not numbers.
FAKE_NOMINATIM_RESULT = {
    "place_id": 123456789,
    "licence": "Data © OpenStreetMap contributors, ODbL 1.0. http://osm.org/copyright",
    "osm_type": "way",
    "osm_id": 40208488,
    "lat": str(TEST_LOCATIONS["WROCLAW_MARKET_SQUARE"]["lat"]),
    "lon": str(TEST_LOCATIONS["WROCLAW_MARKET_SQUARE"]["lon"]),
    "class": "highway",
    "type": "pedestrian",
    "place_rank": 26,
    "importance": 0.4553628732032192,
    "addresstype": "road",
    "name": "Rynek",
    "display_name": "Rynek, Stare Miasto, Wrocław, województwo dolnośląskie, Polska",
    "boundingbox": ["51.1094", "51.1110", "17.0308", "17.0344"],
}


def _street_level_tile_selector() -> str:
    """
    CSS selector matching the tiles around the result's bounding box centre at
    zoom 17 or 18 (street level), with a one-tile margin on each side.

    The fake result's bbox is [51.1094, 51.1110, 17.0308, 17.0344], centred on
    (51.1102, 17.0326). Slippy-map tile indices of that centre:
      z17: x=71737, y=43816
      z18: x=143474, y=87632
    A zoom of 13 (the old behaviour) or the initial 12 can never match.
    """
    centres = {17: (71737, 43816), 18: (143474, 87632)}
    return ", ".join(
        f".leaflet-tile-container > img[src*='/{zoom}/{x + dx}/{y + dy}']"
        for zoom, (x, y) in centres.items()
        for dx in (-1, 0, 1)
        for dy in (-1, 0, 1)
    )


def _mock_nominatim(page: Page) -> None:
    """
    Stub the Nominatim search endpoint the searchbar hits directly.

    Only responds with a result for the exact search term used in this test;
    any other query (e.g. the empty-string fetch that fires on mount) gets an
    empty result set, so no suggestion is shown before the user types.
    """

    def handle(route: Route) -> None:
        query = parse_qs(urlparse(route.request.url).query)
        if query.get("q", [""])[0] == SEARCH_TERM:
            route.fulfill(json=[FAKE_NOMINATIM_RESULT])
        else:
            route.fulfill(json=[])

    page.route("https://nominatim.openstreetmap.org/search**", handle)


class TestSearchbar:
    """Test suite for the address searchbar"""

    @pytest.fixture(autouse=True)
    def setup(self, page: Page):
        """Mock Nominatim and navigate to the home page before each test."""
        _mock_nominatim(page)
        page.goto(BASE_URL, wait_until="domcontentloaded")
        return

    def test_should_fly_to_picked_suggestion_coordinates(self, page: Page):
        """
        Verify typing a query and picking the resulting suggestion moves the
        map to the suggestion and fits its bounding box at street level
        (zoom 17-18).
        """
        search_input = page.get_by_placeholder("Search for an address")
        search_input.fill(SEARCH_TERM)

        suggestion = page.get_by_text(FAKE_NOMINATIM_RESULT["display_name"])
        expect(suggestion).to_be_visible(timeout=5000)
        suggestion.click()

        # Leaflet only requests tiles at the final location once flyToBounds
        # completes, so waiting for a tile around the result's centre at zoom
        # 17 or 18 implicitly synchronises on the animation end. The seeded
        # initial_view opens at zoom 12, so this cannot pass without the map
        # having moved and zoomed in to street level.
        street_level_tile = page.locator(_street_level_tile_selector()).first
        expect(street_level_tile).to_be_attached(timeout=FLY_TO_TIMEOUT)

        # The picked suggestion's text should now fill the search input.
        expect(search_input).to_have_value(FAKE_NOMINATIM_RESULT["display_name"])

    def test_should_show_and_clear_search_result_pin(self, page: Page):
        """
        Verify the picked result is marked with a labelled pin, and that the
        "Clear search" button removes the pin and empties the input.
        """
        search_input = page.get_by_placeholder("Search for an address")
        search_input.fill(SEARCH_TERM)

        suggestion = page.get_by_text(FAKE_NOMINATIM_RESULT["display_name"])
        expect(suggestion).to_be_visible(timeout=5000)
        suggestion.click()

        pin = page.get_by_role(
            "img", name=f"Searched place: {FAKE_NOMINATIM_RESULT['display_name']}"
        )
        expect(pin).to_be_visible(timeout=FLY_TO_TIMEOUT)

        page.get_by_role("button", name="Clear search").click()

        expect(pin).to_have_count(0)
        expect(search_input).to_have_value("")
