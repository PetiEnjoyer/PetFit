# PetFit

A PetFit kisállat-webshop és szakmai vizsgaremek. A vásárló az állatfajnak megfelelő kínálatot böngészheti, kisállat-profilokat hozhat létre, és személyre szabott termék- és méretajánlást kaphat. A rendszer kezeli a kosarat, a kedvenceket, a rendeléseket és a termékértékeléseket. Az adminisztrátor a katalógust, a készletet és a rendelési állapotokat kezeli.

- **Kliens** — reszponzív HTML, CSS és vanilla JavaScript
- **Szerver** — Node.js, Express REST API és statikus fájlkiszolgálás
- **Adatbázis** — MySQL vagy MariaDB, `mysql2`, paraméterezett SQL és tranzakciók
- **Fiókkezelés** — bcrypt jelszóhash, adatbázisos munkamenet és HTTP-only süti

## Telepítés és indítás

A futtatáshoz Node.js 20 vagy újabb verzió, npm és működő MySQL vagy MariaDB szükséges. A parancsokat a projekt gyökérmappájából futtasd.

1. Telepítsd a függőségeket a zárolt csomagverziókkal.

   ```sh
   npm ci
   ```

   Függőség hozzáadásakor vagy frissítésekor használható az `npm install`.

2. Új telepítésnél készíts saját `.env` fájlt a mintából. PowerShellben az alábbi parancs használható.

   ```powershell
   Copy-Item .env.example .env
   ```

   | Változó | Minta | Szerepe |
   | --- | --- | --- |
   | `DB_HOST`, `DB_PORT` | `localhost`, `3306` | Az SQL-kiszolgáló címe és portja. |
   | `DB_USER`, `DB_PASSWORD` | `root`, üres | A helyi SQL-fiók és jelszava. Írd át a saját értékeidre. |
   | `DB_NAME` | `petfit` | A PetFit adatbázis neve. |
   | `HOST`, `PORT` | `127.0.0.1`, `3000` | A webkiszolgáló figyelési címe és portja. |
   | `COOKIE_SECURE` | `false` | HTTPS mögött `true` értékkel kényszeríthető a biztonságos süti. |
   | `FREE_SHIPPING_THRESHOLD` | `15000` | Ettől a termékrészösszegtől ingyenes a szállítás. |
   | `COURIER_FEE`, `PICKUP_POINT_FEE` | `1490`, `990` | Házhozszállítási és csomagponti díj a határ alatt, egész forintban. |
   | `TLS_CERT`, `TLS_KEY` | üres | Opcionális PEM-tanúsítvány és privát kulcs fájlútvonala a beépített HTTPS-hez. |

   A `.env` ki van zárva a verziókezelésből. A helyi adatbázis jelszava ebbe a fájlba kerül.

3. Hozd létre és töltsd fel az adatbázist, majd indítsd el a kiszolgálót.

   ```sh
   npm run db:setup
   npm start
   ```

   A `db:setup` a beállított `DB_NAME` adatbázison futtatja a sémát és a mintadatokat. Meglévő PetFit-adatbázisnál az `npm run db:setup -- --schema-only` parancs hozzáadja a szállításhoz szükséges mezőket és megtartja a korábbi rendeléseket. Ugyanez a parancs használható bemutatóadatok nélküli telepítéshez. A beállítást az adatbázis és az objektumok létrehozására, valamint frissítésére jogosult SQL-fiókkal futtasd.

