import React from 'react';

// React 19 renders `inert={true}` as the attribute; React 18 does not know the prop and passes
// a string through instead (and would drop `true` with a warning).
const INERT_VALUE = (React.version.startsWith('18.') ? '' : true) as unknown as boolean;

/** Spread on an element to make it inert under React 18 and 19. */
export const INERT_PROPS = { inert: INERT_VALUE } as const;

/** What a `skeleton` placeholder puts on a plain element: the marker rules.css draws from, and inert. */
export const SKELETON_PLACEHOLDER_PROPS = { 'data-skeleton': '', ...INERT_PROPS } as const;
