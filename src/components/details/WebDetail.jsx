import { useCallback, useRef, useState } from 'react'
import Header from '../layout/Header'
import useScrollFx from '../../hooks/useScrollFx'
import Lightbox from '../Lightbox'

export default function WebDetail({ setIsMenuOpen, navigate, project }) {
    const pageRef = useRef(null)
    const [selected, setSelected] = useState(null)
    const closeLightbox = useCallback(() => setSelected(null), [])
    useScrollFx(pageRef, [project?.id])

    const openLightbox = (event) => {
        const media = event.currentTarget.querySelector('img')
        if (!media) return
        const rect = media.getBoundingClientRect()
        const point = event.clientX || event.clientY ? { x: event.clientX, y: event.clientY } : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        setSelected({ item: { title: project.title, image: project.img }, from: rect, point })
    }

    if (!project) return null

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
                <h1 data-title className="web-detail-title font-title leading-none">
                    {project.title}
                </h1>
            </header>

            <div className="flex-1 px-5 sm:px-8 md:px-12 pb-12 sm:pb-16">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_55%] lg:grid-rows-[auto_1fr] gap-x-12 gap-y-8 items-start">
                    <div data-reveal className="min-w-0 flex flex-col gap-5 lg:col-start-1 lg:row-start-1">
                        <span className="text-[14px] tracking-[0.2em] uppercase text-black/60">{project.role}</span>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                            <span className="px-3 py-1.5 rounded-full border border-black/10 text-[14px] tracking-[0.15em] uppercase text-black/60">{project.year}</span>
                            {project.stack.split(' · ').map((tech, i) => (
                                <span key={i} className="px-3 py-1.5 rounded-full border border-black/10 text-[14px] tracking-[0.15em] uppercase text-black/60">{tech}</span>
                            ))}
                        </div>

                    </div>

                    <div data-clip data-liquid className="w-full min-w-0 overflow-hidden lg:col-start-2 lg:row-start-1 lg:row-span-2" role="button" tabIndex={0} onClick={openLightbox} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openLightbox(event) } }} aria-label={`Enlarge ${project.title}`}>
                        <img
                            src={project.img}
                            alt={`${project.title} website preview`}
                            width="1000"
                            height="678"
                            decoding="async"
                            style={selected ? { visibility: 'hidden' } : undefined}                            className="w-full h-auto object-contain border border-[#212631]/50"
                        />
                    </div>
                    <div data-reveal className="min-w-0 flex flex-col gap-5 lg:col-start-1 lg:row-start-2">
                        <div className="w-16 h-px bg-black/10"></div>

                        <div>
                            <h3 className="text-[14px] tracking-[0.2em] uppercase text-black/60 mb-3">Overview</h3>
                            <div className="flex flex-col gap-3">
                                {project.description.split('\n\n').map((paragraph, i) => (
                                    <p key={i} className="text-lg lg:text-xl leading-relaxed text-black/70">{paragraph}</p>
                                ))}
                            </div>
                        </div>

                        <div>
                            <h3 className="text-[14px] tracking-[0.2em] uppercase text-black/60 mb-3">Key Features</h3>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {project.features.map((f, i) => (
                                    <li key={i} className="flex items-center gap-2 text-lg text-black/60">
                                        <span className="w-1 h-1 rounded-full bg-black shrink-0"></span>
                                        {f}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {project.link && (
                            <div className="pt-2">
                                <a
                                    href={project.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-black text-white text-[12px] tracking-[0.15em] uppercase font-medium hover:bg-black/80 transition-colors"
                                >
                                    Visit Live Site
                                    <span>→</span>
                                </a>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        {selected && <Lightbox item={selected.item} from={selected.from} point={selected.point} onClosed={closeLightbox} />}
        </main>
    )
}
