import { lazy, Suspense, useCallback, useEffect, useMemo, useState, useRef } from 'react'
import { ReactLenis } from 'lenis/react'
import { gsap } from 'gsap'
import Home from './pages/Home'
import { posterProjects, webProjects, motionProjects } from './data'

// Everything except the home page is split into its own chunk.
const loadAbout = () => import('./pages/About')
const loadWorks = () => import('./pages/Works')
const loadArchive = () => import('./pages/Archive')
const loadNotFound = () => import('./pages/NotFound')
const loadPosterDetail = () => import('./components/details/PosterDetail')
const loadWebDetail = () => import('./components/details/WebDetail')
const loadMotionDetail = () => import('./components/details/MotionDetail')

const About = lazy(loadAbout)
const Works = lazy(loadWorks)
const Archive = lazy(loadArchive)
const NotFound = lazy(loadNotFound)
const PosterDetail = lazy(loadPosterDetail)
const WebDetail = lazy(loadWebDetail)
const MotionDetail = lazy(loadMotionDetail)

// Page chunks to fetch while the transition curtain covers the screen, so the
// curtain never lifts onto an empty page while a chunk is still downloading.
const PAGE_LOADERS = {
    about: loadAbout,
    projects: loadWorks,
    archive: loadArchive,
    notfound: loadNotFound,
    'poster-detail': loadPosterDetail,
    'web-detail': loadWebDetail,
    'motion-detail': loadMotionDetail,
}
const PRELOAD_TIMEOUT_MS = 6000
// The curtain only plays when entering these pages.
const TRANSITION_PAGES = ['about', 'projects', 'archive']
const Menu = lazy(() => import('./components/layout/Menu'))

const SITE_TITLE = 'Lei Gabriel | Web Developer & Graphic Designer'
const PAGE_TITLES = {
    about: 'About | Lei Gabriel',
    projects: 'Works | Lei Gabriel',
    archive: 'Archive | Lei Gabriel',
}

const PAGE_DESTINATIONS = ['home', 'about', 'projects', 'archive']
const DETAIL_DESTINATIONS = ['poster-detail', 'web-detail', 'motion-detail']
const COLLECTIONS = { web: webProjects, poster: posterProjects, motion: motionProjects }
const DETAIL_TAB = { web: 0, poster: 1, motion: 2 }
const KNOWN_PATH_RE = /^\/(?:index\.html)?$/i
const PAGE_LABELS = { home: 'Home', about: 'About', projects: 'Works', archive: 'Archive', notfound: '404' }
const MEDIA_SELECTOR = 'img, video, audio, canvas, picture, source'

function safeDecode(value) {
    try {
        return decodeURIComponent(value)
    } catch {
        return value
    }
}

function hasUnknownPath() {
    return !KNOWN_PATH_RE.test(window.location.pathname)
}

function parseRoute() {
    if (hasUnknownPath()) return { page: 'notfound', project: null }

    const [section, type, id] = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
    if (!section) return { page: 'home', project: null }
    if (section === 'about') return { page: 'about', project: null }
    if (section === 'archive') return { page: 'archive', project: null }
    if (section === 'contact') return { page: 'home', project: null, contact: true }
    if (section === '404') return { page: 'notfound', project: null }
    if (section === 'works') {
        if (!type) return { page: 'projects', project: null }
        const collection = Object.prototype.hasOwnProperty.call(COLLECTIONS, type) ? COLLECTIONS[type] : null
        const found = collection && id ? collection.find((item) => String(item.id) === safeDecode(id)) : null
        if (found) return { page: `${type}-detail`, project: { ...found, type } }
        return { page: 'notfound', project: null }
    }
    return { page: 'notfound', project: null }
}

function hashForRoute(route) {
    if (route.page === 'notfound') return '#/404'
    if (route.contact) return '#/contact'
    if (DETAIL_DESTINATIONS.includes(route.page) && route.project) {
        return `#/works/${route.project.type}/${encodeURIComponent(route.project.id)}`
    }
    if (route.page === 'about') return '#/about'
    if (route.page === 'projects') return '#/works'
    if (route.page === 'archive') return '#/archive'
    return '#/'
}

