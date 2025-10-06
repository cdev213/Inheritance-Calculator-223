// Application State
let currentPage = 1;
let currentChart = null;
let applicationData = {
    law: 'hindu',
    deceased: {},
    heirs: [],
    wives: [],
    property: {},
    results: {}
};

// Legal Constants
const LEGAL_CONSTANTS = {
    HINDU_MARRIAGE_DATE: new Date('1955-05-18')
};

// Legal Facts for Loading Tips
const LEGAL_FACTS = [
    "Hindu Marriage Act came into effect on May 18, 1955 - polygamous marriages after this date are VOID",
    "Hindu Succession follows 4-tier hierarchy: Class I → Class II → Agnates → Cognates", 
    "Female Hindu succession has special rules based on property source under Section 15",
    "Class I heirs exclude all other classes from inheritance rights",
    "Multiple widows collectively share one portion among valid wives only",
    "Class III Agnates are male relatives through father's lineage only",
    "Class IV Cognates include relatives through female lineage",
    "Property escheats to State if no heirs found in any class"
];

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    initializeApplication();
    setupEventListeners();
    updateProgressBar();
});

function initializeApplication() {
    showPage(1);
    applicationData.law = 'hindu';
}

// Event Listeners Setup
function setupEventListeners() {
    // Navigation buttons
    document.getElementById('startBtn').addEventListener('click', () => showPage(2));
    document.getElementById('nextBtn2').addEventListener('click', () => validateAndProceed(2));
    document.getElementById('nextBtn3').addEventListener('click', () => validateAndProceed(3));
    document.getElementById('calculateBtn').addEventListener('click', () => calculateInheritance());
    
    // Previous buttons
    document.getElementById('prevBtn2').addEventListener('click', () => showPage(1));
    document.getElementById('prevBtn3').addEventListener('click', () => showPage(2));
    document.getElementById('prevBtn4').addEventListener('click', () => showPage(3));
    document.getElementById('prevBtn5').addEventListener('click', () => showPage(4));
    
    // Action buttons
    document.getElementById('printBtn').addEventListener('click', () => window.print());
    document.getElementById('newCalculationBtn').addEventListener('click', () => startNewCalculation());
    
    // Form change listeners
    document.querySelectorAll('input[name="gender"]').forEach(radio => {
        radio.addEventListener('change', handleGenderChange);
    });
    
    document.getElementById('maritalStatus').addEventListener('change', handleMaritalStatusChange);
    
    // Heir management - Updated to use event delegation
    document.addEventListener('click', function(e) {
        if (e.target.classList.contains('heir-btn')) {
            addHeirFromButton(e.target);
        }
    });
    
    document.getElementById('addWifeBtn').addEventListener('click', addWife);
    
    // Checkbox toggles
    document.getElementById('hasDeductions').addEventListener('change', toggleDeductionDetails);
    
    // Modal handlers
    document.getElementById('closeErrorBtn').addEventListener('click', closeModal);
    document.getElementById('cancelMarriageBtn').addEventListener('click', closeModal);
    document.getElementById('proceedMarriageBtn').addEventListener('click', proceedWithCalculation);
}

// Date validation helper function
function isValidDate(dateString) {
    if (!dateString) return false;
    
    const datePattern = /^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/;
    const match = dateString.match(datePattern);
    
    if (!match) return false;
    
    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    const year = parseInt(match[3], 10);
    
    if (month < 1 || month > 12) return false;
    if (day < 1 || day > 31) return false;
    if (year < 1900 || year > 2100) return false;
    
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && 
           date.getMonth() === month - 1 && 
           date.getDate() === day;
}

function parseDate(dateString) {
    const parts = dateString.split(/[\/-]/);
    return new Date(parts[2], parts[1] - 1, parts[0]);
}

// Page Navigation
function showPage(pageNumber) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById(`page${pageNumber}`).classList.add('active');
    currentPage = pageNumber;
    updateProgressBar();
    
    if (pageNumber === 2) initializePage2();
    if (pageNumber === 3) initializePage3();
    if (pageNumber === 4) initializePage4();
}

function updateProgressBar() {
    const progress = (currentPage / 5) * 100;
    document.getElementById('progressFill').style.width = `${progress}%`;
    document.getElementById('progressText').textContent = `Step ${currentPage} of 5`;
}

// Page 2 Initialization
function initializePage2() {
    const hinduFemaleSection = document.getElementById('hinduFemaleSection');
    const gender = document.querySelector('input[name="gender"]:checked')?.value;
    
    if (gender === 'female') {
        hinduFemaleSection.classList.remove('hidden');
    } else {
        hinduFemaleSection.classList.add('hidden');
    }
}

function handleGenderChange(event) {
    const hinduFemaleSection = document.getElementById('hinduFemaleSection');
    
    if (event.target.value === 'female') {
        hinduFemaleSection.classList.remove('hidden');
    } else {
        hinduFemaleSection.classList.add('hidden');
    }
}

