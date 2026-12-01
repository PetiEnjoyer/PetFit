# PetFit REST API

Az Express ugyanarról az eredetről szolgálja ki a HTML/CSS/JavaScript klienst és az API-t. A helyi alapcím `http://127.0.0.1:3000/api`. A JSON-kérésekhez a fejléc legyen `Content-Type: application/json`. A `204` válasz törzs nélküli. A hibák válasza `{"error":"…"}` formájú.

A jogosultság oszlopban a **nyilvános** vendégként is elérhető, a **fiók** bejelentkezést, az **admin** adminisztrátori szerepkört igényel. Bejelentkezéskor és regisztrációkor a szerver HTTP-only `petfit_session` sütit állít be. A böngésző ugyanazon az eredeten automatikusan elküldi a sütit, parancssori kliensnél süti tárolására alkalmas kapcsolót használj.

## Állapot és belépés

| Művelet | Végpont | Jogosultság | Törzs vagy eredmény |
| --- | --- | --- | --- |
| Kapcsolat ellenőrzése | `GET /api/health` | nyilvános | `200 {"status":"ok","database":"ok"}`, hiba esetén `503` |
| Aktuális fiók | `GET /api/auth/me` | nyilvános | `200 {user}`, vendégként `user: null` |
| Regisztráció | `POST /api/auth/register` | nyilvános | `{username, email, password}` → `201 {user}` és új munkamenet |
| Bejelentkezés | `POST /api/auth/login` | nyilvános | `{email, password}`, `{identifier, password}` vagy `{username, password}` → `200 {user}` és új munkamenet |
| Kijelentkezés | `POST /api/auth/logout` | nyilvános | Az aktuális munkamenet lezárása → `204` |

A `user` mezői `id`, `username`, `email` és `role`. Regisztrációkor a szerepkör `user`, a jelszó legalább 8 karakter és legfeljebb 72 bájt. A korábbi, e-mail nélküli fiókok az `identifier` vagy a `username` mezőben megadott felhasználónévvel léphetnek be.

## Katalógus és adminisztráció

| Művelet | Végpont | Jogosultság | Törzs vagy eredmény |
| --- | --- | --- | --- |
| Terméklista | `GET /api/products` | nyilvános | `200`, termékek tömbje |
| Termékadatlap | `GET /api/products/:id` | nyilvános | `200`, termékobjektum a `sizes` és `rules` tömbbel |
| Egy saját kisállat illeszkedése | `GET /api/products/:id/match/:petId` | fiók | `200`, illeszkedésobjektum vagy `null` |
| Méretajánlás | `GET /api/products/:id/size-recommendation` | nyilvános | Opcionális query `neck`, `chest` (cm), `weight` (kg) → `200 {recommended}` |
| Új termék | `POST /api/products` | admin | Termékmezők → `201`, mentett termék |
| Termék módosítása | `PUT /api/products/:id` | admin | Módosított termékmezők → `200`, mentett termék |
| Termék törlése | `DELETE /api/products/:id` | admin | A termék eltűnik a katalógusból → `204` |
| Kategóriák | `GET /api/categories` | nyilvános | `200`, `{id, name, slug}` objektumok tömbje |
| Új kategória | `POST /api/categories` | admin | `{name, slug}` → `201`, mentett kategória |
| Kategória módosítása | `PUT /api/categories/:id` | admin | `{name, slug}` → `200`, mentett kategória |
| Kategória törlése | `DELETE /api/categories/:id` | admin | `204`, használt kategóriánál `409` |
| Termékkép feltöltése | `POST /api/admin/images` | admin | `multipart/form-data`, egy `image` mező → `201 {image_url}` |

A terméklista a `search` szövegre a névben, a leírásban és a kategórianévben keres. A `species` értékei `dog`, `cat`, `reptile`, `fish` és `rodent`. A `category` lehet azonosító vagy slug. A `sort` értékei `price_asc`, `price_desc`, `match` és `popular`. A népszerűséget a lemondottakon kívüli rendelésekben szereplő eladott darabszám adja. Szűrési példa a `GET /api/products?species=dog&category=felszereles&sort=price_asc` kérés.

