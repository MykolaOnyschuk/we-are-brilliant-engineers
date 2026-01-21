// ===== TOURNAMENT STATE =====
const STORAGE_KEY = 'smashTournament';
let tournamentData = {
    players: {},
    winners: {},  // Store match winners: { matchNumber: winnerSlotOrBracketId }
    bracket: {},  // Store bracket positions: { bracketId: playerName }
    champion: null,
    createdAt: new Date().toISOString()
};

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    loadTournamentData();
    updateUI();
    initializeParticles();
    initializeWinnerSelection();
});

// ===== POPUP FUNCTIONS =====
function closePopup() {
    const popup = document.getElementById('welcomePopup');
    popup.classList.add('hidden');
    
    // Remove popup from DOM after animation
    setTimeout(() => {
        popup.style.display = 'none';
    }, 500);
    
    // Trigger entrance animations for main content
    animateMainContent();
}

function animateMainContent() {
    const mainContent = document.getElementById('mainContent');
    mainContent.style.opacity = '0';
    mainContent.style.animation = 'fadeIn 0.8s ease-out forwards';
}

// ===== LOCAL STORAGE =====
function loadTournamentData() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        try {
            const data = JSON.parse(stored);
            // Migrate old data structure
            tournamentData = {
                players: data.players || {},
                winners: data.winners || {},
                bracket: data.bracket || {},
                champion: data.champion || null,
                createdAt: data.createdAt || new Date().toISOString()
            };
        } catch (e) {
            console.error('Error loading tournament data:', e);
            tournamentData = { 
                players: {}, 
                winners: {},
                bracket: {},
                champion: null,
                createdAt: new Date().toISOString() 
            };
        }
    }
}

function saveTournamentData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tournamentData));
}

// ===== UI UPDATE =====
function updateUI() {
    const playerCount = Object.keys(tournamentData.players).length;
    const spotsLeft = 16 - playerCount;
    
    // Update stats with animation
    animateNumber('playerCount', playerCount);
    animateNumber('spotsLeft', spotsLeft);
    
    // Update each slot in Round 1
    for (let i = 1; i <= 16; i++) {
        updateSlot(i);
    }
    
    // Update bracket positions for future rounds
    updateBracketUI();
    
    // Update champion display
    updateChampionDisplay();
}

function animateNumber(elementId, targetValue) {
    const element = document.getElementById(elementId);
    const currentValue = parseInt(element.textContent) || 0;
    
    if (currentValue === targetValue) return;
    
    const duration = 500;
    const steps = 20;
    const stepDuration = duration / steps;
    const increment = (targetValue - currentValue) / steps;
    
    let step = 0;
    const timer = setInterval(() => {
        step++;
        const newValue = Math.round(currentValue + (increment * step));
        element.textContent = newValue;
        
        if (step >= steps) {
            clearInterval(timer);
            element.textContent = targetValue;
        }
    }, stepDuration);
}

function updateSlot(slotNumber) {
    const slot = document.querySelector(`[data-slot="${slotNumber}"]`);
    if (!slot) return;
    
    const playerData = tournamentData.players[slotNumber];
    const playerNameEl = slot.querySelector('.player-name');
    const joinBtn = slot.querySelector('.join-btn');
    const matchEl = slot.closest('.match');
    const matchNumber = matchEl ? parseInt(matchEl.dataset.match) : null;
    
    if (playerData) {
        slot.classList.add('filled');
        playerNameEl.textContent = playerData.name;
        
        // Check if this player is the winner of their match
        if (matchNumber && tournamentData.winners[matchNumber] === slotNumber) {
            slot.classList.add('winner');
        } else {
            slot.classList.remove('winner');
        }
        
        if (joinBtn) {
            joinBtn.style.display = 'none';
        }
    } else {
        slot.classList.remove('filled', 'winner');
        playerNameEl.textContent = 'Open Slot';
        
        if (joinBtn) {
            joinBtn.style.display = 'flex';
        }
    }
}

