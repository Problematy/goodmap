import React from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MapContainer, useMap } from 'react-leaflet';
import { I18nextProvider } from 'react-i18next';
import i18next from 'i18next';
import enMap from '../../../src/locales/en/map.json';
import MapAutocomplete from '../../../src/components/Map/components/MapAutocomplete';
import AutoComplete from '../../../src/components/common/Autocomplete';
import '@testing-library/jest-dom/extend-expect';

/* eslint-disable camelcase */
const exampleMapResponseJson = [
    {
        place_id: 293025836,
        licence: 'Data © OpenStreetMap contributors, ODbL 1.0. http://osm.org/copyright',
        osm_type: 'relation',
        osm_id: 104778,
        lat: '39.4203978',
        lon: '-84.180897',
        class: 'boundary',
        type: 'administrative',
        place_rank: 12,
        importance: 0.5226241945245353,
        addresstype: 'county',
        name: 'Warren County',
        display_name: 'Warren County, Ohio, United States',
        boundingbox: ['39.2550740', '39.5894696', '-84.3652334', '-83.9769126'],
    },
    {
        place_id: 294425830,
        licence: 'Data © OpenStreetMap contributors, ODbL 1.0. http://osm.org/copyright',
        osm_type: 'relation',
        osm_id: 240095,
        lat: '37.3012246',
        lon: '-81.6909425',
        class: 'boundary',
        type: 'administrative',
        place_rank: 16,
        importance: 0.38472319726874576,
        addresstype: 'city',
        name: 'War',
        display_name: 'War, McDowell County, West Virginia, United States',
        boundingbox: ['37.2880250', '37.3138570', '-81.6973420', '-81.6653360'],
    },
    {
        place_id: 188384948,
        licence: 'Data © OpenStreetMap contributors, ODbL 1.0. http://osm.org/copyright',
        osm_type: 'relation',
        osm_id: 1759757,
        lat: '34.3191345',
        lon: '68.3360426',
        class: 'boundary',
        type: 'administrative',
        place_rank: 8,
        importance: 0.5060170723829673,
        addresstype: 'state',
        name: 'Maidan Wardak Province',
        display_name: 'Maidan Wardak Province, Afghanistan',
        boundingbox: ['33.6808164', '34.7976739', '67.2151689', '68.9699791'],
    },
    {
        place_id: 140246107,
        licence: 'Data © OpenStreetMap contributors, ODbL 1.0. http://osm.org/copyright',
        osm_type: 'node',
        osm_id: 9457970456,
        lat: '53.194951',
        lon: '5.5151261',
        class: 'place',
        type: 'hamlet',
        place_rank: 20,
        importance: 0.2792976647232802,
        addresstype: 'hamlet',
        name: 'War',
        display_name: 'War, Franeker, Waadhoeke, Frisia, Netherlands, 8802 PH, Netherlands',
        boundingbox: ['53.1749510', '53.2149510', '5.4951261', '5.5351261'],
    },
    {
        place_id: 213503336,
        licence: 'Data © OpenStreetMap contributors, ODbL 1.0. http://osm.org/copyright',
        osm_type: 'node',
        osm_id: 1195164092,
        lat: '20.9143438',
        lon: '74.688063',
        class: 'place',
        type: 'village',
        place_rank: 19,
        importance: 0.27501,
        addresstype: 'village',
        name: 'War',
        display_name: 'War, Dhule Taluka, Dhule District, Maharashtra, India',
        boundingbox: ['20.8943438', '20.9343438', '74.6680630', '74.7080630'],
    },
];
/* eslint-enable camelcase */

describe('should autocomplete work correctly', () => {
    beforeEach(() => {
        jest.spyOn(global, 'fetch').mockResolvedValue({
            json: jest.fn().mockResolvedValue(exampleMapResponseJson),
        });
        return act(() => render(<AutoComplete onClick={() => {}} />));
    });

    it('should render proper list', () => {
        const input = screen.getByRole('textbox');
        return act(() =>
            userEvent.type(input, 'War').then(() => {
                expect(screen.getByText('Warren County, Ohio, United States')).toBeInTheDocument();
            }),
        );
    });
});

/* eslint-disable camelcase */
const wroclawCafe = {
    place_id: 1,
    lat: '51.1093',
    lon: '17.0326',
    name: 'Cafe Rynek',
    display_name: 'Cafe Rynek, Rynek, Wrocław, Poland',
    boundingbox: ['51.10925', '51.10935', '17.03255', '17.03265'],
};
const wroclawCity = {
    place_id: 2,
    lat: '51.1089776',
    lon: '17.0326689',
    name: 'Wrocław',
    display_name: 'Wrocław, Lower Silesian Voivodeship, Poland',
    boundingbox: ['50.9776', '51.2100', '16.8073', '17.1762'],
};
const noBoxPlace = {
    place_id: 3,
    lat: '52.5',
    lon: '13.4',
    name: 'Nowhere',
    display_name: 'Nowhere, Berlin, Germany',
};
const badCoordsPlace = {
    place_id: 4,
    lat: 'abc',
    lon: '13.4',
    name: 'Broken',
    display_name: 'Broken, Nowhere',
    boundingbox: ['1', '2', '3', '4'],
};
/* eslint-enable camelcase */

