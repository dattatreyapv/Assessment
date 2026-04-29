from flask import Flask, request, jsonify, session
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3, os, uuid, re, secrets
from datetime import datetime, timedelta
from functools import wraps

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', secrets.token_hex(32))
CORS(app, supports_credentials=True, origins=["*"])
DB_PATH = os.path.join(os.path.dirname(__file__), 'qatar.db')

# ── DB helpers ──────────────────────────────────────────────────────────────

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with get_db() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS admins (
                id TEXT PRIMARY KEY, full_name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS password_resets (
                id TEXT PRIMARY KEY, admin_id TEXT NOT NULL,
                token TEXT UNIQUE NOT NULL, expires_at TEXT NOT NULL,
                used INTEGER NOT NULL DEFAULT 0,
                FOREIGN KEY (admin_id) REFERENCES admins(id)
            );
            CREATE TABLE IF NOT EXISTS opportunities (
                id TEXT PRIMARY KEY, admin_id TEXT NOT NULL,
                name TEXT NOT NULL, duration TEXT NOT NULL,
                start_date TEXT NOT NULL, description TEXT NOT NULL,
                skills TEXT NOT NULL, category TEXT NOT NULL,
                future_opportunities TEXT NOT NULL,
                max_applicants INTEGER, created_at TEXT NOT NULL,
                FOREIGN KEY (admin_id) REFERENCES admins(id)
            );
        """)

# ── Auth decorator ───────────────────────────────────────────────────────────

def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        if 'admin_id' not in session:
            return jsonify({'error': 'Unauthorised. Please log in.'}), 401
        return fn(*args, **kwargs)
    return wrapper

# ── US-1.1  Sign Up ──────────────────────────────────────────────────────────

@app.route('/api/signup', methods=['POST'])
def signup():
    d = request.get_json(silent=True) or {}
    full_name = (d.get('full_name') or '').strip()
    email     = (d.get('email') or '').strip().lower()
    password  = d.get('password', '')
    confirm   = d.get('confirm_password', '')

    if not all([full_name, email, password, confirm]):
        return jsonify({'error': 'All fields are required.'}), 400
    if not re.match(r'^[^@\s]+@[^@\s]+\.[^@\s]+$', email):
        return jsonify({'error': 'Invalid email format.'}), 400
    if len(password) < 8:
        return jsonify({'error': 'Password must be at least 8 characters.'}), 400
    if password != confirm:
        return jsonify({'error': 'Passwords do not match.'}), 400

    with get_db() as conn:
        if conn.execute('SELECT id FROM admins WHERE email=?', (email,)).fetchone():
            return jsonify({'error': 'An account with this email already exists.'}), 409
        conn.execute(
            'INSERT INTO admins VALUES (?,?,?,?,?)',
            (str(uuid.uuid4()), full_name, email, generate_password_hash(password),
             datetime.utcnow().isoformat())
        )
    return jsonify({'message': 'Account created successfully. Please log in.'}), 201

# ── US-1.2  Login ────────────────────────────────────────────────────────────

@app.route('/api/login', methods=['POST'])
def login():
    d           = request.get_json(silent=True) or {}
    email       = (d.get('email') or '').strip().lower()
    password    = d.get('password', '')
    remember_me = bool(d.get('remember_me', False))

    if not email or not password:
        return jsonify({'error': 'Invalid email or password.'}), 400

    with get_db() as conn:
        admin = conn.execute('SELECT * FROM admins WHERE email=?', (email,)).fetchone()

    if not admin or not check_password_hash(admin['password'], password):
        return jsonify({'error': 'Invalid email or password.'}), 401

    session.permanent = remember_me
    if remember_me:
        app.permanent_session_lifetime = timedelta(days=30)
    session['admin_id']    = admin['id']
    session['admin_name']  = admin['full_name']
    session['admin_email'] = admin['email']

    return jsonify({
        'message': 'Login successful.',
        'admin': {'id': admin['id'], 'full_name': admin['full_name'], 'email': admin['email']}
    }), 200

# ── Logout ───────────────────────────────────────────────────────────────────

@app.route('/api/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'message': 'Logged out.'}), 200

# ── US-1.3  Forgot Password ──────────────────────────────────────────────────

@app.route('/api/forgot-password', methods=['POST'])
def forgot_password():
    d     = request.get_json(silent=True) or {}
    email = (d.get('email') or '').strip().lower()
    msg   = 'If an account with that email exists, a reset link has been sent.'
    if email:
        with get_db() as conn:
            admin = conn.execute('SELECT id FROM admins WHERE email=?', (email,)).fetchone()
            if admin:
                token = secrets.token_urlsafe(32)
                expires = (datetime.utcnow() + timedelta(hours=1)).isoformat()
                conn.execute(
                    'INSERT INTO password_resets VALUES (?,?,?,?,0)',
                    (str(uuid.uuid4()), admin['id'], token, expires)
                )
                print(f"[RESET LINK] http://localhost:5000/api/reset-password/{token}")
    return jsonify({'message': msg}), 200

@app.route('/api/reset-password/<token>', methods=['POST'])
def reset_password(token):
    d  = request.get_json(silent=True) or {}
    pw = d.get('password', '')
    cp = d.get('confirm_password', '')
    if len(pw) < 8:
        return jsonify({'error': 'Password must be at least 8 characters.'}), 400
    if pw != cp:
        return jsonify({'error': 'Passwords do not match.'}), 400
    with get_db() as conn:
        reset = conn.execute(
            'SELECT * FROM password_resets WHERE token=? AND used=0', (token,)
        ).fetchone()
        if not reset:
            return jsonify({'error': 'Invalid or already used reset link.'}), 400
        if datetime.utcnow() > datetime.fromisoformat(reset['expires_at']):
            return jsonify({'error': 'This reset link has expired.'}), 400
        conn.execute('UPDATE admins SET password=? WHERE id=?',
                     (generate_password_hash(pw), reset['admin_id']))
        conn.execute('UPDATE password_resets SET used=1 WHERE id=?', (reset['id'],))
    return jsonify({'message': 'Password reset successfully.'}), 200

# ── Session check ─────────────────────────────────────────────────────────────

@app.route('/api/me', methods=['GET'])
@login_required
def me():
    return jsonify({'admin': {
        'id': session['admin_id'],
        'full_name': session['admin_name'],
        'email': session['admin_email']
    }}), 200

# ── Opportunity helpers ───────────────────────────────────────────────────────

VALID_CATEGORIES = {'Technology','Business','Design','Marketing','Data Science','Other'}

def row_to_dict(row):
    return {
        'id': row['id'], 'name': row['name'], 'duration': row['duration'],
        'start_date': row['start_date'], 'description': row['description'],
        'skills': row['skills'], 'category': row['category'],
        'future_opportunities': row['future_opportunities'],
        'max_applicants': row['max_applicants'], 'created_at': row['created_at']
    }

def validate_opp(data):
    for f in ['name','duration','start_date','description','skills','category','future_opportunities']:
        if not str(data.get(f, '')).strip():
            return f"{f.replace('_',' ').title()} is required."
    if data['category'].strip() not in VALID_CATEGORIES:
        return f"Category must be one of: {', '.join(sorted(VALID_CATEGORIES))}."
    return None

def parse_max_ap(val):
    if val is None or val == '':
        return None, None
    try:
        return int(val), None
    except (ValueError, TypeError):
        return None, 'Maximum Applicants must be a number.'

# ── US-2.1 / US-2.2  List & Create Opportunities ────────────────────────────

@app.route('/api/opportunities', methods=['GET'])
@login_required
def get_opportunities():
    with get_db() as conn:
        rows = conn.execute(
            'SELECT * FROM opportunities WHERE admin_id=? ORDER BY created_at DESC',
            (session['admin_id'],)
        ).fetchall()
    return jsonify({'opportunities': [row_to_dict(r) for r in rows]}), 200

@app.route('/api/opportunities', methods=['POST'])
@login_required
def create_opportunity():
    data = request.get_json(silent=True) or {}
    err = validate_opp(data)
    if err:
        return jsonify({'error': err}), 400
    max_ap, err2 = parse_max_ap(data.get('max_applicants'))
    if err2:
        return jsonify({'error': err2}), 400
    oid = str(uuid.uuid4())
    now = datetime.utcnow().isoformat()
    with get_db() as conn:
        conn.execute(
            'INSERT INTO opportunities VALUES (?,?,?,?,?,?,?,?,?,?,?)',
            (oid, session['admin_id'], data['name'].strip(), data['duration'].strip(),
             data['start_date'].strip(), data['description'].strip(),
             data['skills'].strip(), data['category'].strip(),
             data['future_opportunities'].strip(), max_ap, now)
        )
        row = conn.execute('SELECT * FROM opportunities WHERE id=?', (oid,)).fetchone()
    return jsonify({'opportunity': row_to_dict(row)}), 201

# ── US-2.4 / US-2.5 / US-2.6  Get, Update, Delete ──────────────────────────

@app.route('/api/opportunities/<oid>', methods=['GET'])
@login_required
def get_opportunity(oid):
    with get_db() as conn:
        row = conn.execute(
            'SELECT * FROM opportunities WHERE id=? AND admin_id=?',
            (oid, session['admin_id'])
        ).fetchone()
    if not row:
        return jsonify({'error': 'Opportunity not found.'}), 404
    return jsonify({'opportunity': row_to_dict(row)}), 200

@app.route('/api/opportunities/<oid>', methods=['PUT'])
@login_required
def update_opportunity(oid):
    with get_db() as conn:
        if not conn.execute(
            'SELECT id FROM opportunities WHERE id=? AND admin_id=?',
            (oid, session['admin_id'])
        ).fetchone():
            return jsonify({'error': 'Opportunity not found.'}), 404
        data = request.get_json(silent=True) or {}
        err = validate_opp(data)
        if err:
            return jsonify({'error': err}), 400
        max_ap, err2 = parse_max_ap(data.get('max_applicants'))
        if err2:
            return jsonify({'error': err2}), 400
        conn.execute(
            '''UPDATE opportunities SET name=?,duration=?,start_date=?,description=?,
               skills=?,category=?,future_opportunities=?,max_applicants=?
               WHERE id=? AND admin_id=?''',
            (data['name'].strip(), data['duration'].strip(), data['start_date'].strip(),
             data['description'].strip(), data['skills'].strip(), data['category'].strip(),
             data['future_opportunities'].strip(), max_ap, oid, session['admin_id'])
        )
        row = conn.execute('SELECT * FROM opportunities WHERE id=?', (oid,)).fetchone()
    return jsonify({'opportunity': row_to_dict(row)}), 200

@app.route('/api/opportunities/<oid>', methods=['DELETE'])
@login_required
def delete_opportunity(oid):
    with get_db() as conn:
        if not conn.execute(
            'SELECT id FROM opportunities WHERE id=? AND admin_id=?',
            (oid, session['admin_id'])
        ).fetchone():
            return jsonify({'error': 'Opportunity not found or access denied.'}), 404
        conn.execute('DELETE FROM opportunities WHERE id=? AND admin_id=?',
                     (oid, session['admin_id']))
    return jsonify({'message': 'Opportunity deleted.'}), 200

# ── Entry point ───────────────────────────────────────────────────────────────

if __name__ == '__main__':
    init_db()
    app.run(debug=True, port=5000)