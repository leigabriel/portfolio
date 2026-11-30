import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'

const FORM_ENDPOINT = 'https://api.web3forms.com/submit'
const ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_KEY
const MAIL_TO = 'malibiranleigabriel@gmail.com'

const PURPOSES = [
    { id: 'hello', label: 'Just Hello', title: 'Say hello.', hint: 'No agenda needed. Tell me what is on your mind.' },
    { id: 'business', label: 'Business', title: "Let's work together.", hint: 'A project, a role or a collaboration. Give me the outline.' },
    { id: 'commission', label: 'Commission', title: 'Commission a piece.', hint: 'Posters, web design or motion. Tell me what you need made.' },
]

const BUDGETS = ['Not sure yet', 'Under $100', '$100 - $300', '$300 - $1,000', '$1,000+']

const field =
    'w-full border-0 border-b border-white/25 bg-transparent px-0 py-3 text-[15px] text-[#f4f4f4] placeholder:text-white/30 outline-none transition-colors duration-300 focus:border-[#ffff00] font-mono-custom'
const label = 'block text-[11px] uppercase tracking-[0.22em] text-white/45 font-mono-custom'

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
    const [values, setValues] = useState({ name: '', email: '', message: '', company: '', budget: BUDGETS[0], deadline: '', botcheck: '' })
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

    // Headline swaps with a short fade when the purpose changes.
    const pickPurpose = (id) => {
        if (id === purpose) return
        const el = panelRef.current?.querySelector('[data-headline]')
        if (!el) return setPurpose(id)
        gsap.to(el, {
            opacity: 0,
            y: -12,
            duration: 0.18,
            onComplete: () => {
                setPurpose(id)
                gsap.fromTo(el, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' })
            },
        })
        return undefined
    }

    const set = (key) => (event) => {
        setValues((prev) => ({ ...prev, [key]: event.target.value }))
        if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
    }

    const compose = () => {
        const lines = [values.message.trim(), '', '---', `Purpose: ${current.label}`, `From: ${values.name.trim()} <${values.email.trim()}>`]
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
            {/* Ambient depth: slow drifting colour blobs and a glow that trails the pointer. */}
            <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
                <div data-blob className="contact-blob absolute -left-[10vw] top-[8vh] h-[46vw] w-[46vw] rounded-full bg-[#ffff00]/[0.07] blur-[90px]" />
                <div data-blob className="contact-blob contact-blob--b absolute -right-[12vw] bottom-[-6vh] h-[52vw] w-[52vw] rounded-full bg-[#0034ff]/[0.16] blur-[110px]" />
                <div ref={glowRef} className="absolute left-0 top-0 -ml-[14rem] -mt-[14rem] h-[28rem] w-[28rem] rounded-full bg-[#ffff00]/[0.05] blur-[70px]" />
            </div>
            <style>{`
                @keyframes contactFloat { 0%,100% { transform: translate3d(0,0,0) } 50% { transform: translate3d(4vw,3vh,0) } }
                .contact-blob { animation: contactFloat 16s ease-in-out infinite; }
                .contact-blob--b { animation-duration: 21s; animation-direction: reverse; }
                .purpose-card { transition: background-color .35s ease, border-color .35s ease, color .35s ease, transform .5s cubic-bezier(.34,1.56,.64,1); }
                .purpose-card:hover { transform: translateY(-3px); }
                .purpose-card[aria-checked='true'] { background: #ffff00; border-color: #ffff00; color: #212121; }
                @media (prefers-reduced-motion: reduce) { .contact-blob { animation: none; } }
            `}</style>

            <div ref={panelRef} className="relative mx-auto flex min-h-full w-full max-w-5xl flex-col px-5 py-6 sm:px-10 sm:py-10">
                <div data-in className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.25em] text-white/45 font-mono-custom">Contact / {MAIL_TO}</span>
                    <button
                        type="button"
                        onClick={close}
                        className="min-h-11 cursor-pointer px-1 text-[12px] uppercase tracking-[0.2em] text-white/80 transition-colors duration-300 hover:text-[#ffff00] font-mono-custom"
                    >
                        [Close]
                    </button>
                </div>

                {status === 'sent' ? (
                    <div data-sent className="flex flex-1 flex-col items-start justify-center gap-6 py-16">
                        <p className="m-0 text-[11px] uppercase tracking-[0.25em] text-[#ffff00] font-mono-custom">
                            {ACCESS_KEY ? 'Message sent' : 'Opening your mail app'}
                        </p>
                        <h2 className="m-0 text-[clamp(3.5rem,12vw,10rem)] leading-[1.05] font-normal" style={{ fontFamily: "'Tritopani', serif" }}>
                            Thank you.
                        </h2>
                        <p className="m-0 max-w-[48ch] text-[15px] leading-relaxed text-white/65 font-mono-custom">
                            {ACCESS_KEY
                                ? `Got it, ${values.name.trim().split(' ')[0]}. I'll reply to ${values.email.trim()} soon.`
                                : 'Your message is ready in your mail app. Press send there to deliver it.'}
                        </p>
                        <button
                            type="button"
                            onClick={close}
                            className="mt-2 cursor-pointer rounded-full border border-white/30 px-7 py-3 text-[12px] uppercase tracking-[0.2em] transition-colors duration-300 hover:border-[#ffff00] hover:text-[#ffff00] font-mono-custom"
                        >
                            Back to the site
                        </button>
                    </div>
                ) : (
                    <form onSubmit={submit} noValidate className="flex flex-1 flex-col justify-center gap-8 py-10 sm:gap-10">
                        <div data-in>
                            <p className="m-0 mb-4 text-[11px] uppercase tracking-[0.25em] text-white/45 font-mono-custom">What is this about?</p>
                            <div role="radiogroup" aria-label="Purpose" className="flex flex-wrap gap-3">
                                {PURPOSES.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        role="radio"
                                        aria-checked={purpose === item.id}
                                        onClick={() => pickPurpose(item.id)}
                                        className="purpose-card cursor-pointer rounded-full border border-white/25 px-6 py-3 text-[12px] uppercase tracking-[0.18em] font-mono-custom"
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div data-in data-headline>
                            <h2 className="m-0 text-[clamp(3.2rem,10vw,8.5rem)] leading-[1.1] font-normal" style={{ fontFamily: "'Tritopani', serif" }}>
                                {current.title}
                            </h2>
                            <p className="m-0 mt-2 max-w-[56ch] text-[14px] leading-relaxed text-white/55 font-mono-custom">{current.hint}</p>
                        </div>

                        <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
                            <div data-in>
                                <label className={label} htmlFor="contact-name">Name</label>
                                <input id="contact-name" className={field} value={values.name} onChange={set('name')} autoComplete="name" placeholder="Your name" aria-invalid={!!errors.name} />
                                {errors.name && <p className="m-0 mt-2 text-[12px] text-[#ff6b6b] font-mono-custom">{errors.name}</p>}
                            </div>
                            <div data-in>
                                <label className={label} htmlFor="contact-email">Email</label>
                                <input id="contact-email" type="email" className={field} value={values.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" aria-invalid={!!errors.email} />
                                {errors.email && <p className="m-0 mt-2 text-[12px] text-[#ff6b6b] font-mono-custom">{errors.email}</p>}
                            </div>

                            {purpose === 'business' && (
                                <div data-in className="sm:col-span-2">
                                    <label className={label} htmlFor="contact-company">Company or project (optional)</label>
                                    <input id="contact-company" className={field} value={values.company} onChange={set('company')} placeholder="Where do you work, or what are you building?" />
                                </div>
                            )}
                            {purpose === 'commission' && (
                                <>
                                    <div data-in>
                                        <label className={label} htmlFor="contact-budget">Budget</label>
                                        <select id="contact-budget" className={`${field} cursor-pointer`} value={values.budget} onChange={set('budget')}>
                                            {BUDGETS.map((item) => (
                                                <option key={item} value={item} className="bg-[#212121]">{item}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div data-in>
                                        <label className={label} htmlFor="contact-deadline">Deadline (optional)</label>
                                        <input id="contact-deadline" className={field} value={values.deadline} onChange={set('deadline')} placeholder="e.g. end of next month" />
                                    </div>
                                </>
                            )}

                            <div data-in className="sm:col-span-2">
                                <label className={label} htmlFor="contact-message">Message</label>
                                <textarea id="contact-message" rows={4} className={`${field} resize-none`} value={values.message} onChange={set('message')} placeholder="Write here..." aria-invalid={!!errors.message} />
                                {errors.message && <p className="m-0 mt-2 text-[12px] text-[#ff6b6b] font-mono-custom">{errors.message}</p>}
                            </div>

                            {/* Honeypot: real visitors never see or fill this. */}
                            <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={values.botcheck} onChange={set('botcheck')} className="absolute -left-[9999px] h-0 w-0 opacity-0" name="botcheck" />
                        </div>

                        <div data-in className="flex flex-wrap items-center gap-5">
                            <button
                                type="submit"
                                disabled={status === 'sending'}
                                className="cursor-pointer rounded-full bg-[#ffff00] px-9 py-4 text-[12px] font-medium uppercase tracking-[0.22em] text-[#212121] transition-transform duration-500 [transition-timing-function:cubic-bezier(.34,1.56,.64,1)] hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 font-mono-custom"
                            >
                                {status === 'sending' ? 'Sending...' : 'Send message'}
                            </button>
                            {status === 'error' && (
                                <p className="m-0 text-[12px] text-[#ff6b6b] font-mono-custom">
                                    Could not send. Try again, or write to {MAIL_TO}.
                                </p>
                            )}
                        </div>
                    </form>
                )}
            </div>
        </div>,
        document.body
    )
}