function handleMaritalStatusChange(event) {
    initializePage3();
}

// Page 3 - Heirs Management
function initializePage3() {
    updateHeirsCounter();
    initializeWivesSection();
}

function initializeWivesSection() {
    const wivesSection = document.getElementById('wivesSection');
    const maritalStatus = document.getElementById('maritalStatus').value;
    
    if (maritalStatus === 'married' || maritalStatus === 'widowed') {
        wivesSection.classList.remove('hidden');
        if (applicationData.wives.length === 0) {
            addWife();
        }
    } else {
        wivesSection.classList.add('hidden');
        applicationData.wives = [];
    }
    updateWivesCounter();
    updateWivesSummary();
}

// Multiple Wives Validation with 1955 Rule
function addWife() {
    const wifeNumber = applicationData.wives.length + 1;
    const wife = {
        id: Date.now(),
        number: wifeNumber,
        name: '',
        marriageDate: '',
        remarried: false,
        valid: true,
        validationMessage: ''
    };
    
    applicationData.wives.push(wife);
    renderWife(wife);
    updateWivesCounter();
    updateWivesSummary();
}

function renderWife(wife) {
    const container = document.getElementById('wivesContainer');
    const wifeDiv = document.createElement('div');
    wifeDiv.className = 'wife-entry';
    wifeDiv.setAttribute('data-wife-id', wife.id);
    
    wifeDiv.innerHTML = `
        <div class="wife-header">
            <span class="wife-number">Wife ${wife.number}</span>
            <button class="wife-delete" onclick="removeWife(${wife.id})">×</button>
        </div>
        <div class="wife-details">
            <div class="form-group">
                <label class="form-label">Name *</label>
                <input type="text" class="form-control" value="${wife.name}" 
                       onchange="updateWife(${wife.id}, 'name', this.value)" required>
            </div>
            <div class="form-group">
                <label class="form-label">Marriage Date *</label>
                <input type="text" class="form-control" value="${wife.marriageDate}" 
                       onchange="updateWife(${wife.id}, 'marriageDate', this.value)" 
                       placeholder="DD/MM/YYYY" required>
            </div>
        </div>
        <div class="form-group">
            <input type="checkbox" id="remarried-${wife.id}" ${wife.remarried ? 'checked' : ''} 
                   onchange="updateWife(${wife.id}, 'remarried', this.checked)">
            <label for="remarried-${wife.id}">Has remarried after husband's death</label>
        </div>
        <div class="wife-validation" id="validation-${wife.id}"></div>
    `;
    
    container.appendChild(wifeDiv);
    validateWife(wife);
}

function updateWife(wifeId, field, value) {
    const wife = applicationData.wives.find(w => w.id === wifeId);
    if (wife) {
        wife[field] = value;
        if (field === 'marriageDate') {
            validateAllWives();
        }
        updateWivesSummary();
    }
}

function removeWife(wifeId) {
    applicationData.wives = applicationData.wives.filter(w => w.id !== wifeId);
    document.querySelector(`[data-wife-id="${wifeId}"]`).remove();
    
    // Renumber remaining wives
    applicationData.wives.forEach((wife, index) => {
        wife.number = index + 1;
        const wifeElement = document.querySelector(`[data-wife-id="${wife.id}"] .wife-number`);
        if (wifeElement) {
            wifeElement.textContent = `Wife ${wife.number}`;
        }
    });
    
    validateAllWives();
    updateWivesCounter();
    updateWivesSummary();
}

function validateAllWives() {
    const datedWives = applicationData.wives
        .filter(w => w.marriageDate && isValidDate(w.marriageDate))
        .sort((a, b) => parseDate(a.marriageDate) - parseDate(b.marriageDate));
    
    datedWives.forEach((wife, index) => {
        const marriageDate = parseDate(wife.marriageDate);
        
        if (index === 0) {
            wife.valid = true;
            wife.validationMessage = 'Valid - First wife';
        } else {
            if (marriageDate < LEGAL_CONSTANTS.HINDU_MARRIAGE_DATE) {
                wife.valid = true;
                wife.validationMessage = 'Valid - Married before Hindu Marriage Act 1955';
            } else {
                wife.valid = false;
                wife.validationMessage = 'INVALID - Married after May 18, 1955 (Hindu Marriage Act)';
            }
        }
        
        validateWife(wife);
    });
    
    applicationData.wives
        .filter(w => !w.marriageDate || !isValidDate(w.marriageDate))
        .forEach(wife => {
            wife.valid = false;
            wife.validationMessage = 'INVALID - Missing or invalid marriage date';
            validateWife(wife);
        });
}

function validateWife(wife) {
    const validationDiv = document.getElementById(`validation-${wife.id}`);
    if (!validationDiv) return;
    
    validationDiv.className = `wife-validation ${wife.valid ? 'valid' : 'invalid'}`;
    validationDiv.innerHTML = `${wife.valid ? '✅' : '⚠️'} ${wife.validationMessage}`;
}

