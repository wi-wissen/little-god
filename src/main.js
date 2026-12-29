import { createApp } from 'vue';
import './styles/main.css';
import './ui/side.js';
import { BRAND } from './brand.js';
import { I18nPlugin, i18n } from './i18n/index.js';
import { audio } from './audio/bus.js';
import { Player } from './audio/player.js';

audio.player = new Player();
document.title = BRAND.name;
document.documentElement.lang = i18n.lang;
// The world editor (?editor=1) is a root of its own and brings the game along for trying out
const editor = async () => { await (await import('./sim/scripting/machine.js')).loadMachine(); return import('./ui/editor/EditorRoot.vue'); };
const root = new URLSearchParams(location.search).get('editor') === '1' ? editor() : import('./ui/App.vue');
root.then((m) => createApp(m.default).use(I18nPlugin).mount('#app'));
