import PropTypes from 'prop-types';
import styled, { keyframes } from 'styled-components';
import ExploreIcon from '@mui/icons-material/Explore';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import ShareIcon from '@mui/icons-material/Share';
import { useTranslation } from 'react-i18next';
import { isMobile } from 'react-device-detect';
import React, { useState } from 'react';
import { buttonStyleSmall } from '../../styles/buttonStyle';
import getContentAsString from './fieldContent';
import FieldRenderer from './FieldRenderer';
import ReportProblemForm from './ReportProblemForm';
import toast from '../../utils/toast';

const PopupContainer = styled.div`
    padding: 8px 4px;
    min-width: 280px;
`;

const PopupHeader = styled.div`
    text-align: center;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid #eee;
`;

const PopupTitle = styled.h3`
    font-size: 18px;
    font-weight: 600;
    color: #1a1a1a;
    margin: 0 0 4px 0;
`;

const PopupSubtitle = styled.p`
    font-size: 13px;
    color: #666;
    margin: 0;
    text-transform: capitalize;
`;

const DetailsGrid = styled.div`
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 8px 16px;
    margin: 0 8px 16px 8px;
    font-size: 13px;
`;

const DetailLabel = styled.span`
    color: #666;
    text-transform: capitalize;
`;

const DetailValue = styled.span`
    color: #1a1a1a;
    font-weight: 500;
    word-break: break-word;
`;

// The CTA is a link the server rendered (goodmap/field_types.py), so its button look is
// styling rather than markup, and belongs here where the CTA fields are already selected.
// An anchor also gets middle-click, "copy link address" and a screen reader announcing
// where it goes, which the old onClick button did not.
const CTAContainer = styled.div`
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 8px;

    /* FieldRenderer wraps each value in an inline span; blockifying only the wrapper leaves
       markup a plugin renders inside the CTA in its own flow. */
    > span {
        display: block;
    }

    a {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 40px;
        padding: 8px 16px;
        border: none;
        border-radius: 8px;
        background-color: ${() => globalThis.SECONDARY_COLOR || 'black'};
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
        color: white;
        font-size: 16px;
        font-weight: 600;
        line-height: 1.25;
        text-align: center;
        text-decoration: none;
        cursor: pointer;
        transition: filter 0.2s ease-in-out, box-shadow 0.2s ease-in-out, transform 0.1s ease-in-out;
    }

    /* Darkening by filter rather than a second colour keeps the hover correct for whatever
       SECONDARY_COLOR the deployment sets. */
    a:hover {
        filter: brightness(0.9);
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
    }

    a:active {
        filter: brightness(0.85);
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
        transform: translateY(1px);
    }

    a:focus-visible {
        outline: 2px solid ${() => globalThis.SECONDARY_COLOR || 'black'};
        outline-offset: 2px;
    }
`;

// The map's loading spinner (MapLoadingOverlay's DefaultSpinner) as an image, so it can be an
// `<img>`'s own background: the server's markup has no element of ours to put one in.
const ring = arc =>
    `url("data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 50 50'>` +
            `<circle cx='25' cy='25' r='23' fill='none' stroke='#e0e0e0' stroke-width='4'/>` +
            `<circle cx='25' cy='25' r='23' fill='none' stroke='#1976d2' stroke-width='4' ` +
            `stroke-dasharray='36 109' stroke-linecap='butt'>${arc}</circle></svg>`,
    )}")`;
const spinner = ring(
    `<animateTransform attributeName='transform' type='rotate' from='0 25 25' ` +
        `to='360 25 25' dur='1s' repeatCount='indefinite'/>`,
);
const spinnerStill = ring('');

const fadeIn = keyframes`
    from {
        opacity: 0;
    }
    to {
        opacity: 1;
    }
`;

