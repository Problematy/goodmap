import React, { useState, useEffect, useCallback, useRef } from 'react';
import styled from 'styled-components';
import { useTranslation } from 'react-i18next';
import PropTypes from 'prop-types';
import useDebounce from '../../utils/hooks/useDebounce';
import useAutocomplete from '../../services/hooks/useAutocomplete';

/**
 * Autocomplete search component with debounced input and suggestion dropdown.
 * Provides search functionality with real-time suggestions from an autocomplete service.
 *
 * @param {Object} props - Component props
 * @param {Function} props.onClick - Callback function triggered when a suggestion is clicked
 * @param {Function} [props.onClear] - Called when the search is cleared (clear button, Escape,
 *   or the user deleting all text)
 * @returns {React.ReactElement} Autocomplete input with suggestion dropdown
 */
const AutoComplete = ({ onClick, onClear = () => {} }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const searchTermDebounced = useDebounce(searchTerm);
    const { data, clear } = useAutocomplete(searchTermDebounced);
    const { t } = useTranslation();
    const timeoutRef = useRef(null);

    useEffect(
        () => () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        },
        [],
    );

    const handleInputChange = e => {
        const term = e.target.value;
        setSearchTerm(term);
        if (term === '' && searchTerm !== '') onClear();
    };

    const clearSearch = useCallback(() => {
        // Drop a pending suggestions reset from clickItem. Unreachable today (the 500ms input
        // debounce outlasts the 400ms reset), but it guards against a shorter debounce.
        clearTimeout(timeoutRef.current);
        setSearchTerm('');
        clear();
        onClear();
    }, [clear, onClear]);

    const handleKeyDown = e => {
        if (e.key === 'Escape') clearSearch();
    };

    const clickItem = useCallback(
        item => {
            setSearchTerm(item.display_name);
            onClick(item);
            clearTimeout(timeoutRef.current);
            timeoutRef.current = setTimeout(() => {
                clear();
            }, 400);
        },
        [onClick, clear],
    );

    const primaryColor = globalThis.PRIMARY_COLOR || 'white';
    const secondaryColor = globalThis.SECONDARY_COLOR || 'black';

    return (
        <Box style={{ backgroundColor: primaryColor }}>
            <InputBox>
                <StyledInput
                    type="text"
                    value={searchTerm}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder={t('search')}
                    $primaryColor={primaryColor}
                    $secondaryColor={secondaryColor}
                />
                {searchTerm && (
                    <ClearButton
                        type="button"
                        onClick={clearSearch}
                        aria-label={t('clearSearch')}
                        $color={secondaryColor}
                    >
                        ×
                    </ClearButton>
                )}
            </InputBox>

            {data.some(it => it.display_name !== searchTerm) && (
                <SuggestionList style={{ backgroundColor: primaryColor }}>
                    {data
                        .filter(it => it.display_name !== searchTerm)
                        .map(item => (
                            <SuggestionItem
                                key={item?.place_id}
                                onClick={() => clickItem(item)}
                                $textColor={secondaryColor}
                            >
                                {item.display_name}
                            </SuggestionItem>
                        ))}
                </SuggestionList>
            )}
        </Box>
    );
};

AutoComplete.propTypes = {
    onClick: PropTypes.func.isRequired,
    onClear: PropTypes.func,
};

const Box = styled.div`
    z-index: 999999999;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
`;

const InputBox = styled.div`
    position: relative;
    height: 50px;
`;

const ClearButton = styled.button`
    position: absolute;
    top: 50%;
    right: 8px;
    transform: translateY(-50%);
    width: 32px;
    height: 32px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: ${props => props.$color || 'black'};
    font-size: 1.5rem;
    line-height: 1;
    cursor: pointer;

    &:hover {
        background-color: color-mix(in srgb, ${props => props.$color || 'black'} 10%, transparent);
    }

    &:focus-visible {
        outline: 2px solid ${props => props.$color || 'black'};
    }
`;

const StyledInput = styled.input`
    margin: 0 auto;
    height: 100%;
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: center;
    padding: 0 40px;
    box-sizing: border-box;
    outline: none;
    border: 2px solid;
    border-radius: 8px;
    font-size: 1rem;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
    background-color: ${props => props.$primaryColor || 'white'};
    border-color: ${props => props.$secondaryColor || 'black'};
    color: ${props => props.$secondaryColor || 'black'};

    &::placeholder {
        color: ${props => props.$secondaryColor || 'black'};
        opacity: 0.7;
        font-weight: 500;
    }

    &:focus {
        box-shadow: 0 0 0 3px
            color-mix(in srgb, ${props => props.$secondaryColor || 'black'} 30%, transparent);
    }
`;

const SuggestionList = styled.ul`
    z-index: 9999999;
    position: absolute;
    top: 54px;
    min-width: 100%;
    max-width: 100%;
    border-radius: 8px;
    padding: 4px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    margin: 0;
`;

const SuggestionItem = styled.li`
    max-width: 100%;
    cursor: pointer;
    font-size: 0.875rem;
    list-style-type: none;
    padding: 10px 12px;
    border-radius: 6px;
    transition: background-color 0.15s ease;
    color: ${props => props.$textColor || 'black'};

    &:hover {
        background-color: color-mix(
            in srgb,
            ${props => props.$textColor || 'black'} 10%,
            transparent
        );
    }
`;

export default AutoComplete;
