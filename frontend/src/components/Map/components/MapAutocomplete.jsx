import React, { useCallback, useState } from 'react';
import styled from 'styled-components';
import { useMap } from 'react-leaflet';
import Autocomplete from '../../common/Autocomplete';
import SearchResultMarker from './SearchResultMarker';

// Zoom used for results without a usable bounding box.
const FALLBACK_ZOOM = 17;
// Upper limit when fitting a result's bounding box. A POI or address has a tiny bbox, so this
// lands at street level, while a city or district still fits its whole bbox. Kept below the
// map's max zoom (19) because tiles at 19 are often missing or blurry.
const MAX_RESULT_ZOOM = 18;

const isValidCoordinate = (raw, min, max) => {
    if (raw == null || (typeof raw === 'string' && raw.trim() === '')) {
        return false;
    }
    const value = Number(raw);
    return Number.isFinite(value) && value >= min && value <= max;
};

const getMaxZoom = map => {
    const maxZoom = map.getMaxZoom();
    return Number.isFinite(maxZoom) ? maxZoom : MAX_RESULT_ZOOM;
};

/**
 * Nominatim returns boundingbox as [south, north, west, east] strings.
 * Returns Leaflet bounds, or null when the box is missing or invalid.
 */
const parseBoundingBox = boundingbox => {
    if (!Array.isArray(boundingbox) || boundingbox.length !== 4) return null;
    if (boundingbox.some(v => v == null || (typeof v === 'string' && v.trim() === ''))) {
        return null;
    }
    const [south, north, west, east] = boundingbox.map(Number);
    if (![south, north, west, east].every(Number.isFinite)) return null;
    return [
        [south, west],
        [north, east],
    ];
};

/**
 * Map autocomplete search component that allows users to search for locations.
 * When a location is selected, the map flies to the result's bounding box, capped at
 * zoom 18 (street level) so places and addresses are shown close up while cities and
 * districts still fit on screen. Without a valid bounding box it flies to the
 * coordinates at zoom 17. Both are capped at the map's max zoom.
 * Positioned in the top-left corner of the map with responsive width.
 *
 * The picked result is marked with a distinct, non-interactive magenta pin that is removed
 * when the search is cleared and replaced by the next search.
 *
 * @returns {React.ReactElement} Autocomplete component wrapped in a positioned container
 */
const MapAutocomplete = () => {
    const map = useMap();
    const [result, setResult] = useState(null);

    const onClear = useCallback(() => setResult(null), []);

    const onPick = pick => {
        if (
            !pick ||
            !isValidCoordinate(pick.lat, -90, 90) ||
            !isValidCoordinate(pick.lon, -180, 180)
        ) {
            console.warn('Invalid pick coordinates:', pick);
            return;
        }
        const lat = Number(pick.lat);
        const lon = Number(pick.lon);
        setResult({
            lat,
            lon,
            label: pick.name || pick.display_name,
            displayName: pick.display_name,
        });
        const maxZoom = getMaxZoom(map);
        const bounds = parseBoundingBox(pick.boundingbox);
        if (bounds) {
            map.flyToBounds(bounds, { maxZoom: Math.min(MAX_RESULT_ZOOM, maxZoom) });
        } else {
            map.flyTo([lat, lon], Math.min(FALLBACK_ZOOM, maxZoom));
        }
    };

    return (
        <>
            <Wrapper>
                <Autocomplete onClick={onPick} onClear={onClear} />
            </Wrapper>
            {result && (
                <SearchResultMarker
                    lat={result.lat}
                    lon={result.lon}
                    label={result.label}
                    displayName={result.displayName}
                />
            )}
        </>
    );
};

/**
 * Styled wrapper container for the autocomplete component.
 * Positioned absolutely in the top-left corner with responsive width.
 * Ensures autocomplete appears above map controls with high z-index.
 */
const Wrapper = styled.div`
    position: absolute;
    width: 300px;
    top: 10px;
    left: 10px;
    z-index: 9999999;
    @media only screen and (max-width: 768px) {
        width: 200px;
    }
`;

export default MapAutocomplete;
