const screens = ['home', 'register', 'profile', 'about', 'games', 'contact'];
const supportedGames = ['Football', 'Cricket', 'Volleyball', 'Kabaddi', 'Badminton', 'Basketball'];

function route(name) {
  screens.forEach((id) => document.getElementById(id).classList.remove('active'));
  document.getElementById(name).classList.add('active');
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.screen === name);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openRegister() {
  route('register');
}

function registerForGame(game) {
  route('register');
  const select = document.querySelector('#regForm select[name="game"]');
  if (select) select.value = game;
  toast('Selected ' + game + ' — complete your registration!');
}

function handleSearch(e) {
  e.preventDefault();
  const q = document.getElementById('navSearch').value.trim().toLowerCase();
  if (!q) {
    toast('Enter a sport or page name (e.g. Football, Register)');
    return;
  }
  const gameMatch = supportedGames.find((g) => g.toLowerCase().includes(q));
  if (gameMatch) {
    route('games');
    toast('Found ' + gameMatch + ' in PTU Sports!');
    return;
  }
  const screenMatch = screens.find((s) => s.includes(q));
  if (screenMatch) {
    route(screenMatch);
    return;
  }
  toast('No match for "' + q + '". Try Football, Cricket, About, or Contact.');
}

function fillDemoLogin() {
  const demoEmail = 'athlete@ptu.ac.in';
  const demoPass = 'ptu12345';
  const users = JSON.parse(localStorage.getItem('ptu_users') || '[]');
  if (!users.some((u) => u.email === demoEmail)) {
    users.push({
      name: 'Sachin Yadav',
      email: demoEmail,
      password: demoPass,
      dept: 'CSE',
      game: 'Football',
    });
    localStorage.setItem('ptu_users', JSON.stringify(users));
  }
  document.getElementById('loginEmail').value = demoEmail;
  document.getElementById('loginPass').value = demoPass;
  toast('Demo athlete credentials filled — click Login!');
}

function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

// === REGISTER ===
function doRegister(e) {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  const users = JSON.parse(localStorage.getItem('ptu_users') || '[]');
  if (users.some((u) => u.email === data.email)) {
    toast('Account already exists. Please login.');
    route('home');
    return;
  }
  users.push(data);
  localStorage.setItem('ptu_users', JSON.stringify(users));
  toast('Registration successful! You can log in now.');
  document.getElementById('loginEmail').value = data.email;
  route('home');
  e.target.reset();
}

// === LOGIN ===
function doLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPass').value;
  const users = JSON.parse(localStorage.getItem('ptu_users') || '[]');
  const user = users.find((u) => u.email === email && u.password === pass);
  if (!user) {
    toast('Invalid email or password');
    return;
  }
  localStorage.setItem('ptu_current', JSON.stringify(user));
  toast('Login successful');
  showProfile();
  route('profile');
  document.getElementById('loginPass').value = '';
}

function showProfile() {
  const user = JSON.parse(localStorage.getItem('ptu_current') || 'null');
  if (!user) return;
  document.getElementById('pName').textContent = 'Welcome, ' + user.name + '!';
  document.getElementById('pEmail').textContent = user.email;
  document.getElementById('pDept').textContent = user.dept || '—';
  document.getElementById('pGame').textContent = user.game || '—';
}

function logout() {
  localStorage.removeItem('ptu_current');
  route('home');
  toast('Logged out');
}

// Auto-login if exists
(function () {
  if (localStorage.getItem('ptu_current')) {
    showProfile();
    route('profile');
  }
})();
