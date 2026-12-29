// Only what the program really does: src/game/saves.js, src/ui/settings.js, src/i18n, site/main.js; with a server src/net and docs of the server.
export default {
  en: {
    title: '{name} – Privacy', description: 'What {name} stores (little), where (with you) and what it sends (nothing without need).', h: 'What we know about you: next to nothing',
    p: 'There are no cookies, no trackers, no advertising and no statistics. Pages, game, fonts and pictures all come from this address; nothing is fetched from anywhere else.',
    'device.h': 'What stays on your device', 'device.p': 'The browser keeps this for us. It does not leave your device, and you can delete it at any time with the website data of your browser.',
    'device.list': ['your saved games', 'your settings: language, graphics, text size and the like', 'the language you chose on this website'],
    'host.h': 'What the web server sees', 'host.p': 'To deliver a page, every web server needs your IP address and sees which file was asked for and with which browser. That is technically necessary (Art. 6 (1) f GDPR). How long the provider keeps such records depends on the provider: {host}.', 'host.none': 'ask whoever runs this site',
    'rooms.h': 'If you play together', 'rooms.p': 'Then your browser connects to our game server, which has to know your IP address for as long as the connection lasts. It passes on what the game needs: the room code, the name and creature you chose, and your moves. Accounts are optional and work with a passkey: the server gets a public key, never a password, a fingerprint or a face. Saved games you store there are kept for 180 days after they were last used and are then deleted.',
    'rights.h': 'Your rights', 'rights.p': 'You may ask what is stored about you, have it corrected or deleted, object to its use and complain to a data protection authority.', 'rights.contact': 'How to reach us is in the legal notice.',
  },
  de: {
    title: '{name} – Datenschutz', description: 'Was {name} speichert (wenig), wo (bei dir) und was es verschickt (nichts ohne Grund).', h: 'Was wir über dich wissen: so gut wie nichts',
    p: 'Es gibt keine Cookies, keine Tracker, keine Werbung und keine Statistik. Seiten, Spiel, Schriften und Bilder kommen alle von dieser Adresse; von woanders wird nichts geladen.',
    'device.h': 'Was auf deinem Gerät bleibt', 'device.p': 'Das hebt dein Browser für uns auf. Es verlässt dein Gerät nicht, und du kannst es jederzeit mit den Websitedaten in deinem Browser löschen.',
    'device.list': ['deine Spielstände', 'deine Einstellungen: Sprache, Grafik, Schriftgröße und Ähnliches', 'die Sprache, die du auf dieser Website gewählt hast'],
    'host.h': 'Was der Webserver sieht', 'host.p': 'Um eine Seite auszuliefern, braucht jeder Webserver deine IP-Adresse und sieht, welche Datei mit welchem Browser abgerufen wurde. Das ist technisch notwendig (Art. 6 Abs. 1 lit. f DSGVO). Wie lange solche Protokolle aufbewahrt werden, bestimmt der Anbieter: {host}.', 'host.none': 'frag, wer diese Seite betreibt',
    'rooms.h': 'Wenn ihr zusammen spielt', 'rooms.p': 'Dann verbindet sich dein Browser mit unserem Spielserver, der dafür deine IP-Adresse kennen muss, solange die Verbindung besteht. Er reicht weiter, was das Spiel braucht: Raumcode, dein gewählter Name, deine Kreatur und deine Züge. Ein Konto ist freiwillig und läuft über einen Passkey: Der Server bekommt einen öffentlichen Schlüssel, nie ein Passwort, einen Fingerabdruck oder ein Gesicht. Spielstände, die du dort ablegst, werden 180 Tage nach der letzten Nutzung gelöscht.',
    'rights.h': 'Deine Rechte', 'rights.p': 'Du kannst Auskunft verlangen, Daten berichtigen oder löschen lassen, der Nutzung widersprechen und dich bei einer Datenschutzbehörde beschweren.', 'rights.contact': 'Wie du uns erreichst, steht im Impressum.',
  },
};