// ===== BRACKET MAPPING =====
// Maps which Round 1 matches feed into which Quarterfinal slots
const BRACKET_MAP = {
    // Round 1 match -> Quarterfinal position
    1: 'q1-a',  // Winner of match 1 goes to q1-a
    2: 'q1-b',  // Winner of match 2 goes to q1-b
    3: 'q2-a',
    4: 'q2-b',
    5: 'q3-a',
    6: 'q3-b',
    7: 'q4-a',
    8: 'q4-b',
    // Quarterfinal match -> Semifinal position
    9: 's1-a',
    10: 's1-b',
    11: 's2-a',
    12: 's2-b',
    // Semifinal match -> Final position
    13: 'f1-a',
    14: 'f1-b'
};

function updateBracketUI() {
    // Update all bracket slots with stored data
    const bracketSlots = document.querySelectorAll('[data-bracket]');
    bracketSlots.forEach(slot => {
        const bracketId = slot.dataset.bracket;
        const playerName = tournamentData.bracket[bracketId];
        const playerNameEl = slot.querySelector('.player-name');
        const matchEl = slot.closest('.match');
        const matchNumber = matchEl ? parseInt(matchEl.dataset.match) : null;
        
        if (playerName) {
            playerNameEl.textContent = playerName;
            slot.classList.add('has-player');
            slot.classList.remove('future-slot');
            
            // Check if this is a winner
            if (matchNumber && tournamentData.winners[matchNumber] === bracketId) {
                slot.classList.add('winner');
            } else {
                slot.classList.remove('winner');
            }
        } else {
            playerNameEl.textContent = 'TBD';
            slot.classList.remove('has-player', 'winner');
            slot.classList.add('future-slot');
        }
    });
}

function updateChampionDisplay() {
    const championSlot = document.getElementById('championSlot');
    const championName = championSlot?.querySelector('.champion-name');
    
    if (championName && tournamentData.champion) {
        championName.textContent = tournamentData.champion;
        championSlot.classList.add('has-champion');
    } else if (championName) {
        championName.textContent = 'CHAMPION';
        championSlot?.classList.remove('has-champion');
    }
}

// ===== WINNER SELECTION =====
function initializeWinnerSelection() {
    // Add click handlers to Round 1 slots
    document.querySelectorAll('.round-1 .match-slot[data-slot]').forEach(slot => {
        slot.addEventListener('click', (e) => {
            // Don't trigger if clicking the join button
            if (e.target.classList.contains('join-btn')) return;
            
            const slotNumber = parseInt(slot.dataset.slot);
            const player = tournamentData.players[slotNumber];
            if (!player) return; // Can't select empty slot
            
            selectWinner(slot, slotNumber, player.name);
        });
    });
    
    // Add click handlers to future round slots
    document.querySelectorAll('[data-bracket]').forEach(slot => {
        slot.addEventListener('click', () => {
            const bracketId = slot.dataset.bracket;
            const playerName = tournamentData.bracket[bracketId];
            if (!playerName) return; // Can't select empty slot
            
            selectBracketWinner(slot, bracketId, playerName);
        });
    });
}

function selectWinner(slotEl, slotNumber, playerName) {
    const matchEl = slotEl.closest('.match');
    const matchNumber = parseInt(matchEl.dataset.match);
    
    // Check if this player is already the winner - if so, undo the selection
    if (tournamentData.winners[matchNumber] === slotNumber) {
        undoWinner(matchNumber, playerName);
        return;
    }
    
    // Check if opponent exists
    const slots = matchEl.querySelectorAll('.match-slot[data-slot]');
    const opponentSlot = Array.from(slots).find(s => parseInt(s.dataset.slot) !== slotNumber);
    const opponentNumber = opponentSlot ? parseInt(opponentSlot.dataset.slot) : null;
    const opponentPlayer = opponentNumber ? tournamentData.players[opponentNumber] : null;
    
    if (!opponentPlayer) {
        showNotification('Need both players to select a winner!', 'error');
        return;
    }
    
    // If there was a previous winner, clear their advancement first
    if (tournamentData.winners[matchNumber]) {
        const prevWinnerSlot = tournamentData.winners[matchNumber];
        const prevWinnerName = tournamentData.players[prevWinnerSlot]?.name;
        if (prevWinnerName) {
            clearPlayerFromBracket(prevWinnerName);
        }
    }
    
    // Set winner
    tournamentData.winners[matchNumber] = slotNumber;
    
    // Advance winner to next round
    const nextBracketPosition = BRACKET_MAP[matchNumber];
    if (nextBracketPosition) {
        tournamentData.bracket[nextBracketPosition] = playerName;
    }
    
    saveTournamentData();
    updateUI();
    
    // Animation
    slotEl.classList.add('success-animation');
    setTimeout(() => slotEl.classList.remove('success-animation'), 600);
    
    showNotification(`${playerName} advances! 🎉`, 'success');
}

