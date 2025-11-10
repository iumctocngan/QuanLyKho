/* ===== public/js/main.js ===== */

// Auto dismiss alerts after 5 seconds
document.addEventListener('DOMContentLoaded', function() {
  
  // Auto hide alerts
  const alerts = document.querySelectorAll('.alert');
  alerts.forEach(alert => {
    setTimeout(() => {
      const bsAlert = new bootstrap.Alert(alert);
      bsAlert.close();
    }, 10000);
  });

  // Confirm delete actions
  const deleteButtons = document.querySelectorAll('[data-confirm-delete]');
  deleteButtons.forEach(button => {
    button.addEventListener('click', function(e) {
      const message = this.getAttribute('data-confirm-delete') || 'Bạn có chắc chắn muốn xóa?';
      if (!confirm(message)) {
        e.preventDefault();
      }
    });
  });

  // Active menu highlighting
  const currentPath = window.location.pathname;
  const navLinks = document.querySelectorAll('.sidebar .nav-link');
  navLinks.forEach(link => {
    if (link.getAttribute('href') === currentPath) {
      link.classList.add('active');
    }
  });

  // Number formatting
  const formatNumbers = document.querySelectorAll('[data-format="number"]');
  formatNumbers.forEach(el => {
    const value = parseFloat(el.textContent);
    if (!isNaN(value)) {
      el.textContent = value.toLocaleString('vi-VN');
    }
  });

  // Currency formatting
  const formatCurrency = document.querySelectorAll('[data-format="currency"]');
  formatCurrency.forEach(el => {
    const value = parseFloat(el.textContent);
    if (!isNaN(value)) {
      el.textContent = value.toLocaleString('vi-VN') + ' đ';
    }
  });

  // Form validation
  const forms = document.querySelectorAll('.needs-validation');
  forms.forEach(form => {
    form.addEventListener('submit', event => {
      if (!form.checkValidity()) {
        event.preventDefault();
        event.stopPropagation();
      }
      form.classList.add('was-validated');
    }, false);
  });

  // Check session periodically (every 5 minutes)
  setInterval(checkSession, 300000);
});

// Check if session is still valid
function checkSession() {
  fetch('/auth/check-session')
    .then(response => response.json())
    .then(data => {
      if (!data.authenticated) {
        alert('Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.');
        window.location.href = '/auth/login';
      }
    })
    .catch(error => {
      console.error('Session check error:', error);
    });
}

// Helper function to show toast notification
function showToast(message, type = 'info') {
  const toastContainer = document.getElementById('toastContainer');
  if (!toastContainer) return;
  
  const toast = document.createElement('div');
  toast.className = `toast align-items-center text-white bg-${type} border-0`;
  toast.setAttribute('role', 'alert');
  toast.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">${message}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>
  `;
  
  toastContainer.appendChild(toast);
  const bsToast = new bootstrap.Toast(toast);
  bsToast.show();
  
  toast.addEventListener('hidden.bs.toast', () => {
    toast.remove();
  });
}

// Export functions for use in other scripts
window.showToast = showToast;
window.checkSession = checkSession;