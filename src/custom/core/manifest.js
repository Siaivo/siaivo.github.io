import Manifest from '../../core/manifest'

const manifestData = {
    author: 'Siaivo',
    storeUrl: 'https://raw.githubusercontent.com/Siaivo/Hub/refs/heads/main/data/base.json',
    github: 'https://github.com/Siaivo/siaivo.github.io',
    patch_version: 53,
    cub_site: 'cub.red',
    apk_link_download: 'https://github.com/lampa-app/LAMPA/releases/download/v1.12.3/app-lite-release.apk'
}
// NOTE: апстрім перетворив cub_site на getter без setter (залежить від window.vpn_region).
// Пряме присвоєння в getter-only властивість кидає TypeError, тому cub_site перевизначаємо через defineProperty.

function applyManifestData() {
    Object.keys(manifestData).forEach((key) => {
        if (key === 'cub_site') {
            // Апстрім тримає cub_site як getter без setter — перевизначаємо через defineProperty,
            // інакше пряме присвоєння кине TypeError і обірве весь цикл.
            Object.defineProperty(Manifest, 'cub_site', {
                value: manifestData[key],
                writable: true,
                configurable: true
            })

            return
        }

        Manifest[key] = manifestData[key]
    })

    if (typeof manifestData.patch_version === 'number') {
        const patch = manifestData.patch_version
        Manifest.app_version = Manifest.app_version + '.' + patch
        Manifest.css_version = Manifest.css_version + '.' + patch
    }
}

function upstreamDigital(version) {
    return parseInt(String(version).split('.').slice(0, 3).join(''))
}

// Плагіни порівнюють app_digital з числами оригінальної Лампи (>= 300), а патч робить 33841 замість 338.
// В апстрімі app_digital — неконфігуровний getter, тому плагінам віддаємо нащадка Manifest з власними digital.
// window.Lampa створюється в initClass() пізніше за цей модуль — підміняємо Manifest у момент присвоєння.
function applyPluginManifest() {
    const pluginManifest = Object.create(Manifest, {
        app_digital: { get: () => upstreamDigital(Manifest.app_version) },
        css_digital: { get: () => upstreamDigital(Manifest.css_version) }
    })

    let lampa = window.Lampa

    Object.defineProperty(window, 'Lampa', {
        configurable: true,
        enumerable: true,
        get: () => lampa,
        set: (value) => {
            if (value && value.Manifest === Manifest) {
                value.Manifest = pluginManifest
            }

            lampa = value
        }
    })
}

applyManifestData()
applyPluginManifest()

export default Manifest
