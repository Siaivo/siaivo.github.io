import Lang from '../../core/lang'
import Storage from '../../core/storage/storage'
import Controller from '../../core/controller'
import Bar from '../../interaction/keyboard/bar'
import Display from '../../interaction/keyboard/display'
import Search from '../../interaction/search/global'
import SettingsApi from '../../interaction/settings/api'

// Ядро показує мікрофон у system/integrate клавіатурі лише на TV, а в lampa-клавіатурі
// вже має власну кнопку .search__mic у барі. Наш хук додає мікрофон тільки для system-клавіатури
// на non-TV пристроях (телефон, браузер, десктоп), використовуючи нативний keyboard.voice().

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
        uk: 'Показувати мікрофон у системній клавіатурі там, де ядро його не показує',
        en: 'Show the microphone in the system keyboard where the core hides it',
        be: 'Паказваць мікрафон у сістэмнай клавіятуры там, дзе ядро яго не паказвае',
        zh: '在系统键盘上显示内核默认隐藏的麦克风',
        pt: 'Mostrar o microfone no teclado do sistema onde o núcleo o oculta',
        bg: 'Показване на микрофона в системната клавиатура, където ядрото го скрива',
        he: 'הצגת המיקרופון במקלדת המערכת היכן שהליבה מסתירה אותו',
        cs: 'Zobrazit mikrofon v systémové klávesnici tam, kde ho jádro skrývá',
        ro: 'Afișează microfonul în tastatura sistemului acolo unde nucleul îl ascunde',
        fr: 'Afficher le micro dans le clavier système là où le noyau le masque',
        pl: 'Pokazuj mikrofon w klawiaturze systemowej tam, gdzie rdzeń go ukrywa',
        ru: 'Показывать микрофон в системной клавиатуре там, где ядро его скрывает'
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

const originalBarCreate = Bar.create

Bar.create = function (html, keyboard, params) {
    originalBarCreate.apply(Bar, arguments)

    if (html && html.find && html.find('.search-box').length) {
        searchKeyboard = keyboard
    }
}

Search.listener.follow('open', () => {
    const keyboard = searchKeyboard

    if (!keyboard || !Storage.field('keyboard_mic_force')) return
    if (!keyboard.system() || !keyboard.hasVoice()) return

    const box = document.querySelector('.search__keypad .simple-keyboard')
    const input = box && box.querySelector('.simple-keyboard-input')

    if (!box || !input) return
    if (box.querySelector('.simple-keyboard-mic')) return
    if (document.querySelector('.search__mic')) return

    const mic = $('<div class="selector simple-keyboard-mic">' + Display.icons.mic + '</div>')

    mic.on('hover:enter', () => keyboard.voice())

    keyboard.listener.follow('voice', (event) => {
        mic.toggleClass('record', !!(event && event.record))
    })

    box.classList.add('simple-keyboard--with-mic')
    box.insertBefore(mic[0], input)

    Controller.collectionAppend(mic)
})
