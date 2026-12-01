# PetFit használati útmutató

A PetFit a szerver címén nyílik meg, helyben alapértelmezés szerint a [főoldalon](http://127.0.0.1:3000/). Telefonon a **Menü** gomb nyitja meg az asztalon közvetlenül látható navigációt.

## Böngészés és fiók

- A főoldal kiemeli a népszerű termékeket és állatfaj szerint is továbbvezet. Az **Összes termék** oldalon a keresés, az állatfaj és a terméktípus kombinálható. Az ár, a népszerűség vagy az illeszkedés alapján is rendezhetsz.
- A termékkártya a részletekhez vezet. A termékoldalon olvasható a leírás, az ár, a készlet, a méretválaszték és a vásárlói értékelés.
- A fejléc fiókikonja a belépéshez vagy a fiókhoz vezet. Új fiókhoz felhasználónév, e-mail és jelszó kell. Korábbi fióknál belépéshez felhasználónév is használható. A **Fiókom** oldalon a **Kijelentkezés** zárja a munkamenetet.

## Kisállat-profil és ajánlások

1. A **Fiókom → Kisállat-profilok → Új kisállat** útvonalon add meg a nevet, állatfajt, születési dátumot, testsúlyt kg-ban, testméretet és aktivitást. A fajta és a nem megadása opcionális. A profil szerkeszthető és törölhető.
2. Az **Aktív kisállat** mezőben válaszd ki, melyik állathoz keresel terméket. Az aktív választás cserélhető vagy megszüntethető.
3. A **Smart Match** az aktív kisállattal azonos fajhoz tartozó termékeket pontozza a szabályok és a profil adatai alapján. Az egyezés a termékkártyán jelenik meg, a termékadatlap részletes bontást is ad.
4. Méretváltozatos terméknél a **Smart Size Finder** mezőibe írd be a nyak- és mellkaskörfogatot cm-ben, illetve a testsúlyt kg-ban, ha azt az aktív profilból nem szeretnéd átvenni. A **Méret ajánlása** kiválasztja a megfelelő készleten lévő méretet, ha van találat. A méret közvetlenül a legördülő mezőből is választható.

## Vásárlás

1. A termékoldalon válassz méretet, ha van ilyen mező, add meg a mennyiséget, és nyomd meg a **Kosárba** gombot. A vásárláshoz be kell jelentkezni.
2. A fejléc kosárikonja alatt módosíthatod a darabszámot, törölheted a tételeket és ellenőrizheted a végösszeget. A kosárban lévő áru készlete a rendelés leadásakor kerül levonásra.
3. Válassz házhozszállítást vagy csomagponti átvételt. Add meg az átvevő teljes nevét és telefonszámát, majd a magyar irányítószámot. Egy találatnál a pénztár kitölti a települést, több találatnál válassz a listából. Az utcát és házszámot együtt add meg, például `Fő utca 12/A`. Csomagponti átvételhez írd be a kiválasztott pont nevét és címét. A pénztár külön mutatja a részösszeget, a szállítás díját és a végösszeget. Az alapbeállítás szerint 15 000 Ft termékrészösszegtől mindkét mód ingyenes.
4. A **Fiókom → Rendeléseim** oldalon látszik az állapot, a szállítási mód, a cím, a tételek, az akkori ár, a szállítási díj és a végösszeg. A pénztár próbarendelést rögzít.
5. A termékoldalon a **Kedvencekhez** gomb elmenti a terméket, a szív ikon alatt a teljes lista megnyitható. Bejelentkezve termékenként egy 1–5 csillagos szöveges értékelés küldhető.

## Adminisztráció

Adminisztrátori fiókkal a fejléc **Admin** linkje nyitja meg a felületet. Az oldalon szakaszokra bontva érhetők el a termékek, a kategóriák és a rendelések.

- Új terméknél válassz kategóriát és állatfajt, add meg a nevet, árat, leírást és készletet. Meglévő terméket a listából választva lehet szerkeszteni vagy törölni. A mentett termék a katalógusban is megjelenik.
- A képet URL-ként vagy JPEG, PNG, WebP fájlként, legfeljebb 4 MB méretben adhatod meg. Fájl választása után a **Kép feltöltése** gomb kitölti a kép-URL mezőt, majd a terméket menteni kell.
- Méretváltozatnál soronként add meg a méretnevet, készletet és az opcionális mérethatárokat. Méretezett terméknél a méretsor készlete számít. A Smart Match szabályok mezőiben a kor hónapban, a testsúly kg-ban értendő.
- A kategória URL-azonosítója, a slug legyen kisbetűs és ékezet nélküli, például `felszereles` vagy `kutya-jatek`. Termékhez kapcsolt kategória nem törölhető.
- A rendeléskezelésben állapotot állíthatsz. A lemondás állapotváltásként kerül mentésre. Ha a készletet vissza kell vezetni, módosítsd a megfelelő termék vagy méret készletét.

Az API és a válaszformátumok az [API-leírásban](API.md) találhatók.
