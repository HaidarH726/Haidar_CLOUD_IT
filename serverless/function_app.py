import azure.functions as func


app = func.FunctionApp(
    http_auth_level=func.AuthLevel.ANONYMOUS
)


@app.route(
    route="status",
    methods=["GET"]
)
def status(req: func.HttpRequest) -> func.HttpResponse:

    return func.HttpResponse(
        body='{"service":"H7DR Serverless Function","status":"online"}',
        status_code=200,
        mimetype="application/json"
    )