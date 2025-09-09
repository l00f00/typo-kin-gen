import sqlite3
import os

DB = 'presets.db'
PREP = [
    ('Fast Car - Tracy Chapman', 'Testo non incluso per motivi di copyright. Incolla il testo qui o premi Modifica per aggiungerlo.'),
    ('Vermilion Pt.2 - Slipknot', 'Testo non incluso per motivi di copyright. Incolla il testo qui o premi Modifica per aggiungerlo.'),
    ('Iris - Goo Goo Dolls', 'Testo non incluso per motivi di copyright. Incolla il testo qui o premi Modifica per aggiungerlo.')
]

def main():
    conn = sqlite3.connect(DB)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS songs (
        id INTEGER PRIMARY KEY,
        title TEXT UNIQUE,
        content TEXT
    )''')
    for title, content in PREP:
        c.execute('INSERT OR IGNORE INTO songs (title, content) VALUES (?, ?)', (title, content))
    conn.commit()
    conn.close()
    print('Songs table created/updated')

if __name__ == '__main__':
    main()
