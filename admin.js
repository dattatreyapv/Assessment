const API = 'http://127.0.0.1:5000/api';

// â”€â”€ Utility â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
async function apiFetch(path, options = {}) {
  const res = await fetch(API + path, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  const toastMsg = document.getElementById('toastMsg');
  toastMsg.textContent = msg;
  toast.style.background = isError ? '#c0392b' : '';
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

function setError(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  const span = el.querySelector('span');
  if (msg) { if(span) span.textContent = msg; el.style.display = 'flex'; }
  else { el.style.display = 'none'; }
}

function clearErrors(...ids) { ids.forEach(id => setError(id, '')); }

function escHtml(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// â”€â”€ Captcha â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
const captchas = {};
function generateCaptcha(form) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  captchas[form] = code;
  const el = document.getElementById(form + 'CaptchaText');
  if (el) el.textContent = code;
}
function validateCaptcha(form) {
  const input = document.getElementById(form + 'CaptchaInput');
  return input && input.value.trim() === captchas[form];
}

// â”€â”€ Page navigation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function showPage(pageId) {
  document.querySelectorAll('.form-page').forEach(p => p.classList.remove('active'));
  const page = document.getElementById(pageId);
  if (page) page.classList.add('active');
}

// â”€â”€ Password toggle â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function togglePass(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.type = input.type === 'text' ? 'password' : 'text';
}

// â”€â”€ Password strength â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function checkStrength(val) {
  let score = 0;
  if (val.length >= 8) score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;
  const colors = ['#e74c3c','#e67e22','#f1c40f','#27ae60'];
  const labels = ['Weak','Fair','Good','Strong'];
  ['str1','str2','str3','str4'].forEach((id, i) => {
    const el = document.getElementById(id);
    if (el) el.style.background = i < score ? colors[score-1] : 'var(--qf-border)';
  });
  const label = document.getElementById('strengthLabel');
  if (label) label.textContent = score > 0 ? labels[score-1] : '';
}

// â”€â”€ US-1.1 Signup â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
document.getElementById('signupForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors('signupNameErr','signupEmailErr','signupPasswordErr','signupConfirmPasswordErr','signupCaptchaErr');

  const full_name        = document.getElementById('signupName').value.trim();
  const email            = document.getElementById('signupEmail').value.trim();
  const password         = document.getElementById('signupPassword').value;
  const confirm_password = document.getElementById('signupConfirmPassword').value;

  let valid = true;
  if (!full_name) { setError('signupNameErr','Please enter your full name'); valid=false; }
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setError('signupEmailErr','Please enter a valid email address'); valid=false; }
  if (password.length < 8) { setError('signupPasswordErr','Password must be at least 8 characters'); valid=false; }
  if (password !== confirm_password) { setError('signupConfirmPasswordErr','Passwords do not match'); valid=false; }
  if (!validateCaptcha('signup')) { setError('signupCaptchaErr','Captcha does not match'); valid=false; }
  if (!valid) return;

  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = 'Creating...';

  const { ok, data } = await apiFetch('/signup', {
    method: 'POST',
    body: JSON.stringify({ full_name, email, password, confirm_password }),
  });

  btn.disabled = false; btn.textContent = 'Create Account';

  if (ok) {
    showToast(data.message || 'Account created! Please log in.');
    e.target.reset();
    generateCaptcha('signup');
    showPage('loginPage');
  } else {
    showToast(data.error || 'Signup failed.', true);
    if (data.error?.includes('email')) setError('signupEmailErr', data.error);
  }
});

