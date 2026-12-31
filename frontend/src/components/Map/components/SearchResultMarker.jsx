import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import { Marker, Tooltip } from 'react-leaflet';
import L from 'leaflet';
import { useTranslation } from 'react-i18next';

const WIDTH = 60;
const HEIGHT = 84;
// Gap between the pin head and the label above it.
const LABEL_GAP = 6;

// Teardrop pin with a white crosshair (ring, four ticks, centre dot) in its head.
const PIN_SVG =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 40" width="${WIDTH}" height="${HEIGHT}" aria-hidden="true" focusable="false">` +
    '<path d="M14 1C7 1 1.5 6.5 1.5 13.4 1.5 22.7 14 39 14 39s12.5-16.3 12.5-25.6C26.5 6.5 21 1 14 1z" fill="#d6006e" stroke="#ffffff" stroke-width="2"/>' +
    '<g fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round">' +
    '<circle cx="14" cy="13.5" r="6"/><path d="M14 5v5M14 17v5M5.5 13.5h5M17.5 13.5h5"/></g>' +
    '<circle cx="14" cy="13.5" r="1.9" fill="#ffffff"/></svg>';

/**
 * Builds the divIcon as a DOM element so the (external) label is set via setAttribute
 * and never parsed as HTML.
 */
const createSearchResultIcon = label => {
    const el = document.createElement('div');
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', label);
    el.innerHTML = PIN_SVG;
    return L.divIcon({
        html: el,
        iconSize: [WIDTH, HEIGHT],
        iconAnchor: [WIDTH / 2, HEIGHT],
        className: 'search-result-icon',
    });
};

// The icon's aria-label already names the place, so hide the visual tooltip from screen readers.
const hideFromAssistiveTech = e => e.target.getElement()?.setAttribute('aria-hidden', 'true');

/**
 * Pin showing the place picked in the map search. Bigger than place pins and magenta with a
 * crosshair in its head, so it stands out from them and from the user-location icon. Anchored
 * at its tip like a place pin. Non-interactive and out of the tab order, and below other
 * markers, so it never blocks clicks on nearby place pins.
 */
const SearchResultMarker = ({ lat, lon, label = '', displayName = '' }) => {
    const { t } = useTranslation();
    const ariaLabel = `${t('searchedPlace')}: ${displayName || label}`;
    const icon = useMemo(() => createSearchResultIcon(ariaLabel), [ariaLabel]);

    return (
        <Marker
            position={[lat, lon]}
            icon={icon}
            interactive={false}
            keyboard={false}
            zIndexOffset={-1000}
        >
            <Tooltip
                permanent
                direction="top"
                offset={[0, -(HEIGHT + LABEL_GAP)]}
                eventHandlers={{ add: hideFromAssistiveTech }}
            >
                {label}
            </Tooltip>
        </Marker>
    );
};

SearchResultMarker.propTypes = {
    lat: PropTypes.number.isRequired,
    lon: PropTypes.number.isRequired,
    label: PropTypes.string,
    displayName: PropTypes.string,
};

export default SearchResultMarker;
