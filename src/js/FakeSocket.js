// src/FakeSocket.js

export class FakeSocket {
    constructor() {
        this.listeners = []; // Lista funkcji, które nasłuchują (Pattern Observer)
        this.interval = null;
    }

    // Metoda do podpinania się (używa jej Programista B)
    // np. socket.on('ghost_action', (data) => { ... })
    on(event, callback) {
        this.listeners.push({ event, callback });
    }

    // Start symulacji ruchu sieciowego
    start() {
        if (this.interval) clearInterval(this.interval);

        console.log('SOCKET: Connecting to fake server...');

        // Co 600ms - 1200ms generuj zdarzenie
        this.interval = setInterval(() => {
            // Generujemy losowe dane "innego gracza"
            const mockData = {
                x: Math.floor(Math.random() * 10),
                y: Math.floor(Math.random() * 10),
                // 90% szans że ktoś kopie, 10% że ktoś zginął
                action: Math.random() > 0.9 ? 'DEATH' : 'SCAN',
                playerId: 'User_' + Math.floor(Math.random() * 9999),
            };

            // Wyślij info do nasłuchujących
            this._emit('remote_player_action', mockData);
        }, 800);
    }

    // Stop symulacji (np. przy Game Over)
    stop() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    }

    // Prywatna metoda do wysyłania eventów
    _emit(event, data) {
        this.listeners.forEach(listener => {
            if (listener.event === event) {
                listener.callback(data);
            }
        });
    }
}
