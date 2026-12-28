import Lang from '../../core/lang'
import Storage from '../../core/storage/storage'
import Platform from '../../core/platform'
import Controller from '../../core/controller'
import Noty from '../../interaction/noty'
import Bar from '../../interaction/keyboard/bar'
import Display from '../../interaction/keyboard/display'
import Search from '../../interaction/search/global'
import SettingsApi from '../../interaction/settings/api'

// Ядро ховає мікрофон у пошуку там, де не чекає голосу: системне поле поза TV, Electron, немає Web Speech.
// З увімкненим налаштуванням показуємо його завжди: для lampa-клавіатури кнопку малює саме ядро (Bar.create),
// бо hasVoice() каже «так», а в системне поле ставимо її самі після відкриття пошуку.

Lang.add({
    keyboard_mic_force: {
        uk: 'Голосовий пошук на всіх пристроях',
        en: 'Voice search on all devices',
        be: 'Галасавы пошук на ўсіх прыладах',
        zh: '在所有设备上启用语音搜索',
        pt: 'Pesquisa por voz em todos os dispositivos',
        bg: 'Гласово търсене на всички устройства',
        he: 'חיפוש קולי בכל המכשירים',
        cs: 'Hlasové vyhledávání na všech zařízeních',
        ro: 'Căutare vocală pe toate dispozitivele',
        fr: 'Recherche vocale sur tous les appareils',
        pl: 'Wyszukiwanie głosowe na wszystkich urządzeniach',
        ru: 'Голосовой поиск на всех устройствах'
    },
    keyboard_mic_force_descr: {
        uk: 'Показувати мікрофон у пошуку й там, де його типово немає',
        en: 'Show the microphone in search even where it is hidden by default',
        be: 'Паказваць мікрафон у пошуку і там, дзе яго звычайна няма',
        zh: '在默认隐藏麦克风的设备上也在搜索中显示',
        pt: 'Mostrar o microfone na pesquisa mesmo onde está oculto por padrão',
        bg: 'Показване на микрофона в търсенето и там, където по подразбиране го няма',
        he: 'הצגת המיקרופון בחיפוש גם היכן שהוא מוסתר כברירת מחדל',
        cs: 'Zobrazit mikrofon ve vyhledávání i tam, kde ve výchozím stavu chybí',
        ro: 'Afișează microfonul în căutare și acolo unde implicit lipsește',
        fr: 'Afficher le micro dans la recherche même là où il est masqué par défaut',
        pl: 'Pokazuj mikrofon w wyszukiwaniu także tam, gdzie domyślnie go nie ma',
        ru: 'Показывать микрофон в поиске и там, где его обычно нет'
    }
})

SettingsApi.addParam({
    component: 'more',
    param: {
        name: 'keyboard_mic_force',
        type: 'trigger',
        default: false
    },
    // назву/опис ставимо в onRender: addParams() вставляє їх у DOM без перекладу
    field: {name: '', description: ' '},
    onRender: function(item){
        item.find('.settings-param__name').text(Lang.translate('keyboard_mic_force'))
        item.find('.settings-param__descr').text(Lang.translate('keyboard_mic_force_descr'))
    }
})

let searchKeyboard = null

function force(keyboard){
    const voice = keyboard.voice
    const supported = Platform.is('android') || window.SpeechRecognition || window.webkitSpeechRecognition

    keyboard.hasVoice = () => true

    keyboard.voice = function(){
        if (supported) voice.call(keyboard)
        else Noty.show(Lang.translate('keyboard_nomic'))
    }
}

const originalBarCreate = Bar.create

Bar.create = function(html, keyboard){
    // .search__history є лише в шаблоні глобального пошуку, в уточненні та налаштуваннях його немає
    if (html.find('.search__history').length) {
        searchKeyboard = Storage.field('keyboard_mic_force') ? keyboard : null

        if (searchKeyboard) force(keyboard)
    }

    return originalBarCreate.apply(Bar, arguments)
}

// Після 'open' клавіатура вже зібрана в колекцію, тож стартовий фокус лишається на полі вводу
Search.listener.follow('open', () => {
    const keyboard = searchKeyboard

    if (!keyboard || !keyboard.system()) return

    const box = document.querySelector('.search__keypad .simple-keyboard')
    const input = box && box.querySelector('.simple-keyboard-input')

    // На TV ядро вже поставило свій мікрофон
    if (!input || box.querySelector('.simple-keyboard-mic')) return

    // Клас record під час запису ядро саме ставить на .simple-keyboard-mic
    const mic = $('<div class="selector simple-keyboard-mic">' + Display.icons.mic + '</div>')

    mic.on('hover:enter', () => keyboard.voice())

    box.classList.add('simple-keyboard--with-mic')
    box.insertBefore(mic[0], input)

    Controller.collectionAppend(mic)
})
