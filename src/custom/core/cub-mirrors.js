// Remote CUB mirror list for the fork.
// We don't keep the active list hardcoded in the app: the list is fetched from our Hub JSON,
// cached in localStorage, and consumed by the core Manifest/Mirrors/Hosts logic.

const REMOTE_URL = 'https://raw.githubusercontent.com/Siaivo/Hub/refs/heads/main/data/cub-mirrors.json'
const CACHE_KEY = 'cub_mirrors_remote'
const CACHE_TTL = 1000 * 60 * 60 * 24

function normalizeMirrors(list) {
    if (!Array.isArray(list)) return []

    const seen = {}
    const result = []

    list.forEach((value) => {
        if (typeof value !== 'string') return

        value = value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/+$/, '')

        if (!value || seen[value] || !/^[a-z0-9.-]+$/.test(value)) return

        seen[value] = true
        result.push(value)
    })

    return result
}

function readCache() {
    try {
        const raw = localStorage.getItem(CACHE_KEY)
        if (!raw) return null

        const data = JSON.parse(raw)
        const mirrors = normalizeMirrors(data && data.mirrors)

        if (!mirrors.length) return null

        return { time: parseInt(data.time) || 0, mirrors }
    }
    catch (e) {
        return null
    }
}

function writeCache(mirrors) {
    try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), mirrors }))
    }
    catch (e) {}
}

function isMirrorFixed() {
    try {
        return localStorage.getItem('developer_enabled') === 'true'
            && localStorage.getItem('cub_mirror_mode') === 'fixed'
    }
    catch (e) {
        return false
    }
}

function applyMirrors(mirrors) {
    mirrors = normalizeMirrors(mirrors)

    if (!mirrors.length) return

    try {
        // Upstream Manifest.cub_mirrors prepends its own fallback list and appends this value.
        localStorage.setItem('cub_mirrors', JSON.stringify(mirrors))
    }
    catch (e) {
        return
    }

    if (isMirrorFixed()) return

    try {
        const prefer = localStorage.getItem('cub_domain_prefer') || ''
        const target = prefer && mirrors.indexOf(prefer) > -1 ? prefer : mirrors[0]
        const alive = localStorage.getItem('cub_alive') || ''

        localStorage.setItem('cub_domain', target)

        if (!alive || alive.indexOf(target) === -1) {
            localStorage.setItem('cub_alive', 'https://' + target)
        }
    }
    catch (e) {}
}

function fetchMirrors() {
    if (typeof XMLHttpRequest === 'undefined') return

    try {
        const xhr = new XMLHttpRequest()

        xhr.open('GET', REMOTE_URL + '?t=' + Date.now(), true)
        xhr.timeout = 5000
        xhr.onload = function () {
            if (xhr.status < 200 || xhr.status >= 300) return

            try {
                const data = JSON.parse(xhr.responseText)
                const mirrors = normalizeMirrors(Array.isArray(data) ? data : data && data.mirrors)

                if (!mirrors.length) return

                writeCache(mirrors)
                applyMirrors(mirrors)
            }
            catch (e) {}
        }
        xhr.onerror = function () {}
        xhr.ontimeout = function () {}
        xhr.send()
    }
    catch (e) {}
}

const cached = readCache()

if (cached) {
    applyMirrors(cached.mirrors)
}

if (!cached || Date.now() - cached.time > CACHE_TTL) {
    fetchMirrors()
}
