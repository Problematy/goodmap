import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { MapContainer } from 'react-leaflet';
import LocationDetailsBox from '../../src/components/MarkerPopup/LocationDetails';
import MarkerPopup from '../../src/components/MarkerPopup/MarkerPopup';
import useMapStore from '../../src/components/Map/store/map.store';
import httpService from '../../src/services/http/httpService';

jest.mock('../../src/services/http/httpService');
jest.mock('react-device-detect', () => ({ isMobile: true }));
jest.mock('../../src/context/DeploymentDataContext', () => ({
    useDeploymentData: () => ({ locationSchema: {} }),
}));

const place = {
    title: 'Most Grunwaldzki',
    position: [51.1095, 17.0525],
    data: [
        ['length', 112.5],
        ['website', { type: 'hyperlink', value: 'x', html: '<a href="/site">the website</a>' }],
        ['CTA', { type: 'CTA', value: 'x', html: '<a href="/cta">Visit us</a>' }],
    ],
    metadata: { uuid: '21231' },
};

// Platzky's track.js reports a click as the nearest `data-track` element, with the attributes of
// everything around it added.
const trackedAs = element => {
    let attributes = {};
    for (let node = element.closest('[data-track]'); node; node = node.parentElement) {
        attributes = { ...node.dataset, ...attributes };
    }
    return attributes;
};

const placeAction = action => ({
    track: 'place_action',
    trackAction: action,
    trackSource: 'marker_popup',
    trackId: '21231',
});

describe('place_action', () => {
    beforeEach(() => {
        render(<LocationDetailsBox place={place} />);
    });

    it.each([
        ['navigate', /navigate me/i],
        ['share', /share/i],
        ['cta', 'Visit us'],
        ['link', 'the website'],
    ])('marks %s', (action, text) => {
        expect(trackedAs(screen.getByText(text))).toEqual(placeAction(action));
    });

    it('marks sending a report, not opening the form', () => {
        const openForm = screen.getByText(/report a problem/i);
        expect(trackedAs(openForm)).toEqual({});

        fireEvent.click(openForm);
        fireEvent.change(screen.getByRole('combobox'), { target: { value: 'other' } });

        expect(trackedAs(screen.getByDisplayValue('Submit'))).toEqual(placeAction('report'));
    });

    it('leaves plain values unmarked', () => {
        expect(trackedAs(screen.getByText('112.5'))).toEqual({});
    });
});

describe('place_open', () => {
    const events = [];
    const collect = event => events.push(event.detail);

    beforeEach(() => {
        events.length = 0;
        document.addEventListener('platzky:track', collect);
        httpService.getLocation.mockResolvedValue(place);
        render(
            <MapContainer center={place.position} zoom={10}>
                <MarkerPopup place={{ position: place.position, uuid: '21231' }} />
            </MapContainer>,
        );
    });

    afterEach(() => document.removeEventListener('platzky:track', collect));

    it.each([
        ['a marker click', () => fireEvent.click(screen.getByAltText(/marker/i))],
        ['a link', () => act(() => useMapStore.getState().setSelectedLocationId('21231'))],
    ])('is sent once when the popup is opened by %s', async (_, open) => {
        expect(events).toEqual([]);

        open();

        await waitFor(() => expect(screen.getByText(place.title)).toBeInTheDocument());
        expect(events).toEqual([{ name: 'place_open', props: { id: '21231' } }]);
    });
});
