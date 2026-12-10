import { useEffect } from 'react'
import WorksKeychain from '../components/works/WorksKeychain'
import { assetUrl } from '../lib/assets'

export default function NotFound({ navigate }) {
    useEffect(() => {
        const previous = document.title
        document.title = '404 Not Found | Lei Gabriel'
        return () => {
            document.title = previous
        }
    }, [])

    return (
        <main className="keep-scheme relative flex min-h-dvh flex-col items-center overflow-hidden bg-[#ffff00] text-[#000]">
            <h1 className="sr-only">404 &mdash; Page not found</h1>

            {/* The keychain hangs from the top centre of the screen. */}
            <div
                aria-hidden="true"
                className="pointer-events-none relative z-0 h-[clamp(14rem,42vh,26rem)] w-[min(78vw,22rem)] shrink-0"
            >
                <WorksKeychain src={assetUrl('models/workchain.glb')} className="inset-0 h-full w-full" />
            </div>

            <div className="font-mono-custom flex w-full flex-1 items-start justify-center px-6 pb-16 sm:px-8">
                <div className="flex w-full max-w-[19rem] flex-col gap-6 text-[13px] font-bold uppercase leading-snug tracking-[0.02em] sm:max-w-[21rem] sm:text-sm">
                    <p className="m-0 text-[clamp(1.6rem,4vw,2.4rem)] leading-none">:(</p>

                    <p className="m-0 text-[#000]/45">404</p>

                    <p className="m-0 text-balance">
                        We couldn&rsquo;t find this page. The link might be wrong or the page was deleted.
                        Let&rsquo;s go home
                    </p>

                    <button
                        type="button"
                        onClick={() => navigate('home')}
                        className="-ml-1 w-fit cursor-pointer border-none bg-transparent px-1 py-1 text-left font-bold uppercase tracking-[0.02em] text-[#000] transition-colors duration-300 hover:bg-[#000] hover:text-[#ffff00]"
                    >
                        Home
                    </button>
                </div>
            </div>
        </main>
    )
}
