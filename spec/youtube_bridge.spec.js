import vm from 'node:vm'
import {expect, suite, test} from 'vitest'
import html from '../src/custom/interaction/youtube-bridge-html'

const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]

for (const cached of [false, true]) {
    for (let launch = 0; launch < 3; launch++) {
        test(`YouTube bridge: cached=${cached}, launch=${launch}`, () => {
            const messages = []
            const timers = new Set()
            const listeners = new Map()
            const readyCallbacks = []
            const bridgeId = `qa${launch}`
            let creates = 0
            let destroyed = 0
            let onReady

            const context = vm.createContext({
                name: `?bridgeId=${bridgeId}&videoId=aqz-KE-bpKQ`,
                location: {
                    href: 'blob:https://example.com/youtube.html',
                    origin: 'https://example.com',
                },
                parent: { postMessage: message => messages.push(message) },
                document: { getElementById: () => ({ style: {} }) },
                setInterval(callback) { timers.add(callback); return callback },
                clearInterval(callback) { timers.delete(callback) },
                addEventListener(type, callback) { listeners.set(type, callback) },
                innerWidth: 1280,
                innerHeight: 720,
            })

            context.window = context

            const apiReady = () => {
                context.YT.loaded = 1
                context.YT.Player = function (_element, options) {
                    creates++
                    onReady = options.events.onReady
                    return {
                        getCurrentTime: () => 1,
                        getDuration: () => 60,
                        getPlayerState: () => 1,
                        destroy() { destroyed++ },
                    }
                }
                context.onYouTubeIframeAPIReady?.()
                for (const callback of readyCallbacks) callback()
            }

            for (const [, attributes, source] of scripts) {
                if (/src=/.test(attributes)) {
                    expect(attributes).toMatch(/youtube\.com\/iframe_api/)
                    context.YT = {
                        loaded: 0,
                        ready(callback) {
                            if (this.loaded) callback()
                            else readyCallbacks.push(callback)
                        },
                    }
                    if (cached) apiReady()
                } else {
                    vm.runInContext(source, context)
                }
            }

            if (!cached) apiReady()

            expect(creates).toBe(1)
            expect(context.player).toBeTruthy()
            onReady()
            expect(messages.some(message => message.type === 'ready')).toBe(true)
            expect(timers.size).toBe(1)
            listeners.get('message')({ data: { bridgeId, type: 'destroy', data: {} } })
            expect(destroyed).toBe(1)
            expect(context.player).toBe(null)
            expect(timers.size).toBe(0)
        })
    }
}
