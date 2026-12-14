import json
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from app import create_app


class PetBloomApiTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        database = Path(self.temp_dir.name) / "test.sqlite3"
        self.app = create_app({"TESTING": True, "DATABASE": str(database)})
        self.client = self.app.test_client()
        self.database = database

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_pets_can_be_filtered_by_category_and_search(self):
        response = self.client.get("/api/pets?category=Dog&search=da")
        self.assertEqual(response.status_code, 200)
        pets = response.get_json()
        self.assertEqual([pet["name"] for pet in pets], ["Daisy"])
        self.assertEqual(pets[0]["category"], "Dog")

    def test_buddy_and_snowball_have_prices(self):
        pets = self.client.get("/api/pets").get_json()
        buddy = next(pet for pet in pets if pet["id"] == "buddy")
        snowball = next(pet for pet in pets if pet["id"] == "snowball")
        self.assertEqual(buddy["price"], 999)
        self.assertEqual(buddy["currency"], "INR")
        self.assertEqual(snowball["price"], 799)
        self.assertEqual(snowball["currency"], "INR")

    def test_pets_include_species_level_food_and_existing_details(self):
        pets = self.client.get("/api/pets").get_json()
        pets_by_id = {pet["id"]: pet for pet in pets}
        self.assertEqual(pets_by_id["buddy"]["food"], "Complete dog food")
        self.assertEqual(pets_by_id["snowball"]["food"], "Grass hay and rabbit pellets")
        self.assertEqual(pets_by_id["rio"]["food"], "Species-appropriate parrot pellets and vegetables")
        self.assertEqual(pets_by_id["nemo"]["food"], "Species-appropriate fish food")
        self.assertEqual(pets_by_id["buddy"]["talent"], "Picks up new tricks fast")
        self.assertEqual(pets_by_id["snowball"]["talent"], "Gentle nose boops")
        self.assertTrue(all(pet["talent"] for pet in pets))
        self.assertEqual(pets_by_id["buddy"]["age"], "2 years")
        self.assertEqual(pets_by_id["buddy"]["description"], "Friendly & full of joy")
        self.assertEqual(pets_by_id["buddy"]["price"], 999)

    def test_dog_prices_are_within_requested_range(self):
        pets = self.client.get("/api/pets?category=Dog").get_json()
        prices = {pet["id"]: pet["price"] for pet in pets}
        self.assertEqual(prices, {"buddy": 999, "daisy": 1200, "poppy": 1500, "scout": 1350})
        self.assertTrue(all(pet["currency"] == "INR" for pet in pets))

    def test_fish_prices_are_within_requested_range(self):
        pets = self.client.get("/api/pets?category=Fish").get_json()
        prices = {pet["id"]: pet["price"] for pet in pets}
        self.assertEqual(prices, {"bubbles": 300, "dory": 200, "nemo": 100})
        self.assertTrue(all(pet["currency"] == "INR" for pet in pets))

    def test_parrot_prices_are_within_requested_range(self):
        pets = self.client.get("/api/pets?category=Parrot").get_json()
        prices = {pet["id"]: pet["price"] for pet in pets}
        self.assertEqual(prices, {"kiwi": 479, "mango": 699, "rio": 259})
        self.assertTrue(all(pet["currency"] == "INR" for pet in pets))

    def test_cat_prices_are_within_requested_range(self):
        pets = self.client.get("/api/pets?category=Cat").get_json()
        prices = {pet["id"]: pet["price"] for pet in pets}
        self.assertEqual(prices, {"luna": 400, "milo": 500, "olive": 600})
        self.assertTrue(all(pet["currency"] == "INR" for pet in pets))

    def test_existing_pet_database_is_migrated_with_prices(self):
        database = Path(self.temp_dir.name) / "legacy.sqlite3"
        with closing(sqlite3.connect(str(database))) as connection, connection:
            connection.execute(
                """
                CREATE TABLE pets (
                    id TEXT PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
                    age TEXT NOT NULL, description TEXT NOT NULL, image TEXT NOT NULL
                )
                """
            )
            connection.execute(
                "INSERT INTO pets VALUES (?, ?, ?, ?, ?, ?)",
                (
                    "buddy",
                    "Buddy",
                    "Dog",
                    "2 years",
                    "Friendly & full of joy",
                    "buddy.jpg",
                ),
            )

        app = create_app({"TESTING": True, "DATABASE": str(database)})
        response = app.test_client().get("/api/pets?search=Buddy")
        self.assertEqual(response.get_json()[0]["price"], 999)
        self.assertEqual(response.get_json()[0]["currency"], "INR")
        self.assertEqual(response.get_json()[0]["food"], "Complete dog food")
        self.assertEqual(response.get_json()[0]["talent"], "Picks up new tricks fast")

    def test_all_seeded_pets_and_frontend_pages_are_available(self):
        pets_response = self.client.get("/api/pets")
        self.assertEqual(pets_response.status_code, 200)
        self.assertEqual(len(pets_response.get_json()), 14)
        home_response = self.client.get("/")
        pets_page_response = self.client.get("/pets.html")
        self.assertEqual(home_response.status_code, 200)
        self.assertIn(b"Good to see you", home_response.data)
        self.assertEqual(pets_page_response.status_code, 302)
        home_response.close()
        pets_page_response.close()

    def test_unknown_category_is_rejected(self):
        response = self.client.get("/api/pets?category=Unicorn")
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.get_json())

    def test_contact_message_is_validated_and_persisted(self):
        response = self.client.post(
            "/api/contact",
            json={
                "name": "Alex Green",
                "email": "alex@example.com",
                "subject": "Adoption question",
                "message": "I would love to learn more about Buddy.",
            },
        )
        self.assertEqual(response.status_code, 201)
        with closing(sqlite3.connect(str(self.database))) as connection:
            row = connection.execute(
                "SELECT name, email, subject, message FROM contact_messages"
            ).fetchone()
        self.assertEqual(
            row,
            (
                "Alex Green",
                "alex@example.com",
                "Adoption question",
                "I would love to learn more about Buddy.",
            ),
        )

    def test_invalid_contact_message_is_rejected(self):
        response = self.client.post(
            "/api/contact",
            data=json.dumps({"name": "A"}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 400)
        with closing(sqlite3.connect(str(self.database))) as connection:
            count = connection.execute("SELECT COUNT(*) FROM contact_messages").fetchone()[0]
        self.assertEqual(count, 0)

    def test_adoption_application_can_be_submitted_and_tracked(self):
        response = self.client.post(
            "/api/adoptions",
            json={
                "name": "Alex Green",
                "email": "alex@example.com",
                "phone": "+91 98765 43210",
                "city": "Bengaluru",
                "pet_id": "buddy",
                "home_type": "Apartment",
                "experience": "I grew up with a family dog.",
                "reason": "I have time and space to welcome a companion.",
            },
        )
        self.assertEqual(response.status_code, 201)
        application = response.get_json()
        self.assertEqual(application["pet_name"], "Buddy")
        self.assertEqual(application["status"], "Submitted")
        self.assertRegex(application["reference"], r"^PB-[A-F0-9]{8}$")

        tracked = self.client.post(
            "/api/adoptions/track",
            json={"reference": application["reference"].lower(), "email": "ALEX@example.com"},
        )
        self.assertEqual(tracked.status_code, 200)
        self.assertEqual(tracked.get_json()["reference"], application["reference"])
        self.assertEqual(tracked.get_json()["pet_name"], "Buddy")
        self.assertEqual(tracked.get_json()["status"], "Submitted")

        wrong_email = self.client.post(
            "/api/adoptions/track",
            json={"reference": application["reference"], "email": "other@example.com"},
        )
        self.assertEqual(wrong_email.status_code, 404)

    def test_adoption_application_rejects_invalid_fields_and_unknown_pets(self):
        response = self.client.post(
            "/api/adoptions",
            json={
                "name": "Alex",
                "email": "alex@example.com",
                "phone": "1234567",
                "city": "Pune",
                "pet_id": "not-a-pet",
                "home_type": "House",
                "experience": "No previous pets",
                "reason": "I am ready to care for a pet.",
            },
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("error", response.get_json())

        invalid_reason = self.client.post(
            "/api/adoptions",
            json={
                "name": "Alex",
                "email": "alex@example.com",
                "phone": "1234567",
                "city": "Pune",
                "pet_id": "buddy",
                "home_type": "House",
                "experience": "No previous pets",
                "reason": "Because.",
            },
        )
        self.assertEqual(invalid_reason.status_code, 400)

        invalid_reference = self.client.post(
            "/api/adoptions/track",
            json={"reference": "not-a-reference", "email": "alex@example.com"},
        )
        self.assertEqual(invalid_reference.status_code, 400)

    def test_login_page_and_api_are_available(self):
        login_page = self.client.get("/")
        self.assertEqual(login_page.status_code, 200)
        self.assertIn(b"Good to see you", login_page.data)
        login_page.close()

        signup_page = self.client.get("/signup")
        self.assertEqual(signup_page.status_code, 200)
        self.assertIn(b"Create your PetBloom account", signup_page.data)
        signup_page.close()

        registration = self.client.post(
            "/api/register",
            json={
                "name": "Alex Green",
                "email": "alex.green@example.com",
                "password": "petlove123",
            },
        )
        self.assertEqual(registration.status_code, 201)
        self.assertEqual(registration.get_json()["name"], "Alex Green")
        home_page = self.client.get("/")
        self.assertIn(b"Find your new", home_page.data)
        home_page.close()

        self.assertEqual(self.client.post("/api/logout").status_code, 200)
        self.assertEqual(self.client.get("/index.html").status_code, 302)
        login = self.client.post(
            "/api/login",
            json={"email": "ALEX.GREEN@example.com", "password": "petlove123"},
        )
        self.assertEqual(login.status_code, 200)
        self.assertEqual(login.get_json()["name"], "Alex Green")
        home_page = self.client.get("/index.html")
        self.assertEqual(home_page.status_code, 200)
        home_page.close()
        self.assertEqual(self.client.post("/api/logout").status_code, 200)

    def test_login_api_rejects_invalid_credentials(self):
        invalid_email = self.client.post(
            "/api/login",
            json={"email": "not-an-email", "password": "petlove123"},
        )
        self.assertEqual(invalid_email.status_code, 400)

        wrong_password = self.client.post(
            "/api/login",
            json={"email": "unknown@example.com", "password": "petlove123"},
        )
        self.assertEqual(wrong_password.status_code, 401)

    def test_registration_hashes_password_and_rejects_duplicate_email(self):
        response = self.client.post(
            "/api/register",
            json={
                "name": "Alex Green",
                "email": "alex@example.com",
                "password": "petlove123",
            },
        )
        self.assertEqual(response.status_code, 201)
        with closing(sqlite3.connect(str(self.database))) as connection:
            row = connection.execute(
                "SELECT password_hash FROM users WHERE email = ?",
                ("alex@example.com",),
            ).fetchone()
        self.assertIsNotNone(row)
        self.assertNotEqual(row[0], "petlove123")

        duplicate = self.client.post(
            "/api/register",
            json={
                "name": "Another Alex",
                "email": "ALEX@example.com",
                "password": "anotherpass",
            },
        )
        self.assertEqual(duplicate.status_code, 409)


if __name__ == "__main__":
    unittest.main()
