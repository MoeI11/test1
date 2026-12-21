# Akelny API guide (Mariam)

Every address starts with `http://localhost:5000`. Everything sent and received is JSON.

**Errors** always look like this, with a status code:

```json
{"error": "Please enter a valid phone number"}
```

| Code | Means |
|---|---|
| 200 | OK |
| 201 | Created (a new order was saved) |
| 400 | Something in what you sent is wrong |
| 404 | Not found |

---

## 1. `GET /api/restaurants`

All open restaurants, sorted by name.

| Optional | Example | Does |
|---|---|---|
| `q` | `?q=pizza` | Name or cuisine contains the text |
| `cuisine` | `?cuisine=Burgers` | Only that cuisine |

```json
[
  {"id": "r1", "name": "The Reef Shack", "cuisine": "Burgers · Seaside grill",
   "description": "Stacked burgers, golden fries and thick shakes.",
   "delivery_fee": 1.99, "min_order": 8.0, "eta_minutes": 35, "offer": null}
]
```

`offer` is `null`, or e.g. `{"type": "pct", "value": 20, "label": "20% off"}` or `{"type": "freedel", ...}`.

## 2. `GET /api/restaurants/<id>/menu`

One restaurant and its available dishes, in sections (Deals, Main Dishes, Appetizers, Desserts, Drinks). Add `?veg=1` for vegetarian dishes only.

```json
{
  "restaurant": {"id": "r1", "name": "The Reef Shack", "...": "..."},
  "sections": [
    {"category": "Main Dishes", "dishes": [
      {"id": "d1", "name": "The Reef Stack", "price": 12.5, "vegetarian": false, "available": true,
       "options": [
         {"key": "meal", "code": "meal", "title": "Make it a meal", "type": "one", "max": null,
          "choices": [{"id": "none", "label": "No meal", "price": 0, "default": false},
                      {"id": "meal", "label": "Meal", "price": 3.5, "default": false}]}
       ]}
    ]}
  ]
}
```

- `type: "one"` means pick exactly one; `"many"` means pick any number, up to `max`.
- When ordering, use each group's **`code`** (not `key`).

Errors: `404` if the restaurant doesn't exist.

## 3. `GET /api/dishes/<id>`

One dish with its options, in the same shape as a dish inside the menu. `404` if not found.

## 4. `POST /api/orders/quote`

Works out the checkout totals **without saving**. The checkout page calls this whenever the bag, promo, tip or Delivery/Pickup changes.

Send:

```json
{
  "restaurant_id": "r1",
  "mode": "Delivery",
  "promo_code": "AKELNY20",
  "tip": 2,
  "items": [
    {"dish_id": "d1", "qty": 2, "options": {"meal": ["meal"], "extras": ["cheese"]}, "note": "no onions"},
    {"dish_id": "d4", "qty": 1}
  ]
}
```

- `options` is the same as the website's selection: `{group code: [choice ids]}`. It can be left out.
- Never send prices. The server looks them all up itself.

Reply:

```json
{
  "restaurant_id": "r1", "restaurant_name": "The Reef Shack", "mode": "Delivery",
  "items": [{"dish_id": "d1", "name": "The Reef Stack", "qty": 2, "unit_price": 17.0, "line_total": 34.0,
             "choices": "Meal, Extra cheese", "note": "no onions"}],
  "subtotal": 38.5, "offer_discount": 0.0, "offer_label": null,
  "promo_code": "AKELNY20", "promo_discount": 7.7, "promo_message": "20% off, up to $8",
  "delivery_fee": 1.99, "service_fee": 1.16, "tip": 2.0, "tax": 2.46, "total": 38.41
}
```

If the promo code is real but the bag is too small, `promo_code` comes back `null`, the discount is 0 and `promo_message` says how much more to add.

Errors (`400`): empty bag, a dish not on this restaurant's menu, an option that doesn't exist, quantity not 1–20, under the minimum order, unknown promo code, tip not $0–$50.

## 5. `POST /api/orders`

Checks, prices and **saves** an order. Send everything from the quote, plus:

| Field | Rule |
|---|---|
| `customer_name` | 2–40 characters |
| `phone` | 8–18 characters: digits, `+`, `( )`, spaces, dashes |
| `address` | Needed for Delivery (at least 5 characters), ignored for Pickup |
| `notes` | Optional, for the rider |

Reply: `201` with the saved order (same shape as #6).

## 6. `GET /api/orders/<id>`

One order for the tracking page, with its items and **live status**:

| Seconds after ordering | `status` |
|---|---|
| 0 | Received |
| 15 | Preparing |
| 40 | On the way |
| 90 | Completed |

```json
{"id": 1, "restaurant_id": "r1", "restaurant_name": "The Reef Shack", "customer_name": "Mona",
 "phone": "01012345678", "mode": "Delivery", "address": "5 Tahrir St", "total": 38.41,
 "created_at": "2026-12-13T14:05:00", "status": "Preparing", "items": ["..."]}
```

`404` if not found. The tracking page can ask again every few seconds.

## 7. `GET /api/promos/<code>?subtotal=24`

The checkout's "Apply" button. Letter case doesn't matter.

```json
{"code": "WELCOME5", "found": true, "ok": true, "discount": 5, "free_delivery": false, "message": "$5 off orders over $20"}
```

If the bag is too small: `"ok": false` and a message like `"Add $6.00 more to use WELCOME5"`. `404` for a code that doesn't exist.

Codes: `AKELNY20` (20% off, max $8, orders $15+), `WELCOME5` ($5 off, orders $20+), `FREEDEL` (free delivery).

## 8. `GET /api/orders?phone=01012345678`

One customer's orders for the "Your orders" page, newest first.

```json
[{"id": 2, "restaurant_id": "r1", "restaurant_name": "The Reef Shack", "mode": "Delivery",
  "total": 38.41, "created_at": "2026-12-13T14:05:00", "item_count": 3, "status": "Completed"}]
```

`400` if the phone is missing or not valid.
