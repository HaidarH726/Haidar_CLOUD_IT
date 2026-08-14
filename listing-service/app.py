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
BLOB_NAME = "listings.json"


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


def load_listings():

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
            "Could not load listings:",
            error
        )

        return []


def save_listings(listings):

    blob_client = get_blob_client()

    json_data = json.dumps(
        listings,
        indent=2
    )

    blob_client.upload_blob(
        json_data,
        overwrite=True
    )


# ============================================================
# HEALTH
# ============================================================

@app.get("/api/listings/health")
def health():

    return jsonify({
        "status": "ok",
        "service": "H7DR Listing Service",
        "storage": "Azure Blob Storage"
    })


# ============================================================
# READ ALL
# ============================================================

@app.get("/api/listings")
def get_listings():

    listings = load_listings()

    return jsonify(
        listings
    )


# ============================================================
# READ ONE
# ============================================================

@app.get("/api/listings/<int:listing_id>")
def get_listing(listing_id):

    listings = load_listings()

    listing = next(
        (
            listing
            for listing in listings
            if listing["id"] == listing_id
        ),
        None
    )

    if listing is None:

        return jsonify({
            "error": "Listing not found"
        }), 404


    return jsonify(
        listing
    )


# ============================================================
# CREATE
# ============================================================

@app.post("/api/listings")
def create_listing():

    data = request.get_json()

    if not data:

        return jsonify({
            "error": "JSON body is required"
        }), 400


    title = str(
        data.get(
            "title",
            ""
        )
    ).strip()


    category = str(
        data.get(
            "category",
            ""
        )
    ).strip()


    category_name = str(
        data.get(
            "categoryName",
            category
        )
    ).strip()


    description = str(
        data.get(
            "description",
            ""
        )
    ).strip()


    seller = str(
        data.get(
            "seller",
            ""
        )
    ).strip()


    owner_id = data.get(
        "ownerId"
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
            "error": "Price must be a number"
        }), 400


    if len(title) < 3:

        return jsonify({
            "error":
                "Title must contain at least 3 characters"
        }), 400


    if not category:

        return jsonify({
            "error":
                "Category is required"
        }), 400


    if len(description) < 10:

        return jsonify({
            "error":
                "Description must contain at least 10 characters"
        }), 400


    if price <= 0:

        return jsonify({
            "error":
                "Price must be greater than 0"
        }), 400


    if not seller:

        return jsonify({
            "error":
                "Seller is required"
        }), 400


    listings = load_listings()


    new_id = (
        max(
            [
                listing["id"]
                for listing in listings
            ],
            default=0
        )
        + 1
    )


    new_listing = {

        "id":
            new_id,

        "title":
            title,

        "category":
            category,

        "categoryName":
            category_name,

        "description":
            description,

        "price":
            price,

        "seller":
            seller,

        "ownerId":
            owner_id,

        "status":
            data.get(
                "status",
                "available"
            ),

        "soldTo":
            data.get(
                "soldTo"
            ),

        "reported":
            bool(
                data.get(
                    "reported",
                    False
                )
            ),

        "reportReason":
            str(
                data.get(
                    "reportReason",
                    ""
                )
            )
    }


    listings.append(
        new_listing
    )


    save_listings(
        listings
    )


    return jsonify(
        new_listing
    ), 201


# ============================================================
# UPDATE
# ============================================================

@app.put("/api/listings/<int:listing_id>")
def update_listing(listing_id):

    data = request.get_json()

    if not data:

        return jsonify({
            "error":
                "JSON body is required"
        }), 400


    listings = load_listings()


    listing = next(
        (
            listing
            for listing in listings
            if listing["id"] == listing_id
        ),
        None
    )


    if listing is None:

        return jsonify({
            "error":
                "Listing not found"
        }), 404


    if "title" in data:

        listing["title"] = str(
            data["title"]
        ).strip()


    if "category" in data:

        listing["category"] = str(
            data["category"]
        ).strip()


    if "categoryName" in data:

        listing["categoryName"] = str(
            data["categoryName"]
        ).strip()


    if "description" in data:

        listing["description"] = str(
            data["description"]
        ).strip()


    if "price" in data:

        try:

            listing["price"] = float(
                data["price"]
            )

        except (
            TypeError,
            ValueError
        ):

            return jsonify({
                "error":
                    "Price must be a number"
            }), 400


    if "seller" in data:

        listing["seller"] = str(
            data["seller"]
        ).strip()


    if "ownerId" in data:

        listing["ownerId"] = (
            data["ownerId"]
        )


    if "status" in data:

        listing["status"] = (
            data["status"]
        )


    if "soldTo" in data:

        listing["soldTo"] = (
            data["soldTo"]
        )


    if "reported" in data:

        listing["reported"] = bool(
            data["reported"]
        )


    if "reportReason" in data:

        listing["reportReason"] = str(
            data["reportReason"]
        )


    save_listings(
        listings
    )


    return jsonify(
        listing
    )


# ============================================================
# DELETE
# ============================================================

@app.delete("/api/listings/<int:listing_id>")
def delete_listing(listing_id):

    listings = load_listings()


    original_length = len(
        listings
    )


    listings = [
        listing
        for listing in listings
        if listing["id"] != listing_id
    ]


    if len(listings) == original_length:

        return jsonify({
            "error":
                "Listing not found"
        }), 404


    save_listings(
        listings
    )


    return jsonify({
        "message":
            "Listing deleted successfully",
        "id":
            listing_id
    })


# ============================================================
# RUN
# ============================================================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=8001,
        debug=False
    )