function updateWivesCounter() {
    const wivesCountSpan = document.getElementById('wivesCount');
    const count = applicationData.wives.length;
    
    if (count > 0) {
        wivesCountSpan.classList.remove('hidden');
        wivesCountSpan.textContent = `Wives: ${count}`;
    } else {
        wivesCountSpan.classList.add('hidden');
    }
}

function updateWivesSummary() {
    const summaryDiv = document.getElementById('wivesSummary');
    const validWives = applicationData.wives.filter(w => w.valid).length;
    const invalidWives = applicationData.wives.length - validWives;
    
    summaryDiv.innerHTML = `
        <div class="wives-summary-card">
            <div class="summary-item">
                <span>Total wives:</span>
                <span>${applicationData.wives.length}</span>
            </div>
            <div class="summary-item">
                <span>Valid wives (inheritance rights):</span>
                <span class="text-success">${validWives}</span>
            </div>
            ${invalidWives > 0 ? `
            <div class="summary-item">
                <span>Invalid wives (no inheritance):</span>
                <span class="text-error">${invalidWives}</span>
            </div>` : ''}
        </div>
    `;
}

// Complete Heir Hierarchy Implementation
function addHeirFromButton(button) {
    const relationship = button.getAttribute('data-relationship');
    const heirClass = button.getAttribute('data-class');
    
    const heir = {
        id: Date.now(),
        relationship: relationship,
        class: heirClass,
        name: '',
        age: '',
        gender: getGenderFromRelationship(relationship)
    };
    
    applicationData.heirs.push(heir);
    renderSelectedHeir(heir);
    updateHeirsCounter();
}

function renderSelectedHeir(heir) {
    const container = document.getElementById('selectedHeirsContainer');
    
    // Remove no-heirs message
    const noHeirsMessage = container.querySelector('.no-heirs-message');
    if (noHeirsMessage) {
        noHeirsMessage.remove();
    }
    
    const heirDiv = document.createElement('div');
    heirDiv.className = 'selected-heir';
    heirDiv.setAttribute('data-heir-id', heir.id);
    
    heirDiv.innerHTML = `
        <div class="heir-relationship">${formatRelationship(heir.relationship)} (Class ${heir.class})</div>
        <input type="text" class="form-control" placeholder="Name *" 
               onchange="updateSelectedHeir(${heir.id}, 'name', this.value)">
        <button class="remove-heir" onclick="removeSelectedHeir(${heir.id})">×</button>
    `;
    
    container.appendChild(heirDiv);
}

function updateSelectedHeir(heirId, field, value) {
    const heir = applicationData.heirs.find(h => h.id === heirId);
    if (heir) {
        heir[field] = value;
    }
}

function removeSelectedHeir(heirId) {
    applicationData.heirs = applicationData.heirs.filter(h => h.id !== heirId);
    document.querySelector(`[data-heir-id="${heirId}"]`).remove();
    
    // Show no-heirs message if empty
    const container = document.getElementById('selectedHeirsContainer');
    if (container.children.length === 0) {
        container.innerHTML = '<p class="no-heirs-message">No heirs selected. Click on heir buttons above to add them.</p>';
    }
    
    updateHeirsCounter();
}

function getGenderFromRelationship(relationship) {
    const maleRelationships = ['son', 'father', 'husband', 'brother', 'grandfather', 'uncle', 'nephew', 'cousin_brother'];
    const femaleRelationships = ['daughter', 'mother', 'sister', 'grandmother', 'aunt', 'niece', 'cousin_sister'];
    
    if (maleRelationships.some(rel => relationship.includes(rel))) return 'male';
    if (femaleRelationships.some(rel => relationship.includes(rel))) return 'female';
    return '';
}

function updateHeirsCounter() {
    const totalHeirs = applicationData.heirs.length + applicationData.wives.filter(w => w.valid).length;
    document.getElementById('heirsCount').textContent = `Total heirs: ${totalHeirs}`;
}

// Page 4 Initialization
function initializePage4() {
    // Already handled in HTML
}

function toggleDeductionDetails(event) {
    const deductionsDetails = document.getElementById('deductionsDetails');
    if (event.target.checked) {
        deductionsDetails.classList.remove('hidden');
    } else {
        deductionsDetails.classList.add('hidden');
    }
}

// Validation Functions
function validateAndProceed(currentPageNum) {
    if (validateCurrentPage(currentPageNum)) {
        saveFormData(currentPageNum);
        showPage(currentPageNum + 1);
    }
}

function validateCurrentPage(pageNum) {
    switch (pageNum) {
        case 2:
            return validatePage2();
        case 3:
            return validatePage3();
        default:
            return true;
    }
}

