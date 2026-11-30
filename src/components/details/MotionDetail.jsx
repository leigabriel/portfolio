import { useRef } from 'react'
import Header from '../layout/Header'
import useScrollFx from '../../hooks/useScrollFx'

export default function MotionDetail({ setIsMenuOpen, navigate, project }) {
    const pageRef = useRef(null)
    useScrollFx(pageRef, [project?.id])

    if (!project) return null

    return (
        <main ref={pageRef} className="keep-scheme bg-[#212121] min-h-screen text-white flex flex-col overflow-x-hidden">

            <Header setIsMenuOpen={setIsMenuOpen} navigate={navigate} variant="light" />

            <header className="px-5 sm:px-8 md:px-12 pt-20 sm:pt-24 pb-6 sm:pb-8">
                <button
                    type="button"
                    onClick={() => navigate('projects')}
                    className="text-xs sm:text-sm tracking-widest uppercase text-white/65 hover:text-white transition-colors cursor-pointer bg-transparent border-none -ml-2 px-2 py-3 mb-3 sm:mb-5"
                >
                    ← View All Works
                </button>
                <h1 data-title className="motion-detail-title font-title leading-none">
                    {project.title}
                </h1>
            </header>

            <div className="flex-1 px-5 sm:px-8 md:px-12 pb-12 sm:pb-16">
                <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
                    <div data-reveal className="flex-1 min-w-0 flex flex-col gap-4">
                        <span className="text-[11px] tracking-[0.2em] uppercase text-white/65">{project.year}</span>
                        <div className="w-16 h-px bg-white/10"></div>
                        <div>
                            <h3 className="text-[11px] tracking-[0.2em] uppercase text-white/65 mb-3">About</h3>
                            <div className="flex flex-col gap-3">
                                {project.description.split('\n\n').map((paragraph, i) => (
                                    <p key={i} data-scrub className="text-sm leading-relaxed text-white/70">{paragraph}</p>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div data-clip className="w-full lg:w-[55%] shrink-0 self-end lg:self-auto overflow-hidden">
                        <video
                            src={project.video}
                            poster={project.poster}
                            preload="metadata"
                            autoPlay
                            muted
                            loop
                            playsInline
                            className="w-full h-auto object-contain"
                        />
                    </div>
                </div>
            </div>
        </main>
    )
}
