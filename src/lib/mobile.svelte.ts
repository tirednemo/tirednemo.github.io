import { MediaQuery } from 'svelte/reactivity';

const coarse = new MediaQuery('(pointer: coarse)');

/** a touch screen, where there is no Enter or Tab key to press and a tap does the job */
export const isMobile = () => coarse.current;