function validatePage2() {
    const genderChecked = document.querySelector('input[name="gender"]:checked');
    const deceasedName = document.getElementById('deceasedName').value.trim();
    const dateOfDeath = document.getElementById('dateOfDeath').value.trim();
    const maritalStatus = document.getElementById('maritalStatus').value;
    
    if (!genderChecked) {
        showError('Please select gender.');
        return false;
    }
    
    if (!deceasedName) {
        showError('Please enter the name of the deceased.');
        return false;
    }
    
    if (!dateOfDeath) {
        showError('Please enter the date of death.');
        return false;
    }
    
    if (!isValidDate(dateOfDeath)) {
        showError('Please enter a valid date in DD/MM/YYYY format (e.g., 15/01/2023).');
        return false;
    }
    
    if (!maritalStatus) {
        showError('Please select marital status.');
        return false;
    }
    
    // Hindu female property source validation
    if (genderChecked.value === 'female') {
        const propertySource = document.querySelector('input[name="propertySource"]:checked');
        if (!propertySource) {
            showError('Please select property source for Hindu female deceased.');
            return false;
        }
    }
    
    return true;
}

function validatePage3() {
    const validWives = applicationData.wives.filter(w => w.valid);
    const totalHeirs = applicationData.heirs.length + validWives.length;
    
    if (totalHeirs === 0) {
        showError('Please add at least one valid heir or wife.');
        return false;
    }
    
    // Validate wives
    for (const wife of applicationData.wives) {
        if (!wife.name.trim()) {
            showError('Please fill in all wife names.');
            return false;
        }
        if (!wife.marriageDate.trim()) {
            showError('Please provide marriage dates for all wives.');
            return false;
        }
        if (!isValidDate(wife.marriageDate)) {
            showError('Please provide valid marriage dates in DD/MM/YYYY format.');
            return false;
        }
    }
    
    // Validate heirs
    for (const heir of applicationData.heirs) {
        if (!heir.name.trim()) {
            showError('Please complete all heir names.');
            return false;
        }
    }
    
    return true;
}

// Form Data Management
function saveFormData(pageNum) {
    switch (pageNum) {
        case 2:
            applicationData.deceased = {
                name: document.getElementById('deceasedName').value,
                gender: document.querySelector('input[name="gender"]:checked').value,
                dateOfDeath: document.getElementById('dateOfDeath').value,
                maritalStatus: document.getElementById('maritalStatus').value,
                propertySource: document.querySelector('input[name="propertySource"]:checked')?.value
            };
            break;
        case 4:
            applicationData.property = {
                totalEstate: parseFloat(document.getElementById('totalEstate').value) || 0,
                hasDeductions: document.getElementById('hasDeductions')?.checked,
                deductionAmount: parseFloat(document.getElementById('deductionAmount')?.value) || 0
            };
            break;
    }
}

// Calculation Engine
function calculateInheritance() {
    if (!validatePage4()) return;
    
    saveFormData(4);
    
    // Show validation modal for multiple wives
    if (applicationData.wives.length > 1) {
        showMultipleWivesValidation();
        return;
    }
    
    performCalculation();
}

function validatePage4() {
    const totalEstate = document.getElementById('totalEstate').value;
    if (!totalEstate || parseFloat(totalEstate) <= 0) {
        showError('Please enter a valid estate value.');
        return false;
    }
    
    return true;
}

function showMultipleWivesValidation() {
    const validWives = applicationData.wives.filter(w => w.valid).length;
    const invalidWives = applicationData.wives.length - validWives;
    
    const validationMessage = document.getElementById('marriageValidationMessage');
    validationMessage.innerHTML = `
        <div class="legal-warning">
            <p><strong>Hindu Marriage Act 1955 Validation Results:</strong></p>
            <ul>
                <li>Total wives added: <strong>${applicationData.wives.length}</strong></li>
                <li>Valid wives (inheritance rights): <span class="text-success"><strong>${validWives}</strong></span></li>
                <li>Invalid wives (no inheritance): <span class="text-error"><strong>${invalidWives}</strong></span></li>
            </ul>
            <p><strong>Legal Rule:</strong> Only marriages before May 18, 1955 are valid for polygamy. Post-1955 marriages are VOID if existing wife is present.</p>
            <p>Continue with calculation using only valid wives?</p>
        </div>
    `;
    
    showModal('marriageValidationModal');
}

function proceedWithCalculation() {
    closeModal();
    performCalculation();
}

function performCalculation() {
    showLoadingModal();
    
    let factIndex = 0;
    const factInterval = setInterval(() => {
        document.getElementById('loadingTip').textContent = LEGAL_FACTS[factIndex];
        factIndex = (factIndex + 1) % LEGAL_FACTS.length;
    }, 1000);
    
    setTimeout(() => {
        clearInterval(factInterval);
        closeModal();
        
        try {
            const results = calculateHinduInheritance();
            applicationData.results = results;
            displayResults();
            showPage(5);
        } catch (error) {
            console.error('Calculation error:', error);
            showError('Calculation error: ' + error.message);
        }
    }, 3000);
}

