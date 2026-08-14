import os

from flask import Flask, jsonify, request, session
from flask_cors import CORS

from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

from models import db, User


app = Flask(__name__)


# ============================================================
# CONFIGURATION
# ============================================================

app.config["SECRET_KEY"] = os.getenv(
    "SECRET_KEY",
    "h7dr-cloud-project-secret"
)

app.config[
    "SQLALCHEMY_DATABASE_URI"
] = "sqlite:///h7dr.db"

app.config[
    "SQLALCHEMY_TRACK_MODIFICATIONS"
] = False


# ============================================================
# SESSION COOKIE CONFIGURATION
# ============================================================

app.config[
    "SESSION_COOKIE_HTTPONLY"
] = True

app.config[
    "SESSION_COOKIE_SAMESITE"
] = "None"

app.config[
    "SESSION_COOKIE_SECURE"
] = True


# ============================================================
# DATABASE
# ============================================================

db.init_app(app)


# ============================================================
# CORS
# ============================================================

CORS(
    app,

    resources={
        r"/api/*": {
            "origins": [
                "http://127.0.0.1:5500",
                "http://localhost:5500",
                "https://h7drproject.z1.web.core.windows.net"
            ]
        }
    },

    supports_credentials=True,

    allow_headers=[
        "Content-Type"
    ],

    methods=[
        "GET",
        "POST",
        "PUT",
        "DELETE",
        "OPTIONS"
    ]
)


# ============================================================
# HEALTH
# ============================================================

@app.get("/api/health")
def health():

    return jsonify({
        "status": "ok",
        "service": "H7DR Legend API"
    })


# ============================================================
# REGISTER
# ============================================================

@app.post("/api/auth/register")
def register():

    data = request.get_json()

    if not data:

        return jsonify({
            "error": "JSON body required."
        }), 400


    name = str(
        data.get("name", "")
    ).strip()


    email = str(
        data.get("email", "")
    ).strip().lower()


    password = str(
        data.get("password", "")
    )


    # --------------------------------------------------------
    # VALIDATION
    # --------------------------------------------------------

    if len(name) < 2:

        return jsonify({
            "error":
                "Name must contain at least 2 characters."
        }), 400


    if (
        "@" not in email
        or len(email) < 5
    ):

        return jsonify({
            "error":
                "Please enter a valid email."
        }), 400


    if len(password) < 8:

        return jsonify({
            "error":
                "Password must contain at least 8 characters."
        }), 400


    # --------------------------------------------------------
    # DUPLICATE EMAIL
    # --------------------------------------------------------

    existing_user = (
        User.query
        .filter_by(email=email)
        .first()
    )


    if existing_user:

        return jsonify({
            "error":
                "An account with this email already exists."
        }), 409


    # --------------------------------------------------------
    # HASH PASSWORD
    # --------------------------------------------------------

    password_hash = (
        generate_password_hash(
            password
        )
    )


    # --------------------------------------------------------
    # CREATE USER
    # --------------------------------------------------------

    user = User(
        name=name,
        email=email,
        password_hash=password_hash,
        role="member"
    )


    db.session.add(user)

    db.session.commit()


    return jsonify({

        "message":
            "Account created successfully.",

        "user":
            user.to_dict()

    }), 201


# ============================================================
# LOGIN
# ============================================================

@app.post("/api/auth/login")
async def login():

    data = request.get_json()

    if not data:

        return jsonify({
            "error":
                "JSON body required."
        }), 400


    email = str(
        data.get("email", "")
    ).strip().lower()


    password = str(
        data.get("password", "")
    )


    user = (
        User.query
        .filter_by(email=email)
        .first()
    )


    if (
        not user
        or not check_password_hash(
            user.password_hash,
            password
        )
    ):

        return jsonify({
            "error":
                "Invalid email or password."
        }), 401


    session.clear()

    session["user_id"] = user.id


    return jsonify({

        "message":
            "Login successful.",

        "user":
            user.to_dict()

    })


# ============================================================
# CURRENT USER
# ============================================================

@app.get("/api/auth/me")
def current_user():

    user_id = session.get(
        "user_id"
    )


    if not user_id:

        return jsonify({
            "user": None
        }), 401


    user = db.session.get(
        User,
        user_id
    )


    if not user:

        session.clear()

        return jsonify({
            "user": None
        }), 401


    return jsonify({
        "user":
            user.to_dict()
    })


# ============================================================
# LOGOUT
# ============================================================

@app.post("/api/auth/logout")
def logout():

    session.clear()


    return jsonify({
        "message":
            "Logged out successfully."
    })


# ============================================================
# CREATE DATABASE TABLES
# ============================================================

with app.app_context():

    db.create_all()


# ============================================================
# RUN
# ============================================================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=8000,
        debug=False
    )