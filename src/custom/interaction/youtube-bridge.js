import Tube from '../../interaction/player/video/tube'
import OriginalYouTube from '../../interaction/player/youtube'
import html from './youtube-bridge-html'

// Усі зміни форку мають жити в src/custom: public/youtube.html не чіпаємо.
// Підсовуємо плеєру виправлену копію bridge-сторінки як blob: URL.
// Query-параметри передаємо через name iframe, бо blob: URL будуємо без них.

let bridge_url = null

function getBridgeUrl(){
    if(!bridge_url && typeof Blob !== 'undefined' && window.URL && typeof window.URL.createObjectURL === 'function'){
        bridge_url = window.URL.createObjectURL(new Blob([html], { type: 'text/html' }))
    }

    return bridge_url
}

function replaceFrameSource(video){
    let frame = video.querySelector('.player-video__youtube-bridge-frame')

    if(!frame) return

    let source = frame.getAttribute('src') || ''

    if(source.indexOf('blob:') === 0) return

    let url = getBridgeUrl()

    if(!url) return

    let query = source.indexOf('?') > -1 ? source.slice(source.indexOf('?')) : ''

    frame.name = query
    frame.src = url
}

function YouTubeBridge(call_video){
    return OriginalYouTube(function(video){
        let load = video.load

        video.load = function(){
            load.apply(video, arguments)

            replaceFrameSource(video)
        }

        call_video(video)
    })
}

let register = Tube.register

Tube.register = function(params){
    if(params && params.name === 'YouTube' && params.create === OriginalYouTube){
        params.create = YouTubeBridge
    }

    return register.call(Tube, params)
}
