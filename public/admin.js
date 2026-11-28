// Enhanced Admin Dashboard - JavaScript Logic

// Global state
let currentReportId = null;
let currentAction = null;

document.addEventListener('DOMContentLoaded', function() {
    loadAdminReports();
    setupAdminEventListeners();
});

function setupAdminEventListeners() {
    // Filter controls
    document.getElementById('adminCategoryFilter').addEventListener('change', loadAdminReports);
    document.getElementById('adminStatusFilter').addEventListener('change', loadAdminReports);
    document.getElementById('adminSeverityFilter').addEventListener('change', loadAdminReports);
    document.getElementById('refreshBtn').addEventListener('click', loadAdminReports);

    // Quick filters
    document.querySelectorAll('.quick-filter').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const filter = e.target.dataset.filter;
            applyQuickFilter(filter);
        });
    });

    // Modal controls
    document.getElementById('confirmInvalid').addEventListener('click', handleInvalidConfirm);
    document.getElementById('cancelInvalid').addEventListener('click', closeInvalidModal);
    document.getElementById('confirmAction').addEventListener('click', handleActionConfirm);
    document.getElementById('cancelAction').addEventListener('click', closeActionModal);
    document.getElementById('closeAiAnalysis').addEventListener('click', closeAiAnalysisModal);
    document.getElementById('saveNotes').addEventListener('click', handleSaveNotes);
    document.getElementById('cancelNotes').addEventListener('click', closeNotesModal);

    // Close modals when clicking outside
    window.addEventListener('click', function(e) {
        const modals = ['invalidModal', 'actionModal', 'aiAnalysisModal', 'notesModal'];
        modals.forEach(modalId => {
            const modal = document.getElementById(modalId);
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

function handleKeyboardShortcuts(e) {
    // ESC to close modals
    if (e.key === 'Escape') {
        const openModal = document.querySelector('.modal[style*="block"]');
        if (openModal) {
            openModal.style.display = 'none';
            resetModalState();
        }
    }
    
    // R to refresh (Ctrl+R is browser refresh)
    if (e.key === 'r' && !e.ctrlKey && !e.metaKey) {
        loadAdminReports();
    }
    
    // F to focus on filters
    if (e.key === 'f' && !e.ctrlKey && !e.metaKey) {
        document.getElementById('adminCategoryFilter').focus();
        e.preventDefault();
    }
}

function applyQuickFilter(filterType) {
    const categoryFilter = document.getElementById('adminCategoryFilter');
    const statusFilter = document.getElementById('adminStatusFilter');
    const severityFilter = document.getElementById('adminSeverityFilter');

    // Reset filters first
    categoryFilter.value = '';
    statusFilter.value = '';
    severityFilter.value = '';

    // Highlight active filter
    document.querySelectorAll('.quick-filter').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');

    switch(filterType) {
        case 'flagged':
            statusFilter.value = 'ai_flagged';
            break;
        case 'critical':
            severityFilter.value = 'critical';
            break;
        case 'duplicates':
            loadDuplicateReports();
            return;
        case 'low-trust':
            loadLowTrustReports();
            return;
    }

    loadAdminReports();
}

async function loadAdminReports() {
    const category = document.getElementById('adminCategoryFilter').value;
    const status = document.getElementById('adminStatusFilter').value;
    const severity = document.getElementById('adminSeverityFilter').value;
    const reportsList = document.getElementById('adminReportsList');

    reportsList.innerHTML = '<div class="loading">Loading reports...</div>';

    try {
        let url = '/api/reports';
        const params = new URLSearchParams();
        if (category) params.append('category', category);
        if (status) params.append('status', status);
        if (severity) params.append('severity', severity);
        if (params.toString()) url += '?' + params.toString();

        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const reports = await response.json();

        updateEnhancedStats(reports);
        renderEnhancedAdminReports(reports);
    } catch (error) {
        console.error('Error loading reports:', error);
        reportsList.innerHTML = `<div class="error">Failed to load reports: ${error.message}</div>`;
    }
}

function updateEnhancedStats(reports) {
    const totalReports = reports.length;
    const pending = reports.filter(r => r.status === 'pending').length;
    const flagged = reports.filter(r => r.status === 'ai_flagged').length;
    const critical = reports.filter(r => r.severity === 'critical').length;
    
    document.getElementById('totalReports').textContent = `${totalReports} Total`;
    document.getElementById('pendingReports').textContent = `${pending} Pending`;
    document.getElementById('flaggedReports').textContent = `${flagged} AI Flagged`;
    document.getElementById('criticalReports').textContent = `${critical} Critical`;

    // Update page title with pending count
    if (pending > 0) {
        document.title = `(${pending}) Admin Dashboard - Civic Issue Reporter`;
    } else {
        document.title = 'Admin Dashboard - Civic Issue Reporter';
    }
}

function renderEnhancedAdminReports(reports) {
    const reportsList = document.getElementById('adminReportsList');

    if (reports.length === 0) {
        reportsList.innerHTML = '<div class="no-reports">No reports found matching the current filters</div>';
        return;
    }

    const reportsHtml = reports.map(report => createReportCard(report)).join('');
    reportsList.innerHTML = reportsHtml;

    // Add fade-in animation
    setTimeout(() => {
        document.querySelectorAll('.admin-report-card').forEach(card => {
            card.classList.add('fade-in');
        });
    }, 100);
}

function createReportCard(report) {
    const aiFlags = Array.isArray(report.ai_flags) ? report.ai_flags : 
                   (typeof report.ai_flags === 'string' ? JSON.parse(report.ai_flags || '[]') : []);
    
    return `
        <div class="admin-report-card ${report.severity || 'moderate'}" data-id="${report.id}">
            <div class="report-header">
                <div class="report-meta">
                    <h3>${escapeHtml(report.title)}</h3>
                    <div class="report-badges">
                        <span class="category-tag">${getCategoryDisplay(report.category)}</span>
                        <span class="severity-badge ${report.severity || 'moderate'}">${getSeverityDisplay(report.severity || 'moderate')}</span>
                        <span class="status-badge ${report.status}">${getStatusDisplay(report.status)}</span>
                        <span class="trust-badge ${report.trust_level || 'new'}">${getTrustDisplay(report.trust_level || 'new')}</span>
                        ${report.duplicate_of ? '<span class="duplicate-badge">DUPLICATE</span>' : ''}
                    </div>
                    <div class="report-info">
                        <span class="date">${formatDate(report.created_at)}</span>
                        <span class="ai-score">AI Score: ${report.ai_validation_score ? (report.ai_validation_score * 100).toFixed(0) + '%' : 'N/A'}</span>
                        ${report.reputation_score ? `<span class="reputation">Rep: ${report.reputation_score}</span>` : ''}
                    </div>
                </div>
                <div class="report-id">#${report.id}</div>
            </div>

            <div class="report-details">
                <div class="citizen-info">
                    <strong>Citizen:</strong> ${escapeHtml(report.name)} | ${escapeHtml(report.phone)}
                    ${report.address ? ` | ${escapeHtml(report.address)}` : ''}
                </div>
                <div class="description">
                    <strong>Description:</strong> ${escapeHtml(report.description)}
                </div>
                ${report.latitude && report.longitude ? `
                    <div class="location">
                        <strong>Location:</strong> 
                        <a href="https://www.google.com/maps?q=${report.latitude},${report.longitude}" target="_blank" title="View on Google Maps">
                            ${report.latitude}, ${report.longitude} 🗺️
                        </a>
                    </div>
                ` : ''}
                ${aiFlags.length > 0 ? `
                    <div class="ai-flags">
                        <strong>AI Flags:</strong> ${aiFlags.map(flag => `<span class="flag-tag">${escapeHtml(flag)}</span>`).join(' ')}
                    </div>
                ` : ''}
                ${report.invalid_reason ? `
                    <div class="invalid-reason">
                        <strong>Invalid Reason:</strong> ${escapeHtml(report.invalid_reason)}
                    </div>
                ` : ''}
                ${report.admin_notes ? `
                    <div class="admin-notes">
                        <strong>Admin Notes:</strong> ${escapeHtml(report.admin_notes)}
                    </div>
                ` : ''}
                ${report.duplicate_of ? `
                    <div class="duplicate-info">
                        <strong>Duplicate of:</strong> Report #${report.duplicate_of}
                    </div>
                ` : ''}
            </div>

            ${report.image_path ? `
                <div class="report-image">
                    <img src="/uploads/${report.image_path}" alt="Report image" onclick="openImageModal('/uploads/${report.image_path}')" loading="lazy">
                </div>
            ` : ''}

            <div class="admin-actions">
                <button class="btn-info" onclick="showAiAnalysis(${report.id})" title="View AI Analysis">
                    🤖 AI Analysis
                </button>
                <button class="btn-secondary" onclick="addAdminNotes(${report.id})" title="Add Admin Notes">
                    📝 Notes
                </button>
                
                ${createActionButtons(report)}
            </div>
        </div>
    `;
}

function createActionButtons(report) {
    if (report.status === 'pending' || report.status === 'ai_flagged') {
        return `
            <button class="btn-success" onclick="updateReportStatus(${report.id}, 'approved')" title="Approve Report">
                ✅ Approve
            </button>
            <button class="btn-warning" onclick="updateReportStatus(${report.id}, 'rejected')" title="Reject Report">
                ❌ Reject
            </button>
            <button class="btn-danger" onclick="markAsInvalid(${report.id})" title="Mark as Invalid">
                🚫 Invalid
            </button>
        `;
    } else if (report.status === 'approved') {
        return `
            <button class="btn-success" onclick="updateReportStatus(${report.id}, 'resolved')" title="Mark as Resolved">
                ✅ Resolved
            </button>
            <button class="btn-warning" onclick="updateReportStatus(${report.id}, 'pending')" title="Back to Pending">
                🔄 Pending
            </button>
        `;
    } else {
        return `
            <button class="btn-secondary" onclick="updateReportStatus(${report.id}, 'pending')" title="Back to Pending">
                🔄 Pending
            </button>
        `;
    }
}

async function showAiAnalysis(reportId) {
    try {
        const response = await fetch(`/api/reports/${reportId}/ai-analysis`);
        if (!response.ok) {
            throw new Error('Failed to fetch AI analysis');
        }
        
        const analysis = await response.json();
        const content = document.getElementById('aiAnalysisContent');
        
        content.innerHTML = createAiAnalysisContent(analysis);
        document.getElementById('aiAnalysisModal').style.display = 'block';
    } catch (error) {
        console.error('Error fetching AI analysis:', error);
        showNotification('Failed to load AI analysis', 'error');
    }
}

function createAiAnalysisContent(analysis) {
    const score = analysis.score || 0;
    const flags = analysis.flags || [];
    const detailedAnalysis = analysis.detailed_analysis || [];
    
    return `
        <div class="ai-analysis-content">
            <div class="score-section">
                <h4>Overall AI Validation Score</h4>
                <div class="score-bar">
                    <div class="score-fill" style="width: ${score * 100}%"></div>
                    <span class="score-text">${(score * 100).toFixed(1)}%</span>
                </div>
                <div class="score-interpretation">
                    ${getScoreInterpretation(score)}
                </div>
            </div>
            
            ${flags.length > 0 ? `
                <div class="flags-section">
                    <h4>AI Flags Detected (${flags.length})</h4>
                    <div class="flags-list">
                        ${flags.map(flag => `
                            <span class="flag-item ${flag}">${formatFlag(flag)}</span>
                        `).join('')}
                    </div>
                </div>
            ` : '<div class="no-flags"><h4>No AI Flags Detected</h4><p>This report passed all AI validation checks.</p></div>'}
            
            <div class="detailed-analysis">
                <h4>Detailed Analysis</h4>
                ${detailedAnalysis.length > 0 ? 
                    detailedAnalysis.map(detail => `
                        <div class="analysis-item">
                            <strong>${detail.validation_type}:</strong> 
                            <span class="analysis-score">${detail.score ? (detail.score * 100).toFixed(1) + '%' : 'N/A'}</span>
                            ${detail.details ? `
                                <div class="analysis-details">
                                    <pre>${JSON.stringify(detail.details, null, 2)}</pre>
                                </div>
                            ` : ''}
                        </div>
                    `).join('') : 
                    '<p class="no-analysis">No detailed analysis data available</p>'
                }
            </div>
            
            <div class="analysis-recommendations">
                <h4>Recommendations</h4>
                ${generateRecommendations(score, flags)}
            </div>
        </div>
    `;
}

function getScoreInterpretation(score) {
    if (score >= 0.8) return '<span class="score-good">✅ High confidence - likely valid civic issue</span>';
    if (score >= 0.6) return '<span class="score-medium">⚠️ Medium confidence - review recommended</span>';
    if (score >= 0.4) return '<span class="score-low">❌ Low confidence - likely needs attention</span>';
    return '<span class="score-very-low">🚫 Very low confidence - likely invalid or spam</span>';
}

function formatFlag(flag) {
    return flag.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

function generateRecommendations(score, flags) {
    const recommendations = [];
    
    if (score < 0.5) {
        recommendations.push('Consider rejecting or marking as invalid due to low AI confidence');
    }
    
    if (flags.includes('personal_issue')) {
        recommendations.push('This appears to be a personal issue - consider providing guidance on appropriate channels');
    }
    
    if (flags.includes('inappropriate_content')) {
        recommendations.push('Content may be inappropriate - review image and description carefully');
    }
    
    if (flags.includes('too_brief')) {
        recommendations.push('Description is very brief - consider requesting more details from citizen');
    }
    
    if (score >= 0.8 && flags.length === 0) {
        recommendations.push('High confidence valid report - consider fast-track approval');
    }
    
    if (recommendations.length === 0) {
        recommendations.push('No specific recommendations - use standard review process');
    }
    
    return recommendations.map(rec => `<p class="recommendation">• ${rec}</p>`).join('');
}

function addAdminNotes(reportId) {
    currentReportId = reportId;
    document.getElementById('adminNotes').value = '';
    document.getElementById('notesModal').style.display = 'block';
    document.getElementById('adminNotes').focus();
}

async function handleSaveNotes() {
    const notes = document.getElementById('adminNotes').value.trim();
    if (!notes) {
        showNotification('Please enter some notes', 'error');
        return;
    }

    if (notes.length > 1000) {
        showNotification('Notes are too long (max 1000 characters)', 'error');
        return;
    }

    try {
        const response = await fetch(`/api/reports/${currentReportId}/status`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                status: 'pending', // Keep current status
                adminNotes: notes 
            })
        });

        if (response.ok) {
            showNotification('Notes saved successfully', 'success');
            loadAdminReports();
            closeNotesModal();
        } else {
            const error = await response.json();
            throw new Error(error.error || 'Failed to save notes');
        }
    } catch (error) {
        console.error('Error saving notes:', error);
        showNotification(`Failed to save notes: ${error.message}`, 'error');
    }
}

function updateReportStatus(reportId, newStatus) {
    currentReportId = reportId;
    currentAction = { type: 'status', status: newStatus };
    
    const actionTitle = document.getElementById('actionTitle');
    const actionMessage = document.getElementById('actionMessage');
    const reputationInfo = document.getElementById('reputationInfo');
    
    actionTitle.textContent = `Change Status to ${newStatus.toUpperCase()}`;
    actionMessage.textContent = `Are you sure you want to change this report's status to ${newStatus}?`;
    
    // Show reputation impact
    const reputationImpact = getReputationImpact(newStatus);
    reputationInfo.innerHTML = reputationImpact ? `<small>${reputationImpact}</small>` : '';
    
    document.getElementById('actionModal').style.display = 'block';
}

function getReputationImpact(status) {
    const impacts = {
        'approved': '✅ Citizen will gain +10 reputation points',
        'resolved': '🎉 Citizen will gain +5 additional reputation points',
        'rejected': '⚠️ Citizen will lose -15 reputation points',
        'invalid': '🚫 Citizen will lose -20 reputation points'
    };
    return impacts[status] || '';
}

function markAsInvalid(reportId) {
    currentReportId = reportId;
    document.getElementById('invalidReason').value = '';
    document.getElementById('invalidModal').style.display = 'block';
    document.getElementById('invalidReason').focus();
}

async function handleActionConfirm() {
    if (!currentReportId || !currentAction) return;

    try {
        const response = await fetch(`/api/reports/${currentReportId}/status`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: currentAction.status })
        });

        if (response.ok) {
            showNotification(`Status updated to ${currentAction.status}`, 'success');
            loadAdminReports();
        } else {
            const error = await response.json();
            throw new Error(error.error || 'Failed to update status');
        }
    } catch (error) {
        console.error('Error updating status:', error);
        showNotification(`Failed to update status: ${error.message}`, 'error');
    }

    closeActionModal();
}

