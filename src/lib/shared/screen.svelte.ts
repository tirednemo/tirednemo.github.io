import { MediaQuery } from 'svelte/reactivity';

const coarse = new MediaQuery('(pointer: coarse)');
// the same limits as the `small` variant in layout.css
const small = new MediaQuery('(max-width: 39.99rem), (max-height: 29.99rem)');

/** a touch screen, where there is no Enter or Tab key to press and a tap does the job */
export const isMobile = () => coarse.current;

/** a phone either way up, where an open window takes the whole screen */
export const isSmall = () => small.current;