// COMPLETE Hindu Succession Calculation - All Classes
function calculateHinduInheritance() {
    const validWives = applicationData.wives.filter(w => w.valid);
    const totalEstate = applicationData.property.totalEstate - (applicationData.property.deductionAmount || 0);
    
    console.log('Starting calculation:', {
        validWives: validWives.length,
        heirs: applicationData.heirs.length,
        totalEstate,
        gender: applicationData.deceased.gender
    });
    
    // Check if deceased is female with special succession rules
    if (applicationData.deceased.gender === 'female') {
        return calculateHinduFemaleInheritance(validWives, applicationData.heirs, totalEstate);
    }
    
    // Male Hindu succession with complete class hierarchy
    return calculateHinduMaleInheritance(validWives, applicationData.heirs, totalEstate);
}

function calculateHinduMaleInheritance(validWives, heirs, totalEstate) {
    console.log('Male succession calculation:', { validWives: validWives.length, heirs: heirs.length });
    
    // Check Class I heirs first
    const classIHeirs = heirs.filter(h => h.class === '1');
    
    if (classIHeirs.length > 0 || validWives.length > 0) {
        return calculateClassIInheritance(validWives, classIHeirs, totalEstate);
    }
    
    // Check Class II heirs
    const classIIHeirs = heirs.filter(h => h.class === '2');
    if (classIIHeirs.length > 0) {
        return calculateClassIIInheritance(classIIHeirs, totalEstate);
    }
    
    // Check Class III (Agnates)
    const classIIIHeirs = heirs.filter(h => h.class === '3');
    if (classIIIHeirs.length > 0) {
        return calculateClassIIIInheritance(classIIIHeirs, totalEstate);
    }
    
    // Check Class IV (Cognates)
    const classIVHeirs = heirs.filter(h => h.class === '4');
    if (classIVHeirs.length > 0) {
        return calculateClassIVInheritance(classIVHeirs, totalEstate);
    }
    
    // No heirs - Escheat to State
    return {
        totalEstate,
        heirShares: [],
        escheatedToState: true,
        legalBasis: 'Hindu Succession Act, 1956 - Section 29 (Escheat to State)',
        hierarchyUsed: 'No eligible heirs found in any class - Property escheats to Government',
        multipleWives: false,
        invalidWives: applicationData.wives.filter(w => !w.valid)
    };
}

function calculateClassIInheritance(validWives, classIHeirs, totalEstate) {
    console.log('Class I calculation:', { validWives: validWives.length, classIHeirs: classIHeirs.length });
    
    const heirShares = [];
    
    // All valid widows get ONE collective share
    let totalShares = classIHeirs.length;
    if (validWives.length > 0) {
        totalShares += 1; // One share for all widows collectively
    }
    
    const shareValue = totalEstate / totalShares;
    console.log('Share calculation:', { totalShares, shareValue });
    
    // Distribute widow share among all valid wives
    if (validWives.length > 0) {
        const individualWidowShare = shareValue / validWives.length;
        for (const wife of validWives) {
            heirShares.push({
                name: wife.name,
                relationship: 'Widow',
                share: individualWidowShare,
                fraction: `1/${totalShares} ÷ ${validWives.length}`,
                percentage: (individualWidowShare / totalEstate) * 100,
                category: 'widow'
            });
        }
    }
    
    // Distribute shares to Class I heirs
    for (const heir of classIHeirs) {
        heirShares.push({
            name: heir.name,
            relationship: formatRelationship(heir.relationship),
            share: shareValue,
            fraction: `1/${totalShares}`,
            percentage: (shareValue / totalEstate) * 100,
            category: getHeirCategory(heir.relationship)
        });
    }
    
    return {
        totalEstate,
        heirShares,
        multipleWives: validWives.length > 1,
        invalidWives: applicationData.wives.filter(w => !w.valid),
        legalBasis: 'Hindu Succession Act, 1956 - Section 8 (Class I Heirs)',
        hierarchyUsed: 'Class I Heirs (Excludes all other classes)',
        escheatedToState: false
    };
}

function calculateClassIIInheritance(classIIHeirs, totalEstate) {
    const shareValue = totalEstate / classIIHeirs.length;
    const heirShares = classIIHeirs.map(heir => ({
        name: heir.name,
        relationship: formatRelationship(heir.relationship),
        share: shareValue,
        fraction: `1/${classIIHeirs.length}`,
        percentage: (shareValue / totalEstate) * 100,
        category: getHeirCategory(heir.relationship)
    }));
    
    return {
        totalEstate,
        heirShares,
        multipleWives: false,
        invalidWives: applicationData.wives.filter(w => !w.valid),
        legalBasis: 'Hindu Succession Act, 1956 - Section 9 (Class II Heirs)',
        hierarchyUsed: 'Class II Heirs (No Class I heirs present)',
        escheatedToState: false
    };
}