// â”€â”€ US-1.2 Login â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors('loginEmailErr','loginPasswordErr','loginCaptchaErr');

  const email       = document.getElementById('loginEmail').value.trim();
  const password    = document.getElementById('loginPassword').value;
  const remember_me = document.querySelector('#loginForm .remember-me input')?.checked || false;

  let valid = true;
  if (!email)    { setError('loginEmailErr','Please enter a valid email address'); valid=false; }
  if (!password) { setError('loginPasswordErr','Please enter your password'); valid=false; }
  if (!validateCaptcha('login')) { setError('loginCaptchaErr','Captcha does not match'); valid=false; }
  if (!valid) return;

  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = 'Signing in...';

  const { ok, data } = await apiFetch('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password, remember_me }),
  });

  btn.disabled = false; btn.textContent = 'Sign In';

  if (ok) {
    showToast('Welcome back, ' + data.admin.full_name + '!');
    loadDashboard(data.admin);
  } else {
    showToast(data.error || 'Invalid email or password.', true);
    setError('loginPasswordErr', data.error || 'Invalid email or password.');
  }
});

// â”€â”€ US-1.3 Forgot Password â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
document.getElementById('forgotForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearErrors('forgotEmailErr','forgotCaptchaErr');

  const email = document.getElementById('forgotEmail').value.trim();
  let valid = true;
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { setError('forgotEmailErr','Please enter a valid email address'); valid=false; }
  if (!validateCaptcha('forgot')) { setError('forgotCaptchaErr','Captcha does not match'); valid=false; }
  if (!valid) return;

  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = 'Sending...';

  const { data } = await apiFetch('/forgot-password', { method:'POST', body: JSON.stringify({ email }) });

  btn.disabled = false; btn.textContent = 'Send Reset Link';
  showToast(data.message || 'If an account exists, a reset link has been sent.');
  e.target.reset();
  generateCaptcha('forgot');
});

// â”€â”€ Load Dashboard â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function loadDashboard(admin) {
  document.getElementById('authWrapper').style.display = 'none';
  document.getElementById('dashboardWrapper').style.display = 'flex';

  const name = admin.full_name || admin.email;
  const nameEl = document.getElementById('dashName');
  const avatarEl = document.getElementById('dashAvatar');
  if (nameEl) nameEl.textContent = name;
  if (avatarEl) {
    avatarEl.textContent = name.split(' ').map(p=>p[0]).join('').toUpperCase().slice(0,2);
  }
  loadOpportunities();
  setupNav();
}

// â”€â”€ Logout â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
async function handleLogout() {
  await apiFetch('/logout', { method: 'POST' });
  document.getElementById('dashboardWrapper').style.display = 'none';
  document.getElementById('authWrapper').style.display = 'flex';
  showPage('loginPage');
  document.getElementById('loginForm')?.reset();
  generateCaptcha('login');
  showToast('Signed out successfully.');
}

// â”€â”€ Navigation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function setupNav() {
  document.querySelectorAll('.nav-item[data-page]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const page = btn.dataset.page;
      document.querySelectorAll('.dash-section').forEach(s => s.classList.remove('active'));
      const sectionMap = { dashboard:'dashboardSection', learner:'learnerSection', verifier:'verifierSection', collaborator:'collaboratorSection', opportunity:'opportunitySection', reports:'reportsSection' };
      document.getElementById(sectionMap[page])?.classList.add('active');
      const titleMap = { dashboard:'Dashboard', learner:'Learner Management', verifier:'Verifier Management', collaborator:'Collaborator', opportunity:'Opportunity Management', reports:'Reports & Analytics' };
      document.getElementById('pageTitle').textContent = titleMap[page] || page;
      if (page === 'opportunity') loadOpportunities();
    });
  });
}

// â”€â”€ Opportunities â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
let opportunitiesCache = [];

async function loadOpportunities() {
  const grid = document.querySelector('.opportunities-grid');
  if (!grid) return;
  const { ok, data } = await apiFetch('/opportunities');
  if (!ok) return;
  opportunitiesCache = data.opportunities || [];
  renderOpportunities();
}