async function handleInvalidConfirm() {
    const reason = document.getElementById('invalidReason').value.trim();
    if (!reason) {
        showNotification('Please provide a reason for marking as invalid', 'error');
        return;
    }

    if (reason.length > 500) {
        showNotification('Reason is too long (max 500 characters)', 'error');
        return;
    }

    try {
        const response = await fetch(`/api/reports/${currentReportId}/invalid`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ reason })
        });

        if (response.ok) {
            showNotification('Report marked as invalid', 'success');
            loadAdminReports();
        } else {
            const error = await response.json();
            throw new Error(error.error || 'Failed to mark as invalid');
        }
    } catch (error) {
        console.error('Error marking as invalid:', error);
        showNotification(`Failed to mark as invalid: ${error.message}`, 'error');
    }

    closeInvalidModal();
}

// Modal management functions
function closeInvalidModal() {
    document.getElementById('invalidModal').style.display = 'none';
    document.getElementById('invalidReason').value = '';
    currentReportId = null;
}

function closeActionModal() {
    document.getElementById('actionModal').style.display = 'none';
    resetModalState();
}

function closeAiAnalysisModal() {
    document.getElementById('aiAnalysisModal').style.display = 'none';
}

function closeNotesModal() {
    document.getElementById('notesModal').style.display = 'none';
    document.getElementById('adminNotes').value = '';
    currentReportId = null;
}

