// Data Storage
let donations = [];
let volunteers = [];
let currentCart = [];
let currentPaymentMethod = 'cash';

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    initializeClock();
    setupEventListeners();
    loadFromStorage();
});

// Clock
function initializeClock() {
    updateClock();
    setInterval(updateClock, 1000);
}

function updateClock() {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    document.getElementById('current-date').textContent = dateStr;
    document.getElementById('current-time').textContent = timeStr;
}

// Event Listeners
function setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            switchTab(this.getAttribute('data-tab'));
        });
    });

    // Donation items
    document.querySelectorAll('.item-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            addToCart(
                this.getAttribute('data-amount'),
                this.getAttribute('data-name')
            );
        });
    });

    // Custom amount
    document.getElementById('add-custom-btn').addEventListener('click', addCustomAmount);

    // Cart buttons
    document.getElementById('clear-cart-btn').addEventListener('click', clearCart);
    document.getElementById('process-donation-btn').addEventListener('click', processDonation);

    // Payment methods
    document.querySelectorAll('.method-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.method-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentPaymentMethod = this.getAttribute('data-method');
        });
    });

    // Volunteer form
    document.querySelector('.volunteer-form').addEventListener('submit', registerVolunteer);
}

// Tab Switching
function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    document.getElementById(tabName).classList.add('active');
    event.target.classList.add('active');

    // Update reports when switching to reports tab
    if (tabName === 'reports') {
        updateReports();
    }
}

// Shopping Cart Functions
function addToCart(amount, name) {
    const item = {
        id: Date.now(),
        name: name,
        amount: parseFloat(amount)
    };
    currentCart.push(item);
    updateCart();
}

function addCustomAmount() {
    const amount = parseFloat(document.getElementById('custom-amount').value);
    if (amount && amount > 0) {
        addToCart(amount, `Custom Donation - $${amount.toFixed(2)}`);
        document.getElementById('custom-amount').value = '';
    } else {
        alert('Please enter a valid amount');
    }
}

function removeFromCart(id) {
    currentCart = currentCart.filter(item => item.id !== id);
    updateCart();
}

function clearCart() {
    if (currentCart.length === 0) {
        alert('Cart is already empty');
        return;
    }
    if (confirm('Are you sure you want to clear the cart?')) {
        currentCart = [];
        updateCart();
    }
}

