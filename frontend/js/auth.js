/**
 * Campus Lost and Found Portal - Sai University
 * Authentication Controller (Login & Register)
 */

document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const errorAlert = document.getElementById('auth-error-alert');

  // If already logged in and on login/register page, offer redirect or allow login
  const token = getAuthToken();
  const user = getCurrentUser();

  // Helper to show auth form errors
  function showAuthError(message) {
    if (errorAlert) {
      errorAlert.textContent = message;
      errorAlert.style.display = 'block';
      errorAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      showToast(message, 'error');
    }
  }

  function hideAuthError() {
    if (errorAlert) {
      errorAlert.style.display = 'none';
    }
  }

  // Handle Login
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideAuthError();

      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const submitBtn = loginForm.querySelector('button[type="submit"]');

      if (!email || !password) {
        showAuthError('Please enter both your university email and password.');
        return;
      }

      try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="loading-spinner" style="width: 18px; height: 18px; border-width: 2px;"></span> Logging in...';

        const data = await apiRequest('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });

        setAuthToken(data.token);
        setCurrentUser(data.user);

        showToast(`Welcome back, ${data.user.name.split(' ')[0]}!`, 'success');

        setTimeout(() => {
          const urlParams = new URLSearchParams(window.location.search);
          const redirectUrl = urlParams.get('redirect');
          if (redirectUrl) {
            window.location.href = redirectUrl;
          } else if (data.user.role === 'admin') {
            window.location.href = 'admin.html';
          } else {
            window.location.href = 'dashboard.html';
          }
        }, 600);
      } catch (err) {
        showAuthError(err.message || 'Login failed. Please verify credentials.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Sign In to Campus Portal';
      }
    });

    // Quick Login Demo Buttons (For Viva / Demo testing)
    const quickAdminBtn = document.getElementById('quick-login-admin');
    if (quickAdminBtn) {
      quickAdminBtn.addEventListener('click', () => {
        document.getElementById('email').value = 'admin@saiuniversity.edu.in';
        document.getElementById('password').value = 'Admin@SaiUniv2026';
        loginForm.dispatchEvent(new Event('submit'));
      });
    }

    const quickStudentBtn = document.getElementById('quick-login-student');
    if (quickStudentBtn) {
      quickStudentBtn.addEventListener('click', () => {
        document.getElementById('email').value = 'aditya.s@saiuniversity.edu.in';
        document.getElementById('password').value = 'Password@123';
        loginForm.dispatchEvent(new Event('submit'));
      });
    }
  }

  // Handle Register
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideAuthError();

      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const studentId = document.getElementById('studentId').value.trim();
      const phone = document.getElementById('phone').value.trim();
      const department = document.getElementById('department') ? document.getElementById('department').value : 'School of Computing and Data Science';
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirmPassword').value;
      const submitBtn = registerForm.querySelector('button[type="submit"]');

      if (!name || !email || !studentId || !phone || !password || !confirmPassword) {
        showAuthError('All registration fields are required.');
        return;
      }

      if (password.length < 6) {
        showAuthError('Password must be at least 6 characters long.');
        return;
      }

      if (password !== confirmPassword) {
        showAuthError('Passwords do not match. Please re-enter.');
        return;
      }

      try {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="loading-spinner" style="width: 18px; height: 18px; border-width: 2px;"></span> Registering...';

        const data = await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            name,
            email,
            studentId,
            phone,
            department,
            password,
            confirmPassword
          })
        });

        setAuthToken(data.token);
        setCurrentUser(data.user);

        showToast('Registration successful! Redirecting to dashboard...', 'success');

        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 700);
      } catch (err) {
        showAuthError(err.message || 'Registration failed. Please check inputs.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'Create Student Account';
      }
    });
  }
});
