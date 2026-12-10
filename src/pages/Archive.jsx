import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import Header from '../components/layout/Header'
import { assetUrl } from '../lib/assets'
import useScrollFx from '../hooks/useScrollFx'
import Lightbox from '../components/Lightbox'

const Footer = lazy(() => import('../components/layout/Footer'))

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
        <main ref={pageRef} className="page-cursor relative min-h-screen bg-white text-black overflow-x-hidden">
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
