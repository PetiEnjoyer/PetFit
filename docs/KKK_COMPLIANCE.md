# KKK megfelelőségi táblázat

A repóban található Képzési és Kimeneti Követelmények vizsgaremekre vonatkozó része volt az elsődleges forrás. Az ellenőrzés a 8.2.1, 8.4.2 A, 8.4.5 és 8.6 pontokra, valamint a korábbi KKK-audit megállapításaira terjedt ki. [KKK, 17–20. oldal](../Szoftverfejlesztő-és-tesztelő-2023.11.21.-v3.pdf#page=17)

| KKK-követelmény | Megvalósítás | Fájl vagy funkció | Státusz |
| --- | --- | --- | --- |
| Életszerű problémára ad választ | A kisállat adatai és a rendelkezésre álló méretek alapján segít választani. | [Kisállatprofil és ajánlás](USER_GUIDE.md) | Ellenőrizve működő példával |
| Komplex alkalmazás | Összefüggő vásárlói és adminisztrátori folyamat. | [Bemutatómenet](DEMO.md) | Mindkét folyamat kipróbálva |
| Adattárolás | Relációs adatbázis, 13 InnoDB tábla, kulcsok és megkötések. | [SQL-séma](../database/schema.sql) · [ER-diagram](ERD.md) | Ellenőrizve MariaDB-n |
| Adatkezelés | Termék, profil, kosár, értékelés és rendelés kezelése. A rendelés és a készlet tranzakcióban változik. | [Modellek](../backend/models/) · [Tesztforrás](../tests/shop.test.js) | Ellenőrizve a REST API-n |
| RESTful szerver | Jogosultságot és bemenetet kezelő Express API. | [REST API](API.md) · [Útvonalak](../backend/routes/) | Ellenőrizve működő szerveren |
| RESTful kliens | A böngésző lekéri a katalógust, a fiók- és vásárlói adatokat, valamint kérésként küldi a módosításokat. | [Kliens](../Vizsgaremek/) | Ellenőrizve böngészős folyamatokkal |
| Asztali webes használat | Főoldal, katalógus, termékadatlap, vásárlás és adminisztráció. | [Böngészős próbák](TEST_REPORT.md#böngésző-és-futtatási-környezet) | Ellenőrizve Windows Edge-ben |
| Mobil használhatóság | Reszponzív kereső, navigáció, katalógus, űrlapok és kosár. | [Mobil tesztek](TEST_REPORT.md#böngésző-és-futtatási-környezet) | Edge-emuláció sikeres, fizikai Android/iOS próba függőben |
| Tiszta kód | Könnyen követhető kliens és route–controller–model felosztás. Paraméterezett SQL és központosított jogosultságellenőrzés. | [Szerver és modulok](../backend/) | Szerkezeti, szintaxis- és futási ellenőrzés kész |
| A szoftver forráskódja | Frontend, backend, séma és teszt a forráscsomagban. | [Projekt felépítése](../README.md#műszaki-felépítés) | Elkészült, tiszta forrásmásolatból futtatva |
| Adatbázismodell-diagram | DBML a teljes sémával és Mermaid a kapcsolatok áttekintéséhez. | [DBML](../database/erd.dbml) · [ERD](ERD.md) | Tábla-, oszlop-, kulcs- és kapcsolatparitás ellenőrizve |
| Adatbázis-export | Élő, friss MariaDB-demóadatbázisból származó export. | [Adatbázis-dump](../database/petfit_dump.sql) | Üres adatbázisba visszaállítva |
| Szoftverdokumentáció | A cél, a komponensek, a telepítés, az API és a használat leírása. | [README](../README.md) · [API](API.md) · [Használat](USER_GUIDE.md) | Elkészült, telepítési út ellenőrizve |
| Tesztekhez készített kód | Leadásra alkalmas, automatizált Node API- és Smart Match-tesztek. | [API-tesztek](../tests/shop.test.js) · [Smart Match](../tests/matching.test.js) | 11/11 sikeres |
| Teszteredmények dokumentációja | Tesztcélok, eredmények, feltárt hibák és készülékpróba. | [Tesztjelentés](TEST_REPORT.md) | Elkészült |
| Git/GitHub megosztás | Zárolt csomagverziók, környezeti minta, kihagyott személyes konfiguráció és feltöltések. | [Git-kizárások](../.gitignore) · [README](../README.md) | Megosztásra előkészítve, vizsgaközponti leadás a csapat feladata |
| Csapatmunka és bemutató | Három csapattag, magyar bemutatómenet és angol jegyzet. | [Vizsgabemutató](DEMO.md) | Írásos anyag elkészült, egyéni szerepek és előadás csapatpróbát igényelnek |

A vizsgaközpont értékelési útmutatója alapján kell véglegesíteni a bemutató környezetét és a leadás napját. A KKK alapértelmezésben legalább 14 nappal a vizsga előtti megosztást ír elő, a vizsgaközpont korábbi határidőt is meghatározhat.
