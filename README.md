# Velcoris Premium Dark Industrial Redesign

Multi-page Flask website concept with SQLite enquiry storage and protected admin dashboard.

Pages: `/`, `/about`, `/technology`, `/applications`, `/contact`, `/admin/login`, `/admin`.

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
Stop the running server with Ctrl+C. Copy `app.py`, `templates` and `static` from this package into your existing project folder and replace those files/folders. **Do not delete, overwrite or move your existing `enquiries.db` file.** This version retains the same enquiry table structure.

This is a recruitment-assessment concept, not an official production website. Company-specific claims, certifications, manufacturing capacity, leadership details and product specifications must be verified with Velcoris before publication. Production deployment requires HTTPS, secure cookie configuration, proper admin user management/MFA, rate limiting, backups, monitoring and an approved privacy policy.


## 2D industrial illustration update
Adds original SVG illustrations for the homepage hero and Technology page. The Flask routes, SQLite schema and enquiry workflow are unchanged.
