import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'

const FORM_ENDPOINT = 'https://api.web3forms.com/submit'
const ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_KEY
const MAIL_TO = 'malibiranleigabriel@gmail.com'

const PURPOSES = [
    { id: 'hello', label: 'Just a hello', file: 'GENERAL', placeholder: 'What is on your mind?' },
    { id: 'business', label: 'Business', file: 'NEW BUSINESS', placeholder: 'What are we making?' },
    { id: 'commission', label: 'Commission', file: 'COMMISSION', placeholder: 'What should I make for you?' },
]

const BUDGETS = ['Not sure yet', 'Under $100', '$100 - $300', '$300 - $1,000', '$1,000+']

const PAPER = '#efeeea'
const INK = '#1d1d1b'
const MUTED = '#7a7972'
const RULE = '#cfcec7'

const formatDate = (date) =>
    date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()

// Zigzag torn edge along the top of the ticket.
const TICKET_CLIP = (() => {
    const steps = 30
    const points = ['0 7px']
    for (let i = 1; i <= steps; i += 1) points.push(`${((i * 100) / steps).toFixed(2)}% ${i % 2 ? '0' : '7px'}`)
    points.push('100% 100%', '0 100%')
    return `polygon(${points.join(', ')})`
})()

// Fixed bar widths so the barcode looks the same on every render.
const BARS = [2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 3, 2, 1, 1, 2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1]