4. Nyisd meg a böngészőben a PetFit főoldalát. A kliens az Express szerverről tölti be a fájlokat és az API-adatokat. [Főoldal](http://127.0.0.1:3000/) · [Adatbázis-kapcsolat](http://127.0.0.1:3000/api/health)

Fejlesztéshez az `npm run dev` újraindítja a Node.js folyamatot a figyelt backendfájlok módosításakor. A kliensoldal frissítéséhez töltsd újra a böngészőlapot.

### Kézi sémaimport

Friss telepítéskor az alábbi parancsok az alapértelmezett `petfit` adatbázist hozzák létre és töltik fel. A `root` helyére a saját SQL-fiókod neve kerül. A `-p` kapcsoló jelszót kér, jelszó nélküli helyi fióknál hagyd el.

```sh
mysql --default-character-set=utf8mb4 -u root -p -e "source database/schema.sql"
mysql --default-character-set=utf8mb4 -u root -p -e "source database/seed.sql"
```

A fájlok ebben a sorrendben phpMyAdminban is importálhatók. XAMPP esetén a `mysql` parancs helyett a helyi `mysql.exe` útvonalát add meg, például PowerShellben `& 'C:\xampp\mysql\bin\mysql.exe'`.

### A beadási SQL-export visszaállítása

A `database/petfit_dump.sql` fájl MariaDB 10.4.32 bemutatóadatbázisból származó export, a táblák definícióival és a bemutatóadatokkal. Üres `petfit` adatbázisban importáld a kézi sémaimport és a seed helyett. Előbb hozd létre az adatbázist, majd válaszd ki importcélként.

```sh
mysql --default-character-set=utf8mb4 -u root -p -e "CREATE DATABASE IF NOT EXISTS petfit CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql --default-character-set=utf8mb4 -u root -p petfit -e "source database/petfit_dump.sql"
```

phpMyAdminban válaszd ki az üres `petfit` adatbázist, majd az **Importálás** lapon nyisd meg a dumpot. A bemutató termékképei a forráscsomagban vannak. Ha saját telepítésről készítesz mentést, az SQL-export mellé az admin által feltöltött képeket tartalmazó `uploads/products/` mappát is mentsd.

### Használat telefonon és HTTPS-sel

Más eszközről a telepítést futtató számítógép hálózati címe érhető el. Helyi bemutatónál állítsd a `HOST` értékét a számítógép helyi hálózati címére vagy `0.0.0.0` értékre, indítsd újra a szervert, majd a telefon böngészőjében nyisd meg a gép helyi IP-címét és a beállított portot. A két eszköznek el kell érnie egymást a hálózaton.

A Node.js közvetlenül HTTPS-en figyel, ha a `TLS_CERT` és a `TLS_KEY` egyaránt be van állítva. Használd a `https://` címet, és a próbához olyan tanúsítványt válassz, amelyet a bemutató eszközei elfogadnak a használt hosztnévhez. TLS-t lezáró fordított proxy mögött a `COOKIE_SECURE=true` beállítással kényszeríthető a biztonságos süti.

## Bemutatófiókok

Az alábbi fiókok a seed vagy az üres adatbázisba importált dump után érhetők el. Helyi vizsgademóhoz valók.

| Szerepkör | E-mail | Jelszó |
| --- | --- | --- |
| Vásárló | `demo@petfit.example` | `PetFitDemo2026!` |
| Adminisztrátor | `admin@petfit.example` | `PetFitAdmin2026!` |

Belépés után a **Fiókom** oldalon található a vásárló profilja és rendelési előzménye, az **Admin** link pedig az adminisztrátor kezelőfelületét nyitja. A kosár szállítási címmel próbarendelést rögzít az adatbázisban. Online fizetési folyamat nincs. A részletes lépések a [használati útmutatóban](docs/USER_GUIDE.md) szerepelnek.

## Műszaki felépítés

- A `Vizsgaremek/` mappa tartalmazza a nyilvános kliensoldalakat és képeket. A katalógus a `GET /api/products` végpontról tölt be adatokat.
- A `backend/routes/` rögzíti az útvonalakat, a `backend/controllers/` kezeli a kéréseket, a `backend/models/` futtatja az SQL-műveleteket. A szerepkör-ellenőrzés a middleware-ben fut. A jogosultsággal megnyitható admin HTML a `backend/views/` mappában van.
- A `database/schema.sql` rögzíti a kulcsokat és megkötéseket, a `database/seed.sql` tölti fel a mintát. Az ER-diagram megmutatja a forrássémának megfelelő kapcsolatokat. [ER-diagram](docs/ERD.md) · [DBML forrás](database/erd.dbml)
- A Smart Match az aktív kisállattal azonos fajhoz tartozó termékeket pontozza. A súlyozás állatfaj 30, testsúly 20, betöltött életkor 15, testméret 20, aktivitás 15 pont. A méretkereső a készleten lévő méretek nyak-, mellkas- és súlyhatárát vizsgálja.
- A pénztár irányítószám alapján ajánl magyar települést, és szerveroldalon ellenőrzi a mentett címpárt, a név, a közterület és a házszám formáját, valamint a telefonszám számozási szabályait. Az ellenőrzés helyi adatokkal történik. [Irányítószám-adatforrás](docs/POSTCODE_DATA.md)
- A rendelés tranzakciója a termékrészösszegből számítja a választott szállítási mód díját. A rendelés megőrzi a részletes címet, az átvételi adatokat, a díjat és a `order_items.unit_price` mezőben a vásárláskori egységárat. A tranzakció csökkenti a készletet és kiüríti a kosarat. Az adminisztrátori lemondás állapotváltást ment.

## Tesztelés és vizsgaanyag

```sh
npm test
```

A Node.js tesztek valódi helyi SQL-kiszolgálón futnak. A teszt ideiglenes `petfit_test_…` adatbázist hoz létre és a végén törli. A `.env`-ben megadott SQL-fióknak a tesztadatbázis létrehozására és törlésére is jogosultnak kell lennie. A teszt saját backendportot nyit.

| Dokumentum | Tartalom |
| --- | --- |
| [Használati útmutató](docs/USER_GUIDE.md) | Vásárlói és adminisztrátori műveletek. |
| [REST API](docs/API.md) | Végpontok, jogosultságok és válaszok. |
| [Teszteredmények](docs/TEST_REPORT.md) | Automatizált és böngészős ellenőrzések. |
| [Vizsgabemutató](docs/DEMO.md) | Magyar bemutatómenet és angol jegyzet. |
| [KKK megfelelés](docs/KKK_COMPLIANCE.md) | A követelmények és a bizonyítékok megfeleltetése. |
| [Képforrások](docs/IMAGE_SOURCES.md) | A katalógus és a megjelenés képanyagának eredete. |

## Projektcsapat és munkamegosztás

A projekt három csapattagja Traumberger Péter, Zátonyi Levente és Koszta Milán Dániel. A Git-előzményekből az alábbi korai hozzájárulások ellenőrizhetők.

| Csapattag | Ellenőrzött hozzájárulás |
| --- | --- |
| Traumberger Péter | A belépési, regisztrációs és főoldali felület fejlesztése (`af195d7`). |
| Zátonyi Levente | A főoldal HTML-forrásának módosítása (`25148ae`). |
| Koszta Milán Dániel | A projektleírás bővítése és a korai bemutató feltöltése (`f813481`, `6da9870`). |

A vizsgán minden csapattag a tényleges saját feladatát és annak bizonyítékát mutatja be. A [vizsgabemutató jegyzete](docs/DEMO.md) tartalmazza a felkészülés menetét.
