import json
import os

from flask import Flask, jsonify, request
from flask_cors import CORS
from azure.storage.blob import BlobServiceClient


app = Flask(__name__)
CORS(app)


AZURE_CONNECTION_STRING = os.getenv(
    "AZURE_STORAGE_CONNECTION_STRING"
)

CONTAINER_NAME = "h7dr-data"
BLOB_NAME = "orders.json"


# ============================================================
# AZURE BLOB HELPERS
# ============================================================

def get_blob_client():

    if not AZURE_CONNECTION_STRING:

        raise RuntimeError(
            "AZURE_STORAGE_CONNECTION_STRING is not configured"
        )

    blob_service_client = (
        BlobServiceClient.from_connection_string(
            AZURE_CONNECTION_STRING
        )
    )

    return blob_service_client.get_blob_client(
        container=CONTAINER_NAME,
        blob=BLOB_NAME
    )


def load_orders():

    blob_client = get_blob_client()

    try:

        blob_data = (
            blob_client
            .download_blob()
            .readall()
        )

        return json.loads(
            blob_data.decode("utf-8")
        )

    except Exception as error:

        print(
            "Could not load orders:",
            error
        )

        return []


def save_orders(orders):

    blob_client = get_blob_client()

    blob_client.upload_blob(
        json.dumps(
            orders,
            indent=2
        ),
        overwrite=True
    )


# ============================================================
# HEALTH
# ============================================================

@app.get("/api/orders/health")
def health():

    return jsonify({
        "status": "ok",
        "service": "H7DR Order Service",
        "storage": "Azure Blob Storage"
    })


# ============================================================
# READ ALL ORDERS
# ============================================================

@app.get("/api/orders")
def get_orders():

    return jsonify(
        load_orders()
    )


# ============================================================
# CREATE ORDER
# ============================================================

@app.post("/api/orders")
def create_order():

    data = request.get_json()

    if not data:

        return jsonify({
            "error": "JSON body is required"
        }), 400


    listing_id = data.get(
        "listingId"
    )

    title = str(
        data.get(
            "title",
            ""
        )
    ).strip()

    seller = str(
        data.get(
            "seller",
            ""
        )
    ).strip()

    buyer_id = data.get(
        "buyerId"
    )


    try:

        price = float(
            data.get(
                "price",
                0
            )
        )

    except (
        TypeError,
        ValueError
    ):

        return jsonify({
            "error":
                "Price must be a number"
        }), 400


    if listing_id is None:

        return jsonify({
            "error":
                "listingId is required"
        }), 400


    if buyer_id is None:

        return jsonify({
            "error":
                "buyerId is required"
        }), 400


    if not title:

        return jsonify({
            "error":
                "title is required"
        }), 400


    orders = load_orders()


    new_id = (
        max(
            [
                order["id"]
                for order in orders
            ],
            default=0
        )
        + 1
    )


    new_order = {

        "id":
            new_id,

        "listingId":
            listing_id,

        "title":
            title,

        "price":
            price,

        "seller":
            seller,

        "buyerId":
            buyer_id,

        "purchasedAt":
            data.get(
                "purchasedAt"
            )
    }


    orders.append(
        new_order
    )


    save_orders(
        orders
    )


    return jsonify(
        new_order
    ), 201


# ============================================================
# RUN
# ============================================================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=8002,
        debug=False
    )