# 🤝 Contributing to Smart Home AI Controller

First off, thank you for considering contributing! We welcome all kinds of contributions — bug reports, feature suggestions, documentation improvements, and code changes.

---

## 📋 Table of Contents

- [Code of Conduct](#-code-of-conduct)
- [How Can I Contribute?](#-how-can-i-contribute)
- [Development Setup](#-development-setup)
- [Coding Guidelines](#-coding-guidelines)
- [Pull Request Process](#-pull-request-process)
- [Style Guides](#-style-guides)

---

## 📜 Code of Conduct

This project is committed to providing a welcoming, inclusive experience for everyone. By participating, you are expected to:

- Be respectful and inclusive
- Use welcoming language
- Accept constructive criticism gracefully
- Focus on what is best for the community

---

## 💡 How Can I Contribute?

### 🐛 Reporting Bugs

1. **Check existing issues** — search the [issue tracker](https://github.com/Omar-khecharem/smart-home-ai-controller/issues) to see if the bug has already been reported.
2. **Open a new issue** — use the bug report template and include:
   - A clear, descriptive title
   - Steps to reproduce the bug
   - Expected vs. actual behavior
   - Screenshots (if applicable)
   - Environment details (OS, browser, ESP32 board, Python version)

### ✨ Suggesting Features

1. Search existing issues to see if the feature has been requested.
2. Open a new issue with the **"Feature Request"** label, describing:
   - The problem you're trying to solve
   - Your proposed solution
   - Any alternatives you've considered

### 📝 Improving Documentation

Documentation is always welcome! You can:
- Fix typos or broken links
- Add missing examples
- Write better explanations
- Translate to other languages

### 🧪 Submitting Code Changes

See [Pull Request Process](#-pull-request-process) below.

---

## 🔧 Development Setup

### Prerequisites

- Python 3.10+
- Arduino IDE (or PlatformIO)
- Git
- A modern web browser

### 1. Fork & Clone

```bash
# Fork the repository on GitHub, then:
git clone https://github.com/your-username/smart-home-ai-controller.git
cd smart-home-ai-controller
git remote add upstream https://github.com/Omar-khecharem/smart-home-ai-controller.git
```

### 2. Python Environment

```bash
python -m venv venv
source venv/bin/activate   # or venv\Scripts\activate on Windows
pip install -r requirements.txt
```

### 3. Train a Test Model

```bash
python -c "
import pandas as pd
import joblib
from sklearn.ensemble import RandomForestClassifier

data = pd.DataFrame({
    'Temperature': [18, 22, 30, 35, 20, 28, 40, 15],
    'Humidity':    [65, 55, 45, 30, 70, 50, 20, 80],
    'Presence':    [1, 0, 1, 1, 0, 1, 1, 0],
    'AC':          [0, 0, 1, 1, 0, 1, 1, 0],
})
X = data[['Temperature', 'Humidity', 'Presence']]
y = data['AC']
model = RandomForestClassifier(n_estimators=50, random_state=42)
model.fit(X, y)
joblib.dump(model, 'model.pkl')
print('model.pkl created')
"
```

### 4. Run the Backend

```bash
python app.py
```

The server starts at `http://localhost:5000`. Open `index.html` in a browser to test the full stack (without ESP32, the dashboard will show "Offline").

---

## 📐 Coding Guidelines

### General

- Write clean, readable code — favor clarity over cleverness.
- Keep functions small and focused on a single responsibility.
- Use meaningful variable and function names.
- Add comments only when the code cannot be made self-documenting.

### Python (`app.py`)

- Follow **PEP 8** style.
- Use type hints for function signatures and return values.
- Use `"""docstrings"""` for all public functions.
- Prefer explicit imports over wildcard imports.

### JavaScript (`script.js`)

- Use **ES6+** syntax (`const`, `let`, arrow functions, `async/await`).
- Use `/** JSDoc */` comments for all functions.
- Avoid global variables where possible; use `let` at module scope.
- Use `fetch()` with `async/await` for all HTTP calls.
- Consistent 2-space indentation.

### C++ / Arduino (`esp32_code.ino`)

- Follow the **Arduino style guide** (opening brace on same line, 2-space indent).
- Use `camelCase` for functions and variables.
- Use `UPPER_SNAKE_CASE` for constants.
- Prefer `StaticJsonDocument` over `DynamicJsonDocument` where possible.
- Always handle `deserializeJson()` errors.

### HTML (`index.html`)

- Use semantic HTML5 elements (`<header>`, `<section>`, `<footer>`).
- Keep inline styles minimal; prefer Tailwind utility classes.
- Ensure accessibility (`alt` attributes, proper heading hierarchy).

---

## 🔄 Pull Request Process

1. **Create a feature branch** from `main`:

   ```bash
   git checkout -b feature/my-feature
   ```

2. **Make your changes** following the coding guidelines above.

3. **Test your changes**:

   - **Python**: The Flask server should start without errors.
   - **JavaScript**: The dashboard should load without console errors.
   - **Arduino**: The sketch should compile without warnings.

4. **Commit your changes** with a clear, descriptive message:

   ```bash
   git commit -m "feat: add support for DHT22 temperature sensor"
   ```

   We follow [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat:` — new feature
   - `fix:` — bug fix
   - `docs:` — documentation
   - `refactor:` — code restructuring
   - `style:` — formatting changes
   - `test:` — adding tests

5. **Push to your fork**:

   ```bash
   git push origin feature/my-feature
   ```

6. **Open a Pull Request** against the `main` branch on the original repository.
   - Fill in the PR template (if provided).
   - Link any related issues.
   - Describe what your changes do and why.

7. **Address review feedback** — be responsive to comments and make requested changes.

8. **Merge** — once approved, a maintainer will merge your PR.

---

## 🎨 Style Reference

### Git Commit Messages

```
feat: add DHT22 temperature sensor support
fix: correct humidity scaling factor in ESP32 firmware
docs: update API endpoint table in README
refactor: extract sensor reading logic into helper functions
style: format JavaScript with consistent 2-space indent
```

### Python Docstring Format

```python
def predict_ac(temperature: float, humidity: float, presence: int) -> int:
    """Return AC state prediction based on environmental data.

    Args:
        temperature: Ambient temperature in °C (0–50).
        humidity:    Relative humidity in % (0–100).
        presence:    Room occupancy (0 = empty, 1 = occupied).

    Returns:
        1 if the AC should be ON, 0 otherwise.
    """
```

### JavaScript JSDoc Format

```javascript
/**
 * Send an LED command to the ESP32.
 *
 * @param {string} ledId - LED identifier ("led1" or "led2")
 * @param {boolean} state - Desired state (true = ON, false = OFF)
 * @returns {Promise<void>}
 */
async function sendLEDCommand(ledId, state) { ... }
```

---

## ❓ Questions?

If you have any questions, feel free to:

- Open a [GitHub Discussion](https://github.com/Omar-khecharem/smart-home-ai-controller/discussions)
- Open an issue with the **"question"** label

---

<div align="center">
  <sub>Thank you for helping make Smart Home AI Controller better! 🚀</sub>
</div>
