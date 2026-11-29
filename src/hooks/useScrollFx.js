import { useLayoutEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useLenis } from 'lenis/react'

gsap.registerPlugin(ScrollTrigger, SplitText)

/**
 * Scroll and entrance effects for a page, driven by data attributes inside `ref`:
 *   data-title        heading: characters rise out of a mask on load
 *   data-reveal       fades and lifts into place as it enters the viewport
 *   data-clip         wipes open (clip-path) while its content settles from a zoom
 *   data-lag="24"     drifts by that many px against the scroll (staggered columns)
 * Only transform, opacity and clip-path are animated, so nothing triggers layout.
 */
export default function useScrollFx(ref, deps = []) {
    useLenis(() => ScrollTrigger.update(), [])

    useLayoutEffect(() => {
        const root = ref.current
        if (!root) return undefined
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

        const splits = []
        const ctx = gsap.context(() => {
            root.querySelectorAll('[data-title]').forEach((el) => {
                const split = SplitText.create(el, { type: 'chars,lines', mask: 'lines', autoSplit: false })
                splits.push(split)
                gsap.from(split.chars, {
                    yPercent: 115,
                    duration: 1.1,
                    ease: 'power4.out',
                    stagger: 0.035,
                    delay: 0.25,
                })
            })

            ScrollTrigger.batch(root.querySelectorAll('[data-reveal]'), {
                start: 'top 92%',
                once: true,
                onEnter: (batch) =>
                    gsap.fromTo(
                        batch,
                        { y: 36, opacity: 0 },
                        { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }
                    ),
            })
            gsap.set(root.querySelectorAll('[data-reveal]'), { opacity: 0, y: 36 })

            root.querySelectorAll('[data-clip]').forEach((el) => {
                const inner = el.firstElementChild
                gsap.fromTo(
                    el,
                    { clipPath: 'inset(100% 0% 0% 0%)' },
                    {
                        clipPath: 'inset(0% 0% 0% 0%)',
                        duration: 1.3,
                        ease: 'power4.inOut',
                        delay: 0.2,
                        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
                        onComplete: () => gsap.set(el, { clearProps: 'clipPath' }),
                    }
                )
                if (inner) {
                    gsap.fromTo(
                        inner,
                        { scale: 1.25 },
                        {
                            scale: 1,
                            duration: 1.6,
                            ease: 'power3.out',
                            delay: 0.2,
                            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
                        }
                    )
                }
            })

            root.querySelectorAll('[data-lag]').forEach((el) => {
                const lag = Number(el.dataset.lag) || 0
                gsap.fromTo(
                    el,
                    { y: lag },
                    {
                        y: -lag,
                        ease: 'none',
                        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
                    }
                )
            })
        }, root)

        return () => {
            ctx.revert()
            splits.forEach((split) => split.revert())
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps)
}
