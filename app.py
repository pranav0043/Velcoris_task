import os, sqlite3, secrets
from functools import wraps
from flask import Flask, render_template, request, redirect, url_for, flash, session, abort
from werkzeug.security import check_password_hash, generate_password_hash

BASE = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(BASE, "enquiries.db")
app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY", "change-this-development-secret")
ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD_HASH = generate_password_hash(os.environ.get("ADMIN_PASSWORD", "ChangeMe123!"))

def db():
    c = sqlite3.connect(DB); c.row_factory = sqlite3.Row; return c

def init_db():
    with db() as c:
        c.execute("""CREATE TABLE IF NOT EXISTS enquiries (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL,
        phone TEXT, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'New',
        created_at TEXT NOT NULL DEFAULT (datetime('now')))""")

def csrf_token():
    if "csrf_token" not in session: session["csrf_token"] = secrets.token_hex(32)
    return session["csrf_token"]
app.jinja_env.globals["csrf_token"] = csrf_token

def csrf_check():
    if not request.form.get("csrf_token") or request.form["csrf_token"] != session.get("csrf_token"):
        abort(400, "Invalid form token. Refresh and try again.")

def login_required(fn):
    @wraps(fn)
    def wrapped(*a, **kw):
        if not session.get("admin_logged_in"): return redirect(url_for("login"))
        return fn(*a, **kw)
    return wrapped

@app.route("/")
def home(): return render_template("index.html")
@app.route("/about")
def about(): return render_template("about.html")
@app.route("/technology")
def technology(): return render_template("technology.html")
@app.route("/applications")
def applications(): return render_template("applications.html")

@app.route("/contact", methods=["GET","POST"])
def contact():
    if request.method == "POST":
        csrf_check()
        name=request.form.get("name","").strip(); email=request.form.get("email","").strip()
        phone=request.form.get("phone","").strip(); message=request.form.get("message","").strip()
        if not name or not email or not message or "@" not in email or "." not in email.split("@")[-1]:
            flash("Enter a name, valid email and message.", "error"); return redirect(url_for("contact"))
        if len(name)>100 or len(email)>254 or len(phone)>30 or len(message)>5000:
            flash("One or more fields are too long.", "error"); return redirect(url_for("contact"))
        with db() as c:
            c.execute("INSERT INTO enquiries(name,email,phone,message) VALUES(?,?,?,?)",(name,email,phone,message))
        flash("Thank you. Your enquiry has been received.", "success")
        return redirect(url_for("contact"))
    return render_template("contact.html")

@app.route("/admin/login", methods=["GET","POST"])
def login():
    if request.method == "POST":
        csrf_check()
        if request.form.get("username")==ADMIN_USERNAME and check_password_hash(ADMIN_PASSWORD_HASH,request.form.get("password","")):
            session.clear(); session["admin_logged_in"]=True; session["csrf_token"]=secrets.token_hex(32)
            return redirect(url_for("dashboard"))
        flash("Invalid username or password.", "error")
    return render_template("login.html")

@app.route("/admin/logout", methods=["POST"])
@login_required
def logout():
    csrf_check(); session.clear(); return redirect(url_for("home"))

@app.route("/admin")
@login_required
def dashboard():
    with db() as c:
        rows=c.execute("SELECT * FROM enquiries ORDER BY created_at DESC,id DESC").fetchall()
        total=c.execute("SELECT COUNT(*) FROM enquiries").fetchone()[0]
        new=c.execute("SELECT COUNT(*) FROM enquiries WHERE status='New'").fetchone()[0]
        progress=c.execute("SELECT COUNT(*) FROM enquiries WHERE status='In Progress'").fetchone()[0]
        resolved=c.execute("SELECT COUNT(*) FROM enquiries WHERE status='Resolved'").fetchone()[0]
    return render_template("dashboard.html", enquiries=rows,total=total,new_count=new,progress_count=progress,resolved_count=resolved)

@app.route("/admin/enquiry/<int:enquiry_id>/status",methods=["POST"])
@login_required
def update_status(enquiry_id):
    csrf_check(); status=request.form.get("status")
    if status not in ("New","In Progress","Resolved"): abort(400)
    with db() as c:
        cur=c.execute("UPDATE enquiries SET status=? WHERE id=?",(status,enquiry_id))
        if cur.rowcount==0: abort(404)
    flash("Enquiry status updated.","success"); return redirect(url_for("dashboard"))

init_db()
if __name__=="__main__": app.run(debug=True)