function calculateClassIIIInheritance(classIIIHeirs, totalEstate) {
    const shareValue = totalEstate / classIIIHeirs.length;
    const heirShares = classIIIHeirs.map(heir => ({
        name: heir.name,
        relationship: formatRelationship(heir.relationship),
        share: shareValue,
        fraction: `1/${classIIIHeirs.length}`,
        percentage: (shareValue / totalEstate) * 100,
        category: 'agnate'
    }));
    
    return {
        totalEstate,
        heirShares,
        multipleWives: false,
        invalidWives: applicationData.wives.filter(w => !w.valid),
        legalBasis: 'Hindu Succession Act, 1956 - Section 23 (Agnates)',
        hierarchyUsed: 'Class III - Agnates (Male relatives through father\'s lineage)',
        escheatedToState: false
    };
}

function calculateClassIVInheritance(classIVHeirs, totalEstate) {
    const shareValue = totalEstate / classIVHeirs.length;
    const heirShares = classIVHeirs.map(heir => ({
        name: heir.name,
        relationship: formatRelationship(heir.relationship),
        share: shareValue,
        fraction: `1/${classIVHeirs.length}`,
        percentage: (shareValue / totalEstate) * 100,
        category: 'cognate'
    }));
    
    return {
        totalEstate,
        heirShares,
        multipleWives: false,
        invalidWives: applicationData.wives.filter(w => !w.valid),
        legalBasis: 'Hindu Succession Act, 1956 - Section 23 (Cognates)',
        hierarchyUsed: 'Class IV - Cognates (Relatives through female lineage)',
        escheatedToState: false
    };
}

function calculateHinduFemaleInheritance(validWives, heirs, totalEstate) {
    const propertySource = applicationData.deceased.propertySource || 'general';
    
    if (propertySource === 'inherited_from_father_mother') {
        // Section 15(2) - Sons/daughters ONLY, then father's heirs
        const sonsAndDaughters = heirs.filter(h => 
            h.relationship === 'son' || h.relationship === 'daughter'
        );
        
        if (sonsAndDaughters.length > 0) {
            const shareValue = totalEstate / sonsAndDaughters.length;
            const heirShares = sonsAndDaughters.map(heir => ({
                name: heir.name,
                relationship: formatRelationship(heir.relationship),
                share: shareValue,
                fraction: `1/${sonsAndDaughters.length}`,
                percentage: (shareValue / totalEstate) * 100,
                category: 'child'
            }));
            
            return {
                totalEstate,
                heirShares,
                multipleWives: false,
                invalidWives: [],
                legalBasis: 'Hindu Succession Act, 1956 - Section 15(2) Property from Father/Mother',
                hierarchyUsed: 'Sons/Daughters ONLY (Father excluded due to Section 15(2))',
                escheatedToState: false
            };
        }
        
        // No sons/daughters - property goes to father's heirs
        const fatherHeirs = heirs.filter(h => 
            h.relationship === 'father' || 
            h.relationship.includes('father') || 
            h.relationship.includes('paternal')
        );
        
        if (fatherHeirs.length > 0) {
            const shareValue = totalEstate / fatherHeirs.length;
            const heirShares = fatherHeirs.map(heir => ({
                name: heir.name,
                relationship: formatRelationship(heir.relationship),
                share: shareValue,
                fraction: `1/${fatherHeirs.length}`,
                percentage: (shareValue / totalEstate) * 100,
                category: getHeirCategory(heir.relationship)
            }));
            
            return {
                totalEstate,
                heirShares,
                multipleWives: false,
                invalidWives: [],
                legalBasis: 'Hindu Succession Act, 1956 - Section 15(2) Property from Father/Mother',
                hierarchyUsed: 'Father\'s heirs (No sons/daughters present)',
                escheatedToState: false
            };
        }
    }
    
    // General property succession (Section 15(1)) with hierarchy
    const groups = [
        heirs.filter(h => ['son', 'daughter', 'husband'].includes(h.relationship)),
        heirs.filter(h => h.relationship.startsWith('husband_')),
        heirs.filter(h => ['mother', 'father'].includes(h.relationship)),
        heirs.filter(h => h.relationship.includes('father') || h.relationship.includes('paternal')),
        heirs.filter(h => h.relationship.includes('mother') || h.relationship.includes('maternal'))
    ];
    
    const inheritanceGroup = groups.find(g => g.length > 0) || [];
    
    if (inheritanceGroup.length === 0) {
        return {
            totalEstate,
            heirShares: [],
            escheatedToState: true,
            legalBasis: 'Hindu Succession Act, 1956 - Section 29 (Escheat to State)',
            hierarchyUsed: 'No eligible heirs found - Property escheats to Government',
            multipleWives: false,
            invalidWives: []
        };
    }
    
    const shareValue = totalEstate / inheritanceGroup.length;
    const heirShares = inheritanceGroup.map(heir => ({
        name: heir.name,
        relationship: formatRelationship(heir.relationship),
        share: shareValue,
        fraction: `1/${inheritanceGroup.length}`,
        percentage: (shareValue / totalEstate) * 100,
        category: getHeirCategory(heir.relationship)
    }));
    
    return {
        totalEstate,
        heirShares,
        multipleWives: false,
        invalidWives: [],
        legalBasis: 'Hindu Succession Act, 1956 - Section 15(1) General Property',
        hierarchyUsed: getGroupName(groups.findIndex(g => g.length > 0)),
        escheatedToState: false
    };
}

