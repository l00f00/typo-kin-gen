import sqlite3

PRESETS = [
    ('Cinematic Drift', 'depth3d', 1.2, 1.4, 'cubic-bezier(.2,.9,.3,1)', 1000, 6, -6),
    ('Fast Flip', 'flip3d', 0.7, 1.6, 'ease-in-out', 900, 0, 10),
    ('Slow RotateZ', 'rotate3d', 1.6, 1.0, 'ease-in-out', 1200, 8, 0),
    ('Staccato Scatter', 'scatter', 0.6, 2.0, 'cubic-bezier(.4,0,.2,1)', 800, 0, 0),
    ('Typewriter Dream', 'typewriter', 1.4, 1.0, 'ease-in-out', 1000, 0, 0)
]

def main():
    conn = sqlite3.connect('presets.db')
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS presets (
        id INTEGER PRIMARY KEY,
        name TEXT UNIQUE,
        effect TEXT,
        duration REAL,
        intensity REAL,
        easing TEXT,
        perspective INTEGER,
        camRX INTEGER,
        camRY INTEGER
    )''')
    for p in PRESETS:
        try:
            c.execute('INSERT OR IGNORE INTO presets (name,effect,duration,intensity,easing,perspective,camRX,camRY) VALUES (?,?,?,?,?,?,?,?)', p)
        except Exception as e:
            print('err', e)
    conn.commit()
    conn.close()
    print('Presets created')

if __name__ == '__main__':
    main()
