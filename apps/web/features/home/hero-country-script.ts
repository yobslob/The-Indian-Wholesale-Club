import { COUNTRY_SHORT } from '@repo/shared/domain';

/**
 * Inline, straight after the opening's words: the visitor's country in its place before the first paint, so the words never change
 * under the eye. The same name as countryLabel (tests/hero-country.test.ts runs both for every country).
 */
export const HERO_COUNTRY_SCRIPT = `(function(){try{var d=document.documentElement.dataset;if(d.marketSure===undefined)return;
var c=d.market,n=${JSON.stringify(COUNTRY_SHORT)}[c]||new Intl.DisplayNames(['en'],{type:'region'}).of(c.toUpperCase()).replace(/ SAR China$/,'').replace(/ \\(.*\\)$/,'').replace(/^The /,'');
document.querySelector('[data-hero-where]').textContent=n}catch(e){}})();`;
