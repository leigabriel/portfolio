import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

// Full-screen preview for images and videos. The media lifts off the grid like a sheet of paper picked
// up from a table, settles in the middle of the screen, and goes back to its spot
// on close. There is no title or button: the cursor turns into a "[CLOSE]" label
// and a click anywhere (or Escape) puts the paper back.
export default function Lightbox({ item, from, point, onClosed }) {
    const overlayRef = useRef(null)
    const imgRef = useRef(null) // the image or video element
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
        if (!img) return
        if (item.video ? img.readyState >= 2 : img.complete && img.naturalWidth) open()
    }, [open, item.video])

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
            {item.video ? (
                <video
                    ref={imgRef}
                    src={item.video}
                    poster={item.poster}
                    autoPlay
                    muted
                    loop
                    playsInline
                    onLoadedData={open}
                    onLoadedMetadata={open}
                    className="max-w-[90vw] max-h-[86dvh] object-contain will-change-transform"
                />
            ) : (
                <img
                    ref={imgRef}
                    src={item.image}
                    alt={item.title}
                    draggable="false"
                    onLoad={open}
                    className="max-w-[90vw] max-h-[86dvh] object-contain will-change-transform"
                />
            )}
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
