# PetFit tesztjelentés

Az ellenőrzés 2026. december 1-jén Windows alatt, Node.js 22.17.1, MariaDB 10.4.32 és Microsoft Edge használatával futott. Az automata és a fő böngészős folyamatpróbák friss, elkülönített tesztadatbázist használtak. A nyilvános katalógus olvasási próbája a helyi demókatalógust is ellenőrizte.

## Automatizált tesztek

Futtatás a projekt gyökeréből az `npm test` paranccsal. Az API-teszt ideiglenes adatbázist hoz létre, futó Express-kiszolgálóval kommunikál, és a végén takarít. A végleges futás eredménye **11 sikeres, 0 sikertelen, 0 kihagyott**. [API-tesztek](../tests/shop.test.js) · [Smart Match regressziós tesztek](../tests/matching.test.js)

| Teszt | Cél és ellenőrzött eredmény | Státusz |
| --- | --- | --- |
| Katalógus, keresés és képek | Élő DB-kapcsolat, 16 termék, 8 kategória, ékezetfüggetlen keresés, faj- és kategóriaszűrés, ár szerinti sorrend, helyi képválaszok, hibás azonosítók. | Sikeres |
| Regisztráció és munkamenet | E-mail-validáció, duplikált e-mail elutasítása, bcrypt-ellenőrzés, HttpOnly süti, hibás jelszó, kijelentkezés és ismételt belépés. | Sikeres |
| Kisállatprofil és ajánlások | Létrehozás, részletek, módosítás, törlés, aktív választás és tulajdonjog. A pontszám aktivitásváltozásra 100-ról 85-re módosul. A hüllő- és haltermékek kutyaprofil mellett pontszám nélkül jelennek meg. A méretajánlás automatikus súlyátvételéhez az állatfajnak egyeznie kell. | Sikeres |
| Smart Match faj szerinti szabályai | Három egységteszt ellenőrzi a termékfaj kapufeltételét, az eltérő fajra megadott szabály kihagyását és a faj nélküli szabály alkalmazását a termék saját fajára. | Sikeres |
| Admin, kategóriák, termékek és feltöltés | Vendég és vásárló jogosultsága. Kategória- és termékműveletek, megmaradó méretazonosító, frissített készlet, valós JPEG visszaolvasása. Megtévesztő, csonka és túl nagy fájl elutasítása. | Sikeres |
| Kedvencek, értékelés, kosár és rendelés | Kedvenc hozzáadása és törlése, csillagtartomány és egyszeri értékelés, kötelező méret, készletkorlát, mennyiség, rendelési végösszeg, készletcsökkenés, kosárürítés, árpillanatkép és állapotváltás. | Sikeres |
| Szállítási mód és árküszöb | Részletes címadatok, hibás telefonszám és irányítószám, mindkét szállítási mód, csomagponti díj a határ alatt, nulla díj pontosan a határnál és a választott díj rendeléskori mentése. | Sikeres |
| Szállítási adatok érvényessége | Az `8000` és `2066` irányítószám ellenőrzése, hibás irányítószám–település pár, számsor címzett, érvénytelen telefonszám, közterületnév vagy házszám nélküli cím elutasítása. A jó cím és egységesített telefonszám mentése sikerült. | Sikeres |
| Párhuzamos rendelések | Két felhasználó egyidejűleg rendel egyetlen készleten lévő darabból. Egy rendelés létrejön, a másik 409 választ kap, a készlet 0. | Sikeres |

## Böngésző és futtatási környezet

