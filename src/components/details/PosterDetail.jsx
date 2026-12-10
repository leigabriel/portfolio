import { useCallback, useRef, useState } from 'react'
import Header from '../layout/Header'
import useScrollFx from '../../hooks/useScrollFx'
import Lightbox from '../Lightbox'

export default function PosterDetail({ setIsMenuOpen, navigate, poster }) {
    const pageRef = useRef(null)
    const [selected, setSelected] = useState(null)
    const closeLightbox = useCallback(() => setSelected(null), [])
    useScrollFx(pageRef, [poster?.id])

    const openLightbox = (event) => {
        const media = event.currentTarget.querySelector('img')
        if (!media) return
        const rect = media.getBoundingClientRect()
        const point = event.clientX || event.clientY ? { x: event.clientX, y: event.clientY } : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        setSelected({ item: { title: poster.title, image: poster.img }, from: rect, point })
    }

    if (!poster) return null

    return (
        <main ref={pageRef} className="page-cursor bg-white min-h-screen text-black flex flex-col overflow-x-hidden">

            <Header setIsMenuOpen={setIsMenuOpen} navigate={navigate} variant="dark" />

            <header className="px-5 sm:px-8 md:px-12 pt-20 sm:pt-24 pb-6 sm:pb-8">
                <button
                    type="button"
                    onClick={() => navigate('projects')}
                    className="text-[14px] tracking-widest uppercase text-black/60 hover:text-black transition-colors cursor-pointer bg-transparent border-none -ml-2 px-2 py-3 mb-3 sm:mb-5"
                >
                    ← View All Works
                </button>
                <h1 data-title className="poster-detail-title font-title leading-none">
                    {poster.title}
                </h1>
            </header>

            <div className="flex-1 px-5 sm:px-8 md:px-12 pb-12 sm:pb-16">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_55%] lg:grid-rows-[auto_1fr] gap-x-12 gap-y-8 items-start">
                    <div data-reveal className="min-w-0 flex flex-col gap-4 lg:col-start-1 lg:row-start-1">
                        <span className="text-[14px] tracking-widest uppercase text-black/60">{poster.year}</span>
                    </div>

                    <div data-clip data-liquid className="w-full min-w-0 overflow-hidden lg:col-start-2 lg:row-start-1 lg:row-span-2" role="button" tabIndex={0} onClick={openLightbox} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openLightbox(event) } }} aria-label={`Enlarge ${poster.title}`}>
                        <img
                            src={poster.img}
                            decoding="async"
                            alt={poster.title}
                            draggable="false"
                            style={selected ? { visibility: 'hidden' } : undefined}                            className="w-full h-auto object-contain border border-[#212631]/50"
                        />
                    </div>

                    <div data-reveal className="min-w-0 flex flex-col gap-4 lg:col-start-1 lg:row-start-2">
                        <div className="w-16 h-px bg-black/10"></div>
                        <div>
                            <h3 className="text-[14px] tracking-[0.2em] uppercase text-black/60 mb-3">About</h3>
                            <div className="flex flex-col gap-3">
                                {poster.description.split('\n\n').map((paragraph, i) => (
                                    <p key={i} className="text-lg lg:text-xl leading-relaxed text-black/70">{paragraph}</p>
                                ))}
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        {selected && <Lightbox item={selected.item} from={selected.from} point={selected.point} onClosed={closeLightbox} />}
        </main>
    )
}
