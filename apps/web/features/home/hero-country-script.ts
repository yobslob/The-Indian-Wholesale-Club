import { COUNTRY_OWN_WORDS, COUNTRY_WITH_THE } from '@repo/shared/domain';

/**
 * Inline, straight after the line: the visitor's country at its end before the first paint, so the words never change under the
 * eye. The same name as countryWords (tests/hero-country.test.ts runs both for every country).
 */
export const HERO_COUNTRY_SCRIPT = `(function(){try{var d=document.documentElement.dataset;if(d.marketSure===undefined)return;
var c=d.market,n=${JSON.stringify(COUNTRY_OWN_WORDS)}[c];
if(!n){n=new Intl.DisplayNames(['en'],{type:'region'}).of(c.toUpperCase()).replace(/ SAR China$/,'').replace(/ \\(.*\\)$/,'').replace(/^The /,'');
if(${JSON.stringify([...COUNTRY_WITH_THE].join(' '))}.split(' ').indexOf(c)>=0)n='the '+n}
document.querySelector('[data-hero-where]').textContent=' in '+n}catch(e){}})();`;
