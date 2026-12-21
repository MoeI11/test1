# orders (Mohamed)
# checkout and tracking
#   POST /api/orders/quote    totals for a bag without saving
#   POST /api/orders          check, price and save an order
#   GET  /api/orders/<id>     one order and its live status

from datetime import datetime
from flask import Blueprint, jsonify, request
from db import get_db, error
from pricing import price_order
from validators import check_customer

orders_bp = Blueprint("orders", __name__)

# the status changes by the seconds since the order was placed
STAGES = ["Received", "Preparing", "On the way", "Completed"]
STAGE_SECONDS = [0, 15, 40, 90]


# work out the status from how long ago the order was placed
def current_status(created_at):
    placed = datetime.fromisoformat(created_at)
    seconds = (datetime.now() - placed).total_seconds()
    status = STAGES[0]
    for i in range(len(STAGES)):
        if seconds >= STAGE_SECONDS[i]:
            status = STAGES[i]
    return status


# read one order and its items, returns a dict or None
def order_to_dict(order_id):
    db = get_db()
    order = db.execute(
        "SELECT orders.*, restaurants.name AS restaurant_name FROM orders "
        "JOIN restaurants ON restaurants.id = orders.restaurant_id "
        "WHERE orders.id = ?", (order_id,)).fetchone()
    if order is None:
        return None

    item_rows = db.execute(
        "SELECT dish_id, name, qty, unit_price, choices, note FROM order_items WHERE order_id = ?",
        (order_id,)).fetchall()
    items = []
    for row in item_rows:
        items.append(dict(row))

    result = dict(order)
    result["items"] = items
    result["status"] = current_status(order["created_at"])
    return result


# the json the website sent, or an empty dict
def read_json():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return {}
    return data


# totals for a bag, nothing is saved
@orders_bp.post("/api/orders/quote")
def quote():
    priced, problem = price_order(read_json())
    if problem is not None:
        return error(problem)
    return jsonify(priced)


# check the customer, price the order and save it
@orders_bp.post("/api/orders")
def place_order():
    data = read_json()

    problem = check_customer(data)
    if problem is not None:
        return error(problem)

    priced, problem = price_order(data)
    if problem is not None:
        return error(problem)

    db = get_db()
    address = None
    if priced["mode"] == "Delivery":
        address = data.get("address").strip()

    try:
        # save the order and its items together, if one fails nothing is saved
        cursor = db.execute(
            "INSERT INTO orders (restaurant_id, customer_name, phone, mode, address, notes, promo_code, "
            "subtotal, offer_discount, promo_discount, delivery_fee, service_fee, tip, tax, total, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (priced["restaurant_id"], data["customer_name"].strip(), data["phone"].strip(), priced["mode"],
             address, str(data.get("notes", ""))[:200], priced["promo_code"],
             priced["subtotal"], priced["offer_discount"], priced["promo_discount"], priced["delivery_fee"],
             priced["service_fee"], priced["tip"], priced["tax"], priced["total"],
             datetime.now().isoformat(timespec="seconds")))
        order_id = cursor.lastrowid

        for line in priced["items"]:
            db.execute(
                "INSERT INTO order_items (order_id, dish_id, name, qty, unit_price, choices, note) "
                "VALUES (?, ?, ?, ?, ?, ?, ?)",
                (order_id, line["dish_id"], line["name"], line["qty"], line["unit_price"],
                 line["choices"], line["note"]))

        db.commit()
    except Exception:
        db.rollback()
        return error("Couldn't save your order, please try again", 500)

    return jsonify(order_to_dict(order_id)), 201


# one order with its live status
@orders_bp.get("/api/orders/<int:order_id>")
def get_order(order_id):
    order = order_to_dict(order_id)
    if order is None:
        return error("Order not found", 404)
    return jsonify(order)
