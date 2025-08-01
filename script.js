const API_URL = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1&sparkline=false";

// Elementos HTML
const criptoList = document.getElementById('criptoList');
const refreshBtn = document.getElementById('refreshBtn');
const updateTime = document.getElementById('updateTime');
const addAlertBtn = document.getElementById('addAlertBtn');
const alertsList = document.getElementById('alertsList');

// Almacenar alertas
let alerts = JSON.parse(localStorage.getItem('cryptoAlerts')) || [];

// Obtener datos de criptomonedas
async function getCriptoData() {
    try {
        const response = await fetch(API_URL);
        const data = await response.json();
        displayCriptos(data);
        updateTime.textContent = new Date().toLocaleTimeString();
        checkAlerts(data);
    } catch (error) {
        criptoList.innerHTML = "<p>⚠️ Error cargando datos. Intenta de nuevo...</p>";
    }
}

// Mostrar las criptomonedas en cuadritos pequeños
function displayCriptos(coins) {
    criptoList.innerHTML = '';
    coins.forEach(coin => {
        const changeClass = coin.price_change_percentage_24h >= 0 ? 'positive' : 'negative';
        const card = document.createElement('div');
        card.className = 'cripto-card';
        card.innerHTML = `
            <img src="${coin.image}" alt="${coin.name}" loading="lazy">
            <div class="cripto-name">${coin.symbol.toUpperCase()}</div>
            <div class="cripto-price">$${coin.current_price.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
            <div class="cripto-change ${changeClass}">${coin.price_change_percentage_24h.toFixed(2)}%</div>
        `;
        criptoList.appendChild(card);
    });
}

// Mostrar alertas activas
function displayAlerts() {
    alertsList.innerHTML = '';
    
    alerts.forEach((alert, index) => {
        const alertItem = document.createElement('li');
        alertItem.className = 'alert-item';
        if (alert.triggered) alertItem.classList.add('triggered');
        
        alertItem.innerHTML = `
            <div>
                <strong>${alert.cryptoName}</strong>
                <div>${alert.condition === 'above' ? '>' : '<'} $${alert.targetPrice.toFixed(2)}</div>
                <small>Estado: ${alert.triggered ? '¡ACTIVADA!' : 'Vigilando...'}</small>
            </div>
            <button class="delete-btn" data-index="${index}">×</button>
        `;
        alertsList.appendChild(alertItem);
    });
    
    // Agregar event listeners a los botones de eliminar
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = e.target.dataset.index;
            alerts.splice(index, 1);
            localStorage.setItem('cryptoAlerts', JSON.stringify(alerts));
            displayAlerts();
        });
    });
}

// Verificar si se disparan alertas
function checkAlerts(coins) {
    let triggered = false;
    
    alerts.forEach(alert => {
        if (alert.triggered) return;
        
        const coin = coins.find(c => c.id === alert.cryptoId);
        if (!coin) return;
        
        const currentPrice = coin.current_price;
        const shouldTrigger = 
            (alert.condition === 'above' && currentPrice > alert.targetPrice) ||
            (alert.condition === 'below' && currentPrice < alert.targetPrice);
        
        if (shouldTrigger) {
            alert.triggered = true;
            triggered = true;
            showNotification(`🚨 ¡ALERTA! ${alert.cryptoName} ${alert.condition === 'above' ? 'superó' : 'cayó bajo'} $${alert.targetPrice.toFixed(2)}`);
        }
    });
    
    if (triggered) {
        localStorage.setItem('cryptoAlerts', JSON.stringify(alerts));
        displayAlerts();
    }
}

// Mostrar notificación
function showNotification(message) {
    // Eliminar notificaciones anteriores
    document.querySelectorAll('.notification').forEach(el => el.remove());
    
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Eliminar después de 5 segundos
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

// Agregar nueva alerta
addAlertBtn.addEventListener('click', () => {
    const cryptoSelect = document.getElementById('cryptoSelect');
    const conditionSelect = document.getElementById('conditionSelect');
    const targetPrice = parseFloat(document.getElementById('targetPrice').value);
    
    if (!targetPrice || isNaN(targetPrice)) {
        showNotification('⚠️ Por favor ingresa un precio válido');
        return;
    }
    
    const cryptoId = cryptoSelect.value;
    const cryptoName = cryptoSelect.options[cryptoSelect.selectedIndex].text;
    
    // Verificar si ya existe una alerta igual
    const exists = alerts.some(alert => 
        alert.cryptoId === cryptoId && 
        alert.condition === conditionSelect.value &&
        alert.targetPrice === targetPrice
    );
    
    if (exists) {
        showNotification('⚠️ Ya tienes una alerta idéntica para esta cripto');
        return;
    }
    
    alerts.push({
        cryptoId,
        cryptoName,
        condition: conditionSelect.value,
        targetPrice,
        triggered: false
    });
    
    localStorage.setItem('cryptoAlerts', JSON.stringify(alerts));
    displayAlerts();
    showNotification(`✅ Alerta creada para ${cryptoName}`);
    
    // Limpiar formulario
    document.getElementById('targetPrice').value = '';
});

// Botón de actualización
refreshBtn.addEventListener('click', getCriptoData);

// Iniciar
getCriptoData();
displayAlerts();

// Actualizar automáticamente cada 60 segundos
setInterval(getCriptoData, 60000);

// Registrar Service Worker para funcionalidad offline
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js')
    .then(reg => console.log('Service Worker registrado'))
    .catch(err => console.log('Error registrando SW:', err));
}