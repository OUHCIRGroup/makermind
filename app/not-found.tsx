import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-6 py-16">
      <span className="text-8xl mb-6" role="img" aria-label="thinking">🤔</span>
      <h1 className="text-4xl font-extrabold text-gray-800 mb-3">Oops! Page not found</h1>
      <p className="text-xl text-gray-500 mb-8">Let's go back and explore something cool</p>
      <Link
        href="/"
        className="px-8 py-4 bg-amber-400 hover:bg-amber-300 text-gray-900 font-bold text-lg rounded-2xl transition-colors"
      >
        ← Back to MakerMind
      </Link>
    </div>
  )
}
