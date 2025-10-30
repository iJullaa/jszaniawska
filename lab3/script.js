document.addEventListener('DOMContentLoaded', () => {
    const PUZZLE_DIMENSION = 4;
    const PUZZLE_SIZE = 400;
    const PIECE_SIZE = PUZZLE_SIZE / PUZZLE_DIMENSION;

    const locateBtn = document.getElementById('locate-btn');
    const createPuzzleBtn = document.getElementById('create-puzzle-btn');
    const puzzleSourceContainer = document.getElementById('puzzle-source');
    const puzzleBoardContainer = document.getElementById('puzzle-board');

    const map = L.map('map').setView([52.237, 21.017], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap'
    }).addTo(map);
    let userMarker = null;

    const handleGeolocation = () => {
        if (!navigator.geolocation) {
            alert("Twoja przeglądarka nie wspiera geolokalizacji.");
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                const userCoords = [latitude, longitude];
                map.setView(userCoords, 16);
                if (userMarker) {
                    userMarker.setLatLng(userCoords);
                } else {
                    userMarker = L.marker(userCoords).addTo(map);
                }
                userMarker.bindPopup("<b>Jesteś tutaj!</b>").openPopup();
            },
            () => {
                alert("Nie udało się uzyskać Twojej lokalizacji. Sprawdź uprawnienia w przeglądarce.");
            }
        );
    };

    const handleCreatePuzzles = () => {
        createPuzzleBtn.disabled = true;
        createPuzzleBtn.textContent = 'Generowanie...';

        leafletImage(map, (err, canvas) => {
            if (err) {
                alert("Wystąpił błąd podczas tworzenia obrazu mapy.");
                createPuzzleBtn.disabled = false;
                createPuzzleBtn.textContent = 'Utwórz puzzle z tego widoku';
                return;
            }

            puzzleSourceContainer.innerHTML = '';
            puzzleBoardContainer.innerHTML = '';
            const pieces = [];

            for (let i = 0; i < PUZZLE_DIMENSION * PUZZLE_DIMENSION; i++) {
                const row = Math.floor(i / PUZZLE_DIMENSION);
                const col = i % PUZZLE_DIMENSION;

                const piece = document.createElement('div');
                piece.id = `piece-${i}`;
                piece.className = 'puzzle-piece';
                piece.draggable = true;
                piece.style.backgroundImage = `url(${canvas.toDataURL()})`;
                piece.style.backgroundSize = `${PUZZLE_SIZE}px ${PUZZLE_SIZE}px`;
                piece.style.backgroundPosition = `-${col * PIECE_SIZE}px -${row * PIECE_SIZE}px`;
                pieces.push(piece);
                
                const slot = document.createElement('div');
                slot.id = `slot-${i}`;
                slot.className = 'puzzle-slot';
                puzzleBoardContainer.appendChild(slot);
            }

            pieces.sort(() => Math.random() - 0.5);
            pieces.forEach(p => puzzleSourceContainer.appendChild(p));

            addDragAndDropListeners();
            createPuzzleBtn.disabled = false;
            createPuzzleBtn.textContent = 'Utwórz puzzle z tego widoku';
        });
    };
    
    const addDragAndDropListeners = () => {
        const pieces = document.querySelectorAll('.puzzle-piece');
        const slots = document.querySelectorAll('.puzzle-slot');

        pieces.forEach(piece => {
            piece.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', e.target.id);
            });
        });

        puzzleSourceContainer.addEventListener('dragover', (e) => e.preventDefault());
        puzzleSourceContainer.addEventListener('drop', (e) => {
            e.preventDefault();
            const pieceId = e.dataTransfer.getData('text/plain');
            const piece = document.getElementById(pieceId);
            piece.classList.remove('correct');
            puzzleSourceContainer.appendChild(piece);
        });

        slots.forEach(slot => {
            slot.addEventListener('dragover', (e) => e.preventDefault());

            slot.addEventListener('drop', (e) => {
                e.preventDefault();
                const pieceId = e.dataTransfer.getData('text/plain');
                const piece = document.getElementById(pieceId);
                const targetSlot = e.target;

                if (targetSlot.classList.contains('puzzle-slot') && !targetSlot.hasChildNodes()) {
                    targetSlot.appendChild(piece);

                    const pieceIndex = parseInt(piece.id.split('-')[1]);
                    const slotIndex = parseInt(targetSlot.id.split('-')[1]);

                    if (pieceIndex === slotIndex) {
                        piece.classList.add('correct');
                    } else {
                        piece.classList.remove('correct');
                    }

                    checkWinCondition();
                }
            });
        });
    };

    const checkWinCondition = () => {
        const correctPieces = document.querySelectorAll('.puzzle-piece.correct').length;
        const totalPieces = PUZZLE_DIMENSION * PUZZLE_DIMENSION;
        
        console.log(`Sprawdzam warunek wygranej. Poprawne puzzle: ${correctPieces}/${totalPieces}`);

        if (correctPieces === totalPieces) {
            console.log("GRATULACJE! Warunek wygranej spełniony. Wywołuję powiadomienie.");
            showWinNotification();
        }
    };

    const showWinNotification = () => {
        const message = "Gratulacje! Udało Ci się ułożyć mapę!";
        
        if ('Notification' in window && Notification.permission === 'granted') {
            console.log("Uprawnienia do powiadomień przyznane. Wyświetlam natywne powiadomienie.");
            new Notification('Zwycięstwo!', { body: message });
        } else {
            console.log("Brak uprawnień do powiadomień lub funkcja nie jest wspierana. Wyświetlam standardowy alert.");
            alert(message);
        }
    };
    
    const requestNotifications = () => {
        if ('Notification' in window && Notification.permission !== 'denied') {
            Notification.requestPermission();
        }
    };

    locateBtn.addEventListener('click', handleGeolocation);
    createPuzzleBtn.addEventListener('click', handleCreatePuzzles);
    
    requestNotifications();
});