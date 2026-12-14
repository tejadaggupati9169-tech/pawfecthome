# PetBloom

## Run locally

### Preview with VS Code Live Server

Open `index.html` with Live Server to preview the static website. Pet listings use the included sample data, and contact form submissions are saved in that browser's local storage.

### Run with the Flask API

1. Install Python 3.9 or newer.
2. From this folder, install the dependency: `python -m pip install -r requirements.txt`
3. Start the website and API: `python app.py`
4. Open `http://127.0.0.1:5000`.

The Flask app serves the frontend, opens on the login screen, and shows the home page after account creation or login. Create an account from the login screen; account emails and hashed passwords are stored in `instance/petbloom.sqlite3`. Pet details, contact messages, and adoption applications are also stored in that database. Contact and adoption submissions are saved locally; email notifications are not configured.

Set `PETBLOOM_SECRET_KEY` to a long, random value in the environment before deploying. Without it, the app generates a temporary key at startup, so logged-in sessions will expire when the app restarts.

## API

- `GET /api/pets` — returns the pet directory, including optional `price` and `currency` fields (dogs range from ₹999–₹1,500, Snowball is ₹799, cats range from ₹400–₹600, fish range from ₹100–₹300, and parrots range from ₹259–₹699).
- `GET /api/pets?category=Dog&search=buddy` — filters by category and name.
- `POST /api/contact` — accepts JSON with `name`, `email`, `subject`, and `message`; successful submissions are saved to SQLite.
- `POST /api/adoptions` — accepts an adoption application and returns its private `PB-XXXXXXXX` tracking reference.
- `POST /api/adoptions/track` — accepts JSON with the application `reference` and applicant `email`; returns its current status only when both match.

Run API tests with `python -m unittest`.

The adoption page is available at `/adoption.html`. Applications begin with `Submitted`; the status can be updated by the site team in the `adoption_applications` table. Static previews save applications in the current browser's local storage instead of SQLite.
