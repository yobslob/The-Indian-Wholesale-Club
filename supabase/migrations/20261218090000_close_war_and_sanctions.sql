-- D-232 (founder 2026-12-17): the store stops selling to Afghanistan and South Korea, and to the countries at war or under
-- US sanctions that D-209 had left open. Closed, a country leaves the store's list (store_countries), gets no prices
-- (store_country_prices) and is refused at checkout (create_order), as D-209's closed countries are; its row and freight
-- stay, so Admin → Countries can open it again. 233 open countries become 215.
-- Cost: 18 rows updated; nothing new stored, no page-cache writes (the countries list is cached by the CDN a day).

update public.ship_countries
   set open = false
 where iso2 in ('AF', 'KR', 'IQ', 'LB', 'LY', 'ML', 'MM', 'NI', 'SO', 'SS', 'SD', 'VE', 'YE', 'ZW', 'CF', 'CD', 'HT', 'PS');
