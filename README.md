# Generatore di Tipografia Cinetica — Prima iterazione

Istruzioni rapide per eseguire l'app Flask (Windows PowerShell):

1. Apri il terminale e vai nella cartella del progetto:

```powershell
cd C:\Users\luca.bartolo\Documents\pytest
```

2. Attiva il venv e installa dipendenze (se non già fatto):

```powershell
.\venv\Scripts\Activate
pip install -r requirements.txt
```

3. Avvia l'app:

```powershell
python venv\app.py
```

Apri il browser su http://127.0.0.1:5000

Note su roadmap a due iterazioni:
- Iterazione 1 (questa): UI responsive, 4 effetti (wave, scatter, typewriter, rotate3d), overlay full-page.
- Iterazione 2 (next): migliorare performance, aggiungere controllo timing/easing per ciascun effetto, transizioni di background, e opzione per esportare come GIF/video.

## run
cmd
cd C:\Users\luca.bartolo\Documents\pytest
.\venv\Scripts\python.exe venv\app.py