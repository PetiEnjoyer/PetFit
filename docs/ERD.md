# PetFit adatbázisábra

Az ábra a `schema.sql` 13 tábláját és kapcsolatait mutatja a legfontosabb mezőkkel. A teljes mezőlista, az összetett kulcsok, az indexek és a `CHECK` feltételek a [DBML-modellben](../database/erd.dbml) találhatók. Az adatbázis telepítéséhez a [schema.sql](../database/schema.sql) használható.

```mermaid
erDiagram
    direction LR

    users ||..o{ sessions : "munkamenetet indít"
    users ||..o{ pets : "kisállatot gondoz"
    pets ||--o| active_pets : "kiválasztott profil"
    categories ||..o{ products : "besorol"
    products ||..o{ product_sizes : "méretben elérhető"
    products ||..o{ product_pet_rules : "ajánlási feltétel"
    users ||..o{ cart_items : "kosara tartalmazza"
    products ||..o{ cart_items : "kosárban szerepel"
    product_sizes |o..o{ cart_items : "választott méret"
    users ||--o{ favourites : "kedvencként menti"
    products ||--o{ favourites : "kedvencként szerepel"
    users ||..o{ orders : "rendelést ad le"
    orders ||..o{ order_items : "tételeket tartalmaz"
    products ||..o{ order_items : "rendelésben szerepel"
    users ||..o{ reviews : "értékelést ír"
    products ||..o{ reviews : "értékelést kap"

    users {
        int id PK
        string username UK
        string email UK
        enum role
    }
    sessions {
        string token_hash PK
        int user_id FK
        datetime expires_at
    }
    pets {
        int id PK
        int user_id FK
        string name
        enum species
    }
    active_pets {
        int user_id PK, FK
        int pet_id FK
    }
    categories {
        int id PK
        string name UK
        string slug UK
    }
    products {
        int id PK
        int category_id FK
        string name
        decimal price
    }
    product_sizes {
        int id PK
        int product_id FK
        string size_name
        int stock
    }
    product_pet_rules {
        int id PK
        int product_id FK
        enum species
        enum pet_size
    }
    cart_items {
        int id PK
        int user_id FK
        int product_id FK
        int product_size_id FK
        int quantity
    }
    favourites {
        int user_id PK, FK
        int product_id PK, FK
    }
    orders {
        int id PK
        int user_id FK
        enum status
        string shipping_address
        enum shipping_method
        decimal shipping_fee
        json shipping_details
        decimal total_price
    }
    order_items {
        int id PK
        int order_id FK
        int product_id FK
        decimal unit_price
    }
    reviews {
        int id PK
        int user_id FK
        int product_id FK
        int rating
    }
```

- Az `active_pets` a felhasználó és a kisállat azonosítóját együtt ellenőrzi, így csak saját profil választható ki.
- A `cart_items` összetett kulcsa ellenőrzi, hogy a választott méret a kosárba tett termékhez tartozik. A generált `size_key` a méret nélküli termék esetében is megakadályozza a párhuzamos kosársorokat.
- A `product_pet_rules` az ajánlási feltételeket tárolja. A Smart Match eredményét a backend számítja a kiválasztott profilhoz.
- Az `orders` megőrzi a rendeléskor rögzített szállítási címet, módot, díjat és a módhoz tartozó adatokat. A korábbi rendeléseknél a szállítási mód és a részletek üresek lehetnek, a szállítási díj alapértéke 0 Ft.
- Az `order_items` megőrzi a termék nevét, a méret nevét és az egységárat a rendelés leadásakor. A korábbi rendelés a katalógus későbbi módosítása után is ezeket az adatokat mutatja.
