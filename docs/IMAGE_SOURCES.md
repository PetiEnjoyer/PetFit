# Képforrások

Az új, helyben tárolt képek a beépített OpenAI ImageGen eszközzel a PetFit demókatalógusához készültek. A katalógusképek fiktív termékeket illusztrálnak. A fájlok a `Vizsgaremek/images/` mappában vannak, a termékek helyi útvonalát az adatbázis `products.image_url` mezője tárolja.

A meglévő PetFit logó, profil- és kosárikon a projekt korábbi, Gitben követett arculati anyagából származik. Az adminisztrátor által később feltöltött képek helye `uploads/products/`.

## Képek és generálási promptok

A termékképek közös promptja a táblázatban szereplő tárgyleírás körül a következő volt.

> Use case: product-mockup. Square polished realistic ecommerce catalog photograph. [Subject] Muted warm ivory seamless studio background, soft window light, natural drop shadow, item fully in frame with generous even margins. Colors honest, photographic materials and pristine clean composition. No lettering, no brand names, no watermark, no frame.

A hero kép promptjának zárása a tárgyleírás után „No logo, letters, text or watermark. Realistic photo.” volt. A képek webre optimalizált JPEG-fájlok.

| Helyi fájl | Tárgyleírás |
| --- | --- |
| `hero.jpg` | Wide editorial website hero photograph for a friendly Hungarian pet-shop brand. A happy medium copper-colored mixed-breed dog sitting beside a dignified tabby cat, at ground level in an inviting sunlit living room. A sage green fabric dog harness on the dog, soft warm cream walls, hints of olive foliage, cozy afternoon natural lighting. Subjects central/right, composed as a wide feature photo with generous space around them. Real photography, visible subtle fur textures, no typography or graphic overlays. |
| `products/ham.jpg` | A sturdy sage green padded dog harness with adjustment straps and matte black buckles, folded neatly and centered in a product studio photo. |
| `products/fekhely.jpg` | A medium round cream and moss-green cushioned dog bed with a soft fleece edge, neatly displayed centered. |
| `products/nyakorv.jpg` | A premium moss green woven dog collar curled on its side, a brushed brass D-ring and dark buckle clearly visible. |
| `products/labda.jpg` | One tactile burnt-orange rubber dog play ball with subtle raised ridges, centered with realistic matte material. |
| `products/kutyaeledel.jpg` | A single plain kraft paper pouch of dry dog food and a small handful of brown kibble laid neatly in front, unbranded. |
| `products/tal.jpg` | A pet feeding bowl made of brushed stainless steel with a forest green nonslip silicone base, centered. |
| `products/kefe.jpg` | A simple small wooden pet grooming brush with stainless steel bristles and honey-toned handle, centered. |
| `products/macskapalca.jpg` | A single cat wand toy with a wooden handle, olive thread and beige feathers, composed as a diagonally arranged, tidy product. |
| `products/kaparo.jpg` | A horizontal compact cat scratcher made of honey corrugated cardboard inside a wood tray, centered. |
| `products/macskaeledel.jpg` | A small open silver tin of unbranded cat wet food, with meat-like chunks, plain cream band without text. |
| `products/buvobarlang.jpg` | A small realistic terrarium hide for a reptile, warm sandstone-color molded ceramic with a visible rounded entrance. |
| `products/hullotal.jpg` | A low terrarium water dish with irregular natural slate-like edges and a shallow clean basin, premium product photo. |
| `products/haltap.jpg` | A small plain green-lidded unbranded transparent jar of coral and golden tropical aquarium fish flakes with flakes visible. |
| `products/szuro.jpg` | A compact black aquarium internal power filter with inlet grille and small suction cups, product clearly isolated in studio. |
| `products/ragojatek.jpg` | A tidy group of untreated wood cubes and round chews for small pet rodents, stacked in a natural cluster, no pet in scene. |
| `products/alagut.jpg` | A short natural woven seagrass tunnel for hamsters and small rodents with two clearly visible openings, centered. |