// Images the server rendered (`type: "image"`, platzky's [image] shortcode) arrive as plain
// `<img>` tags, so their size is decided here: the popup's width, whatever the data asked for.
// Until a photo has fully arrived it is not shown - a browser would draw it top-down as it
// downloads - and holds a spinner in a placeholder of about the height it will take;
// `markLoadState` says when it has arrived, or failed to.
const ImagesContainer = styled.div`
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0 8px 16px 8px;

    > span {
        display: block;
    }

    img {
        display: block;
        width: 100%;
        max-width: 100%;
        height: 180px;
        border-radius: 8px;
        background: #f5f5f5 ${spinner} center / 50px no-repeat;
        /* Draws the downloading picture outside its own box, leaving only the background. */
        object-position: -10000px 0;
    }

    img[data-load-state='loaded'] {
        width: auto;
        height: auto;
        background: none;
        object-position: 50% 50%;
        animation: ${fadeIn} 0.2s ease-out;
    }

    /* A broken-image icon tells a visitor nothing they can act on. */
    img[data-load-state='error'] {
        display: none;
    }

    @media (prefers-reduced-motion: reduce) {
        img {
            background-image: ${spinnerStill};
        }

        img[data-load-state='loaded'] {
            background-image: none;
            animation: none;
        }
    }
`;

const markImage = (img, loaded) => {
    img.dataset.loadState = loaded ? 'loaded' : 'error'; // eslint-disable-line no-param-reassign
};

/**
 * Marks each `<img>` under `node` as `loaded` or `error` once it settles, for the CSS above.
 * The markup is the server's, so React attaches no `onLoad` to it; `load` and `error` do not
 * bubble, hence the capture phase. An image already settled - from the cache - is marked now.
 */
const markLoadState = node => {
    if (!node) return;
    node.querySelectorAll('img').forEach(img => {
        if (img.complete) markImage(img, img.naturalWidth > 0);
    });
    const onSettle = event => {
        if (event.target instanceof HTMLImageElement)
            markImage(event.target, event.type === 'load');
    };
    node.addEventListener('load', onSettle, true);
    node.addEventListener('error', onSettle, true);
};

const ImagesSection = ({ children }) => (
    <ImagesContainer ref={markLoadState}>{children}</ImagesContainer>
);

ImagesSection.propTypes = {
    children: PropTypes.node.isRequired,
};

const ActionButton = styled.button`
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 4px;
    color: #888;
    font-size: 11px;
    transition: color 0.2s;
    background: none;
    border: none;
    padding: 0;

    &:hover,
    &:focus {
        color: ${props => props.$hoverColor};
    }
`;

/**
 * Checks if a value is a custom object type (not an array or null).
 *
 * @param {*} value - Value to check
 * @returns {boolean} True if value is an object, not null, and not an array
 */
const isCustomValue = value => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * Component that renders a location detail value.
 * Handles both standard values (strings, numbers, arrays) and typed values the server rendered.
 *
 * @param {Object} props - Component props
 * @param {string|number|Array|Object} props.valueToDisplay - Value to display, can be primitive or custom type object
 * @returns {React.ReactElement} Paragraph element containing the formatted value
 */
const LocationDetailsValue = ({ valueToDisplay }) => (
    <span>
        {isCustomValue(valueToDisplay) ? (
            <FieldRenderer value={valueToDisplay} />
        ) : (
            getContentAsString(valueToDisplay)
        )}
    </span>
);

LocationDetailsValue.propTypes = {
    valueToDisplay: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.number,
        PropTypes.array,
        PropTypes.object,
    ]).isRequired,
};

/**
 * Button component that opens native navigation apps with the location coordinates.
 * Uses the 'geo:' URI scheme to trigger navigation on mobile devices.
 * Only displayed on mobile devices.
 *
 * @param {Object} props - Component props
 * @param {Object} props.place - Location data object
 * @param {number[]} props.place.position - Coordinates [latitude, longitude]
 * @returns {React.ReactElement} Anchor element styled as a button for navigation
 */
const NavigateMeButton = ({ place }) => {
    const { t } = useTranslation();
    return (
        <a
            data-track="place_action"
            data-track-action="navigate"
            data-track-id={place.metadata.uuid}
            href={`geo:${place.position[0]},${place.position[1]}?q=${place.position[0]},${place.position[1]}`}
            style={{ textDecoration: 'none', alignItems: 'center', height: '20%' }}
        >
            <p
                style={{
                    ...buttonStyleSmall,
                    marginTop: '8px',
                    marginBottom: '8px',
                    justifyContent: 'center',
                    display: 'flex',
                }}
            >
                <ExploreIcon style={{ color: 'white', marginRight: '10px' }} />
                <span>{t('navigateMeButton')}</span>
            </p>
        </a>
    );
};