function undoWinner(matchNumber, playerName) {
    // Remove the winner
    delete tournamentData.winners[matchNumber];
    
    // Clear player from bracket
    clearPlayerFromBracket(playerName);
    
    saveTournamentData();
    updateUI();
    
    showNotification(`Winner selection undone for match ${matchNumber}`, 'info');
}

function selectBracketWinner(slotEl, bracketId, playerName) {
    const matchEl = slotEl.closest('.match');
    const matchNumber = parseInt(matchEl.dataset.match);
    
    // Check if this player is already the winner - if so, undo the selection
    if (tournamentData.winners[matchNumber] === bracketId) {
        undoBracketWinner(matchNumber, playerName);
        return;
    }
    
    // Check if opponent exists
    const slots = matchEl.querySelectorAll('.match-slot[data-bracket]');
    const opponentSlot = Array.from(slots).find(s => s.dataset.bracket !== bracketId);
    const opponentBracketId = opponentSlot ? opponentSlot.dataset.bracket : null;
    const opponentName = opponentBracketId ? tournamentData.bracket[opponentBracketId] : null;
    
    if (!opponentName) {
        showNotification('Need both players to select a winner!', 'error');
        return;
    }
    
    // If there was a previous winner, clear their advancement first
    if (tournamentData.winners[matchNumber]) {
        const prevWinnerBracket = tournamentData.winners[matchNumber];
        const prevWinnerName = tournamentData.bracket[prevWinnerBracket];
        if (prevWinnerName) {
            // Clear from later rounds only
            const nextPos = BRACKET_MAP[matchNumber];
            if (nextPos) {
                delete tournamentData.bracket[nextPos];
            }
            cascadeClearBracket();
        }
    }
    
    // Set winner
    tournamentData.winners[matchNumber] = bracketId;
    
    // Advance winner to next round
    const nextBracketPosition = BRACKET_MAP[matchNumber];
    if (nextBracketPosition) {
        tournamentData.bracket[nextBracketPosition] = playerName;
    }
    
    // Check if this is the finals (match 15)
    if (matchNumber === 15) {
        tournamentData.champion = playerName;
        showNotification(`🏆 ${playerName} is the CHAMPION! 🏆`, 'success');
    } else {
        showNotification(`${playerName} advances! 🎉`, 'success');
    }
    
    saveTournamentData();
    updateUI();
    
    // Animation
    slotEl.classList.add('success-animation');
    setTimeout(() => slotEl.classList.remove('success-animation'), 600);
}

function undoBracketWinner(matchNumber, playerName) {
    // Remove the winner
    delete tournamentData.winners[matchNumber];
    
    // Clear advancement from next round
    const nextPos = BRACKET_MAP[matchNumber];
    if (nextPos && tournamentData.bracket[nextPos] === playerName) {
        delete tournamentData.bracket[nextPos];
    }
    
    // Clear champion if this was finals
    if (matchNumber === 15) {
        tournamentData.champion = null;
    }
    
    // Cascade clear any dependent positions
    cascadeClearBracket();
    
    saveTournamentData();
    updateUI();
    
    showNotification(`Winner selection undone`, 'info');
}

// ===== MODAL FUNCTIONS =====
let currentSlot = null;

function joinTournament(slotNumber) {
    // Check if slot is already taken
    if (tournamentData.players[slotNumber]) {
        showNotification('This slot is already taken!', 'error');
        return;
    }
    
    currentSlot = slotNumber;
    document.getElementById('selectedSlot').textContent = slotNumber;
    document.getElementById('registrationModal').classList.add('active');
    
    // Reset form
    document.getElementById('registrationForm').reset();
    
    // Focus on input
    setTimeout(() => {
        document.getElementById('playerName').focus();
    }, 300);
}

function closeModal() {
    document.getElementById('registrationModal').classList.remove('active');
    currentSlot = null;
}

// Close modal on backdrop click
document.getElementById('registrationModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'registrationModal') {
        closeModal();
    }
});

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
        closeAdminPanel();
        closeEditModal();
        
        const popup = document.getElementById('welcomePopup');
        if (popup && !popup.classList.contains('hidden') && popup.style.display !== 'none') {
            closePopup();
        }
    }
});

