// Civic Issue Reporter - Frontend Logic

document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    loadRecentReports();
});

function setupEventListeners() {
    // Form submission
    const reportForm = document.getElementById('reportForm');
    if (reportForm) {
        reportForm.addEventListener('submit', handleFormSubmit);
    }

    // Geolocation button
    const getLocationBtn = document.getElementById('getLocationBtn');
    if (getLocationBtn) {
        getLocationBtn.addEventListener('click', getCurrentLocation);
    }

    // Filter controls
    const categoryFilter = document.getElementById('categoryFilter');
    const statusFilter = document.getElementById('statusFilter');
    
    if (categoryFilter) categoryFilter.addEventListener('change', loadRecentReports);
    if (statusFilter) statusFilter.addEventListener('change', loadRecentReports);

    // Modal controls
    const closeModal = document.getElementById('closeModal');
    if (closeModal) {
        closeModal.addEventListener('click', () => {
            document.getElementById('successModal').style.display = 'none';
        });
    }

    // Close modal when clicking outside
    window.addEventListener('click', function(e) {
        const modal = document.getElementById('successModal');
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

async function handleFormSubmit(e) {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submitBtn');
    const originalText = submitBtn.textContent;
    
    // Show loading state
    submitBtn.textContent = 'Submitting...';
    submitBtn.disabled = true;

    try {
        const formData = new FormData(e.target);
        
        const response = await fetch('/api/reports', {
            method: 'POST',
            body: formData
        });

        if (response.ok) {
            const result = await response.json();
            showSuccessModal();
            e.target.reset();
            clearLocationFields();
            loadRecentReports(); // Refresh the reports list
        } else {
            const error = await response.json();
            throw new Error(error.error || 'Failed to submit report');
        }
    } catch (error) {
        console.error('Error submitting report:', error);
        showNotification('Error submitting report: ' + error.message, 'error');
    } finally {
        // Restore button state
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

function getCurrentLocation() {
    const getLocationBtn = document.getElementById('getLocationBtn');
    const locationStatus = document.getElementById('locationStatus');
    const latInput = document.getElementById('latitude');
    const lngInput = document.getElementById('longitude');

    if (!navigator.geolocation) {
        locationStatus.textContent = 'Geolocation is not supported by this browser';
        locationStatus.className = 'location-status error';
        return;
    }

    // Show loading state
    getLocationBtn.textContent = '📍 Getting Location...';
    getLocationBtn.disabled = true;
    locationStatus.textContent = 'Getting your location...';
    locationStatus.className = 'location-status loading';

    const options = {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
    };

    navigator.geolocation.getCurrentPosition(
        function(position) {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;
            
            latInput.value = latitude.toFixed(6);
            lngInput.value = longitude.toFixed(6);
            
            locationStatus.textContent = 'Location obtained successfully';
            locationStatus.className = 'location-status success';
            
            // Restore button
            getLocationBtn.textContent = '📍 Get Current Location';
            getLocationBtn.disabled = false;
        },
        function(error) {
            let errorMessage = 'Unable to get location: ';
            switch (error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage += 'Permission denied. Please enable location access.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage += 'Location information unavailable.';
                    break;
                case error.TIMEOUT:
                    errorMessage += 'Request timed out.';
                    break;
                default:
                    errorMessage += 'Unknown error occurred.';
                    break;
            }
            
            locationStatus.textContent = errorMessage;
            locationStatus.className = 'location-status error';
            
            // Restore button
            getLocationBtn.textContent = '📍 Get Current Location';
            getLocationBtn.disabled = false;
        },
        options
    );
}

function clearLocationFields() {
    document.getElementById('latitude').value = '';
    document.getElementById('longitude').value = '';
    const locationStatus = document.getElementById('locationStatus');
    locationStatus.textContent = '';
    locationStatus.className = 'location-status';
}

async function loadRecentReports() {
    const categoryFilter = document.getElementById('categoryFilter');
    const statusFilter = document.getElementById('statusFilter');
    const reportsList = document.getElementById('reportsList');

    if (!reportsList) return;

    reportsList.innerHTML = '<div class="loading">Loading reports...</div>';

    try {
        let url = '/api/reports';
        const params = new URLSearchParams();
        
        if (categoryFilter && categoryFilter.value) {
            params.append('category', categoryFilter.value);
        }
        if (statusFilter && statusFilter.value) {
            params.append('status', statusFilter.value);
        }
        
        if (params.toString()) {
            url += '?' + params.toString();
        }

        const response = await fetch(url);
        const reports = await response.json();
        
        renderReports(reports);
    } catch (error) {
        console.error('Error loading reports:', error);
        reportsList.innerHTML = '<div class="error">Failed to load reports</div>';
    }
}

function renderReports(reports) {
    const reportsList = document.getElementById('reportsList');
    
    if (reports.length === 0) {
        reportsList.innerHTML = '<div class="no-reports">No reports found</div>';
        return;
    }

    const reportsHtml = reports.map(report => `
        <div class="report-card fade-in" data-id="${report.id}">
            <div class="report-header">
                <h3>${report.title}</h3>
                <div class="report-meta">
                    <span class="category-tag">${getCategoryDisplay(report.category)}</span>
                    <span class="status-badge ${report.status}">${report.status.toUpperCase()}</span>
                </div>
            </div>
            
            <div class="report-content">
                <p class="description">${report.description}</p>
                
                ${report.image_path ? `
                    <div class="report-image">
                        <img src="/uploads/${report.image_path}" alt="Report image" onclick="openImageModal('/uploads/${report.image_path}')">
                    </div>
                ` : ''}
                
                <div class="report-details">
                    ${report.latitude && report.longitude ? `
                        <div class="location-info">
                            📍 Location: ${report.latitude}, ${report.longitude}
                        </div>
                    ` : ''}
                    <div class="date-info">
                        📅 Reported: ${formatDate(report.created_at)}
                    </div>
                    ${report.invalid_reason ? `
                        <div class="invalid-reason">
                            ❌ Invalid: ${report.invalid_reason}
                        </div>
                    ` : ''}
                </div>
            </div>
        </div>
    `).join('');

    reportsList.innerHTML = reportsHtml;
    
    // Trigger animation for new reports
    setTimeout(() => {
        document.querySelectorAll('.report-card.fade-in').forEach(card => {
            card.classList.add('show');
        });
    }, 100);
}

function getCategoryDisplay(category) {
    const categories = {
        'roads': 'Roads & Transportation',
        'water': 'Water Supply',
        'electricity': 'Electricity',
        'garbage': 'Garbage Collection',
        'streetlights': 'Street Lights',
        'drainage': 'Drainage & Sewerage',
        'parks': 'Parks & Recreation',
        'safety': 'Public Safety',
        'other': 'Other'
    };
    return categories[category] || category;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
}

function showSuccessModal() {
    document.getElementById('successModal').style.display = 'block';
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button class="notification-close">&times;</button>
    `;

    // Add to page
    document.body.appendChild(notification);

    // Close button functionality
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.remove();
    });

    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);

    // Trigger slide-in animation
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
}

function openImageModal(imageSrc) {
    // Create image modal
    const modal = document.createElement('div');
    modal.className = 'image-modal';
    modal.innerHTML = `
        <div class="image-modal-content">
            <img src="${imageSrc}" alt="Report image">
            <button class="close-image-modal">&times;</button>
        </div>
    `;
    
    document.body.appendChild(modal);

    // Close functionality
    modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.classList.contains('close-image-modal')) {
            modal.remove();
        }
    });

    // Keyboard close
    const handleKeyPress = (e) => {
        if (e.key === 'Escape') {
            modal.remove();
            document.removeEventListener('keydown', handleKeyPress);
        }
    };
    document.addEventListener('keydown', handleKeyPress);
}

// Auto-refresh reports every 30 seconds
setInterval(() => {
    loadRecentReports();
}, 30000);