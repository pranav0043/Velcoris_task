# Velcoris
## Windows CMD setup
```cmd
py -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
set ADMIN_USERNAME=admin
set ADMIN_PASSWORD=ChooseYourOwnStrongPassword
set FLASK_SECRET_KEY=ChooseALongRandomSecret
python app.py
```
Open http://127.0.0.1:5000

## Updating an existing installation
Stop the running server with Ctrl+C. Copy `app.py`, `templates` and `static` from this package into your existing project folder and replace those files/folders.

## 2D industrial illustration update
Adds original SVG illustrations for the homepage hero and Technology page. The Flask routes, SQLite schema and enquiry workflow are unchanged.
