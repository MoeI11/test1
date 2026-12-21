# promos (Retaj)
# promo codes at checkout
#   GET /api/promos/<code>?subtotal=24
# pricing also uses check_promo

from flask import Blueprint, jsonify, request
from db import get_db, error

promos_bp = Blueprint("promos", __name__)


# check a promo code and work out its discount
# after_offer is the subtotal minus the restaurant's own offer
# returns found, ok, discount, free_delivery and message
def check_promo(code, subtotal, after_offer=None):
    # make sure a code was entered
    if not code or type(code) is not str:
        return {"found": False, "ok": False, "discount": 0, "free_delivery": False,
                "message": "Please enter a promo code"}

    # make sure the subtotal is a number
    try:
        subtotal = float(subtotal)
    except (TypeError, ValueError):
        return {"found": False, "ok": False, "discount": 0, "free_delivery": False,
                "message": "Invalid order subtotal"}
    if subtotal < 0:
        return {"found": False, "ok": False, "discount": 0, "free_delivery": False,
                "message": "Invalid order subtotal"}
    if after_offer is None:
        after_offer = subtotal

    # find the code in the database
    code = code.strip().upper()
    db = get_db()
    promo = db.execute(
        "SELECT code, label, min_order, percent_off, max_discount, amount_off, free_delivery "
        "FROM promo_codes WHERE code = ?", (code,)).fetchone()

    # check that the code exists
    if promo is None:
        return {"found": False, "ok": False, "discount": 0, "free_delivery": False,
                "message": "Invalid promo code"}

    # check the minimum order
    if subtotal < promo["min_order"]:
        return {"found": True, "ok": False, "discount": 0, "free_delivery": False,
                "message": f"{code} needs an order of ${promo['min_order']:g}"}

    # work out the discount
    discount = 0
    if promo["percent_off"] > 0:
        discount = after_offer * promo["percent_off"] / 100
        if promo["max_discount"] is not None:
            discount = min(discount, promo["max_discount"])
    elif promo["amount_off"] > 0:
        discount = promo["amount_off"]

    # the discount can't be more than the order
    discount = min(discount, after_offer)

    # send the result back
    return {"found": True, "ok": True, "discount": discount,
            "free_delivery": promo["free_delivery"] == 1,
            "message": promo["label"]}


# the apply button at checkout
@promos_bp.get("/api/promos/<code>")
def promo_route(code):
    try:
        subtotal = float(request.args.get("subtotal", "0"))
    except ValueError:
        return error("subtotal must be a number")

    result = check_promo(code, subtotal, subtotal)
    if not result["found"]:
        return error(result["message"], 404)

    result["code"] = code.strip().upper()
    result["discount"] = round(result["discount"], 2)
    return jsonify(result)
