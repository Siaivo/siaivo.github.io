import Achievements from '../../../core/account/achievements'
import Storage from '../../../core/storage/storage'
import Select from '../../../interaction/select'
import Lang from '../../../core/lang'

function achievementsOff() {
    return !window.lampa_settings || !window.lampa_settings.siaivo_achievements || window.lampa_settings.siaivo_achievements === 'off'
}

if (achievementsOff()) {
    const noop = function () {}

    Achievements.init = noop
    Achievements.event = noop
    Achievements.finish = noop
    Achievements.flush = noop
    Achievements.receive = noop

    Achievements.list = function (call) {
        if (typeof call === 'function') {
            call({ achievements: [], unlocked: 0, total: 0 })
        }
    }

    Achievements.friend = function (id, call, error) {
        if (typeof error === 'function') error({ decode_code: 403 })
    }

    // Upstream adds "Мої досягнення" to the profile selector unconditionally.
    const originalShow = Select.show

    Select.show = function (params) {
        if (params && Array.isArray(params.items)) {
            const label = Lang.translate('achievements_open')

            params.items = params.items.filter((item) => !item || item.title !== label)
        }

        return originalShow.call(this, params)
    }

    const clearQueue = function () {
        try {
            Storage.set('account_achievements_queue', { owner: '', queue: {} }, true)
        }
        catch (e) {}
    }

    const ready = function () {
        if (window.Lampa && Lampa.Listener) {
            Lampa.Listener.follow('app', (event) => {
                if (event.type === 'ready') clearQueue()
            })
        }
    }

    ready()
}
