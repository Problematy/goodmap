import React, { useState, useEffect, useMemo } from 'react';
import PropTypes from 'prop-types';
import { Marker } from 'react-leaflet';
import { isMobile } from 'react-device-detect';
import { useTranslation } from 'react-i18next';
import httpService from '../../services/http/httpService';
import useMapStore from '../Map/store/map.store';

import LocationDetailsBox from './LocationDetails';
import MobilePopup from './MobilePopup';
import DesktopPopup from './DesktopPopup';
import getTypedMarkerIcon from './getTypedMarkerIcon';

/**
 * Wrapper component that fetches full location details and renders them in a popup.
 * Automatically selects between mobile and desktop popup layouts based on device type.
 *
 * @param {Object} props - Component props
 * @param {Object} props.theplace - Basic place object containing at minimum a uuid
 * @param {string} props.theplace.uuid - Unique identifier for the location
 * @returns {React.ReactElement} Popup component with location details or loading state
 */
const LocationDetailsBoxWrapper = ({ theplace }) => {
    const { t } = useTranslation();
    const [place, setPlace] = useState(null);
    const ChosenPopup = isMobile ? MobilePopup : DesktopPopup;

    useEffect(() => {
        let isMounted = true;

        const fetchPlace = async () => {
            try {
                const fetchedPlace = await httpService.getLocation(theplace.uuid);
                if (isMounted) {
                    setPlace(fetchedPlace);
                }
            } catch (error) {
                if (isMounted) {
                    console.error('Failed to fetch location:', error);
                    setPlace({ error: true });
                }
            }
        };

        fetchPlace();

        return () => {
            isMounted = false;
        };
    }, [theplace.uuid]);

    // Mounted on the first showing and kept, so reopening a place does not count again until a
    // filter change rebuilds the markers. Not a `data-track` click: a link opens the popup too,
    // and a marker click can also close it.
    useEffect(() => {
        document.dispatchEvent(
            new CustomEvent('platzky:track', {
                detail: { name: 'place_open', props: { id: theplace.uuid } },
            }),
        );
    }, [theplace.uuid]);

    const renderContent = () => {
        if (place?.error) {
            return <p>{t('loadLocationError')}</p>;
        }
        if (place) {
            return <LocationDetailsBox place={place} />;
        }
        return <p>{t('loading')}</p>;
    };

    return <ChosenPopup>{renderContent()}</ChosenPopup>;
};

LocationDetailsBoxWrapper.propTypes = {
    theplace: PropTypes.shape({
        uuid: PropTypes.string.isRequired,
    }).isRequired,
};

/**
 * Interactive map marker component that displays location details in a popup when clicked.
 * Supports special visual indication for locations with remarks using an asterisk icon.
 *
 * @param {Object} props - Component props
 * @param {Object} props.place - Location data object
 * @param {number[]} props.place.position - Coordinates [latitude, longitude]
 * @param {Object} [props.place.marker] - Pin styling; marker.badge true adds an asterisk badge
 * @returns {React.ReactElement} Leaflet Marker component with click-to-show-details functionality
 */
const MarkerPopup = ({ place }) => {
    const selectedLocationId = useMapStore(state => state.selectedLocationId);
    const setSelectedLocationId = useMapStore(state => state.setSelectedLocationId);
    const [isClicked, setIsClicked] = useState(false);

    // TODO: this only opens the popup if `place`'s Marker is actually attached to
    // the map. Leaflet.markercluster detaches individual markers while they sit
    // inside an unexpanded cluster bubble, so a shared ?locationId= link to a
    // clustered location silently fails to open its popup on desktop (mobile's
    // MobilePopup is unaffected - it's a state-driven MUI Dialog, not tied to the
    // Leaflet marker). Fix: call the cluster group's zoomToShowLayer(marker, cb)
    // before/instead of setIsClicked when the marker is clustered. Covered by the
    // xfail'd test_shared_link_opens_popup_with_correct_content in e2e-tests.
    useEffect(() => {
        if (selectedLocationId === place.uuid) {
            setIsClicked(true);
            setSelectedLocationId(null);
        }
    }, [selectedLocationId, place.uuid, setSelectedLocationId]);

    const handleMarkerClick = () => {
        setIsClicked(true);
    };

    // react-leaflet compares `icon` by identity, so a fresh DivIcon on every render
    // would tear down and rebuild the marker's DOM - and every MarkerPopup re-renders
    // whenever anything writes selectedLocationId. `place` is one entry of the fetched
    // location list (see Markers.jsx), so its identity only changes on a refetch.
    const typedIcon = useMemo(() => getTypedMarkerIcon(place), [place]);

    const markerProps = {
        position: place.position,
        eventHandlers: {
            click: handleMarkerClick,
        },
    };

    if (typedIcon) {
        markerProps.icon = typedIcon;
    }

    return (
        // eslint-disable-next-line react/jsx-props-no-spreading -- icon is only conditionally set
        <Marker {...markerProps}>
            {isClicked && <LocationDetailsBoxWrapper theplace={place} />}
        </Marker>
    );
};

MarkerPopup.propTypes = {
    place: PropTypes.shape({
        position: PropTypes.arrayOf(PropTypes.number).isRequired,
        marker: PropTypes.shape({
            icon: PropTypes.oneOfType([PropTypes.string, PropTypes.number, PropTypes.bool]),
            color: PropTypes.oneOfType([PropTypes.string, PropTypes.number, PropTypes.bool]),
            badge: PropTypes.bool,
        }),
        uuid: PropTypes.string.isRequired,
    }).isRequired,
};

export default MarkerPopup;
