# test_api (Mariam)
# tests for all 8 endpoints, run it from the project folder with the test_api file
# it uses a separate test database

import os
import sqlite3
import tempfile
from datetime import datetime, timedelta

# change the database path before the app starts
import db
db.DB_PATH = os.path.join(tempfile.mkdtemp(), "test.db")

from app import app

client = app.test_client()
passed = 0
failed = 0


# print PASS or FAIL for one test
def check(description, condition):
    global passed, failed
    if condition:
        passed = passed + 1
        print("PASS  " + description)
    else:
        failed = failed + 1
        print("FAIL  " + description)


# a normal order used by several tests
GOOD_ORDER = {
    "restaurant_id": "r1",
    "customer_name": "Mona",
    "phone": "01012345678",
    "mode": "Delivery",
    "address": "5 Tahrir St, Apt 2, Cairo",
    "promo_code": "akelny20",
    "tip": 2,
    "items": [
        {"dish_id": "d1", "qty": 2, "options": {"meal": ["meal"], "extras": ["cheese"]}},
        {"dish_id": "d4", "qty": 1},
        {"dish_id": "d5", "qty": 1, "price": 0.01},
    ],
}


# tests for the restaurant list and search
def test_restaurants():
    r = client.get("/api/restaurants")
    check("GET /api/restaurants lists 12 restaurants", r.status_code == 200 and len(r.get_json()) == 12)
    r = client.get("/api/restaurants?q=sushi")
    names = []
    for restaurant in r.get_json():
        names.append(restaurant["name"])
    check("search q=sushi finds Sushi House", "Sushi House" in names)
    r = client.get("/api/restaurants?q=zzzz")
    check("search for nonsense gives an empty list", r.status_code == 200 and r.get_json() == [])


# tests for a restaurant menu
def test_menu():
    r = client.get("/api/restaurants/r1/menu")
    data = r.get_json()
    check("GET menu works", r.status_code == 200 and data["restaurant"]["name"] == "The Reef Shack")
    check("menu starts with the Deals section", data["sections"][0]["category"] == "Deals")
    r = client.get("/api/restaurants/nope/menu")
    check("unknown restaurant gives 404", r.status_code == 404)


# tests for one dish
def test_dish():
    r = client.get("/api/dishes/d1")
    codes = []
    for group in r.get_json()["options"]:
        codes.append(group["code"])
    check("GET dish d1 has meal and extras options", r.status_code == 200 and "meal" in codes and "extras" in codes)
    check("unknown dish gives 404", client.get("/api/dishes/nope").status_code == 404)


# tests for the checkout totals
def test_quote():
    r = client.post("/api/orders/quote", json=GOOD_ORDER)
    data = r.get_json()
    check("quote works", r.status_code == 200)
    check("subtotal is 45 dollars (fake price ignored)", data["subtotal"] == 45.0)
    check("AKELNY20 takes 20 percent off, capped at 8 dollars", data["promo_discount"] == 8.0)
    bad = dict(GOOD_ORDER)
    bad["items"] = [{"dish_id": "d1", "qty": 1, "options": {"extras": ["gold"]}}]
    check("an option that doesn't exist is refused", client.post("/api/orders/quote", json=bad).status_code == 400)
    small = dict(GOOD_ORDER)
    small["items"] = [{"dish_id": "d4", "qty": 1}]
    check("an order under the minimum is refused", client.post("/api/orders/quote", json=small).status_code == 400)


# tests for placing an order
def test_place_order():
    r = client.post("/api/orders", json=GOOD_ORDER)
    data = r.get_json()
    check("POST /api/orders saves the order (201)", r.status_code == 201 and data["id"] >= 1)
    quote = client.post("/api/orders/quote", json=GOOD_ORDER).get_json()
    check("saved total is the same as the quote", data["total"] == quote["total"])
    other = dict(GOOD_ORDER)
    other["items"] = [{"dish_id": "d10", "qty": 1}]
    check("a dish from another restaurant is refused", client.post("/api/orders", json=other).status_code == 400)
    no_phone = dict(GOOD_ORDER)
    no_phone["phone"] = "abc"
    check("a bad phone number is refused", client.post("/api/orders", json=no_phone).status_code == 400)
    no_name = dict(GOOD_ORDER)
    no_name["customer_name"] = ""
    check("an empty name is refused", client.post("/api/orders", json=no_name).status_code == 400)
    pickup = dict(GOOD_ORDER)
    pickup["mode"] = "Pickup"
    pickup["address"] = ""
    data = client.post("/api/orders", json=pickup).get_json()
    check("pickup: no address needed, no delivery fee, no tip", data["delivery_fee"] == 0 and data["tip"] == 0)
    return data["id"]


# tests for the order status
def test_tracking(order_id):
    r = client.get("/api/orders/" + str(order_id))
    check("GET /api/orders/<id> starts as Received", r.status_code == 200 and r.get_json()["status"] == "Received")

    # pretend the order was placed 2 minutes ago
    two_minutes_ago = (datetime.now() - timedelta(minutes=2)).isoformat(timespec="seconds")
    conn = sqlite3.connect(db.DB_PATH)
    conn.execute("UPDATE orders SET created_at = ? WHERE id = ?", (two_minutes_ago, order_id))
    conn.commit()
    conn.close()
    check("after 90 seconds the status is Completed", client.get("/api/orders/" + str(order_id)).get_json()["status"] == "Completed")
    check("unknown order gives 404", client.get("/api/orders/99999").status_code == 404)


# tests for promo codes
def test_promos():
    r = client.get("/api/promos/welcome5?subtotal=25")
    check("WELCOME5 on a 25 dollar bag gives 5 dollars off", r.status_code == 200 and r.get_json()["discount"] == 5)
    r = client.get("/api/promos/AKELNY20?subtotal=10")
    check("AKELNY20 on a 10 dollar bag says it needs more", r.get_json()["ok"] is False)
    check("unknown code gives 404", client.get("/api/promos/FREEFOOD?subtotal=30").status_code == 404)


# tests for the orders of one customer
def test_history():
    r = client.get("/api/orders?phone=01012345678")
    orders = r.get_json()
    check("history lists Mona's 2 orders, newest first", r.status_code == 200 and len(orders) == 2 and orders[0]["created_at"] >= orders[1]["created_at"])
    r = client.get("/api/orders?phone=01099999999")
    check("someone else's phone sees no orders", r.get_json() == [])
    check("no phone gives 400", client.get("/api/orders").status_code == 400)


test_restaurants()
test_menu()
test_dish()
test_quote()
pickup_id = test_place_order()
test_tracking(pickup_id)
test_promos()
test_history()

print()
print(str(passed) + " passed, " + str(failed) + " failed")
if failed > 0:
    exit(1)
