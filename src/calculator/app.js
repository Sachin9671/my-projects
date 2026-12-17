const OPERATORS = new Set(['+', '-', '*', '/', '%']);

function tokenize(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (ch === ' ') {
      i += 1;
      continue;
    }
    const isUnaryMinus =
      ch === '-' && (tokens.length === 0 || OPERATORS.has(tokens[tokens.length - 1]));
    if ((ch >= '0' && ch <= '9') || ch === '.' || isUnaryMinus) {
      let numStr = ch;
      i += 1;
      let dotCount = ch === '.' ? 1 : 0;
      while (i < expr.length && ((expr[i] >= '0' && expr[i] <= '9') || expr[i] === '.')) {
        if (expr[i] === '.') {
          dotCount += 1;
          if (dotCount > 1) throw new Error('Invalid decimal');
        }
        numStr += expr[i];
        i += 1;
      }
      const num = Number(numStr);
      if (!Number.isFinite(num)) throw new Error('Invalid number');
      tokens.push(num);
    } else if (OPERATORS.has(ch)) {
      tokens.push(ch);
      i += 1;
    } else {
      throw new Error('Unexpected character');
    }
  }
  return tokens;
}

function safeEvaluate(expr) {
  const tokens = tokenize(expr);
  if (tokens.length === 0) return 0;
  if (typeof tokens[tokens.length - 1] !== 'number') {
    throw new Error('Incomplete expression');
  }

  // Pass 1: *, /, %
  const high = [tokens[0]];
  for (let i = 1; i < tokens.length; i += 2) {
    const op = tokens[i];
    const rhs = tokens[i + 1];
    if (typeof rhs !== 'number') throw new Error('Syntax error');
    if (op === '*' || op === '/' || op === '%') {
      const lhs = high.pop();
      if ((op === '/' || op === '%') && rhs === 0) throw new Error('Division by zero');
      const res = op === '*' ? lhs * rhs : op === '/' ? lhs / rhs : lhs % rhs;
      high.push(res);
    } else {
      high.push(op, rhs);
    }
  }

  // Pass 2: +, -
  let result = high[0];
  for (let i = 1; i < high.length; i += 2) {
    const op = high[i];
    const rhs = high[i + 1];
    result = op === '+' ? result + rhs : result - rhs;
  }

  if (!Number.isFinite(result)) throw new Error('Math error');
  return Math.round(result * 1e10) / 1e10;
}

if (typeof document !== 'undefined') {
  const display = document.getElementById('display');
  const historyEl = document.getElementById('history');
  const keys = document.querySelector('.keys');
  let currentInput = '';

  const appendValue = (val) => {
    const lastChar = currentInput.slice(-1);
    if (OPERATORS.has(val)) {
      if (!currentInput && val !== '-') return;
      if (OPERATORS.has(lastChar)) {
        currentInput = currentInput.slice(0, -1) + val;
        display.textContent = currentInput;
        return;
      }
    }
    if (val === '.') {
      const segment = currentInput.split(/[+\-*/%]/).pop();
      if (segment.includes('.')) return;
      if (!segment) val = '0.';
    }
    currentInput += val;
    display.textContent = currentInput;
  };

  const clearAll = () => {
    currentInput = '';
    historyEl.textContent = '';
    display.textContent = '0';
  };

  const deleteLast = () => {
    currentInput = currentInput.slice(0, -1);
    display.textContent = currentInput || '0';
  };

  const calculate = () => {
    if (!currentInput) return;
    try {
      const result = safeEvaluate(currentInput);
      historyEl.textContent = currentInput + ' =';
      currentInput = String(result);
      display.textContent = currentInput;
    } catch {
      historyEl.textContent = currentInput;
      display.textContent = 'Error';
      currentInput = '';
    }
  };

  keys.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'clear') return clearAll();
    if (action === 'del') return deleteLast();
    if (action === 'equal') return calculate();
    if (btn.dataset.value) appendValue(btn.dataset.value);
  });

  document.addEventListener('keydown', (e) => {
    if ((e.key >= '0' && e.key <= '9') || OPERATORS.has(e.key) || e.key === '.') {
      e.preventDefault();
      appendValue(e.key);
    } else if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      calculate();
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      deleteLast();
    } else if (e.key === 'Escape' || e.key.toLowerCase() === 'c') {
      e.preventDefault();
      clearAll();
    }
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { tokenize, safeEvaluate };
}
