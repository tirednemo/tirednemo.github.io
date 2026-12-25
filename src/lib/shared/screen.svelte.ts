import { MediaQuery } from 'svelte/reactivity';

const coarse = new MediaQuery('(pointer: coarse)');
// the same limits as the `small` variant in layout.css
const small = new MediaQuery('(max-width: 39.99rem), (max-height: 29.99rem)');

export const isMobile = () => coarse.current;

export const isSmall = () => small.current;