function resetModalState() {
    currentReportId = null;
    currentAction = null;
}

// Notification system
function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <span>${escapeHtml(message)}</span>
        <button class="notification-close" onclick="this.parentElement.remove()">&times;</button>
    `;
    
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// Display helper functions
function getCategoryDisplay(category) {
    const categories = {
        'roads': '🛣️ Roads & Transportation',
        'water': '💧 Water Supply',
        'electricity': '⚡ Electricity',
        'garbage': '🗑️ Garbage Collection',
        'streetlights': '💡 Street Lights',
        'drainage': '🌊 Drainage & Sewerage',
        'parks': '🏞️ Parks & Recreation',
        'safety': '🛡️ Public Safety',
        'other': '📋 Other'
    };
    return categories[category] || category;
}

function getSeverityDisplay(severity) {
    const severities = {
        'critical': '🔴 Critical',
        'moderate': '🟡 Moderate',
        'minor': '🟢 Minor'
    };
    return severities[severity] || '🟡 Moderate';
}

function getStatusDisplay(status) {
    const statuses = {
        'pending': '⏳ Pending',
        'ai_flagged': '🤖 AI Flagged',
        'approved': '✅ Approved',
        'resolved': '🎉 Resolved',
        'rejected': '❌ Rejected',
        'invalid': '🚫 Invalid'
    };
    return statuses[status] || status;
}

function getTrustDisplay(trustLevel) {
    const trustLevels = {
        'trusted': '🌟 Trusted',
        'reliable': '✅ Reliable',
        'average': '👤 Average',
        'low': '⚠️ Low Trust',
        'new': '🆕 New User'
    };
    return trustLevels[trustLevel] || '🆕 New User';
}

function formatDate(dateString) {
    if (!dateString) return 'Unknown';
    try {
        return new Date(dateString).toLocaleString();
    } catch (e) {
        return 'Invalid Date';
    }
}

function escapeHtml(text) {
    if (typeof text !== 'string') return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Image modal
function openImageModal(imageSrc) {
    const modal = document.createElement('div');
    modal.className = 'image-modal';
    modal.innerHTML = `
        <div class="image-modal-content">
            <img src="${imageSrc}" alt="Report image" onload="this.style.opacity=1">
            <button class="close-image-modal" onclick="this.parentElement.parentElement.remove()">&times;</button>
        </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.remove();
        }
    });
}