// ===== FORM SUBMISSION =====
function submitRegistration(event) {
    event.preventDefault();
    
    const playerName = document.getElementById('playerName').value.trim();
    
    if (!playerName) {
        showNotification('Please enter your name!', 'error');
        return;
    }
    
    if (playerName.length > 20) {
        showNotification('Player name too long! Max 20 characters.', 'error');
        return;
    }
    
    // Check for duplicate names
    const existingNames = Object.values(tournamentData.players).map(p => p.name.toLowerCase());
    if (existingNames.includes(playerName.toLowerCase())) {
        showNotification('This player name is already taken!', 'error');
        return;
    }
    
    // Add player to tournament
    tournamentData.players[currentSlot] = {
        name: playerName,
        joinedAt: new Date().toISOString()
    };
    
    saveTournamentData();
    updateUI();
    closeModal();
    
    // Show success animation on slot
    const slot = document.querySelector(`[data-slot="${currentSlot}"]`);
    if (slot) {
        slot.classList.add('success-animation');
        setTimeout(() => {
            slot.classList.remove('success-animation');
        }, 600);
    }
    
    showNotification(`${playerName} has joined the tournament!`, 'success');
    
    // Check if tournament is full
    if (Object.keys(tournamentData.players).length === 16) {
        setTimeout(() => {
            showNotification('🎮 Tournament is FULL! Let the battles begin!', 'success');
        }, 1000);
    }
}