A termékmezők `id`, `category_id`, `category_name`, `category_slug`, `name`, `description`, `species`, `price`, `stock`, `image_url`, `available_stock`, `has_sizes` és a nyilvános termékválaszokban `match`. A `price` SQL DECIMAL értéke JSON-ban sztring. A `stock` az alapváltozaté, az `available_stock` méretezett terméknél a változatok összes készlete. Az admin új terméknél megadja a `category_id`, `name`, `species`, `price` mezőket. Emellett küldhető `description`, `stock`, `image_url`, `sizes` és `rules`.

- A `sizes` egy sora `size_name`, `stock`, `min_neck`, `max_neck`, `min_chest`, `max_chest`, `min_weight`, `max_weight` és meglévő méretnél opcionális `id`. A tartományhatárok kihagyhatók. Kosárban szereplő méret törlése `409` hibát ad.
- A `rules` egy sora `species`, `min_age`, `max_age`, `min_weight`, `max_weight`, `pet_size` és `activity_level`. A kor mértékegysége a betöltött hónap. A hiányzó korlátozás megengedő feltétel.
- Frissítéskor a hiányzó mezők megmaradnak. Ha a kérés tartalmazza a `sizes` vagy `rules` tömböt, az az adott lista új tartalmát adja meg.
- A `match` szerkezete `{score, pet_name, details: [{key, label, matched}]}`. A válasz más állatfajhoz tartozó terméknél, kisállat hiányában vagy alkalmazható szabály híján `null`. Azonos állatfajnál a legmagasabb eredményt adó alkalmazható szabály jelenik meg.
- A `recommended` egy készleten lévő méretsor vagy `null`. Ha a `weight` paraméter hiányzik, az API az aktív kisállat súlyát a termékkel azonos állatfaj esetén tudja használni.
- A fájlfeltöltés JPEG, PNG és WebP képet fogad, legfeljebb 4 MB méretben. A visszakapott `image_url` a termék mentésekor küldhető vissza.

## Saját kisállatok

Minden művelet a műveletet végző felhasználó profiljaira vonatkozik. A profilmezők `name`, `species`, `breed`, `birth_date` (`YYYY-MM-DD`), `weight` (kg), `size`, `activity_level`, `gender`. A méret `small`, `medium` vagy `large`, az aktivitás `low`, `medium` vagy `high`, a nem `female`, `male` vagy `unknown`.

| Művelet | Végpont | Jogosultság | Törzs vagy eredmény |
| --- | --- | --- | --- |
| Lista | `GET /api/pets` | fiók | `200 {pets, active_pet_id}` |
| Létrehozás | `POST /api/pets` | fiók | Profilmezők → `201 {pet}` |
| Lekérés | `GET /api/pets/:id` | fiók | `200 {pet}` |
| Szerkesztés | `PUT /api/pets/:id` | fiók | Teljes profil → `200 {pet}` |
| Törlés | `DELETE /api/pets/:id` | fiók | `204` |
| Aktív profil beállítása | `PUT /api/pets/active` | fiók | `{pet_id}` → `200 {active_pet_id}`. A `null` törli a kiválasztást. |

## Kosár, kedvencek, rendelések és értékelések

| Művelet | Végpont | Jogosultság | Törzs vagy eredmény |
| --- | --- | --- | --- |
| Kosár | `GET /api/cart` | fiók | `200 {items, total_price, shipping}` |
| Kosárhoz adás | `POST /api/cart` | fiók | `{product_id, product_size_id, quantity}` → `201`, friss kosár |
| Mennyiség módosítása | `PUT /api/cart/:id` | fiók | `{quantity}` → `200`, friss kosár. Az `:id` a kosártétel azonosítója. |
| Kosártétel törlése | `DELETE /api/cart/:id` | fiók | `204` |
| Kedvencek | `GET /api/favourites` | fiók | `200`, kedvenc termékek tömbje |
| Kedvencekhez adás | `POST /api/favourites` | fiók | `{product_id}` → `201 {product_id}` |
| Kedvenc eltávolítása | `DELETE /api/favourites/:id` | fiók | `204`. Az `:id` a termékazonosító. |
| Szállítási település irányítószám szerint | `GET /api/shipping/postcodes/:postalCode` | fiók | `200 {postal_code, cities}`. Hibás formátum `400`, ismeretlen kézbesítési irányítószám `404`. |
| Saját rendelések | `GET /api/orders` | fiók | `200`, rendelések tömbje |
| Rendelés leadása | `POST /api/orders` | fiók | `{shipping_method, shipping_details}` → `201`, létrejött rendelés |
| Minden rendelés | `GET /api/admin/orders` | admin | `200`, rendelések tömbje a `username` mezővel |
| Rendelési állapot módosítása | `PUT /api/admin/orders/:id/status` | admin | `{status}` → `200`, friss rendelés |
| Termékértékelések | `GET /api/products/:id/reviews` | nyilvános | `200`, `{id, username, rating, comment, created_at}` objektumok tömbje |
| Értékelés írása | `POST /api/products/:id/reviews` | fiók | `{rating, comment}` → `201 {id, rating, comment}`. Az érték 1–5 egész szám, a szöveg 1–1000 karakter. |