export default function App() {
    const [route, setRoute] = useState(parseRoute)
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [worksTab, setWorksTab] = useState(() => DETAIL_TAB[route.project?.type] ?? null)
    const contactRef = useRef(null)
    const routeRef = useRef(route)
    const worksTabRef = useRef(worksTab)
    const lenisRef = useRef(null)
    const curtainRef = useRef(null)
    const labelRef = useRef(null)
    const transitionRef = useRef({ timeline: null, pending: null })
    const changeRouteRef = useRef(null)

    const settleRoute = useCallback((next, instant = false) => {
        const fromDetail = routeRef.current.page.endsWith('-detail')
        const stayingOnWorks = routeRef.current.page === 'projects'
        const requestedTab = next.page === 'projects' && Number.isInteger(next.tab) ? next.tab : null

        if (requestedTab !== null) setWorksTab(requestedTab)
        else if (next.page === 'projects' && !fromDetail && !stayingOnWorks) setWorksTab(null)
        else if (DETAIL_DESTINATIONS.includes(next.page) && next.project) setWorksTab(DETAIL_TAB[next.project.type] ?? null)

        routeRef.current = next
        setRoute(next)

        if (next.contact) {
            setTimeout(() => contactRef.current?.scrollIntoView({ behavior: 'smooth' }), 120)
            return
        }
        const revealTab = next.page === 'projects' && fromDetail && worksTabRef.current !== null
        if (!revealTab) {
            if (instant) {
                lenisRef.current?.lenis?.scrollTo(0, { immediate: true, force: true })
                window.scrollTo(0, 0)
            } else setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50)
        }
    }, [])

    // Page change: a dark curtain wipes up over the old page, the route swaps
    // underneath it, then the curtain lifts away to reveal the new page.
    const changeRoute = useCallback((next) => {
        const state = transitionRef.current
        const samePage = routeRef.current.page === next.page && !next.contact
        const curtain = curtainRef.current
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

        if (state.timeline) {
            state.pending = next
            return
        }
        if (samePage || next.contact || reduceMotion || !curtain || !TRANSITION_PAGES.includes(next.page)) {
            settleRoute(next)
            return
        }

        const preload = Promise.race([
            Promise.resolve(PAGE_LOADERS[next.page]?.()).catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, PRELOAD_TIMEOUT_MS)),
        ])
        const label = labelRef.current
        const title = PAGE_LABELS[next.page] || ''
        // One span per character so the title can be written out letter by letter.
        label.replaceChildren(
            ...Array.from(title).map((char) => {
                const span = document.createElement('span')
                span.textContent = char
                span.style.display = 'inline-block'
                span.style.whiteSpace = 'pre'
                return span
            })
        )
        const chars = Array.from(label.children)
        const lenis = lenisRef.current?.lenis
        lenis?.stop()

        const timeline = gsap.timeline({
            onComplete: () => {
                state.timeline = null
                lenis?.start()
                gsap.set(curtain, { visibility: 'hidden', pointerEvents: 'none' })
                if (state.pending) {
                    const queued = state.pending
                    state.pending = null
                    changeRouteRef.current?.(queued)
                }
            },
        })
        state.timeline = timeline
        timeline
            .set(curtain, { visibility: 'visible', pointerEvents: 'auto', yPercent: 100 })
            .set(chars, { opacity: 0, clipPath: 'inset(0 100% 0 0)' })
            .set(label, { opacity: 1 })
            .to(curtain, { yPercent: 0, duration: 0.65, ease: 'power4.inOut' })
            // Writing effect: each letter is wiped in left to right, one after another.
            .to(chars, { opacity: 1, clipPath: 'inset(0 0% 0 0)', duration: 0.22, ease: 'none', stagger: 0.085, clearProps: 'clipPath' }, '-=0.15')
            .call(() => {
                timeline.pause()
                preload.then(() => timeline.play())
            })
            .call(() => {
                const target = state.pending || next
                state.pending = null
                settleRoute(target, true)
            })
            .to({}, { duration: 0.3 })
            .to(label, { opacity: 0, duration: 0.3, ease: 'power1.in' })
            .to(curtain, { yPercent: -100, duration: 0.7, ease: 'power4.inOut' }, '-=0.1')
    }, [settleRoute])

    useEffect(() => {
        changeRouteRef.current = changeRoute
    }, [changeRoute])

    const navigate = useCallback((dest, data) => {
        setIsMenuOpen(false)
        let next = null
        if (PAGE_DESTINATIONS.includes(dest)) {
            next = { page: dest, project: null }
            if (dest === 'projects' && Number.isInteger(data?.tab)) next.tab = data.tab
        } else if (DETAIL_DESTINATIONS.includes(dest) && data) next = { page: dest, project: data }
        else if (dest === 'contact') next = { page: 'home', project: null, contact: true }
        if (!next) return

        const hash = hashForRoute(next)
        const target = routeRef.current.page === 'notfound' ? `/${hash}` : hash
        if (window.location.pathname + window.location.hash !== target) window.history.pushState(next, '', target)
        changeRoute(next)
    }, [changeRoute])

    useEffect(() => {
        worksTabRef.current = worksTab
    }, [worksTab])

    useEffect(() => {
        const protectMedia = (event) => {
            if (event.target instanceof Element && event.target.closest(MEDIA_SELECTOR)) event.preventDefault()
        }

        const blockSave = (event) => {
            if (!(event.ctrlKey || event.metaKey)) return
            if (event.key.toLowerCase() === 's') event.preventDefault()
        }

        document.addEventListener('contextmenu', protectMedia)
        document.addEventListener('dragstart', protectMedia)
        document.addEventListener('keydown', blockSave)
        return () => {
            document.removeEventListener('contextmenu', protectMedia)
            document.removeEventListener('dragstart', protectMedia)
            document.removeEventListener('keydown', blockSave)
        }
    }, [])

    useEffect(() => {
        const initial = routeRef.current
        window.history.replaceState(initial, '', hashForRoute(initial))
        if (initial.contact) setTimeout(() => contactRef.current?.scrollIntoView({ behavior: 'smooth' }), 250)
    }, [])

    useEffect(() => {
        const handleHistory = () => {
            setIsMenuOpen(false)
            changeRoute(parseRoute())
        }
        window.addEventListener('popstate', handleHistory)
        return () => window.removeEventListener('popstate', handleHistory)
    }, [changeRoute])

    const { page, project: selectedProject } = route

    // Keep the tab title in step with the route (the 404 page sets its own).
    useEffect(() => {
        if (page === 'notfound') return
        document.title = selectedProject
            ? `${selectedProject.title} | Lei Gabriel`
            : PAGE_TITLES[page] ?? SITE_TITLE
    }, [page, selectedProject])

    const lenisOptions = useMemo(() => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        return { lerp: 0.08, smoothWheel: !reduceMotion }
    }, [])

    return (
        <ReactLenis
            root
            ref={lenisRef}
            options={lenisOptions}
        >
            <div
                ref={curtainRef}
                aria-hidden="true"
                className="fixed inset-0 z-[300] flex items-center justify-center overflow-hidden bg-[#ededed]"
                style={{ visibility: 'hidden', pointerEvents: 'none' }}
            >
                <div className="overflow-hidden px-6">
                    <p
                        ref={labelRef}
                        className="m-0 text-[clamp(4rem,14vw,12rem)] leading-[1.15] text-[#212121]"
                        style={{ fontFamily: "'Tritopani', serif" }}
                    />
                </div>
            </div>
            {page === 'home' && <Home setIsMenuOpen={setIsMenuOpen} contactRef={contactRef} navigate={navigate} />}
            <Suspense fallback={null}>
            {page === 'about' && <About setIsMenuOpen={setIsMenuOpen} navigate={navigate} />}
            {page === 'projects' && (
                <Works setIsMenuOpen={setIsMenuOpen} navigate={navigate} activeTab={worksTab} setActiveTab={setWorksTab} />
            )}
            {page === 'archive' && <Archive setIsMenuOpen={setIsMenuOpen} navigate={navigate} />}
            {page === 'poster-detail' && selectedProject && <PosterDetail setIsMenuOpen={setIsMenuOpen} navigate={navigate} poster={selectedProject} />}
            {page === 'web-detail' && selectedProject && <WebDetail setIsMenuOpen={setIsMenuOpen} navigate={navigate} project={selectedProject} />}
            {page === 'motion-detail' && selectedProject && <MotionDetail setIsMenuOpen={setIsMenuOpen} navigate={navigate} project={selectedProject} />}
            {page === 'notfound' && <NotFound navigate={navigate} setIsMenuOpen={setIsMenuOpen} />}
            </Suspense>
            {isMenuOpen && (
                <Suspense fallback={null}>
                    <Menu setIsMenuOpen={setIsMenuOpen} navigate={navigate} />
                </Suspense>
            )}
        </ReactLenis>
    )
}