function updateCart() {
    const cartItemsContainer = document.getElementById('cart-items');
    
    if (currentCart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-cart">No items in cart</p>';
    } else {
        cartItemsContainer.innerHTML = currentCart.map(item => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                </div>
                <div class="cart-item-amount">$${item.amount.toFixed(2)}</div>
                <button class="remove-item-btn" onclick="removeFromCart(${item.id})">Remove</button>
            </div>
        `).join('');
    }

    updateCartSummary();
}

function updateCartSummary() {
    const subtotal = currentCart.reduce((sum, item) => sum + item.amount, 0);
    const tax = subtotal * 0.05;
    const total = subtotal + tax;

    document.getElementById('subtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('tax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('total').textContent = `$${total.toFixed(2)}`;
}

// Process Donation
function processDonation() {
    if (currentCart.length === 0) {
        alert('Please add items to the cart');
        return;
    }

    const donorName = document.getElementById('donor-name').value;
    const donorEmail = document.getElementById('donor-email').value;
    const donorPhone = document.getElementById('donor-phone').value;
    const isAnon = document.getElementById('donor-anon').checked;
    const isRecurring = document.getElementById('donor-recurring').checked;

    if (!donorName || !donorEmail || !donorPhone) {
        alert('Please fill in all required donor information');
        return;
    }

    const subtotal = currentCart.reduce((sum, item) => sum + item.amount, 0);
    const tax = subtotal * 0.05;
    const total = subtotal + tax;

    const donation = {
        id: generateReceiptId(),
        donor: isAnon ? 'Anonymous' : donorName,
        email: donorEmail,
        phone: donorPhone,
        amount: total,
        subtotal: subtotal,
        tax: tax,
        method: currentPaymentMethod,
        recurring: isRecurring,
        items: currentCart,
        timestamp: new Date()
    };

    donations.push(donation);
    saveToStorage();

    // Show success modal
    showSuccessModal(donation);

    // Reset form
    currentCart = [];
    document.querySelector('.donor-form').reset();
    updateCart();
}

function generateReceiptId() {
    return 'QCS' + Date.now().toString().slice(-8);
}

function showSuccessModal(donation) {
    document.getElementById('receipt-id').textContent = donation.id;
    document.getElementById('receipt-amount').textContent = `$${donation.amount.toFixed(2)}`;
    document.getElementById('receipt-donor').textContent = donation.donor;
    document.getElementById('receipt-date').textContent = donation.timestamp.toLocaleString();
    document.getElementById('receipt-message').textContent = 
        `Thank you for your donation! Your receipt has been generated.`;
    
    document.getElementById('success-modal').classList.add('active');
}

function closeSuccessModal() {
    document.getElementById('success-modal').classList.remove('active');
}

// Volunteer Registration
function registerVolunteer(e) {
    e.preventDefault();

    const volunteer = {
        id: Date.now(),
        firstName: document.getElementById('vol-first-name').value,
        lastName: document.getElementById('vol-last-name').value,
        email: document.getElementById('vol-email').value,
        phone: document.getElementById('vol-phone').value,
        skills: document.getElementById('vol-skills').value,
        availability: getAvailability(),
        registeredDate: new Date()
    };

    volunteers.push(volunteer);
    saveToStorage();
    displayVolunteers();
    
    // Reset form
    e.target.reset();
    alert('Volunteer registered successfully!');
}

function getAvailability() {
    const checkboxes = document.querySelectorAll('.availability-checkboxes input:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

function displayVolunteers() {
    const container = document.getElementById('volunteers-list-container');
    
    if (volunteers.length === 0) {
        container.innerHTML = '<p class="empty-list">No volunteers registered yet</p>';
        return;
    }

    container.innerHTML = volunteers.map(vol => `
        <div class="volunteer-card">
            <h6>${vol.firstName} ${vol.lastName}</h6>
            <p><strong>Email:</strong> ${vol.email}</p>
            <p><strong>Phone:</strong> ${vol.phone}</p>
            <p><strong>Skills:</strong> ${vol.skills || 'Not specified'}</p>
            <p><strong>Availability:</strong> ${vol.availability.join(', ') || 'Not specified'}</p>
            <p style="font-size: 0.85rem; color: #95a5a6; margin-top: 0.5rem;">
                Registered: ${vol.registeredDate.toLocaleDateString()}
            </p>
        </div>
    `).join('');
}

// Reports
function updateReports() {
    if (donations.length === 0) {
        displayTransactions();
        return;
    }

    const totalDonations = donations.reduce((sum, d) => sum + d.amount, 0);
    const avgDonation = totalDonations / donations.length;
    const totalTax = donations.reduce((sum, d) => sum + d.tax, 0);

    document.getElementById('stat-total-donations').textContent = `$${totalDonations.toFixed(2)}`;
    document.getElementById('stat-donation-count').textContent = `${donations.length} transactions`;
    document.getElementById('stat-avg-donation').textContent = `$${avgDonation.toFixed(2)}`;
    document.getElementById('stat-volunteers').textContent = volunteers.length;
    document.getElementById('stat-tax').textContent = `$${totalTax.toFixed(2)}`;

    displayTransactions();
}

function displayTransactions() {
    const container = document.getElementById('transactions-list');
    
    if (donations.length === 0) {
        container.innerHTML = '<p class="empty-list">No transactions yet</p>';
        return;
    }

    // Display in reverse order (newest first)
    const sortedDonations = [...donations].reverse();
    
    container.innerHTML = sortedDonations.map(donation => `
        <div class="transaction-item">
            <div class="transaction-info">
                <h6>${donation.id}</h6>
                <p>${donation.donor} | ${donation.method}</p>
                <p>${donation.timestamp.toLocaleString()}</p>
            </div>
            <div class="transaction-amount">$${donation.amount.toFixed(2)}</div>
        </div>
    `).join('');
}

// Local Storage
function saveToStorage() {
    const data = {
        donations: donations,
        volunteers: volunteers
    };
    localStorage.setItem('qcsData', JSON.stringify(data));
}

function loadFromStorage() {
    const stored = localStorage.getItem('qcsData');
    if (stored) {
        const data = JSON.parse(stored);
        donations = data.donations || [];
        volunteers = data.volunteers || [];
        
        // Convert timestamp strings back to Date objects
        donations = donations.map(d => ({
            ...d,
            timestamp: new Date(d.timestamp)
        }));
        
        volunteers = volunteers.map(v => ({
            ...v,
            registeredDate: new Date(v.registeredDate)
        }));

        displayVolunteers();
    }
}

// Close modal when clicking outside
document.addEventListener('click', function(e) {
    const modal = document.getElementById('success-modal');
    if (e.target === modal) {
        closeSuccessModal();
    }
});