// ===== NOTIFICATIONS =====
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelector('.notification');
    if (existing) {
        existing.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">×</button>
    `;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        bottom: 30px;
        right: 30px;
        padding: 18px 50px 18px 25px;
        background: ${type === 'success' ? 'linear-gradient(135deg, #10b981, #059669)' : 
                      type === 'error' ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 
                      'linear-gradient(135deg, #3b82f6, #2563eb)'};
        color: white;
        border-radius: 12px;
        font-family: 'Rajdhani', sans-serif;
        font-size: 1rem;
        font-weight: 600;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
        z-index: 10001;
        animation: slideInRight 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        display: flex;
        align-items: center;
        gap: 15px;
    `;
    
    const closeBtn = notification.querySelector('button');
    closeBtn.style.cssText = `
        position: absolute;
        right: 15px;
        top: 50%;
        transform: translateY(-50%);
        background: rgba(255, 255, 255, 0.2);
        border: none;
        color: white;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 1rem;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Add animation keyframes if not exists
    if (!document.querySelector('#notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            @keyframes slideInRight {
                from {
                    opacity: 0;
                    transform: translateX(100px);
                }
                to {
                    opacity: 1;
                    transform: translateX(0);
                }
            }
            @keyframes slideOutRight {
                from {
                    opacity: 1;
                    transform: translateX(0);
                }
                to {
                    opacity: 0;
                    transform: translateX(100px);
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Auto remove after 4 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.style.animation = 'slideOutRight 0.3s ease forwards';
            setTimeout(() => notification.remove(), 300);
        }
    }, 4000);
}

// ===== PARTICLE EFFECTS =====
function initializeParticles() {
    // Add floating particles to background
    const bgAnimation = document.querySelector('.bg-animation');
    if (!bgAnimation) return;
    
    for (let i = 0; i < 30; i++) {
        createParticle(bgAnimation);
    }
}

function createParticle(container) {
    const particle = document.createElement('div');
    particle.className = 'bg-particle';
    
    const size = Math.random() * 4 + 2;
    const colors = ['#ff6b35', '#f72585', '#7209b7', '#4361ee', '#4cc9f0'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    particle.style.cssText = `
        position: absolute;
        width: ${size}px;
        height: ${size}px;
        background: ${color};
        border-radius: 50%;
        left: ${Math.random() * 100}%;
        top: ${Math.random() * 100}%;
        opacity: ${Math.random() * 0.5 + 0.2};
        animation: particleDrift ${Math.random() * 20 + 10}s linear infinite;
        pointer-events: none;
    `;
    
    container.appendChild(particle);
}

// Add particle animation
const particleStyle = document.createElement('style');
particleStyle.textContent = `
    @keyframes particleDrift {
        0% {
            transform: translate(0, 0) rotate(0deg);
            opacity: 0;
        }
        10% {
            opacity: 0.5;
        }
        90% {
            opacity: 0.5;
        }
        100% {
            transform: translate(${Math.random() > 0.5 ? '' : '-'}${Math.random() * 200}px, -100vh) rotate(360deg);
            opacity: 0;
        }
    }
`;
document.head.appendChild(particleStyle);

// ===== KEYBOARD NAVIGATION =====
document.addEventListener('keydown', (e) => {
    // Enter to close popup
    if (e.key === 'Enter') {
        const popup = document.getElementById('welcomePopup');
        if (popup && !popup.classList.contains('hidden') && popup.style.display !== 'none') {
            closePopup();
        }
    }
});

// ===== ADMIN PANEL FUNCTIONS =====
function openAdminPanel() {
    const modal = document.getElementById('adminModal');
    modal.classList.add('active');
    populateAdminList();
}

function closeAdminPanel() {
    document.getElementById('adminModal').classList.remove('active');
}

function populateAdminList() {
    const listContainer = document.getElementById('adminPlayersList');
    listContainer.innerHTML = '';
    
    for (let i = 1; i <= 16; i++) {
        const player = tournamentData.players[i];
        const item = document.createElement('div');
        item.className = `admin-player-item ${player ? '' : 'empty'}`;
        
        if (player) {
            item.innerHTML = `
                <div class="admin-player-info">
                    <span class="admin-slot-number">${i}</span>
                    <div class="admin-player-details">
                        <span class="admin-player-name">${player.name}</span>
                    </div>
                </div>
                <div class="admin-player-actions">
                    <button class="admin-item-btn edit" onclick="openEditPlayer(${i})" title="Edit">✏️</button>
                    <button class="admin-item-btn delete" onclick="deletePlayer(${i})" title="Remove">🗑️</button>
                </div>
            `;
        } else {
            item.innerHTML = `
                <div class="admin-player-info">
                    <span class="admin-slot-number">${i}</span>
                    <div class="admin-player-details">
                        <span class="admin-player-name" style="color: var(--text-muted);">Open Slot</span>
                    </div>
                </div>
            `;
        }
        
        listContainer.appendChild(item);
    }
}

// ===== EDIT PLAYER =====
let editingSlot = null;

function openEditPlayer(slotNumber) {
    editingSlot = slotNumber;
    const player = tournamentData.players[slotNumber];
    
    if (!player) return;
    
    document.getElementById('editSlotNumber').textContent = slotNumber;
    document.getElementById('editPlayerName').value = player.name;
    
    closeAdminPanel();
    document.getElementById('editPlayerModal').classList.add('active');
}

function closeEditModal() {
    document.getElementById('editPlayerModal').classList.remove('active');
    editingSlot = null;
}

function submitEditPlayer(event) {
    event.preventDefault();
    
    const newName = document.getElementById('editPlayerName').value.trim();
    
    if (!newName) {
        showNotification('Please enter a name!', 'error');
        return;
    }
    
    // Check for duplicate names (excluding current player)
    const existingNames = Object.entries(tournamentData.players)
        .filter(([slot]) => parseInt(slot) !== editingSlot)
        .map(([, p]) => p.name.toLowerCase());
    
    if (existingNames.includes(newName.toLowerCase())) {
        showNotification('This player name is already taken!', 'error');
        return;
    }
    
    // Get old name to update bracket
    const oldName = tournamentData.players[editingSlot].name;
    
    // Update player
    tournamentData.players[editingSlot].name = newName;
    
    // Update bracket positions with new name
    updatePlayerNameInBracket(oldName, newName);
    
    saveTournamentData();
    updateUI();
    closeEditModal();
    showNotification(`Player updated successfully!`, 'success');
}

function updatePlayerNameInBracket(oldName, newName) {
    // Update all bracket positions that had the old name
    for (const bracketId in tournamentData.bracket) {
        if (tournamentData.bracket[bracketId] === oldName) {
            tournamentData.bracket[bracketId] = newName;
        }
    }
    
    // Update champion if it was this player
    if (tournamentData.champion === oldName) {
        tournamentData.champion = newName;
    }
}

function deletePlayer(slotNumber) {
    const player = tournamentData.players[slotNumber];
    if (!player) return;
    
    const playerName = player.name;
    delete tournamentData.players[slotNumber];
    
    // Clear any bracket positions that had this player
    clearPlayerFromBracket(playerName);
    
    // Clear the match winner if this player was in a Round 1 match
    const matchNumber = Math.ceil(slotNumber / 2);
    if (tournamentData.winners[matchNumber]) {
        delete tournamentData.winners[matchNumber];
    }
    
    saveTournamentData();
    updateUI();
    populateAdminList();
    showNotification(`${playerName} has been removed.`, 'info');
}

function clearPlayerFromBracket(playerName) {
    // Remove player from all bracket positions
    for (const bracketId in tournamentData.bracket) {
        if (tournamentData.bracket[bracketId] === playerName) {
            delete tournamentData.bracket[bracketId];
            
            // Also clear any match where this bracket position was the winner
            const matchForBracket = getMatchForBracketPosition(bracketId);
            if (matchForBracket && tournamentData.winners[matchForBracket]) {
                delete tournamentData.winners[matchForBracket];
            }
        }
    }
    
    // Clear champion if it was this player
    if (tournamentData.champion === playerName) {
        tournamentData.champion = null;
    }
    
    // Cascade: clear any downstream bracket positions that depended on removed positions
    cascadeClearBracket();
}

function getMatchForBracketPosition(bracketId) {
    // Find which match this bracket position belongs to
    const bracketToMatch = {
        'q1-a': 9, 'q1-b': 9,
        'q2-a': 10, 'q2-b': 10,
        'q3-a': 11, 'q3-b': 11,
        'q4-a': 12, 'q4-b': 12,
        's1-a': 13, 's1-b': 13,
        's2-a': 14, 's2-b': 14,
        'f1-a': 15, 'f1-b': 15
    };
    return bracketToMatch[bracketId];
}

function cascadeClearBracket() {
    // Check each bracket position and clear if its source match has no winner
    const dependencies = {
        // Quarterfinal positions depend on Round 1 matches
        'q1-a': 1, 'q1-b': 2, 'q2-a': 3, 'q2-b': 4,
        'q3-a': 5, 'q3-b': 6, 'q4-a': 7, 'q4-b': 8,
        // Semifinal positions depend on Quarterfinal matches
        's1-a': 9, 's1-b': 10, 's2-a': 11, 's2-b': 12,
        // Final positions depend on Semifinal matches
        'f1-a': 13, 'f1-b': 14
    };
    
    let changed = true;
    while (changed) {
        changed = false;
        for (const bracketId in dependencies) {
            const sourceMatch = dependencies[bracketId];
            // If source match has no winner, clear this bracket position
            if (!tournamentData.winners[sourceMatch] && tournamentData.bracket[bracketId]) {
                delete tournamentData.bracket[bracketId];
                
                // Also clear winner of match this position is in
                const matchForBracket = getMatchForBracketPosition(bracketId);
                if (matchForBracket && tournamentData.winners[matchForBracket]) {
                    delete tournamentData.winners[matchForBracket];
                }
                changed = true;
            }
        }
    }
    
    // Clear champion if finals winner is gone
    if (!tournamentData.winners[15]) {
        tournamentData.champion = null;
    }
}

// Close admin modal on backdrop click
document.getElementById('adminModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'adminModal') {
        closeAdminPanel();
    }
});

document.getElementById('editPlayerModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'editPlayerModal') {
        closeEditModal();
    }
});

// ===== CONSOLE ADMIN FUNCTIONS =====
window.removePlayer = function(slotNumber) {
    deletePlayer(slotNumber);
};

window.listPlayers = function() {
    console.log('Current Tournament Players:');
    console.log('===========================');
    for (let i = 1; i <= 16; i++) {
        const player = tournamentData.players[i];
        if (player) {
            console.log(`Slot ${i}: ${player.name}`);
        } else {
            console.log(`Slot ${i}: [OPEN]`);
        }
    }
    console.log('===========================');
    console.log(`Total Players: ${Object.keys(tournamentData.players).length}/16`);
};

console.log('%c🎮 SmashArena Tournament System', 'font-size: 20px; font-weight: bold; color: #ff6b35;');
console.log('%cAdmin Commands:', 'font-size: 14px; color: #4cc9f0;');
console.log('  resetTournament() - Reset the entire tournament');
console.log('  removePlayer(slot) - Remove player from specific slot');
console.log('  listPlayers() - List all registered players');

