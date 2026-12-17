const tabSignin = document.getElementById('tabSignin');
const tabSignup = document.getElementById('tabSignup');
const nameField = document.getElementById('nameField');
const fullName = document.getElementById('fullName');
const identifier = document.getElementById('identifier');
const password = document.getElementById('password');
const pwToggle = document.getElementById('pwToggle');
const formTitle = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitBtn');
const statusBanner = document.getElementById('statusBanner');
const switchHint = document.getElementById('switchHint');
const helpLink = document.getElementById('helpLink');
const authForm = document.getElementById('authForm');

let mode = 'signin';

function showStatus(message, isError = false) {
  statusBanner.textContent = message;
  statusBanner.classList.toggle('error', isError);
  statusBanner.classList.add('show');
}

function setMode(nextMode) {
  mode = nextMode;
  const isSignup = mode === 'signup';
  tabSignin.classList.toggle('active', !isSignup);
  tabSignup.classList.toggle('active', isSignup);
  nameField.classList.toggle('hidden', !isSignup);
  formTitle.textContent = isSignup ? 'Create Account' : 'Sign In';
  submitBtn.textContent = isSignup ? 'Create Demo Account' : 'Sign In';
  switchHint.textContent = isSignup ? 'Already have an account? Sign In' : 'Switch to Create Account';
  statusBanner.classList.remove('show');
}

tabSignin.addEventListener('click', () => setMode('signin'));
tabSignup.addEventListener('click', () => setMode('signup'));
switchHint.addEventListener('click', (e) => {
  e.preventDefault();
  setMode(mode === 'signin' ? 'signup' : 'signin');
});

pwToggle.addEventListener('click', () => {
  const hidden = password.type === 'password';
  password.type = hidden ? 'text' : 'password';
  pwToggle.textContent = hidden ? 'Hide' : 'Show';
});

helpLink.addEventListener('click', (e) => {
  e.preventDefault();
  showStatus('Demo tip: Enter any valid email/phone and a 6+ character password to test the form.');
});

authForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const idVal = identifier.value.trim();
  const pwVal = password.value;
  if (mode === 'signup' && fullName.value.trim().length < 2) {
    showStatus('Please enter your full name.', true);
    return;
  }
  if (idVal.length < 4) {
    showStatus('Please enter a valid email address or phone number.', true);
    return;
  }
  if (pwVal.length < 6) {
    showStatus('Password must be at least 6 characters.', true);
    return;
  }
  const actionLabel = mode === 'signup' ? 'Demo account created for ' : 'Signed in (UI Demo) as ';
  showStatus(actionLabel + idVal + '.');
});
