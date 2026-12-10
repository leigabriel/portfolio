import { useCallback, useEffect, useRef, useState } from 'react'
import Header from '../layout/Header'
import useScrollFx from '../../hooks/useScrollFx'
import Lightbox from '../Lightbox'

// Loads and plays a video only while it is near the viewport, so the extra
// videos below the fold do not download until they are needed.
function MotionVideo({ item, title, onOpen, hidden = false, priority = false, aspect = '', className = '' }) {
    const videoRef = useRef(null)
    const [inView, setInView] = useState(priority)

    useEffect(() => {
        const video = videoRef.current
        if (!video) return undefined

        const observer = new IntersectionObserver(
            ([entry]) => setInView(entry.isIntersecting),
            { rootMargin: '200px 0px' },
        )
        observer.observe(video)
        return () => observer.disconnect()
    }, [])

    useEffect(() => {
        const video = videoRef.current
        if (!video) return
        if (inView) video.play().catch(() => {})
        else video.pause()
    }, [inView])

    return (
        <figure className={`flex flex-col gap-3 min-w-0 ${className}`}>
            <div
                data-clip
                className="overflow-hidden"
                role="button"
                tabIndex={0}
                onClick={onOpen}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        onOpen(event)
                    }
                }}
                aria-label={`Enlarge ${title}`}
            >
                <video
                    ref={videoRef}
                    src={inView ? item.video : undefined}
                    poster={item.poster}
                    preload="none"
                    muted
                    loop
                    playsInline
                    aria-label={title}
                    style={hidden ? { visibility: 'hidden' } : undefined}
                    className={`w-full h-auto object-contain ${aspect}`}
                />
            </div>
            {item.label && (
                <figcaption className="text-[11px] tracking-[0.2em] uppercase text-white/50">
                    {item.label}
                </figcaption>
            )}
        </figure>
    )
}

export default function MotionDetail({ setIsMenuOpen, navigate, project }) {
    const pageRef = useRef(null)
    const [selected, setSelected] = useState(null)
    const closeLightbox = useCallback(() => setSelected(null), [])
    useScrollFx(pageRef, [project?.id])

    if (!project) return null

    const videos = [
        { label: 'Motion Poster', video: project.video, poster: project.poster },
        ...(project.additionalVideos ?? []),
    ]
    const [primaryVideo, ...moreVideos] = videos

    const openLightbox = (event, item) => {
        const media = event.currentTarget.querySelector('video')
        if (!media) return
        const rect = media.getBoundingClientRect()
        const point = event.clientX || event.clientY ? { x: event.clientX, y: event.clientY } : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
        setSelected({ item: { title: `${project.title} — ${item.label}`, video: item.video, poster: item.poster }, from: rect, point })
    }

    return (
        <main ref={pageRef} className="page-cursor keep-scheme bg-[#212121] min-h-screen text-white flex flex-col overflow-x-hidden">

            <Header setIsMenuOpen={setIsMenuOpen} navigate={navigate} variant="light" />

            <header className="px-5 sm:px-8 md:px-12 pt-20 sm:pt-24 pb-6 sm:pb-8">
                <button
                    type="button"
                    onClick={() => navigate('projects')}
                    className="text-[14px] tracking-widest uppercase text-white/65 hover:text-white transition-colors cursor-pointer bg-transparent border-none -ml-2 px-2 py-3 mb-3 sm:mb-5"
                >
                    ← View All Works
                </button>
                <h1 data-title className="motion-detail-title font-title leading-none">
                    {project.title}
                </h1>
            </header>

            <div className="flex-1 px-5 sm:px-8 md:px-12 pb-12 sm:pb-16">
                <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_55%] lg:grid-rows-[auto_1fr] gap-x-12 gap-y-8 items-start">
                    <div data-reveal className="min-w-0 flex flex-col gap-4 lg:col-start-1 lg:row-start-1">
                        <span className="text-[14px] tracking-[0.2em] uppercase text-white/65">{project.year}</span>
                    </div>

                    <MotionVideo
                        item={primaryVideo}
                        title={project.title}
                        onOpen={(event) => openLightbox(event, primaryVideo)}
                        hidden={Boolean(selected)}
                        priority
                        className="w-full min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-2"
                    />

                    <div data-reveal className="min-w-0 flex flex-col gap-4 lg:col-start-1 lg:row-start-2">
                        <div className="w-16 h-px bg-white/10"></div>
                        <div>
                            <h3 className="text-[14px] tracking-[0.2em] uppercase text-white/65 mb-3">About</h3>
                            <div className="flex flex-col gap-3">
                                {project.description.split('\n\n').map((paragraph, i) => (
                                    <p key={i} className="text-lg lg:text-xl leading-relaxed text-white/70">{paragraph}</p>
                                ))}
                            </div>
                        </div>
                    </div>

                </div>

                {moreVideos.length > 0 && (
                    <section aria-label="More videos from this project" className="pt-10 sm:pt-14">
                        <div className="flex items-center gap-4 mb-6">
                            <h2 className="text-[14px] tracking-[0.2em] uppercase text-white/65">More Videos</h2>
                            <div className="flex-1 h-px bg-white/10"></div>
                        </div>
                        <div className="grid gap-8 md:grid-cols-2">
                            {moreVideos.map((item) => (
                                <MotionVideo
                                    key={item.video}
                                    item={item}
                                    title={`${project.title} — ${item.label}`}
                                    onOpen={(event) => openLightbox(event, item)}
                                    hidden={Boolean(selected)}
                                    aspect="aspect-square"
                                />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        {selected && <Lightbox item={selected.item} from={selected.from} point={selected.point} onClosed={closeLightbox} />}
        </main>
    )
}