const ruled = {
    backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent 29px, ${RULE} 29px, ${RULE} 30px)`,
    lineHeight: '30px',
}

/**
 * Immersive contact card. It opens from the point that was clicked as an expanding
 * circle of #212121, the content rises in one line at a time, and the message is
 * sent to the Gmail inbox through Web3Forms (VITE_WEB3FORMS_KEY). Without a key it
 * falls back to the visitor's mail app with everything prefilled.
 */
export default function ContactCard({ open, origin, onClose }) {
    const rootRef = useRef(null)
    const panelRef = useRef(null)
    const glowRef = useRef(null)
    const [mounted, setMounted] = useState(open)
    const [purpose, setPurpose] = useState('hello')
    const [values, setValues] = useState({ name: '', email: '', message: '', company: '', via: '', budget: BUDGETS[0], deadline: '', botcheck: '' })
    const [errors, setErrors] = useState({})
    const [status, setStatus] = useState('idle') // idle | sending | sent | error
    const closingRef = useRef(false)

    const current = PURPOSES.find((item) => item.id === purpose)

    useEffect(() => {
        if (open) {
            closingRef.current = false
            setMounted(true)
        }
    }, [open])

    const finishClose = useCallback(() => {
        setMounted(false)
        setStatus((s) => (s === 'sent' ? 'idle' : s))
        onClose()
    }, [onClose])

    const close = useCallback(() => {
        if (closingRef.current) return
        closingRef.current = true
        const root = rootRef.current
        if (!root) return finishClose()
        const x = origin?.x ?? window.innerWidth / 2
        const y = origin?.y ?? window.innerHeight / 2
        gsap.to(root.querySelectorAll('[data-in]'), { opacity: 0, y: -16, duration: 0.3, stagger: 0.02, ease: 'power2.in' })
        gsap.to(root, {
            clipPath: `circle(0% at ${x}px ${y}px)`,
            duration: 0.8,
            delay: 0.15,
            ease: 'power3.inOut',
            onComplete: finishClose,
        })
        return undefined
    }, [origin, finishClose])

    // Open animation: expanding circle, then the content rises in.
    useLayoutEffect(() => {
        if (!mounted || !open) return undefined
        const root = rootRef.current
        if (!root) return undefined
        const x = origin?.x ?? window.innerWidth / 2
        const y = origin?.y ?? window.innerHeight / 2
        const ctx = gsap.context(() => {
            gsap.fromTo(
                root,
                { clipPath: `circle(0% at ${x}px ${y}px)` },
                { clipPath: `circle(150% at ${x}px ${y}px)`, duration: 1.1, ease: 'power3.inOut', clearProps: 'clipPath' }
            )
            gsap.fromTo(
                root.querySelectorAll('[data-in]'),
                { y: 48, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.07, delay: 0.55 }
            )
            gsap.fromTo('[data-paper]', { y: 90, rotation: -2.5, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1.2, ease: 'power4.out', delay: 0.45 })
            gsap.fromTo('[data-ticket]', { y: -70, rotation: 7, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1.5, ease: 'elastic.out(1, 0.55)', delay: 0.95 })
            gsap.fromTo('[data-blob]', { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.8, ease: 'power2.out', stagger: 0.2, delay: 0.3 })
        }, root)
        return () => ctx.revert()
    }, [mounted, open, origin])

    // Lock page scroll, close on Escape, and let a soft glow follow the pointer.
    useEffect(() => {
        if (!mounted) return undefined
        const previous = document.documentElement.style.overflow
        document.documentElement.style.overflow = 'hidden'
        const onKey = (event) => {
            if (event.key === 'Escape') close()
        }
        document.addEventListener('keydown', onKey)

        const glow = glowRef.current
        let onMove
        if (glow && !window.matchMedia('(hover: none)').matches) {
            const moveX = gsap.quickTo(glow, 'x', { duration: 0.9, ease: 'power3.out' })
            const moveY = gsap.quickTo(glow, 'y', { duration: 0.9, ease: 'power3.out' })
            onMove = (event) => {
                moveX(event.clientX)
                moveY(event.clientY)
            }
            window.addEventListener('pointermove', onMove)
        }
        return () => {
            document.documentElement.style.overflow = previous
            document.removeEventListener('keydown', onKey)
            if (onMove) window.removeEventListener('pointermove', onMove)
        }
    }, [mounted, close])

    const set = (key) => (event) => {
        setValues((prev) => ({ ...prev, [key]: event.target.value }))
        if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
    }

    const compose = () => {
        const lines = [values.message.trim(), '', '---', `Purpose: ${current.label}`, `From: ${values.name.trim()} <${values.email.trim()}>`]
        if (values.via.trim()) lines.push(`Found me via: ${values.via.trim()}`)
        if (purpose === 'business' && values.company.trim()) lines.push(`Company / project: ${values.company.trim()}`)
        if (purpose === 'commission') {
            lines.push(`Budget: ${values.budget}`)
            if (values.deadline.trim()) lines.push(`Deadline: ${values.deadline.trim()}`)
        }
        return lines.join('\n')
    }

    const submit = async (event) => {
        event.preventDefault()
        if (status === 'sending') return
        const next = {}
        if (!values.name.trim()) next.name = 'Tell me your name.'
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) next.email = 'Enter a valid email so I can reply.'
        if (values.message.trim().length < 10) next.message = 'A few more words, please.'
        setErrors(next)
        if (Object.keys(next).length) return
        if (values.botcheck) return // honeypot

        const subject = `Portfolio: ${current.label} from ${values.name.trim()}`
        const body = compose()

        if (!ACCESS_KEY) {
            window.location.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
            setStatus('sent')
            return
        }

        setStatus('sending')
        try {
            const response = await fetch(FORM_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({
                    access_key: ACCESS_KEY,
                    subject,
                    from_name: values.name.trim(),
                    name: values.name.trim(),
                    email: values.email.trim(),
                    replyto: values.email.trim(),
                    purpose: current.label,
                    message: body,
                    botcheck: '',
                }),
            })
            const data = await response.json()
            if (!response.ok || !data.success) throw new Error(data.message || 'failed')
            setStatus('sent')
        } catch {
            setStatus('error')
        }
    }

    // Success state fades in.
    useEffect(() => {
        if (status !== 'sent') return
        const el = panelRef.current?.querySelector('[data-sent]')
        if (el) gsap.fromTo(el.children, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out', stagger: 0.1 })
    }, [status])

    if (!mounted) return null

    const today = new Date()
    const replyBy = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000)
    const ready = values.name.trim() && values.email.trim() && values.message.trim()
    const ticketStatus = status === 'sent' ? 'SENT' : status === 'sending' ? 'SENDING' : ready ? 'READY TO SEND' : 'BEING WRITTEN'

    const rowLabel = 'shrink-0 whitespace-pre text-[12px] tracking-[0.12em] uppercase'
    const rowInput =
        'min-w-0 flex-1 border-0 bg-transparent px-0 py-2 text-[14px] outline-none placeholder:text-[#8d8c85] focus:placeholder:text-[#b6b5ad]'

    return createPortal(
        <div
            ref={rootRef}
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label="Contact"
            className="keep-scheme fixed inset-0 z-[400] overflow-y-auto bg-[#212121] text-[#f4f4f4]"
            style={{ clipPath: 'circle(0% at 50% 50%)' }}
        >
            {/* Dark desk: slow drifting glows and a soft light that trails the pointer. */}
            <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
                <div data-blob className="contact-blob absolute -left-[10vw] top-[8vh] h-[46vw] w-[46vw] rounded-full bg-[#ffff00]/[0.06] blur-[90px]" />
                <div data-blob className="contact-blob contact-blob--b absolute -right-[12vw] bottom-[-6vh] h-[52vw] w-[52vw] rounded-full bg-[#0034ff]/[0.14] blur-[110px]" />
                <div ref={glowRef} className="absolute left-0 top-0 -ml-[14rem] -mt-[14rem] h-[28rem] w-[28rem] rounded-full bg-[#ffff00]/[0.05] blur-[70px]" />
            </div>
            <style>{`
                @keyframes contactFloat { 0%,100% { transform: translate3d(0,0,0) } 50% { transform: translate3d(4vw,3vh,0) } }
                .contact-blob { animation: contactFloat 16s ease-in-out infinite; }
                .contact-blob--b { animation-duration: 21s; animation-direction: reverse; }
                .letter-check { transition: transform .45s cubic-bezier(.34,1.56,.64,1), color .25s ease; }
                .letter-check:hover { transform: translateY(-2px); }
                .letter-send { transition: transform .5s cubic-bezier(.34,1.56,.64,1), background-color .3s ease; }
                .letter-send:hover:not(:disabled) { transform: translateY(-2px) scale(1.03); }
                .letter-send:active:not(:disabled) { transform: scale(.97); }
                .letter-paper::before {
                    content: ''; position: absolute; inset: 0; pointer-events: none; opacity: .5; mix-blend-mode: multiply;
                    background-image: radial-gradient(rgba(0,0,0,.05) 1px, transparent 1px); background-size: 3px 3px;
                }
                @media (prefers-reduced-motion: reduce) { .contact-blob { animation: none; } }
            `}</style>

            <div ref={panelRef} className="relative mx-auto flex min-h-full w-full max-w-[1100px] flex-col px-4 py-5 sm:px-8 sm:py-8">
                <div data-in className="mb-5 flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.25em] text-white/45 font-mono-custom">Contact</span>
                    <button
                        type="button"
                        onClick={close}
                        className="min-h-11 cursor-pointer px-1 text-[12px] uppercase tracking-[0.2em] text-white/80 transition-colors duration-300 hover:text-[#ffff00] font-mono-custom"
                    >
                        [Close]
                    </button>
                </div>

                <div className="relative mx-auto my-auto w-full max-w-[800px] pb-10 md:pr-0">
                    {/* The letter */}
                    <form
                        data-paper
                        onSubmit={submit}
                        noValidate
                        className="letter-paper relative px-6 pb-8 pt-10 font-mono-custom shadow-[0_40px_90px_rgba(0,0,0,0.5)] sm:px-[72px] sm:pb-10 sm:pt-[66px]"
                        style={{ background: PAPER, color: INK }}
                    >
                        <header data-in className="relative flex items-center gap-5 pb-5" style={{ borderBottom: `1px solid ${RULE}` }}>
                            <div
                                className="grid h-[60px] w-[60px] shrink-0 place-items-center rounded-full text-[22px]"
                                style={{ border: `2px solid ${MUTED}`, fontFamily: "'Tritopani', serif", color: INK }}
                                aria-hidden="true"
                            >
                                lg
                            </div>
                            <div className="min-w-0">
                                <p className="m-0 text-[19px] font-medium tracking-[-0.01em]">Lei Gabriel Malibiran</p>
                                <p className="m-0 mt-1 text-[11px] uppercase tracking-[0.1em]" style={{ color: MUTED }}>
                                    Frontend developer &amp; designer
                                </p>
                                <p className="m-0 text-[11px] uppercase tracking-[0.1em] break-all" style={{ color: MUTED }}>
                                    {MAIL_TO} · Calapan, Philippines
                                </p>
                            </div>
                        </header>

                        {status === 'sent' ? (
                            <div data-sent className="flex flex-col items-start gap-5 py-16">
                                <p className="m-0 text-[12px] uppercase tracking-[0.22em]" style={{ color: MUTED }}>
                                    {ACCESS_KEY ? 'Delivered' : 'Opening your mail app'}
                                </p>
                                <h2 className="m-0 text-[clamp(3.2rem,11vw,6.5rem)] font-normal leading-[1.1]" style={{ fontFamily: "'Tritopani', serif" }}>
                                    Thank you.
                                </h2>
                                <p className="m-0 max-w-[46ch] text-[14px] leading-relaxed" style={{ color: MUTED }}>
                                    {ACCESS_KEY
                                        ? `Got it, ${values.name.trim().split(' ')[0]}. I will reply to ${values.email.trim()} soon.`
                                        : 'Your letter is ready in your mail app. Press send there to deliver it.'}
                                </p>
                                <button
                                    type="button"
                                    onClick={close}
                                    className="letter-send mt-2 cursor-pointer rounded-md px-5 py-2.5 text-[13px] font-medium text-white"
                                    style={{ background: INK }}
                                >
                                    Back to the site
                                </button>
                            </div>
                        ) : (
                            <>
                                <p data-in className="m-0 mt-8 text-[12px] tracking-[0.08em]" style={{ color: MUTED }}>
                                    {formatDate(today)}
                                </p>
                                <p data-in className="m-0 mt-5 text-[16px]">Dear Lei,</p>

                                <div data-in className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2" role="radiogroup" aria-label="Purpose">
                                    <span className={rowLabel} style={{ color: MUTED }}>RE ::</span>
                                    {PURPOSES.map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            role="radio"
                                            aria-checked={purpose === item.id}
                                            onClick={() => setPurpose(item.id)}
                                            className="letter-check cursor-pointer border-0 bg-transparent p-0 text-[14px]"
                                            style={{ color: purpose === item.id ? INK : MUTED, fontWeight: purpose === item.id ? 500 : 400 }}
                                        >
                                            [{purpose === item.id ? 'X' : ' '}] {item.label}
                                        </button>
                                    ))}
                                </div>

                                <div data-in className="mt-3 flex items-center gap-3" style={{ borderBottom: `1px solid ${RULE}` }}>
                                    <label htmlFor="contact-email" className={rowLabel} style={{ color: MUTED }}>FROM ::</label>
                                    <input id="contact-email" type="email" autoComplete="email" className={rowInput} value={values.email} onChange={set('email')} placeholder="you@studio.com" aria-invalid={!!errors.email} />
                                </div>
                                {errors.email && <p className="m-0 mt-1 text-[12px] text-[#b3261e]">{errors.email}</p>}

                                <div data-in className="mt-1 flex items-center gap-3" style={{ borderBottom: `1px solid ${RULE}` }}>
                                    <label htmlFor="contact-via" className={rowLabel} style={{ color: MUTED }}>VIA  ::</label>
                                    <input id="contact-via" className={rowInput} value={values.via} onChange={set('via')} placeholder="How did you find me? (optional)" />
                                </div>

                                {purpose === 'business' && (
                                    <div data-in className="mt-1 flex items-center gap-3" style={{ borderBottom: `1px solid ${RULE}` }}>
                                        <label htmlFor="contact-company" className={rowLabel} style={{ color: MUTED }}>ORG  ::</label>
                                        <input id="contact-company" className={rowInput} value={values.company} onChange={set('company')} placeholder="Company or project (optional)" />
                                    </div>
                                )}
                                {purpose === 'commission' && (
                                    <>
                                        <div data-in className="mt-1 flex items-center gap-3" style={{ borderBottom: `1px solid ${RULE}` }}>
                                            <label htmlFor="contact-budget" className={rowLabel} style={{ color: MUTED }}>BUDGET ::</label>
                                            <select id="contact-budget" className={`${rowInput} cursor-pointer`} value={values.budget} onChange={set('budget')}>
                                                {BUDGETS.map((item) => (
                                                    <option key={item} value={item}>{item}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div data-in className="mt-1 flex items-center gap-3" style={{ borderBottom: `1px solid ${RULE}` }}>
                                            <label htmlFor="contact-deadline" className={rowLabel} style={{ color: MUTED }}>DUE ::</label>
                                            <input id="contact-deadline" className={rowInput} value={values.deadline} onChange={set('deadline')} placeholder="e.g. end of next month (optional)" />
                                        </div>
                                    </>
                                )}

                                <div data-in className="mt-6">
                                    <label htmlFor="contact-message" className="sr-only">Message</label>
                                    <textarea
                                        id="contact-message"
                                        rows={5}
                                        value={values.message}
                                        onChange={set('message')}
                                        placeholder={current.placeholder}
                                        aria-invalid={!!errors.message}
                                        className="block w-full resize-none border-0 bg-transparent p-0 text-[14px] outline-none placeholder:text-[#8d8c85]"
                                        style={ruled}
                                    />
                                    {errors.message && <p className="m-0 mt-1 text-[12px] text-[#b3261e]">{errors.message}</p>}
                                </div>

                                <p data-in className="m-0 mt-8 text-[16px]">Sincerely,</p>

                                <div data-in className="mt-6">
                                    <label htmlFor="contact-name" className="sr-only">Your name</label>
                                    <input
                                        id="contact-name"
                                        autoComplete="name"
                                        value={values.name}
                                        onChange={set('name')}
                                        placeholder="sign here"
                                        aria-invalid={!!errors.name}
                                        className="w-full border-0 bg-transparent px-0 pb-1 pt-4 text-[34px] leading-none outline-none placeholder:text-[14px] placeholder:text-[#8d8c85]"
                                        style={{ borderBottom: `1px solid ${RULE}`, fontFamily: "'Tritopani', serif", color: INK }}
                                    />
                                    {errors.name && <p className="m-0 mt-1 text-[12px] text-[#b3261e]">{errors.name}</p>}
                                    <p className="m-0 mt-3 text-[14px]" style={{ color: values.name.trim() ? INK : MUTED, borderBottom: `1px solid ${RULE}`, paddingBottom: 6 }}>
                                        {values.name.trim() || 'Your name'}
                                    </p>
                                </div>

                                {/* Honeypot: real visitors never see or fill this. */}
                                <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={values.botcheck} onChange={set('botcheck')} className="absolute -left-[9999px] h-0 w-0 opacity-0" name="botcheck" />

                                <div data-in className="mt-6 flex flex-wrap items-center justify-between gap-4">
                                    <p className="m-0 text-[11px] uppercase tracking-[0.1em]" style={{ color: MUTED }}>
                                        One reply, no newsletter · {values.name.trim() ? 'Signed' : 'Not yet signed'}
                                    </p>
                                    <div className="flex items-center gap-4">
                                        {status === 'error' && <span className="text-[12px] text-[#b3261e]">Could not send. Try again.</span>}
                                        <button
                                            type="submit"
                                            disabled={status === 'sending'}
                                            className="letter-send cursor-pointer rounded-md border-0 px-4 py-2.5 text-[13px] font-medium text-white disabled:cursor-wait disabled:opacity-60"
                                            style={{ background: INK }}
                                        >
                                            {status === 'sending' ? 'Sending...' : 'Send it'}
                                        </button>
                                    </div>
                                </div>
                            </>
                        )}
                    </form>

                    {/* Intake ticket: torn top edge, paperclip, barcode. It fills in as the letter does. */}
                    <aside
                        data-ticket
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-5 right-3 z-10 hidden w-[246px] origin-top-right px-5 pb-4 pt-8 font-mono-custom md:block lg:-right-[110px]"
                        style={{ background: '#f4f3ef', color: INK, clipPath: TICKET_CLIP, boxShadow: '0 20px 40px rgba(0,0,0,.35)' }}
                    >
                        <p className="m-0 text-[11px] font-medium tracking-[0.04em]">LEI GABRIEL:: PRESS</p>
                        <p className="m-0 text-[9.5px] tracking-[0.1em]" style={{ color: MUTED }}>INTAKE · COUNTER 01</p>
                        <div className="my-3" style={{ borderTop: `1px dashed ${RULE}` }} />
                        {[
                            ['JOB', current.label.toUpperCase()],
                            ['RECEIVED', formatDate(today)],
                            ['REPLY BY', formatDate(replyBy)],
                            ['STATUS', ticketStatus],
                            ['FILE UNDER', current.file],
                        ].map(([k, v]) => (
                            <div key={k} className="flex items-baseline justify-between gap-3 py-[7px] text-[10px] tracking-[0.06em]" style={{ borderBottom: `1px solid ${RULE}` }}>
                                <span style={{ color: MUTED }}>{k}</span>
                                <span className="text-right font-medium">{v}</span>
                            </div>
                        ))}
                        <div className="mt-3 flex h-[28px] items-stretch gap-[1.5px]">
                            {BARS.map((w, i) => (
                                <span key={i} style={{ width: w + 0.5, background: i % 2 ? 'transparent' : INK }} />
                            ))}
                        </div>
                        <p className="m-0 mt-2 text-[9px] tracking-[0.1em]" style={{ color: MUTED }}>KEEP THIS HALF</p>
                        <svg className="absolute -left-1 -top-5" width="26" height="78" viewBox="0 0 26 78" fill="none" aria-hidden="true">
                            <path d="M17 24V60a8 8 0 0 1-16 0V14a11 11 0 0 1 22 0v46a14 14 0 0 1-28 0" transform="translate(2 4) scale(.9)" stroke="#8f8f8f" strokeWidth="2.4" strokeLinecap="round" />
                        </svg>
                    </aside>
                </div>
            </div>
        </div>,
        document.body
    )
}
