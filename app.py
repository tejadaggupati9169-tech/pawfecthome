import os
import re
import secrets
import sqlite3
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path

from flask import Flask, jsonify, redirect, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash


ROOT = Path(__file__).resolve().parent
PET_CATEGORIES = {"Dog", "Cat", "Rabbit", "Parrot", "Fish"}
PET_PRICES = {
    "buddy": (999, "INR"),
    "daisy": (1200, "INR"),
    "scout": (1350, "INR"),
    "poppy": (1500, "INR"),
    "snowball": (799, "INR"),
    "rio": (259, "INR"),
    "kiwi": (479, "INR"),
    "mango": (699, "INR"),
    "luna": (400, "INR"),
    "milo": (500, "INR"),
    "olive": (600, "INR"),
    "nemo": (100, "INR"),
    "dory": (200, "INR"),
    "bubbles": (300, "INR"),
}
PET_FOODS = {
    "buddy": "Complete dog food",
    "daisy": "Complete dog food",
    "scout": "Complete dog food",
    "poppy": "Complete dog food",
    "luna": "Complete cat food",
    "milo": "Complete cat food",
    "olive": "Complete cat food",
    "snowball": "Grass hay and rabbit pellets",
    "rio": "Species-appropriate parrot pellets and vegetables",
    "kiwi": "Species-appropriate parrot pellets and vegetables",
    "mango": "Species-appropriate parrot pellets and vegetables",
    "nemo": "Species-appropriate fish food",
    "dory": "Species-appropriate fish food",
    "bubbles": "Species-appropriate fish food",
}
PET_TALENTS = {
    "buddy": "Picks up new tricks fast",
    "daisy": "Brings the ball right back",
    "scout": "Sniffs out new adventures",
    "poppy": "Tiny zoomies champion",
    "luna": "Finds the coziest nap spot",
    "milo": "Chases feather toys",
    "olive": "A+ lap cuddler",
    "snowball": "Gentle nose boops",
    "rio": "Mimics cheerful sounds",
    "kiwi": "Shows off clever tricks",
    "mango": "Whistles a happy tune",
    "nemo": "Makes quick, graceful turns",
    "dory": "Glides smoothly through the water",
    "bubbles": "Lively, speedy laps",
}
PETS = [
    ("buddy", "Buddy", "Dog", "2 years", "Friendly & full of joy", "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=800&q=85"),
    ("luna", "Luna", "Cat", "1 year", "Gentle little dreamer", "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=800&q=85"),
    ("snowball", "Snowball", "Rabbit", "8 months", "Calm & cuddly", "https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?auto=format&fit=crop&w=800&q=85"),
    ("rio", "Rio", "Parrot", "3 years", "Smart & sociable", "https://images.unsplash.com/photo-1552728089-57bdde30beb3?auto=format&fit=crop&w=800&q=85"),
    ("nemo", "Nemo", "Fish", "1 year", "Peaceful & curious", "https://images.unsplash.com/photo-1524704654690-b56c05c78a00?auto=format&fit=crop&w=800&q=85"),
    ("daisy", "Daisy", "Dog", "4 years", "Playful & affectionate", "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=85"),
    ("milo", "Milo", "Cat", "2 years", "Curious & cuddly", "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=800&q=85"),
    ("olive", "Olive", "Cat", "3 years", "Sweet & easygoing", "https://images.unsplash.com/photo-1495360010541-f48722b34f7d?auto=format&fit=crop&w=800&q=85"),
    ("scout", "Scout", "Dog", "1 year", "Bright & adventurous", "https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=800&q=85"),
    ("poppy", "Poppy", "Dog", "6 months", "Bouncy & bright", "https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?auto=format&fit=crop&w=800&q=85"),
    ("kiwi", "Kiwi", "Parrot", "4 years", "Curious & sociable", "https://images.unsplash.com/photo-1612024782955-49fae79e42bb?auto=format&fit=crop&w=800&q=85"),
    ("mango", "Mango", "Parrot", "2 years", "Chatty & clever", "https://images.unsplash.com/photo-1611477440693-a3902dbcc92e?auto=format&fit=crop&w=800&q=85"),
    ("dory", "Dory", "Fish", "1 year", "Peaceful & graceful", "https://images.unsplash.com/photo-1516408388733-2f8364f2e00b?auto=format&fit=crop&w=800&q=85"),
    ("bubbles", "Bubbles", "Fish", "8 months", "Lively & bright", "https://images.unsplash.com/photo-1679510995006-d3eac6669c82?auto=format&fit=crop&w=800&q=85"),
]