| Próba | Eredmény | Státusz |
| --- | --- | --- |
| Főoldal és katalógus | Edge asztali és 360 × 800 képpontos nézet. Hero és kártyaképek betöltődtek, a mobilmenü működött, az élő API szűrési eredménye megjelent. | Sikeres |
| Termékadatlap és személyre szabás | Az ékezetes keresésből megnyitott hám részletei működtek. Bejelentkezés visszairányított az adatlapra. Az aktív Bodrihoz a kijelzett egyezés 100%, 36/55 cm és 12 kg mellett az ajánlott méret M. | Sikeres |
| Vásárlói folyamat | Vendég visszairányítása, regisztráció, kisállat létrehozása és aktiválása, kedvencek, méretes kosár, mennyiségmódosítás, szállítási cím és rendelési előzmény. A fiók-, belépési, regisztrációs, kedvenc-, kosár- és rendelési oldalak 360 px-en elfértek. | Sikeres |
| Szállítási űrlap | Edge-ben 360 × 800 képponton a választható díjak és mezők elfértek. A kosár módosítása frissítette a díjat a határ alatt, pontosan a határértéken és fölötte, megőrizve a választott módot. A kötelező csomagponti mezők ellenőrzése működött. A rendelések előzménye megjelenítette a mentett részleteket, a fizetős csomagponti és az ingyenes házhozszállítási díjat. | Sikeres |
| Címkitöltés és mezőhibák | Edge-ben 360 px-en az `1117` és `8000` automatikusan kiválasztotta a hozzá tartozó települést, `2066` esetén két településből kellett választani, `9999` esetén a településmező letiltott. A szerver a hibás név, telefonszám és utcacím mezőjére irányította a felhasználót. Két érvényes címmel a rendelés és az előzmény megjelenítése működött. | Sikeres |
| Adminfelület | Edge-ben adminbelépés, képfájl választása, termék mentése szabállyal és mérettel, azonnali publikus megjelenés, készletszerkesztés, törlés és rendelési állapotváltás. A felület 360 és 768 px-en elfért. | Sikeres |
| Tiszta telepítés | Külön forrásmásolatból, saját `node_modules` és mintából készült `.env` használatával `npm ci`, adatbázis-setup, `npm start`, `npm run dev` és a teljes API-teszt. A fájlfigyelő módosításra újraindult, a health és a publikus lapok válaszoltak. | Sikeres |
| Konzol és hálózati hibák | Az Edge végső asztali és 360 px-es próbája a főoldalon, öt állatfajoldalon, a keresőoldalon, a Rólunk, belépési, regisztrációs és védett adminoldalon futott. Figyelt JavaScript-kivétel és HTTP 4xx/5xx válasz nem volt. | Sikeres |
| SQL-export visszaállítása | A `SHOW CREATE TABLE` definíciókból és élő sorokból készített demóexport üres adatbázisba importálható. Mind a 13 tábla sorainak száma egyezett, kapcsolt lekérdezéssel mind a 16 termék betölthető volt. | Sikeres |
| HTTPS | Helyi PEM-tanúsítványt megbízhatóként megadva működött a health, az adminbelépés és a védett admin oldal. A munkamenetsüti Secure jelöléssel érkezett. | Sikeres helyi próba |
| Android és iOS készülék | A keskeny nézet Edge-emulációban futott. A bemutató eszközein a hálózati elérés és a teljes vásárlás külön ellenőrzendő. | Fizikai próba függőben |

## Javítások az ellenőrzések során

- Egységes UTF-8 rendezés a seedben a MariaDB collation ütközésének megszüntetéséhez.
- A mentett demóképek `/images/products/` útvonalát az admin szerkesztés változatlanul tovább tudja adni.
- A védett admin HTML rögzített kiszolgálási gyökérből érkezik. A javítás után a ponttal kezdődő ideiglenes mappában futtatott teszt is átment.
- A JPEG ellenőrzése elutasítja a csonka, fejléccel kezdődő tartalmat is.

## A fizikai készülékpróba menete

Állítsd be és nyisd meg a bemutatógép telefonról elérhető címét a [README](../README.md#használat-telefonon-és-https-sel) alapján. Androidon és iOS-en járd végig a [vásárlói bemutatót](DEMO.md#magyar-bemutató-menete). Ellenőrizd a menüt, a keresőt, az aktív kisállat jelzését, a méretválasztást és a rendelés leadását. Az adminpróbán ellenőrizd a helyi kép kiválasztását és az űrlap kezelhetőségét. A futás eredményéhez rögzítsd az eszközt, a böngészőt és a tényleges eredményt.