function getGroupName(groupIndex) {
    const groupNames = [
        'Group A (Sons, Daughters, Husband)',
        'Group B (Heirs of Husband)',
        'Group C (Mother, Father)',
        'Group D (Heirs of Father)',
        'Group E (Heirs of Mother)'
    ];
    return groupNames[groupIndex] || 'Unknown Group';
}

// Helper Functions
function formatRelationship(relationship) {
    return relationship.split(/[-_]/).map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
}

function getHeirCategory(relationship) {
    if (relationship.includes('son') || relationship.includes('daughter')) return 'child';
    if (relationship.includes('father') || relationship.includes('mother')) return 'parent';
    if (relationship === 'widow' || relationship === 'husband') return 'spouse';
    if (relationship.includes('agnate')) return 'agnate';
    if (relationship.includes('cognate') || relationship.includes('maternal')) return 'cognate';
    return 'other';
}

// Results Display - FIXED
function displayResults() {
    console.log('Displaying results:', applicationData.results);
    displayResultsSummary();
    displayHierarchyInfo();
    displayResultsBreakdown();
    setTimeout(() => createResultsChart(), 100);
}

function displayResultsSummary() {
    const { results } = applicationData;
    const validWives = applicationData.wives.filter(w => w.valid).length;
    const totalHeirs = results.heirShares ? results.heirShares.length : 0;
    
    let summaryHtml = `
        <div class="summary-card">
            <div class="summary-value">₹${results.totalEstate.toLocaleString('en-IN')}</div>
            <div class="summary-label">Total Estate Value</div>
        </div>
        <div class="summary-card">
            <div class="summary-value">${totalHeirs}</div>
            <div class="summary-label">Total Inheriting Heirs</div>
        </div>
        <div class="summary-card">
            <div class="summary-value">${validWives}</div>
            <div class="summary-label">Valid Wives</div>
        </div>
        <div class="summary-card">
            <div class="summary-value">Hindu Succession Act</div>
            <div class="summary-label">Applicable Law</div>
        </div>
    `;
    
    if (results.escheatedToState) {
        summaryHtml += `
        <div class="summary-card" style="background: var(--color-bg-4);">
            <div class="summary-value text-warning">Government</div>
            <div class="summary-label">Estate Escheated To</div>
        </div>
        `;
    }
    
    document.getElementById('resultsSummary').innerHTML = summaryHtml;
}

function displayHierarchyInfo() {
    const { results } = applicationData;
    
    let hierarchyHtml = `
        <div class="legal-hierarchy-info">
            <h3>Legal Hierarchy Applied</h3>
            <p><strong>${results.hierarchyUsed}</strong></p>
            <p><strong>Legal Basis:</strong> ${results.legalBasis}</p>
    `;
    
    if (results.escheatedToState) {
        hierarchyHtml += `<p class="text-warning"><strong>No eligible heirs found in any class - Property escheats to the State under Section 29.</strong></p>`;
    }
    
    hierarchyHtml += '</div>';
    
    document.getElementById('hierarchyInfo').innerHTML = hierarchyHtml;
}

