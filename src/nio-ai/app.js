const chatbox = document.getElementById('chatbox');
const userInput = document.getElementById('userInput');
const sendBtn = document.getElementById('sendBtn');
const clearBtn = document.getElementById('clearBtn');
const modeBadge = document.getElementById('modeBadge');
const promptChips = document.getElementById('promptChips');

function addMessage(text, sender) {
  const div = document.createElement('div');
  div.className = 'msg ' + sender;
  div.textContent = text;
  const time = document.createElement('span');
  time.className = 'msg-time';
  time.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  div.appendChild(time);
  chatbox.appendChild(div);
  chatbox.scrollTop = chatbox.scrollHeight;
  return div;
}

function getOfflineReply(text) {
  const q = text.toLowerCase();
  if (q.includes('hello') || q.includes('hi') || q.includes('hey')) {
    return 'Hello! Welcome to Nio AI Assistant. Ask about the showcase projects, time, or Flask setup.';
  }
  if (q.includes('who') || q.includes('built') || q.includes('creator') || q.includes('sachin')) {
    return 'I am Nio, an AI Assistant UI created by Sachin Yadav (Sachin9671) as part of the my-projects showcase.';
  }
  if (q.includes('project') || q.includes('showcase') || q.includes('5')) {
    return 'This monorepo features 5 web apps: BusGo (React + Vite), PTU Sports Club, Nio AI, Netflix Login UI, and Calculator.';
  }
  if (q.includes('flask') || q.includes('backend') || q.includes('api')) {
    return 'Run "python app.py" inside the nio-ai folder (port 5000) and Nio will automatically switch from Offline Demo to Flask Connected.';
  }
  if (q.includes('time')) {
    return 'Current local time is ' + new Date().toLocaleTimeString() + '.';
  }
  return 'Offline Demo mode: Local Flask backend (http://127.0.0.1:5000/ask) is not running, so built-in demo replies are active. Try asking about the 5 showcase projects or Flask setup!';
}

async function sendMessage(overrideText) {
  const text = (overrideText !== undefined ? overrideText : userInput.value).trim();
  if (!text) return;
  addMessage(text, 'user');
  if (overrideText === undefined) userInput.value = '';

  const typing = addMessage('Thinking...', 'nio');
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const response = await fetch('http://127.0.0.1:5000/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: text }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) throw new Error('Backend unavailable');
    const data = await response.json();
    typing.remove();
    modeBadge.textContent = 'Flask Connected';
    modeBadge.classList.add('connected');
    addMessage(data.answer, 'nio');
  } catch {
    typing.remove();
    modeBadge.textContent = 'Offline Demo';
    modeBadge.classList.remove('connected');
    addMessage(getOfflineReply(text), 'nio');
  }
}

function greet() {
  addMessage('Hi! I am Nio, your AI Assistant. Click a suggestion below or ask me anything!', 'nio');
}

sendBtn.addEventListener('click', () => sendMessage());
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendMessage();
});
clearBtn.addEventListener('click', () => {
  chatbox.innerHTML = '';
  greet();
});
promptChips.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (chip) sendMessage(chip.dataset.prompt);
});

greet();

// Responsive animated particle network
const canvas = document.getElementById('bg');
const ctx = canvas.getContext('2d');
let particles = [];

function initCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const count = Math.min(85, Math.max(35, Math.floor(canvas.width / 18)));
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 2 + 1,
    dx: (Math.random() - 0.5) * 1.3,
    dy: (Math.random() - 0.5) * 1.3,
  }));
}

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    p.x += p.dx;
    p.y += p.dy;
    if (p.x < 0 || p.x > canvas.width) p.dx *= -1;
    if (p.y < 0 || p.y > canvas.height) p.dy *= -1;

    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();

    for (let j = i + 1; j < particles.length; j += 1) {
      const q = particles[j];
      const dist = Math.hypot(p.x - q.x, p.y - q.y);
      if (dist < 115) {
        ctx.strokeStyle = 'rgba(34, 211, 238, ' + ((1 - dist / 115) * 0.22).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
      }
    }
  }
  requestAnimationFrame(animate);
}

window.addEventListener('resize', initCanvas);
initCanvas();
animate();
