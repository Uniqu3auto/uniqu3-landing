# US ZIP code list

`us-zips.json` maps every US ZIP code to its city and state/territory:
`"20151": ["Chantilly", "VA"]`.

Source: GeoNames postal code data (https://download.geonames.org/export/zip/),
files US, PR, GU, VI, AS and MP, downloaded Dec 11, 2026.
GeoNames data is licensed under Creative Commons Attribution 4.0
(https://creativecommons.org/licenses/by/4.0/); credit: GeoNames (www.geonames.org).

It covers all 50 states, DC, Puerto Rico, Guam, the US Virgin Islands,
American Samoa, the Northern Mariana Islands, APO/FPO military ZIP codes
(AA, AE, AP) and the Marshall Islands ZIP codes. It was checked against the
US Census 2024 ZCTA Gazetteer: every Census ZCTA is in this list.

It is bundled with the site. No outside API is called to look up a ZIP.