// Feature placeholders for future implementation
async function loadDuplicateReports() {
    // Reset other filters
    document.getElementById('adminCategoryFilter').value = '';
    document.getElementById('adminStatusFilter').value = '';
    document.getElementById('adminSeverityFilter').value = '';
    
    showNotification('Loading reports with possible duplicates...', 'info');
    
    // For now, just load all reports - in future, implement duplicate detection API
    try {
        const response = await fetch('/api/reports');
        const reports = await response.json();
        const duplicateReports = reports.filter(r => r.duplicate_of || 
            reports.some(other => other.id !== r.id && other.duplicate_of === r.id));
        
        if (duplicateReports.length === 0) {
            showNotification('No duplicate reports found', 'info');
        } else {
            updateEnhancedStats(duplicateReports);
            renderEnhancedAdminReports(duplicateReports);
        }
    } catch (error) {
        showNotification('Failed to load duplicate reports', 'error');
    }
}

async function loadLowTrustReports() {
    // Reset other filters
    document.getElementById('adminCategoryFilter').value = '';
    document.getElementById('adminStatusFilter').value = '';
    document.getElementById('adminSeverityFilter').value = '';
    
    showNotification('Loading reports from low-trust citizens...', 'info');
    
    // For now, show info - in future, implement low-trust API endpoint
    try {
        const response = await fetch('/api/reports');
        const reports = await response.json();
        const lowTrustReports = reports.filter(r => 
            r.trust_level === 'low' || r.reputation_score < 75);
        
        if (lowTrustReports.length === 0) {
            showNotification('No reports from low-trust citizens found', 'info');
        } else {
            updateEnhancedStats(lowTrustReports);
            renderEnhancedAdminReports(lowTrustReports);
        }
    } catch (error) {
        showNotification('Failed to load low-trust reports', 'error');
    }
}

// Auto-refresh functionality
let autoRefreshInterval = null;

function startAutoRefresh() {
    if (autoRefreshInterval) return;
    
    autoRefreshInterval = setInterval(() => {
        loadAdminReports();
        console.log('Auto-refreshed admin reports');
    }, 60000); // Refresh every minute
}

function stopAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }
}

// Start auto-refresh when page is visible
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        stopAutoRefresh();
    } else {
        startAutoRefresh();
    }
});

// Start auto-refresh on load
startAutoRefresh();