const i18n = i18next.createInstance();
i18n.init({
    lng: 'en',
    resources: { en: { translation: enMap } },
    interpolation: { escapeValue: false },
});

let mapInstance;
const MapCapture = () => {
    mapInstance = useMap();
    return null;
};

const renderMap = async (maxZoom = undefined) =>
    act(async () => {
        render(
            <I18nextProvider i18n={i18n}>
                <MapContainer
                    center={[51.1, 17.0]}
                    zoom={10}
                    style={{ height: 400, width: 400 }}
                    maxZoom={maxZoom}
                >
                    <MapAutocomplete />
                    <MapCapture />
                </MapContainer>
            </I18nextProvider>,
        );
    });

const searchAndPick = async (results, text, displayName) => {
    global.fetch.mockResolvedValue({ json: jest.fn().mockResolvedValue(results) });
    await userEvent.type(screen.getByRole('textbox'), text);
    await userEvent.click(await screen.findByText(displayName, {}, { timeout: 3000 }));
};

const pin = displayName => screen.queryByRole('img', { name: `Searched place: ${displayName}` });
const allPins = () => document.querySelectorAll('.leaflet-marker-icon.search-result-icon');

const mockJsdomGaps = () => {
    // Leaflet's keyboard handler calls window.scrollTo on mousedown; jsdom doesn't implement it.
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    jest.spyOn(global, 'fetch').mockResolvedValue({ json: jest.fn().mockResolvedValue([]) });
    // Leaflet 1.9 turns two clicks within 200 ms into a simulated dblclick and reads pointer
    // coordinates, which are NaN in jsdom, so it throws. Make every clock read 1 s later so rapid
    // test clicks never pair up.
    let fakeNow = 0;
    jest.spyOn(Date, 'now').mockImplementation(() => {
        fakeNow += 1000;
        return fakeNow;
    });
};

describe('MapAutocomplete map max zoom', () => {
    beforeEach(() => mockJsdomGaps());
    afterEach(() => jest.restoreAllMocks());

    it('caps maxZoom at the map max zoom when it is lower than 18', async () => {
        await renderMap(16);
        const flyToBounds = jest
            .spyOn(mapInstance, 'flyToBounds')
            .mockImplementation(() => mapInstance);
        await searchAndPick([wroclawCafe], 'Cafe', wroclawCafe.display_name);
        expect(flyToBounds).toHaveBeenCalledWith(expect.any(Array), { maxZoom: 16 });
    });
});

