import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLenis } from 'lenis/react'
import { featuredGallery } from '../../data'

gsap.registerPlugin(ScrollTrigger)

const TASK_COPY =
    'A selection of poster work exploring typographic hierarchy, image treatment, and editorial composition across manga, music, and personal projects.'

export default function Featured({ navigate }) {
    const sectionRef = useRef(null)

    useLenis(() => ScrollTrigger.update(), [])

    useLayoutEffect(() => {
        const section = sectionRef.current
        if (!section) return undefined

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        if (reduceMotion) return undefined

        const ctx = gsap.context(() => {
            gsap.fromTo(
                section.querySelectorAll('[data-featured-meta]'),
                { y: 28, opacity: 0 },
                {
                    y: 0,
                    opacity: 1,
                    ease: 'none',
                    stagger: 0.12,
                    scrollTrigger: {
                        trigger: section,
                        start: 'top 96%',
                        end: 'top 72%',
                        scrub: 0.5,
                    },
                }
            )

            const grid = section.querySelector('[data-featured-grid]')
            if (grid) {
                gsap.fromTo(
                    grid.querySelectorAll('[data-featured-tile]'),
                    { opacity: 0 },
                    {
                        opacity: 1,
                        ease: 'none',
                        stagger: 0.04,
                        scrollTrigger: {
                            trigger: grid,
                            start: 'top 95%',
                            end: 'top 55%',
                            scrub: 0.55,
                        },
                    }
                )

                gsap.fromTo(
                    grid.querySelectorAll('img'),
                    { scale: 1.2 },
                    {
                        scale: 1.12,
                        ease: 'none',
                        stagger: 0.04,
                        scrollTrigger: {
                            trigger: grid,
                            start: 'top 95%',
                            end: 'top 55%',
                            scrub: 0.55,
                        },
                    }
                )
            }

            // Images are oversized inside their masks and drift against the scroll.
            grid?.querySelectorAll('[data-featured-tile]').forEach((tile, i) => {
                gsap.fromTo(
                    tile.querySelector('img'),
                    { yPercent: i % 2 ? -5 : -8 },
                    {
                        yPercent: i % 2 ? 5 : 8,
                        ease: 'none',
                        scrollTrigger: { trigger: tile, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
                    }
                )
            })

            const task = section.querySelector('[data-featured-task]')
            if (task) {
                // Words of the description (rendered as spans below) light up one by one.
                task.querySelectorAll('[data-words]').forEach((para) => {
                    gsap.fromTo(
                        para.querySelectorAll('[data-word]'),
                        { opacity: 0.15 },
                        {
                            opacity: 1,
                            ease: 'none',
                            stagger: 0.12,
                            scrollTrigger: { trigger: para, start: 'top 92%', end: 'top 55%', scrub: 0.5 },
                        }
                    )
                })
                gsap.fromTo(
                    task,
                    { y: 30, opacity: 0 },
                    {
                        y: 0,
                        opacity: 1,
                        ease: 'none',
                        scrollTrigger: {
                            trigger: task,
                            start: 'top 96%',
                            end: 'top 72%',
                            scrub: 0.5,
                        },
                    }
                )
            }
        }, section)

        return () => ctx.revert()
    }, [])

    return (
        <section
            ref={sectionRef}
            className="featured relative isolate bg-white text-black"
            style={{ '--featured-pad': 'clamp(1.25rem, 3vw, 2.5rem)' }}
        >
            <h2 className="sr-only">Selected poster work</h2>

            <div className="pt-[clamp(4rem,9vw,7rem)]">
                <div className="px-(--featured-pad)">
                    <div className="flex items-baseline justify-between gap-6" data-featured-meta>
                        <p className="m-0 font-mono-custom text-[clamp(11px,0.85vw,16px)] uppercase tracking-[0.22em]">
                            01. Posters
                        </p>
                        <p className="m-0 font-mono-custom text-[clamp(12px,0.9vw,17px)] font-medium tracking-[0.01em]">
                            Selected Posters
                        </p>
                    </div>

                    <div className="mt-8 sm:mt-10" data-featured-meta>
                        <p className="m-0 font-mono-custom text-[clamp(11px,0.85vw,16px)] text-black/45">
                            Discipline
                        </p>
                        <p className="m-0 mt-1 font-mono-custom text-[clamp(11px,0.85vw,16px)]">
                            Graphic Design
                        </p>
                    </div>
                </div>

                <ol
                    className="m-0 mt-[clamp(3rem,7vw,6rem)] grid list-none grid-cols-3 gap-0 p-0"
                    data-featured-grid
                >
                    {featuredGallery.map((item, index) => (
                        <li
                            key={item.title}
                            className="m-0 overflow-hidden bg-[#2e2e2e] p-0"
                            data-featured-tile
                            data-liquid
                        >
                            <img
                                src={item.src}
                                alt={item.alt}
                                loading={index < 3 ? 'eager' : 'lazy'}
                                decoding="async"
                                draggable={false}
                                className="block aspect-[4/5] w-full select-none object-cover object-center"
                            />
                        </li>
                    ))}
                </ol>

                <div
                    className="mt-[clamp(3.5rem,7vw,6rem)] px-(--featured-pad) pb-[clamp(4rem,10vw,7.5rem)]"
                    data-featured-task
                >
                    <p className="m-0 font-mono-custom text-[clamp(11px,0.85vw,16px)] uppercase tracking-[0.22em] text-black/40">
                        .Task
                    </p>

                    <div className="mt-5 grid gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-12">
                        <p data-words className="m-0 max-w-[52ch] font-mono-custom text-[clamp(13px,1vw,19px)] leading-[1.7] text-black/75">
                            {TASK_COPY.split(' ').map((word, i) => (
                                <span key={i} data-word>
                                    {word}{' '}
                                </span>
                            ))}
                        </p>

                        <div className="flex items-end justify-between gap-6 md:justify-end">
                            <dl className="m-0 grid grid-cols-3 gap-x-5 sm:gap-x-10 2xl:gap-x-14">
                                <div>
                                    <dt className="font-mono-custom text-[clamp(11px,0.85vw,16px)] text-black/45">
                                        Project
                                    </dt>
                                    <dd className="m-0 mt-1.5 font-mono-custom text-[clamp(11px,0.85vw,16px)] leading-[1.4] tracking-[0.02em]">
                                        Poster Series
                                    </dd>
                                </div>
                                <div>
                                    <dt className="font-mono-custom text-[clamp(11px,0.85vw,16px)] text-black/45">
                                        Focus
                                    </dt>
                                    <dd className="m-0 mt-1.5 font-mono-custom text-[clamp(11px,0.85vw,16px)] leading-[1.4] tracking-[0.02em]">
                                        Typography
                                    </dd>
                                </div>
                                <div>
                                    <dt className="font-mono-custom text-[clamp(11px,0.85vw,16px)] text-black/45">
                                        Year
                                    </dt>
                                    <dd className="m-0 mt-1.5 font-mono-custom text-[clamp(11px,0.85vw,16px)] leading-[1.4] tracking-[0.02em]">
                                        2026
                                    </dd>
                                </div>
                            </dl>

                            <a
                                href="#/works"
                                onClick={(event) => {
                                    event.preventDefault()
                                    navigate?.('projects', { tab: 1 })
                                }}
                                aria-label="View all poster designs"
                                className="group -mr-1 inline-flex h-12 w-12 shrink-0 2xl:h-16 2xl:w-16 items-center justify-center text-black transition-transform duration-300 hover:translate-x-0.5 hover:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                            >
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.25"
                                    aria-hidden="true"
                                    className="h-9 w-9 2xl:h-12 2xl:w-12"
                                >
                                    <path d="m7 7 10 10M17 8v9H8" />
                                </svg>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
