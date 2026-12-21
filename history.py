from flask import Blueprint, jsonify, request
from db import error, get_db
from orders import current_status
from validators import check_phone

history_bp = Blueprint("history", __name__)


# take the spaces and dashes out of a phone number
def clean_phone(phone):
    phone = phone.replace(" ", "")
    phone = phone.replace("-", "")
    return phone


# list the orders of one phone number, newest first
@history_bp.route("/api/orders", methods=["GET"])
def list_orders():
    # the phone is needed
    phone = request.args.get("phone", "").strip()
    if phone == "":
        return error("phone is required", 400)
    phone_error = check_phone(phone)
    if phone_error is not None:
        return error(phone_error, 400)

    # only the orders of this phone
    db = get_db()
    rows = db.execute(
        """
        SELECT o.id, o.restaurant_id, o.total, o.created_at, o.mode,
               r.name AS restaurant_name,
               (SELECT SUM(qty) FROM order_items WHERE order_id = o.id) AS item_count
        FROM orders o
        JOIN restaurants r ON r.id = o.restaurant_id
        WHERE REPLACE(REPLACE(o.phone, ' ', ''), '-', '') = ?
        ORDER BY o.created_at DESC, o.id DESC
        """,
        (clean_phone(phone),),
    ).fetchall()

    # turn each row into a dict for the json
    orders = []
    for i in rows:
        order_item = {
            "id": i["id"],
            "restaurant_id": i["restaurant_id"],
            "restaurant_name": i["restaurant_name"],
            "mode": i["mode"],
            "total": round(i["total"], 2),
            "created_at": i["created_at"],
            "item_count": i["item_count"],
            "status": current_status(i["created_at"]),
        }
        orders.append(order_item)
    return jsonify(orders)