describe('MapAutocomplete search zoom, result pin and clearing', () => {
    let flyToBounds;
    let flyTo;

    beforeEach(async () => {
        mockJsdomGaps();
        await renderMap();
        flyToBounds = jest.spyOn(mapInstance, 'flyToBounds').mockImplementation(() => mapInstance);
        flyTo = jest.spyOn(mapInstance, 'flyTo').mockImplementation(() => mapInstance);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('flies to the tiny bbox of a point result with numeric bounds and maxZoom 18', async () => {
        await searchAndPick([wroclawCafe], 'Cafe', wroclawCafe.display_name);
        expect(flyToBounds).toHaveBeenCalledTimes(1);
        expect(flyToBounds).toHaveBeenCalledWith(
            [
                [51.10925, 17.03255],
                [51.10935, 17.03265],
            ],
            { maxZoom: 18 },
        );
        expect(flyTo).not.toHaveBeenCalled();
    });

    it('flies to the city bbox of an area result', async () => {
        await searchAndPick([wroclawCity], 'Wroc', wroclawCity.display_name);
        expect(flyToBounds).toHaveBeenCalledWith(
            [
                [50.9776, 16.8073],
                [51.21, 17.1762],
            ],
            { maxZoom: 18 },
        );
    });

    it('flies to numeric lat/lon at zoom 17 when there is no bounding box', async () => {
        await searchAndPick([noBoxPlace], 'Nowh', noBoxPlace.display_name);
        expect(flyTo).toHaveBeenCalledWith([52.5, 13.4], 17);
        expect(flyToBounds).not.toHaveBeenCalled();
    });

    it('falls back to flyTo when the bounding box is malformed', async () => {
        await searchAndPick(
            [{ ...noBoxPlace, boundingbox: ['x', '1', '2', '3'] }],
            'Nowh',
            noBoxPlace.display_name,
        );
        expect(flyTo).toHaveBeenCalledWith([52.5, 13.4], 17);
        expect(flyToBounds).not.toHaveBeenCalled();
    });

    it('adds a labelled pin with a tooltip for the picked result', async () => {
        expect(allPins()).toHaveLength(0);
        await searchAndPick([wroclawCafe], 'Cafe', wroclawCafe.display_name);
        expect(
            await screen.findByRole('img', { name: `Searched place: ${wroclawCafe.display_name}` }),
        ).toBeInTheDocument();
        expect(allPins()).toHaveLength(1);
        const tooltip = document.querySelector('.leaflet-tooltip');
        expect(tooltip.textContent).toBe('Cafe Rynek');
        expect(tooltip).toHaveAttribute('aria-hidden', 'true');
    });

    it('replaces the pin on a second pick', async () => {
        await searchAndPick([wroclawCafe], 'Cafe', wroclawCafe.display_name);
        expect(pin(wroclawCafe.display_name)).toBeInTheDocument();
        await userEvent.clear(screen.getByRole('textbox'));
        await searchAndPick([wroclawCity], 'Wroc', wroclawCity.display_name);
        await waitFor(() => expect(pin(wroclawCity.display_name)).toBeInTheDocument());
        expect(pin(wroclawCafe.display_name)).not.toBeInTheDocument();
        expect(allPins()).toHaveLength(1);
        expect(document.querySelector('.leaflet-tooltip')).toHaveAttribute('aria-hidden', 'true');
    });

    it('hides the clear button when the input is empty', async () => {
        expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
        await userEvent.type(screen.getByRole('textbox'), 'a');
        expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
    });

    it('removes the pin with the clear button', async () => {
        await searchAndPick([wroclawCafe], 'Cafe', wroclawCafe.display_name);
        expect(allPins()).toHaveLength(1);
        await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
        expect(allPins()).toHaveLength(0);
        expect(screen.getByRole('textbox')).toHaveValue('');
        expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
    });

    it('shows suggestions for a new query typed after clearing a picked result', async () => {
        await searchAndPick([wroclawCafe], 'Cafe', wroclawCafe.display_name);
        await userEvent.click(screen.getByRole('button', { name: 'Clear search' }));
        global.fetch.mockResolvedValue({ json: jest.fn().mockResolvedValue([wroclawCity]) });
        await userEvent.type(screen.getByRole('textbox'), 'Wroc');
        await act(async () => {
            await new Promise(resolve => {
                setTimeout(resolve, 600);
            });
        });
        expect(await screen.findByText(wroclawCity.display_name)).toBeInTheDocument();
    });

    it('shows suggestions for a query retyped after a pick without clearing', async () => {
        await searchAndPick([wroclawCafe], 'Cafe', wroclawCafe.display_name);
        global.fetch.mockResolvedValue({ json: jest.fn().mockResolvedValue([wroclawCity]) });
        await userEvent.clear(screen.getByRole('textbox'));
        await userEvent.type(screen.getByRole('textbox'), 'Wroc');
        await act(async () => {
            await new Promise(resolve => {
                setTimeout(resolve, 600);
            });
        });
        expect(await screen.findByText(wroclawCity.display_name)).toBeInTheDocument();
    });

    it('removes the pin with Escape', async () => {
        await searchAndPick([wroclawCafe], 'Cafe', wroclawCafe.display_name);
        expect(allPins()).toHaveLength(1);
        await userEvent.type(screen.getByRole('textbox'), '{Escape}');
        expect(allPins()).toHaveLength(0);
        expect(screen.getByRole('textbox')).toHaveValue('');
    });

    it('removes the pin when the user deletes all the text', async () => {
        await searchAndPick([wroclawCafe], 'Cafe', wroclawCafe.display_name);
        expect(allPins()).toHaveLength(1);
        await userEvent.clear(screen.getByRole('textbox'));
        expect(allPins()).toHaveLength(0);
    });

    it('neither flies nor pins on invalid coordinates, and warns', async () => {
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
        await searchAndPick([badCoordsPlace], 'Brok', badCoordsPlace.display_name);
        expect(warn).toHaveBeenCalled();
        expect(flyTo).not.toHaveBeenCalled();
        expect(flyToBounds).not.toHaveBeenCalled();
        expect(allPins()).toHaveLength(0);
    });

    it('rejects blank coordinates instead of treating them as 0', async () => {
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
        await searchAndPick(
            [{ ...badCoordsPlace, lat: '', lon: '' }],
            'Brok',
            badCoordsPlace.display_name,
        );
        expect(warn).toHaveBeenCalled();
        expect(flyTo).not.toHaveBeenCalled();
        expect(flyToBounds).not.toHaveBeenCalled();
        expect(allPins()).toHaveLength(0);
    });

    it('keeps the search pin out of the tab order and non-interactive', async () => {
        await searchAndPick([wroclawCafe], 'Cafe', wroclawCafe.display_name);
        const icon = allPins()[0];
        expect(icon).not.toHaveAttribute('tabindex');
        expect(icon).not.toHaveClass('leaflet-interactive');
        expect(icon.querySelector('[tabindex]')).toBeNull();
        expect(document.querySelector('.leaflet-tooltip')).not.toHaveClass('leaflet-interactive');
    });
});