function renderOpportunities() {
  const grid = document.querySelector('.opportunities-grid');
  if (!grid) return;
  grid.innerHTML = '';
  if (opportunitiesCache.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px 20px;color:var(--qf-text-light);">
      <p style="font-size:16px;font-weight:500;">No opportunities yet</p>
      <p style="font-size:13px;margin-top:4px;">Click "Add New Opportunity" to create your first one.</p>
    </div>`;
    return;
  }
  opportunitiesCache.forEach(opp => grid.insertAdjacentHTML('beforeend', buildCard(opp)));
}

function buildCard(opp) {
  const skills = (opp.skills||'').split(',').map(s=>s.trim()).filter(Boolean);
  const skillTags = skills.map(s=>`<span class="skill-tag">${escHtml(s)}</span>`).join('');
  const date = opp.start_date ? new Date(opp.start_date).toLocaleDateString('en-GB',{month:'short',year:'numeric'}) : '';
  return `
  <div class="opportunity-card" id="opp-${opp.id}">
    <div class="opportunity-card-header">
      <h5>${escHtml(opp.name)}</h5>
      <div class="opportunity-meta">
        <span><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>${escHtml(opp.duration)}</span>
        <span><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>${date}</span>
      </div>
    </div>
    <p class="opportunity-description">${escHtml(opp.description)}</p>
    <div class="opportunity-skills">
      <div class="opportunity-skills-label">Skills You'll Gain</div>
      <div class="skills-tags">${skillTags}</div>
    </div>
    <div class="opportunity-footer">
      <span class="applicants-count">${escHtml(opp.category)}</span>
      <div style="display:flex;gap:8px;">
        <button class="view-course-btn" style="width:auto;padding:8px 14px;" onclick="viewOpportunity('${opp.id}')">View Details</button>
        <button class="view-course-btn" style="width:auto;padding:8px 14px;background:var(--qf-mint-pale);color:var(--qf-green);" onclick="editOpportunity('${opp.id}')">Edit</button>
        <button class="view-course-btn" style="width:auto;padding:8px 14px;background:#fef0f0;color:#c0392b;" onclick="deleteOpportunity('${opp.id}')">Delete</button>
      </div>
    </div>
  </div>`;
}

// â”€â”€ View Details â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function viewOpportunity(id) {
  const opp = opportunitiesCache.find(o => o.id === id);
  if (!opp) return;
  document.getElementById('opportunityDetailTitle').textContent = opp.name;
  document.getElementById('opportunityDetailDuration').textContent = opp.duration;
  document.getElementById('opportunityDetailStartDate').textContent = opp.start_date ? new Date(opp.start_date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : '';
  document.getElementById('opportunityDetailApplicants').textContent = opp.max_applicants || 'Open';
  document.getElementById('opportunityDetailDescription').textContent = opp.description;
  document.getElementById('opportunityDetailFuture').textContent = opp.future_opportunities;
  document.getElementById('opportunityDetailSkills').innerHTML = (opp.skills||'').split(',').map(s=>`<span class="skill-tag">${escHtml(s.trim())}</span>`).join('');
  const prereqEl = document.getElementById('opportunityDetailPrereqs');
  if (prereqEl) prereqEl.textContent = 'Category: ' + opp.category;
  document.getElementById('opportunityDetailsModal').style.display = 'flex';
}

function closeOpportunityDetailsModal() {
  document.getElementById('opportunityDetailsModal').style.display = 'none';
}

// â”€â”€ Add / Edit Opportunity â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
let editingOppId = null;
const CATEGORY_MAP = { technology:'Technology', business:'Business', design:'Design', marketing:'Marketing', data:'Data Science', other:'Other' };
const CATEGORY_REVERSE = Object.fromEntries(Object.entries(CATEGORY_MAP).map(([k,v])=>[v,k]));

function openOpportunityModal() {
  editingOppId = null;
  document.querySelector('#opportunityModal .modal-header h3').textContent = 'Add New Opportunity';
  document.getElementById('opportunityForm').reset();
  document.getElementById('opportunityModal').style.display = 'flex';
}

function closeOpportunityModal() {
  document.getElementById('opportunityModal').style.display = 'none';
  editingOppId = null;
}

function editOpportunity(id) {
  const opp = opportunitiesCache.find(o => o.id === id);
  if (!opp) return;
  editingOppId = id;
  document.querySelector('#opportunityModal .modal-header h3').textContent = 'Edit Opportunity';
  document.getElementById('oppName').value = opp.name;
  document.getElementById('oppDuration').value = opp.duration;
  document.getElementById('oppStartDate').value = opp.start_date;
  document.getElementById('oppDescription').value = opp.description;
  document.getElementById('oppSkills').value = opp.skills;
  document.getElementById('oppCategory').value = CATEGORY_REVERSE[opp.category] || 'other';
  document.getElementById('oppFuture').value = opp.future_opportunities;
  document.getElementById('oppMaxApplicants').value = opp.max_applicants || '';
  document.getElementById('opportunityModal').style.display = 'flex';
}

document.getElementById('opportunityForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name       = document.getElementById('oppName').value.trim();
  const duration   = document.getElementById('oppDuration').value.trim();
  const start_date = document.getElementById('oppStartDate').value;
  const description = document.getElementById('oppDescription').value.trim();
  const skills     = document.getElementById('oppSkills').value.trim();
  const catVal     = document.getElementById('oppCategory').value;
  const category   = CATEGORY_MAP[catVal] || catVal;
  const future_opportunities = document.getElementById('oppFuture').value.trim();
  const max_applicants = document.getElementById('oppMaxApplicants').value || null;

  if (!name||!duration||!start_date||!description||!skills||!category||!future_opportunities) {
    showToast('Please fill in all required fields.', true); return;
  }

  const btn = e.target.querySelector('button[type=submit]');
  btn.disabled = true; btn.textContent = editingOppId ? 'Saving...' : 'Creating...';

  const payload = { name, duration, start_date, description, skills, category, future_opportunities, max_applicants };
  const isEdit = !!editingOppId;
  const { ok, data } = await apiFetch(
    isEdit ? `/opportunities/${editingOppId}` : '/opportunities',
    { method: isEdit ? 'PUT' : 'POST', body: JSON.stringify(payload) }
  );

  btn.disabled = false; btn.textContent = isEdit ? 'Save Changes' : 'Create Opportunity';

  if (ok) {
    showToast(isEdit ? 'Opportunity updated!' : 'Opportunity created!');
    closeOpportunityModal();
    if (isEdit) {
      const idx = opportunitiesCache.findIndex(o => o.id === editingOppId);
      if (idx !== -1) opportunitiesCache[idx] = data.opportunity;
    } else {
      opportunitiesCache.unshift(data.opportunity);
    }
    renderOpportunities();
  } else {
    showToast(data.error || 'Something went wrong.', true);
  }
});

// â”€â”€ Delete Opportunity â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
async function deleteOpportunity(id) {
  if (!confirm('Are you sure you want to delete this opportunity? This cannot be undone.')) return;
  const { ok, data } = await apiFetch(`/opportunities/${id}`, { method: 'DELETE' });
  if (ok) {
    showToast('Opportunity deleted.');
    opportunitiesCache = opportunitiesCache.filter(o => o.id !== id);
    renderOpportunities();
  } else {
    showToast(data.error || 'Could not delete.', true);
  }
}

// â”€â”€ Other modal functions (kept from original UI) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function openSearch() { document.getElementById('searchContainer').style.display='flex'; document.getElementById('searchInput').focus(); }
function closeSearch() { document.getElementById('searchContainer').style.display='none'; }
function toggleTheme() { document.body.classList.toggle('dark'); }
function toggleNotifications() { document.getElementById('notificationDropdown').classList.toggle('show'); }
function markAllRead() { document.querySelectorAll('.notif-item.unread').forEach(el=>el.classList.remove('unread')); document.querySelector('.notif-badge').style.display='none'; }
function openCourseDetails(name, stats) { document.getElementById('modalCourseTitle').textContent=name; document.getElementById('modalEnrolled').textContent=stats.enrolled; document.getElementById('modalCompleted').textContent=stats.completed; document.getElementById('modalInProgress').textContent=stats.inProgress; document.getElementById('modalHalfDone').textContent=stats.halfDone; document.getElementById('courseModal').style.display='flex'; }
function closeCourseModal() { document.getElementById('courseModal').style.display='none'; }