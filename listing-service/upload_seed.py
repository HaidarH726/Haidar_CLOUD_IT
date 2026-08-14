import os
from azure.storage.blob import BlobServiceClient

connection_string = os.getenv(
    "AZURE_STORAGE_CONNECTION_STRING"
)

if not connection_string:
    raise RuntimeError(
        "AZURE_STORAGE_CONNECTION_STRING is missing"
    )

blob_service_client = BlobServiceClient.from_connection_string(
    connection_string
)

blob_client = blob_service_client.get_blob_client(
    container="h7dr-data",
    blob="listings.json"
)

with open("seed_listings.json", "rb") as data:
    blob_client.upload_blob(
        data,
        overwrite=True
    )

print("listings.json uploaded successfully")