function displayResultsBreakdown() {
    const { results } = applicationData;
    let breakdownHtml = '';
    
    if (results.escheatedToState) {
        breakdownHtml = `
            <div class="heir-result-card" style="border-left: 4px solid var(--color-warning);">
                <div class="heir-result-header">
                    <div>
                        <div class="heir-name">State Government</div>
                    </div>
                    <div class="heir-relationship">Escheat</div>
                </div>
                <div class="heir-share-details">
                    <div class="share-item">
                        <div class="share-value">100%</div>
                        <div class="share-label">Percentage</div>
                    </div>
                    <div class="share-item">
                        <div class="share-value">₹${results.totalEstate.toLocaleString('en-IN')}</div>
                        <div class="share-label">Amount</div>
                    </div>
                </div>
            </div>
        `;
    } else if (results.heirShares && results.heirShares.length > 0) {
        // Special multiple wives section
        if (results.multipleWives) {
            const widows = results.heirShares.filter(h => h.category === 'widow');
            const collectiveShare = widows.reduce((sum, w) => sum + w.share, 0);
            
            breakdownHtml += `
                <div class="multiple-wives-section">
                    <h3>Widow Distribution (Multiple Wives)</h3>
                    <p>All valid widows collectively receive one share under ${results.legalBasis}</p>
                    <div class="collective-share">
                        <h4>Combined widow share: ₹${collectiveShare.toLocaleString('en-IN')} (${((collectiveShare / results.totalEstate) * 100).toFixed(1)}% of total estate)</h4>
                    </div>
                    <div class="individual-wife-shares">
                        ${widows.map(widow => `
                            <div class="individual-wife">
                                <span><strong>${widow.name}</strong> (${widow.relationship})</span>
                                <span>₹${widow.share.toLocaleString('en-IN')} (${widow.percentage.toFixed(1)}%)</span>
                            </div>
                        `).join('')}
                    </div>
                    ${results.invalidWives.length > 0 ? `
                        <div class="individual-wife-shares">
                            <h5>Invalid Wives (No Inheritance Rights):</h5>
                            ${results.invalidWives.map(wife => `
                                <div class="individual-wife invalid">
                                    <span><strong>${wife.name}</strong> (Invalid - married after 1955)</span>
                                    <span>₹0</span>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>
            `;
        }
        
        // Regular heir cards
        const nonWidowHeirs = results.heirShares.filter(h => h.category !== 'widow');
        const allHeirs = results.multipleWives ? nonWidowHeirs : results.heirShares;
        
        breakdownHtml += allHeirs.map(heir => `
            <div class="heir-result-card ${heir.category}">
                <div class="heir-result-header">
                    <div>
                        <div class="heir-name">${heir.name}</div>
                    </div>
                    <div class="heir-relationship">${heir.relationship}</div>
                </div>
                <div class="heir-share-details">
                    <div class="share-item">
                        <div class="share-value">${heir.fraction}</div>
                        <div class="share-label">Share Fraction</div>
                    </div>
                    <div class="share-item">
                        <div class="share-value">${heir.percentage.toFixed(1)}%</div>
                        <div class="share-label">Percentage</div>
                    </div>
                    <div class="share-item">
                        <div class="share-value">₹${heir.share.toLocaleString('en-IN')}</div>
                        <div class="share-label">Amount</div>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    document.getElementById('resultsBreakdown').innerHTML = breakdownHtml;
}

function createResultsChart() {
    const { results } = applicationData;
    const canvas = document.getElementById('resultsChart');
    
    if (!canvas || !results) {
        console.error('Chart canvas or results not found');
        return;
    }
    
    // Destroy existing chart if it exists
    if (currentChart) {
        currentChart.destroy();
        currentChart = null;
    }
    
    const ctx = canvas.getContext('2d');
    
    if (results.escheatedToState) {
        currentChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['State Government (Escheat)'],
                datasets: [{
                    data: [results.totalEstate],
                    backgroundColor: ['#B4413C'],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    },
                    title: {
                        display: true,
                        text: 'Estate Distribution - Escheat to State'
                    }
                }
            }
        });
        return;
    }
    
    if (!results.heirShares || results.heirShares.length === 0) {
        console.error('No heir shares to display');
        return;
    }
    
    const labels = results.heirShares.map(heir => heir.name);
    const data = results.heirShares.map(heir => heir.share);
    const colors = ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F', '#DB4545', '#D2BA4C', '#964325', '#944454', '#13343B'];
    
    currentChart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors.slice(0, data.length),
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                },
                title: {
                    display: true,
                    text: 'Inheritance Distribution'
                }
            }
        }
    });
}

// Modal Functions
function showModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
}

function closeModal() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.classList.add('hidden');
    });
}

function showError(message) {
    document.getElementById('errorMessage').textContent = message;
    showModal('errorModal');
}

function showLoadingModal() {
    showModal('loadingModal');
}

// FIXED Reset Function - Complete Data and Canvas Clearing
function startNewCalculation() {
    // Destroy existing chart
    if (currentChart) {
        currentChart.destroy();
        currentChart = null;
    }
    
    // Reset application data
    applicationData = {
        law: 'hindu',
        deceased: {},
        heirs: [],
        wives: [],
        property: {},
        results: {}
    };
    
    // Clear all forms
    document.querySelectorAll('input, select, textarea').forEach(input => {
        if (input.type === 'radio' || input.type === 'checkbox') {
            input.checked = false;
        } else {
            input.value = '';
        }
    });
    
    // Clear dynamic content
    document.getElementById('wivesContainer').innerHTML = '';
    document.getElementById('selectedHeirsContainer').innerHTML = '<p class="no-heirs-message">No heirs selected. Click on heir buttons above to add them.</p>';
    
    // Hide conditional sections
    document.getElementById('hinduFemaleSection').classList.add('hidden');
    document.getElementById('wivesSection').classList.add('hidden');
    document.getElementById('deductionsDetails').classList.add('hidden');
    
    // Reset counters
    updateHeirsCounter();
    updateWivesCounter();
    
    // Clear results displays
    document.getElementById('resultsSummary').innerHTML = '';
    document.getElementById('hierarchyInfo').innerHTML = '';
    document.getElementById('resultsBreakdown').innerHTML = '';
    
    // Clear and reset canvas
    const canvas = document.getElementById('resultsChart');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    
    showPage(1);
}