NavigateMeButton.propTypes = {
    place: PropTypes.shape({
        position: (props, propName, componentName) => {
            const position = props[propName];
            if (!Array.isArray(position)) {
                return new Error(
                    `Invalid prop '${propName}' supplied to '${componentName}'. Expected an array.`,
                );
            }
            if (position.length < 2) {
                return new Error(
                    `Invalid prop '${propName}' supplied to '${componentName}'. Expected at least 2 elements.`,
                );
            }
            if (!position.every(coord => typeof coord === 'number')) {
                return new Error(
                    `Invalid prop '${propName}' supplied to '${componentName}'. All elements must be numbers.`,
                );
            }
            return null;
        },
        metadata: PropTypes.shape({
            uuid: PropTypes.string.isRequired,
        }).isRequired,
    }).isRequired,
};

// Which popup section a field shows in, by its value's `type` - never by its label, which is
// `gettext(field)` and so differs per locale. Anything not listed is a labelled detail.
const SECTION_BY_TYPE = new Map([
    ['image', 'images'],
    ['CTA', 'actions'],
]);

// In display order. A `labelled` section pairs each value with its field name.
const SECTIONS = [
    { key: 'images', Container: ImagesSection, labelled: false },
    { key: 'details', Container: DetailsGrid, labelled: true },
    { key: 'actions', Container: CTAContainer, labelled: false },
];

const sectionOf = ([, value]) => SECTION_BY_TYPE.get(value?.type) ?? 'details';

/**
 * Component that renders location details: title, subtitle, then each section of fields.
 * Fields are placed in a section by their value's `type` (see SECTION_BY_TYPE).
 *
 * @param {Object} props - Component props
 * @param {Object} props.place - Location data object
 * @param {string} props.place.title - Location title
 * @param {string} props.place.subtitle - Location subtitle
 * @param {Array<[string, *]>} props.place.data - Array of [category, value] tuples
 * @returns {React.ReactElement} Div containing formatted location details
 */
const LocationDetails = ({ place }) => (
    <PopupContainer>
        <PopupHeader>
            <PopupTitle>{place.title}</PopupTitle>
            {place.subtitle && <PopupSubtitle>{place.subtitle}</PopupSubtitle>}
        </PopupHeader>

        {SECTIONS.map(({ key, Container, labelled }) => {
            const entries = place.data.filter(entry => sectionOf(entry) === key);
            if (entries.length === 0) return null;
            return (
                // The server renders the CTA links, so their container carries the event.
                <Container
                    key={key}
                    data-track={key === 'actions' ? 'place_action' : undefined}
                    data-track-action="cta"
                    data-track-id={place.metadata.uuid}
                >
                    {/* Keyed by position: labels are translated, so two fields may share one.
                        The server's order is fixed per place, so the position is stable. */}
                    {entries.map(([category, value], index) =>
                        labelled ? (
                            // eslint-disable-next-line react/no-array-index-key
                            <React.Fragment key={index}>
                                <DetailLabel>{category}</DetailLabel>
                                <DetailValue>
                                    {/* Not on DetailValue: it fills the column, so clicks beside
                                        the link would count too. */}
                                    <span
                                        data-track={
                                            value?.type === 'hyperlink' ? 'place_action' : undefined
                                        }
                                        data-track-action="link"
                                        data-track-id={place.metadata.uuid}
                                    >
                                        <LocationDetailsValue valueToDisplay={value} />
                                    </span>
                                </DetailValue>
                            </React.Fragment>
                        ) : (
                            // eslint-disable-next-line react/no-array-index-key
                            <LocationDetailsValue key={index} valueToDisplay={value} />
                        ),
                    )}
                </Container>
            );
        })}
    </PopupContainer>
);

LocationDetails.propTypes = {
    place: PropTypes.shape({
        title: PropTypes.string.isRequired,
        subtitle: PropTypes.string,
        // [category, value] tuples where value's shape varies by field type - can't be typed more precisely.
        // eslint-disable-next-line react/forbid-prop-types
        data: PropTypes.arrayOf(PropTypes.array).isRequired,
        metadata: PropTypes.shape({
            uuid: PropTypes.string.isRequired,
        }).isRequired,
    }).isRequired,
};

