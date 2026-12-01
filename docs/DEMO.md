# PetFit vizsgabemutató

A bemutató ideje 30 perc. A résztvevők mutassák meg a működő projektet, a megvalósítás fő részleteit, az általuk készített kódot, a csapaton belüli feladatokat és a ténylegesen használt projektszervezési eszközöket. A három vizsgázó önállóan mutatja be a saját munkarészét magyarul és angolul is, közös előadás esetén egyenlő arányban. Az angol összefoglalóra 3–5 perc és legfeljebb 2–3 végfelhasználói kérdés szerepel a követelményben. [KKK, 18–19. oldal, 8.4.2 A és 8.4.3](../Szoftverfejlesztő-és-tesztelő-2023.11.21.-v3.pdf#page=18)

A vizsgaremek a vizsga tanévében készül, a megosztott anyagot GitHubon vagy hasonló felületen legalább 14 nappal a vizsga kezdete előtt kell eljuttatni a vizsgaközponthoz. A vizsgaközpont korábbi határidőt is meghatározhat. [KKK, 17. oldal, 8.2.1](../Szoftverfejlesztő-és-tesztelő-2023.11.21.-v3.pdf#page=17)

## Próba előkészítése

1. Indítsd el a PetFitet a bemutatóadatokkal, majd nyisd meg a főoldalt és az állapotellenőrzést. [Helyi indítás](../README.md#telepítés-és-indítás)
2. Készíts elő két böngészőablakot vagy külön böngészőprofilokat a vásárlói és az admin munkamenethez. Ugyanazon böngészőprofil lapjai közös munkamenetet használnak.
3. Próbáld ki előre a helyi vagy hálózati címet azon a számítógépen és mobil eszközön, amelyen a bemutató fut. HTTPS esetén az adott eszköznek el kell fogadnia a tanúsítványt.
4. A vásárlói próba a bemutatófiókban mentett aktív Bodrival indítható. Használj kitalált szállítási címet és próbarendelést.

## Magyar bemutató menete

| Javasolt időkeret | Bemutatandó |
| --- | --- |
| 0–5 perc | A probléma és a megoldás. Asztali főoldal, mobilmenü, keresés és termékszűrés. |
| 5–12 perc | Belépés a vásárlói fiókba, Bodri aktív profilja, az **Állítható kutyahám** Smart Match részletei. A méretkeresőbe írd be a 34 cm nyakkörfogatot és az 54 cm mellkaskörfogatot. Bodri 12 kg-os súlyával az **M** méret ajánlható, ha készleten van. |
| 12–17 perc | A méret kosárba tétele, mennyiség változtatása, szállítási mód, részletes cím és a díj ellenőrzése. Mutasd meg a leadott rendelés státuszát és szállítási adatait az admin oldalon, majd a vásárlói előzményben. |
| 17–24 perc | Admin termékmódosítás és megjelenése a katalógusban. Egy REST kérés követése a böngészőtől az SQL-ig. ER-diagram, rendelési tranzakció, vásárláskori ár és teszteredmények bemutatása. |
| 24–30 perc | A csapattagok saját munkája, angol összefoglaló és a vizsgáztatói kérdések. |

Stabil bemutatómenethez a mobilon is mutass be legalább egy teljes műveletet, például keresést, méretválasztást és kosárhoz adást. A terméklista mögötti REST kérés a böngésző hálózati paneljén követhető.

## Csapat és munkamegosztás

A korai bemutató címlapján **Traumberger Péter**, **Zátonyi Levente** és **Koszta Milán Dániel** szerepel. A technológiai dia a Git és a GitHub használatát jelöli. [I. Bemutató, 1. és 4. dia](../I.%20Bemutat%C3%B3.pptx)

| Korai Git-bizonyíték | A commitban látható munka |
| --- | --- |
| Traumberger Péter, `af195d7` | A belépési és regisztrációs felület, a főoldali fejléc és a stíluslap korai módosításai. |
| Zátonyi Levente, `25148ae` | Főoldali változtatás az `index.html` fájlban. |
| `kmilan125`, `f813481` és `6da9870` | A korai projektleírás bővítése és az első prezentáció feltöltése. |

A bemutató előtt mindhárman válasszanak ki saját végső hozzájárulásukhoz tartozó kódrészletet vagy dokumentumot. A végleges munkamegosztást és a ténylegesen használt eszközöket a saját Git-előzményeik vagy a feladatkezelő alapján mutassák be.

## English demo notes

Use the three parts with live screen changes and rehearse them as a 3–5 minute segment. Each speaker should add one sentence about their actual contribution and point to the corresponding code or document.

**Problem and catalogue.** “PetFit is a pet supply webshop. It helps owners choose food, toys and equipment for their own pets. On the home page I can choose an animal group, then narrow the catalogue by product type or search for a particular product. The browser loads products and stock from the same API on desktop and mobile. I will open the dog catalogue and change the sort order.”

**Profile, recommendation and order.** “This account has an active profile for Bodri, a twelve-kilogram dog. The application allows several pet profiles. Smart Match compares the active pet’s species, weight, age, size and activity with each product’s rules. PetFit calculates the score when I make the request. The product page explains which criteria matched. I enter Bodri’s neck and chest measurements and the size finder recommends size M. I put that size in the cart, check the quantity and enter a delivery address. After I submit the demonstration order, I can see the items, the price and the current status in My Orders.”

**Administration and implementation.** “An administrator can add products, upload photos and manage stock, sizes and matching rules. I can check the order in the admin area and change its status. The customer can then see the new status. The web pages are written in HTML, CSS and JavaScript. Express handles the REST requests, and MariaDB stores the data. A database transaction saves the order, reduces stock and clears the cart. The saved order keeps the price from the time of purchase. Our tests exercise both successful requests and cases such as invalid data or two orders for the last item.”

### Possible user questions and answers

- “Can I use the same account for two pets?” “Yes. Create two profiles and change the active pet before browsing.”
- “How do I choose the right size?” “Open a product with sizes and enter the measurements. The app can use the weight from the active pet profile.”
- “Where can I see my order status?” “Open My Orders in your account to see the status, address, and items.”