def create_app(test_config=None):
    app = Flask(__name__, static_folder=None)
    app.config.from_mapping(
        DATABASE=os.environ.get("PETBLOOM_DATABASE", str(ROOT / "instance" / "petbloom.sqlite3")),
        SECRET_KEY=os.environ.get("PETBLOOM_SECRET_KEY") or secrets.token_hex(32),
        PERMANENT_SESSION_LIFETIME=timedelta(days=30),
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
    )
    if test_config:
        app.config.update(test_config)

    def connect_db():
        database = Path(app.config["DATABASE"])
        database.parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(str(database))
        connection.row_factory = sqlite3.Row
        return connection

    def initialize_database():
        with closing(connect_db()) as connection, connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS pets (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    category TEXT NOT NULL,
                    age TEXT NOT NULL,
                    description TEXT NOT NULL,
                    image TEXT NOT NULL,
                    price INTEGER,
                    currency TEXT,
                    food TEXT,
                    talent TEXT
                )
                """
            )
            pet_columns = {
                row["name"] for row in connection.execute("PRAGMA table_info(pets)")
            }
            if "price" not in pet_columns:
                connection.execute("ALTER TABLE pets ADD COLUMN price INTEGER")
            if "currency" not in pet_columns:
                connection.execute("ALTER TABLE pets ADD COLUMN currency TEXT")
            if "food" not in pet_columns:
                connection.execute("ALTER TABLE pets ADD COLUMN food TEXT")
            if "talent" not in pet_columns:
                connection.execute("ALTER TABLE pets ADD COLUMN talent TEXT")
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS contact_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL,
                    subject TEXT NOT NULL,
                    message TEXT NOT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS adoption_applications (
                    reference TEXT PRIMARY KEY,
                    pet_id TEXT NOT NULL,
                    applicant_name TEXT NOT NULL,
                    email TEXT NOT NULL COLLATE NOCASE,
                    phone TEXT NOT NULL,
                    city TEXT NOT NULL,
                    home_type TEXT NOT NULL,
                    experience TEXT NOT NULL,
                    reason TEXT NOT NULL,
                    status TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (pet_id) REFERENCES pets(id)
                )
                """
            )
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS users (
                    email TEXT PRIMARY KEY COLLATE NOCASE,
                    name TEXT NOT NULL,
                    password_hash TEXT NOT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )
            connection.executemany(
                """
                INSERT OR IGNORE INTO pets
                    (id, name, category, age, description, image, price, currency, food, talent)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                [
                    (
                        *pet,
                        *PET_PRICES.get(pet[0], (None, None)),
                        PET_FOODS[pet[0]],
                        PET_TALENTS[pet[0]],
                    )
                    for pet in PETS
                ],
            )
            for pet_id, (price, currency) in PET_PRICES.items():
                connection.execute(
                    """
                    UPDATE pets SET price = ?, currency = ?
                    WHERE id = ? AND price IS NULL
                    """,
                    (price, currency, pet_id),
                )
            for pet_id, food in PET_FOODS.items():
                connection.execute(
                    "UPDATE pets SET food = ? WHERE id = ? AND food IS NULL",
                    (food, pet_id),
                )
            for pet_id, talent in PET_TALENTS.items():
                connection.execute(
                    "UPDATE pets SET talent = ? WHERE id = ? AND talent IS NULL",
                    (talent, pet_id),
                )

    initialize_database()

    @app.get("/")
    def index():
        page = "index.html" if session.get("user_email") else "login.html"
        return send_from_directory(str(ROOT), page)

    @app.get("/login")
    def login_page():
        if session.get("user_email"):
            return redirect("/index.html")
        return send_from_directory(str(ROOT), "login.html")

    @app.get("/signup")
    def signup_page():
        if session.get("user_email"):
            return redirect("/index.html")
        return send_from_directory(str(ROOT), "signup.html")

    @app.get("/api/pets")
    def get_pets():
        category = request.args.get("category", "").strip()
        search = request.args.get("search", "").strip()
        if category and category.casefold() not in {value.casefold() for value in PET_CATEGORIES}:
            return jsonify(error="Unknown pet category."), 400

        query = """
            SELECT id, name, category, age, description, image, price, currency, food, talent
            FROM pets
        """
        conditions = []
        parameters = []
        if category:
            conditions.append("category = ? COLLATE NOCASE")
            parameters.append(category)
        if search:
            conditions.append("name LIKE ? COLLATE NOCASE")
            parameters.append("%" + search + "%")
        if conditions:
            query += " WHERE " + " AND ".join(conditions)
        query += " ORDER BY name COLLATE NOCASE"

        with closing(connect_db()) as connection:
            pets = [dict(row) for row in connection.execute(query, parameters)]
        return jsonify(pets)

    @app.post("/api/contact")
    def create_contact_message():
        if not request.is_json:
            return jsonify(error="Send the message as JSON."), 415
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error="The request body must be a JSON object."), 400

        fields = {}
        limits = {"name": 100, "email": 254, "subject": 200, "message": 5000}
        minimums = {"name": 2, "email": 3, "subject": 3, "message": 10}
        for field, max_length in limits.items():
            value = data.get(field)
            if not isinstance(value, str):
                return jsonify(error="Please provide a valid " + field + "."), 400
            value = value.strip()
            if not minimums[field] <= len(value) <= max_length:
                return jsonify(error="Please check the length of " + field + "."), 400
            fields[field] = value

        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", fields["email"]):
            return jsonify(error="Please provide a valid email address."), 400

        created_at = datetime.now(timezone.utc).isoformat()
        with closing(connect_db()) as connection, connection:
            cursor = connection.execute(
                """
                INSERT INTO contact_messages (name, email, subject, message, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    fields["name"],
                    fields["email"],
                    fields["subject"],
                    fields["message"],
                    created_at,
                ),
            )
            message_id = cursor.lastrowid
        return jsonify(id=message_id, message="Thanks! Your note has been sent to our team."), 201

    @app.post("/api/adoptions")
    def create_adoption_application():
        if not request.is_json:
            return jsonify(error="Send the application as JSON."), 415
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error="The request body must be a JSON object."), 400

        limits = {
            "name": (2, 100),
            "email": (3, 254),
            "phone": (7, 30),
            "city": (2, 100),
            "home_type": (2, 40),
            "experience": (2, 2000),
            "reason": (20, 2000),
            "pet_id": (1, 50),
        }
        fields = {}
        for field, (minimum, maximum) in limits.items():
            value = data.get(field)
            if not isinstance(value, str):
                return jsonify(error="Please provide a valid " + field.replace("_", " ") + "."), 400
            value = value.strip()
            if not minimum <= len(value) <= maximum:
                return jsonify(error="Please check the length of " + field.replace("_", " ") + "."), 400
            fields[field] = value

        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", fields["email"]):
            return jsonify(error="Please provide a valid email address."), 400

        with closing(connect_db()) as connection:
            pet = connection.execute(
                "SELECT name FROM pets WHERE id = ?",
                (fields["pet_id"],),
            ).fetchone()
        if pet is None:
            return jsonify(error="Please choose a pet from the available listings."), 400

        reference = "PB-" + secrets.token_hex(4).upper()
        created_at = datetime.now(timezone.utc).isoformat()
        with closing(connect_db()) as connection, connection:
            connection.execute(
                """
                INSERT INTO adoption_applications
                    (reference, pet_id, applicant_name, email, phone, city,
                     home_type, experience, reason, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    reference,
                    fields["pet_id"],
                    fields["name"],
                    fields["email"],
                    fields["phone"],
                    fields["city"],
                    fields["home_type"],
                    fields["experience"],
                    fields["reason"],
                    "Submitted",
                    created_at,
                ),
            )
        return jsonify(
            reference=reference,
            pet_name=pet["name"],
            status="Submitted",
            created_at=created_at,
            message="Your application is in! Save your reference code to track it.",
        ), 201

    @app.post("/api/adoptions/track")
    def track_adoption_application():
        if not request.is_json:
            return jsonify(error="Send the tracking details as JSON."), 415
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error="The request body must be a JSON object."), 400
        reference = data.get("reference")
        email = data.get("email")
        if not isinstance(reference, str) or not re.fullmatch(r"PB-[A-Fa-f0-9]{8}", reference.strip(), re.IGNORECASE):
            return jsonify(error="Enter a valid application reference code."), 400
        if not isinstance(email, str) or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email.strip()):
            return jsonify(error="Please provide a valid email address."), 400

        with closing(connect_db()) as connection:
            application = connection.execute(
                """
                SELECT a.reference, p.name AS pet_name, a.status, a.created_at
                FROM adoption_applications AS a
                JOIN pets AS p ON p.id = a.pet_id
                WHERE a.reference = ? AND a.email = ? COLLATE NOCASE
                """,
                (reference.strip().upper(), email.strip()),
            ).fetchone()
        if application is None:
            return jsonify(error="We couldn't find an application with those details."), 404
        return jsonify(dict(application)), 200

    @app.post("/api/login")
    def login():
        if not request.is_json:
            return jsonify(error="Send the login details as JSON."), 415
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error="The request body must be a JSON object."), 400

        email = data.get("email")
        password = data.get("password")
        if not isinstance(email, str) or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email.strip()):
            return jsonify(error="Please enter a valid email address."), 400
        if not isinstance(password, str) or not password:
            return jsonify(error="Please enter your password."), 400

        email = email.strip()
        with closing(connect_db()) as connection:
            user = connection.execute(
                "SELECT email, name, password_hash FROM users WHERE email = ?",
                (email,),
            ).fetchone()
        if user is None or not check_password_hash(user["password_hash"], password):
            return jsonify(error="The email or password is incorrect."), 401

        session.clear()
        session["user_email"] = user["email"]
        session["user_name"] = user["name"]
        session.permanent = data.get("remember") is True
        return jsonify(
            message="Welcome back!",
            name=session["user_name"],
            redirect="/index.html",
        ), 200

    @app.post("/api/register")
    def register():
        if not request.is_json:
            return jsonify(error="Send the account details as JSON."), 415
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(error="The request body must be a JSON object."), 400

        name = data.get("name")
        email = data.get("email")
        password = data.get("password")
        if not isinstance(name, str) or not 2 <= len(name.strip()) <= 100:
            return jsonify(error="Please enter your name (2 to 100 characters)."), 400
        if not isinstance(email, str) or not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email.strip()):
            return jsonify(error="Please enter a valid email address."), 400
        if not isinstance(password, str) or not 8 <= len(password) <= 128:
            return jsonify(error="Your password must be between 8 and 128 characters."), 400

        normalized_email = email.strip().lower()
        display_name = name.strip()
        with closing(connect_db()) as connection, connection:
            try:
                connection.execute(
                    """
                    INSERT INTO users (email, name, password_hash, created_at)
                    VALUES (?, ?, ?, ?)
                    """,
                    (
                        normalized_email,
                        display_name,
                        generate_password_hash(password),
                        datetime.now(timezone.utc).isoformat(),
                    ),
                )
            except sqlite3.IntegrityError:
                return jsonify(error="An account with that email already exists."), 409

        session.clear()
        session["user_email"] = normalized_email
        session["user_name"] = display_name
        session.permanent = data.get("remember") is True
        return jsonify(
            message="Your account is ready!",
            name=display_name,
            redirect="/index.html",
        ), 201

    @app.get("/api/session")
    def session_status():
        if not session.get("user_email"):
            return jsonify(authenticated=False)
        return jsonify(
            authenticated=True,
            name=session.get("user_name", "PetBloom Friend"),
        )

    @app.post("/api/logout")
    def logout():
        session.clear()
        return jsonify(message="You have been logged out.", redirect="/")

    @app.get("/<path:filename>")
    def frontend_files(filename):
        if filename.endswith(".html") and filename not in {"login.html", "signup.html"}:
            if not session.get("user_email"):
                return redirect("/")
        return send_from_directory(str(ROOT), filename)

    return app


app = create_app()


if __name__ == "__main__":
    app.run()