/**
 * Button component that shares or copies a link to the current location.
 * On mobile, tries the Web Share API first, falling back to clipboard copy.
 * On desktop, copies the URL to clipboard and shows a toast notification.
 *
 * @param {Object} props - Component props
 * @param {Object} props.place - Location data object
 * @param {Object} props.place.metadata - Metadata object
 * @param {string} props.place.metadata.uuid - Unique identifier for the location
 * @returns {React.ReactElement} Button element for sharing the location
 */
const ShareLocationButton = ({ place }) => {
    const { t } = useTranslation();

    const copyToClipboard = async url => {
        if (!navigator.clipboard) {
            toast.error(t('linkCopyFailed'));
            return;
        }
        try {
            await navigator.clipboard.writeText(url);
            toast.success(t('linkCopied'));
        } catch {
            toast.error(t('linkCopyFailed'));
        }
    };

    const handleShare = async () => {
        const shareUrl = `${globalThis.location.origin}${globalThis.location.pathname}?locationId=${place.metadata.uuid}`;

        if (navigator.share) {
            try {
                await navigator.share({ url: shareUrl });
            } catch (err) {
                if (err.name !== 'AbortError') {
                    await copyToClipboard(shareUrl);
                }
            }
        } else {
            await copyToClipboard(shareUrl);
        }
    };

    return (
        <ActionButton
            type="button"
            data-track="place_action"
            data-track-action="share"
            data-track-id={place.metadata.uuid}
            onClick={handleShare}
            $hoverColor="#1976d2"
        >
            <ShareIcon style={{ fontSize: 14 }} />
            <span>{t('shareLocation')}</span>
        </ActionButton>
    );
};

ShareLocationButton.propTypes = {
    place: PropTypes.shape({
        metadata: PropTypes.shape({
            uuid: PropTypes.string.isRequired,
        }).isRequired,
    }).isRequired,
};

/**
 * Main component that wraps location details with additional features.
 * Includes location details, optional navigation button (mobile only), and report problem form.
 * Manages the visibility state of the problem reporting form.
 *
 * @param {Object} props - Component props
 * @param {Object} props.place - Location data object
 * @param {string} props.place.title - Location title
 * @param {string} props.place.subtitle - Location subtitle
 * @param {Array<[string, *]>} props.place.data - Array of [category, value] tuples
 * @param {number[]} props.place.position - Coordinates [latitude, longitude]
 * @param {Object} props.place.metadata - Metadata object
 * @param {string} props.place.metadata.uuid - Unique identifier for the location
 * @returns {React.ReactElement} Fragment containing location details, navigation button, and report form
 */
const LocationDetailsBox = ({ place }) => {
    const { t } = useTranslation();
    const [showForm, setShowForm] = useState(false);
    const toggleForm = () => setShowForm(!showForm);

    return (
        <>
            <LocationDetails place={place} />

            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    marginRight: 25,
                    marginLeft: 25,
                    marginTop: 1,
                }}
            >
                {isMobile && <NavigateMeButton place={place} />}
            </div>

            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '8px',
                    marginBottom: '5px',
                }}
            >
                <ShareLocationButton place={place} />
                <ActionButton type="button" onClick={toggleForm} $hoverColor="#d32f2f">
                    <ReportProblemOutlinedIcon style={{ fontSize: 14 }} />
                    <span>{t('ReportIssueButton')}</span>
                </ActionButton>
            </div>
            {showForm && <ReportProblemForm placeId={place.metadata.uuid} />}
        </>
    );
};

LocationDetailsBox.propTypes = {
    place: PropTypes.shape({
        title: PropTypes.string.isRequired,
        subtitle: PropTypes.string,
        // [category, value] tuples where value's shape varies by field type - can't be typed more precisely.
        // eslint-disable-next-line react/forbid-prop-types
        data: PropTypes.arrayOf(PropTypes.array).isRequired,
        position: PropTypes.arrayOf(PropTypes.number).isRequired,
        metadata: PropTypes.shape({
            uuid: PropTypes.string.isRequired,
        }).isRequired,
    }).isRequired,
};

export default LocationDetailsBox;
