import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from 'gsap'
import Header from '../components/layout/Header'
import { assetUrl } from '../lib/assets'
import useScrollFx from '../hooks/useScrollFx'

const Footer = lazy(() => import('../components/layout/Footer'))

// Full-screen preview. The picture lifts off the grid like a sheet of paper picked
// up from a table, settles in the middle of the screen, and goes back to its spot
// on close. There is no title or button: the cursor turns into a "[CLOSE]" label
// and a click anywhere (or Escape) puts the paper back.
function Lightbox({ item, from, point, onClosed }) {
    const overlayRef = useRef(null)
    const imgRef = useRef(null)
    const cursorRef = useRef(null)
    const closingRef = useRef(false)
    const startedRef = useRef(false)

    // Distance and scale that move the centred image onto the grid thumbnail.
    const offsetToThumb = useCallback(() => {
        const img = imgRef.current
        if (!img || !from) return null
        const to = img.getBoundingClientRect()
        if (!to.width || !to.height) return null
        return {
            x: from.left + from.width / 2 - (to.left + to.width / 2),
            y: from.top + from.height / 2 - (to.top + to.height / 2),
            scale: from.width / to.width,
        }
    }, [from])

    const open = useCallback(() => {
        if (startedRef.current) return
        startedRef.current = true
        const img = imgRef.current
        const offset = offsetToThumb()
        gsap.fromTo(overlayRef.current, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' })
        gsap.fromTo(
            img,
            offset
                ? { x: offset.x, y: offset.y, scale: offset.scale, rotation: -4, boxShadow: '0 0 0 rgba(0,0,0,0)' }
                : { scale: 0.85, rotation: -3, opacity: 0 },
            {
                x: 0,
                y: 0,
                scale: 1,
                rotation: 0,
                opacity: 1,
                boxShadow: '0 40px 90px rgba(0,0,0,0.55)',
                duration: 0.95,
                ease: 'power4.out',
            }
        )
    }, [offsetToThumb])

    const close = useCallback(() => {
        if (closingRef.current) return
        closingRef.current = true
        const offset = offsetToThumb()
        const onComplete = onClosed
        gsap.to(overlayRef.current, { opacity: 0, duration: 0.5, ease: 'power2.inOut', delay: 0.1 })
        gsap.to(cursorRef.current, { opacity: 0, duration: 0.2 })
        gsap.to(
            imgRef.current,
            offset
                ? { x: offset.x, y: offset.y, scale: offset.scale, rotation: 3, boxShadow: '0 0 0 rgba(0,0,0,0)', duration: 0.7, ease: 'power3.inOut', onComplete }
                : { scale: 0.9, opacity: 0, duration: 0.4, ease: 'power2.in', onComplete }
        )
    }, [offsetToThumb, onClosed])

    useLayoutEffect(() => {
        const img = imgRef.current
        if (img?.complete && img.naturalWidth) open()
    }, [open])

    useEffect(() => {
        const onKey = (event) => {
            if (event.key === 'Escape') close()
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
    }, [close])

    // The cursor label follows the pointer; touch screens have no cursor to replace.
    useEffect(() => {
        const label = cursorRef.current
        if (!label || window.matchMedia('(hover: none)').matches) return undefined
        gsap.set(label, { xPercent: -50, yPercent: -50, x: point.x, y: point.y, opacity: 0 })
        gsap.to(label, { opacity: 1, duration: 0.4, delay: 0.3 })
        const moveX = gsap.quickTo(label, 'x', { duration: 0.25, ease: 'power3.out' })
        const moveY = gsap.quickTo(label, 'y', { duration: 0.25, ease: 'power3.out' })
        const onMove = (event) => {
            moveX(event.clientX)
            moveY(event.clientY)
        }
        window.addEventListener('pointermove', onMove)
        return () => window.removeEventListener('pointermove', onMove)
    }, [point.x, point.y])

    return (
        <div
            ref={overlayRef}
            className="keep-scheme lightbox fixed inset-0 z-80 flex items-center justify-center bg-black/90 p-5"
            style={{ opacity: 0 }}
            onClick={close}
            role="dialog"
            aria-modal="true"
            aria-label={`${item.title} preview. Click to close.`}
        >
            <style>{`@media (hover: hover) { .lightbox, .lightbox * { cursor: none; } }`}</style>
            <img
                ref={imgRef}
                src={item.image}
                alt={item.title}
                draggable="false"
                onLoad={open}
                className="max-w-[90vw] max-h-[86dvh] object-contain will-change-transform"
            />
            <span
                ref={cursorRef}
                aria-hidden="true"
                className="pointer-events-none fixed left-0 top-0 z-90 whitespace-nowrap text-[12px] tracking-[0.2em] text-white mix-blend-difference"
                style={{ opacity: 0 }}
            >
                [CLOSE]
            </span>
        </div>
    )
}

const archiveItems = [
    { title: 'Call Me', image: assetUrl('images/archive/call_me.webp') },
    { title: 'Evil Jordan', image: assetUrl('images/archive/evil_jordan.webp') },
    { title: 'Giselle', image: assetUrl('images/archive/giselle.webp') },
    { title: 'Like Jennie', image: assetUrl('images/archive/jennie.webp') },
    { title: 'New Jeans', image: assetUrl('images/archive/new_jeans.webp') },
    { title: 'Heaven Sent', image: assetUrl('images/archive/ningning.webp') },
    { title: 'Perception', image: assetUrl('images/archive/perception.webp') },
    { title: 'Pusa', image: assetUrl('images/archive/pusa.webp') },
    { title: 'Rockstar', image: assetUrl('images/archive/rockstar.webp') },
    { title: 'Vintage', image: assetUrl('images/archive/vintage.webp') },
    { title: 'Althea', image: assetUrl('images/archive/althea.webp') },
    { title: 'Die For You', image: assetUrl('images/archive/die_for_you.webp') },
    { title: 'Queen Yunjin', image: assetUrl('images/archive/queen_yunjin.webp') },
    {
        title: 'Aeri',
        image: assetUrl('images/archive/aeri.webp'),
        width: 1131,
        height: 1600,
    },
    {
        title: 'Chromurai',
        image: assetUrl('images/archive/chromurai.webp'),
        width: 1131,
        height: 1600,
    },
    {
        title: 'Ferrari F50',
        image: assetUrl('images/archive/ferrari-f50.webp'),
        width: 1131,
        height: 1600,
    },
    {
        title: 'Koenigsegg',
        image: assetUrl('images/archive/koenigsegg.webp'),
        width: 1131,
        height: 1600,
    },
    {
        title: 'Kundiman',
        image: assetUrl('images/archive/kundiman.webp'),
        width: 1600,
        height: 1600,
    },
    {
        title: 'One Piece: Garp',
        image: assetUrl('images/archive/one-piece-garp.webp'),
        width: 1600,
        height: 1600,
    },
    {
        title: 'One Piece: Nami',
        image: assetUrl('images/archive/one-piece-nami.webp'),
        width: 1600,
        height: 1600,
    },
    {
        title: 'One Piece: Robin',
        image: assetUrl('images/archive/one-piece-robin.webp'),
        width: 1600,
        height: 1600,
    },
    {
        title: 'Run',
        image: assetUrl('images/archive/run.webp'),
        width: 1600,
        height: 1600,
    },
    {
        title: 'Solace',
        image: assetUrl('images/archive/solace.webp'),
        width: 1080,
        height: 1350,
    },
    {
        title: 'Vampire Heart',
        image: assetUrl('images/archive/vampire-heart.webp'),
        width: 1600,
        height: 1600,
    },
    {
        title: 'Void',
        image: assetUrl('images/archive/void.webp'),
        width: 1131,
        height: 1600,
    },
]

export default function Archive({ setIsMenuOpen, navigate }) {
    const [selected, setSelected] = useState(null)
    const closeLightbox = useCallback(() => setSelected(null), [])
    const contactRef = useRef(null)
    const pageRef = useRef(null)
    useScrollFx(pageRef)

    return (
        <main ref={pageRef} className="relative min-h-screen bg-white text-black overflow-x-hidden">
            <style>{`
                @keyframes archiveCellIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .archive-cell {
                    animation: archiveCellIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
                }
            `}</style>

            <div className="relative z-1 bg-white">
                <Header setIsMenuOpen={setIsMenuOpen} navigate={navigate} variant="dark" />

                <header className="flex items-end justify-between px-5 sm:px-8 md:px-12 pt-20 sm:pt-24 pb-10 sm:pb-12">
                    <h1 data-title className="archive-title font-title leading-none">Archive</h1>
                </header>

                <section className="px-5 sm:px-8 md:px-12 pb-16 sm:pb-24">
                    <ol className="m-0 grid list-none grid-cols-2 gap-x-[clamp(0.75rem,1.6vw,1.25rem)] gap-y-[clamp(1.25rem,3vw,2.5rem)] p-0 sm:grid-cols-3 lg:grid-cols-5">
                        {archiveItems.map((item, index) => (
                            <li key={item.title} data-lag={[0, 28, 12][index % 3]} className="m-0 p-0">
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        const thumb = event.currentTarget.querySelector('img')
                                        setSelected({ item, from: thumb.getBoundingClientRect(), point: { x: event.clientX, y: event.clientY } })
                                    }}
                                    aria-label={`Open ${item.title}`}
                                    title={item.title}
                                    data-liquid
                                    className="archive-cell group block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black"
                                    style={{ animationDelay: `${index * 30}ms` }}
                                >
                                    <img
                                        src={item.image}
                                        alt={item.title}
                                        width={item.width || 800}
                                        height={item.height || 1000}
                                        loading={index < 8 ? 'eager' : 'lazy'}
                                        decoding="async"
                                        draggable="false"
                                        style={selected?.item.title === item.title ? { visibility: 'hidden' } : undefined}
                                        className="block h-auto w-full select-none object-contain opacity-95 transition-opacity duration-300 group-hover:opacity-100"
                                    />
                                </button>
                            </li>
                        ))}
                    </ol>
                </section>
            </div>

            <div ref={contactRef} className="relative z-0 h-dvh min-h-125">
                <div className="fixed inset-x-0 bottom-0 z-0 h-dvh min-h-125">
                    <Suspense fallback={<div className="h-dvh min-h-125 w-full bg-[#ffea00]" />}>
                        <Footer navigate={navigate} watchRef={contactRef} />
                    </Suspense>
                </div>
            </div>

            {selected && <Lightbox item={selected.item} from={selected.from} point={selected.point} onClosed={closeLightbox} />}
        </main>
    )
}
