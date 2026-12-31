import {createOnlineRouteMapControl} from './route-basemap.mjs';
// Synthetic hand-written line in provider's public Berlin sample area. No imports, GPS,
// localStorage/IndexedDB, service worker, analytics, accounts, or offline downloads.
const FICTITIOUS_SEGMENTS=Object.freeze([Object.freeze([[52.513,13.376],[52.516,13.380],[52.515,13.389],[52.519,13.395]].map(Object.freeze))]);
const control=createOnlineRouteMapControl({getSegments:()=>FICTITIOUS_SEGMENTS});
document.querySelector('#map-test').append(control.element);