A kosárban a `quantity` 1–999 közötti egész szám. A méret `null` vagy kihagyható méret nélküli terméknél. A kosártétel tartalmazza a termék és a méret azonosítóját, a nevüket, az aktuális egységárat, a `stock`, `quantity`, `line_total` és `image_url` mezőt. Az azonos termék és méret ismételt hozzáadása növeli a mennyiséget. Vásárláskor sikeres tranzakcióban jön létre a rendelés, csökken a készlet és ürül a kosár. Az üres kosár és a készletütközés `409`.

A kosár `total_price` mezője a termékek részösszege. A `shipping` mező tartalma `{free_threshold, remaining, methods: [{id, label, fee, base_fee}]}`. A `fee` az aktuális kosárhoz számított díj. Alapbeállítással 15 000 Ft-tól mindkét szállítási mód ingyenes.

Rendeléskor a `shipping_method` értéke `courier` vagy `pickup_point`. A `shipping_details` kötelező mezői `recipient_name`, `phone`, `postal_code`, `city`, `street_address`. A szerver a települést a magyar irányítószám-listával veti össze, ellenőrzi a név, a közterület és a házszám formáját, és a telefonszámot nemzetközi E.164 formában menti. Hibás szállítási mezőnél a válasz `400 {error, field}`. Csomagpontnál a `pickup_point` mezőben a pont neve és a címmezőkben annak címe szerepel. Az `address_detail` házhozszállításkor opcionális címkiegészítés, a `delivery_note` opcionális megjegyzés. A díjat és a végösszeget a backend az aktuális árakból számolja.

A rendelés válaszában a `shipping_address` összefűzött cím, a `shipping_details` a megadott mezők objektuma, a `shipping_method` és `shipping_method_label` a szállítási mód, a `subtotal`, `shipping_fee` és `total_price` a három külön összeg. A régi rendelések módja és bontott címe `null`, a díja `0.00`. Az `items` tömb `product_name`, `size_name`, `quantity` és `unit_price` mezői a vásárláskori állapotot rögzítik. A státuszok `pending`, `processing`, `shipped`, `delivered`, `completed` és `cancelled`. Lemondáskor az állapot változik, a készlet külön adminisztrátori művelettel korrigálható. Termékenként és fiókonként egy értékelés hozható létre.

## Gyakoribb hibakódok

| Kód | Jelentés |
| --- | --- |
| `400` | Hibás mező, azonosító, kép vagy JSON. |
| `401` | Hiányzó vagy lejárt munkamenet, illetve hibás belépési adatok. |
| `403` | Hiányzó adminisztrátori jog vagy eltérő böngészős eredetről indított írás. |
| `404` | Hiányzó erőforrás, illetve nem az adott fiókhoz tartozó kisállat vagy kosártétel. |
| `409` | Már létező egyedi adat, készletütközés vagy a műveletet akadályozó kapcsolt rekord. |
| `413` | Túl nagy kérés vagy képfájl. |
| `429` | Túl sok belépési próbálkozás. A `Retry-After` fejléc megadja a várakozást másodpercben. |
| `503` | Az állapotellenőrzés nem tudta elérni az adatbázist. |
