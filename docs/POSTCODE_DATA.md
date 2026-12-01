# Magyar irányítószámok

A pénztár helyben olvassa a [hu-postcodes.json](../backend/data/hu-postcodes.json) állományt. A négyjegyű irányítószámhoz egy vagy több hivatalos településnév tartozik. A lista 3046 irányítószámot és 3567 irányítószám–település párt tartalmaz. Ebből 333 irányítószám több településhez tartozik, Budapesthez 161 kód tartozik. A lista a település és az irányítószám egyezését ellenőrzi. Az utca, a házszám és a kézbesíthetőség külön ellenőrzést igényel.

A forrás a GeoNames magyarországi irányítószám-exportja, amelyet 2026. december 1-jén töltöttünk le. A ZIP-ben mellékelt `readme.txt` alapján az adatok licence CC BY 4.0. Az exportból az irányítószámot és a településnevet vettük át, egységesítettük a szövegformátumot, majd az azonos párokat összevontuk. [GeoNames](https://www.geonames.org/) · [Magyar export](https://download.geonames.org/export/zip/HU.zip) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

A kódokat a Magyar Posta 2026. november 18-i település- és utcajegyzékével, a településneveket pedig a KSH 2026. január 1-jei helységnévtárával ellenőriztük. A postai jegyzék alapján kilenc párt eltávolítottunk és öt aktuális párt felvettünk. [Magyar Posta irányítószám-jegyzék](https://www.posta.hu/static/internet/download/Iranyitoszam-Internet_uj.xlsx) · [KSH Helységnévtár](https://www.ksh.hu/docs/helysegnevtar/hnt_letoltes_2026.xlsx)
