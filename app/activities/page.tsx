'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

type Activity = {
  id: string
  title: string
  description: string
  ageMin: number
  ageMax: number
  category: string
  createdAt: string
}

type CategoryFilter = 'ALL' | 'MAKING' | 'CODING' | 'SCIENCE' | 'ART'
type AgeFilter = 'ALL' | '6-8' | '8-10' | '10-12'

const CATEGORY_META: Record<
  string,
  { emoji: string; label: string; badge: string; btn: string; btnActive: string; card: string }
> = {
  ALL:      { emoji: '',   label: 'All',     badge: '',                          btn: 'bg-gray-100 text-gray-600 hover:bg-gray-200',   btnActive: 'bg-gray-600 text-white',    card: '' },
  MAKING:   { emoji: '🔨', label: 'MAKING',  badge: 'bg-orange-100 text-orange-700', btn: 'bg-orange-50 text-orange-600 hover:bg-orange-100', btnActive: 'bg-orange-500 text-white',  card: 'bg-orange-50' },
  CODING:   { emoji: '💻', label: 'CODING',  badge: 'bg-blue-100 text-blue-700',   btn: 'bg-blue-50 text-blue-600 hover:bg-blue-100',     btnActive: 'bg-blue-500 text-white',    card: 'bg-blue-50' },
  SCIENCE:  { emoji: '🔬', label: 'SCIENCE', badge: 'bg-green-100 text-green-700', btn: 'bg-green-50 text-green-600 hover:bg-green-100',   btnActive: 'bg-green-500 text-white',   card: 'bg-green-50' },
  ART:      { emoji: '🎨', label: 'ART',     badge: 'bg-pink-100 text-pink-700',   btn: 'bg-pink-50 text-pink-600 hover:bg-pink-100',     btnActive: 'bg-pink-500 text-white',    card: 'bg-pink-50' },
}

const CATEGORIES: CategoryFilter[] = ['ALL', 'MAKING', 'CODING', 'SCIENCE', 'ART']

const AGE_FILTERS: { label: string; value: AgeFilter }[] = [
  { label: 'All Ages', value: 'ALL' },
  { label: '6–8',      value: '6-8' },
  { label: '8–10',     value: '8-10' },
  { label: '10–12',    value: '10-12' },
]

function matchesAge(activity: Activity, filter: AgeFilter): boolean {
  if (filter === 'ALL') return true
  if (filter === '6-8')   return activity.ageMin <= 8  && activity.ageMax >= 6
  if (filter === '8-10')  return activity.ageMin <= 10 && activity.ageMax >= 8
  if (filter === '10-12') return activity.ageMin <= 12 && activity.ageMax >= 10
  return true
}

export default function ActivitiesPage() {
  const router = useRouter()
  const [activities, setActivities] = useState<Activity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [category, setCategory] = useState<CategoryFilter>('ALL')
  const [ageFilter, setAgeFilter] = useState<AgeFilter>('ALL')

  useEffect(() => {
    fetch('/api/activities')
      .then((r) => {
        if (!r.ok) throw new Error('fetch failed')
        return r.json()
      })
      .then((data: Activity[]) => setActivities(data))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [])

  const filtered = activities.filter(
    (a) =>
      (category === 'ALL' || a.category === category) &&
      matchesAge(a, ageFilter),
  )

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50 to-white">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-6 py-6 flex items-start gap-4">
          <button
            onClick={() => router.push('/')}
            className="text-2xl text-gray-400 hover:text-gray-700 transition-colors mt-1 shrink-0"
            aria-label="Back to home"
          >
            ←
          </button>
          <div>
            <h1 className="text-3xl font-extrabold text-gray-800">🛠️ Activity Library</h1>
            <p className="text-lg text-gray-500 mt-1">Pick an activity to start exploring with Sparky!</p>
          </div>
        </div>

        {/* Filter bar */}
        <div className="max-w-6xl mx-auto px-6 pb-5 flex flex-col gap-3">
          {/* Category filters */}
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat]
              const active = category === cat
              return (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-full text-sm font-bold transition-colors ${
                    active ? meta.btnActive : meta.btn
                  }`}
                >
                  {meta.emoji ? `${meta.emoji} ` : ''}{meta.label}
                </button>
              )
            })}
          </div>

          {/* Age filters */}
          <div className="flex flex-wrap gap-2">
            {AGE_FILTERS.map(({ label, value }) => {
              const active = ageFilter === value
              return (
                <button
                  key={value}
                  onClick={() => setAgeFilter(value)}
                  className={`px-4 py-2 rounded-full text-sm font-bold transition-colors ${
                    active
                      ? 'bg-violet-500 text-white'
                      : 'bg-violet-50 text-violet-600 hover:bg-violet-100'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        {error && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-5xl mb-4">😕</p>
            <p className="text-lg font-medium">Couldn't load activities. Please try refreshing.</p>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl shadow overflow-hidden animate-pulse">
                <div className="h-28 bg-gray-100" />
                <div className="p-5 flex flex-col gap-3">
                  <div className="h-5 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-100 rounded w-1/3" />
                  <div className="h-4 bg-gray-100 rounded w-full" />
                  <div className="h-4 bg-gray-100 rounded w-5/6" />
                  <div className="h-10 bg-gray-200 rounded-xl mt-2" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* No results */}
        {!loading && !error && filtered.length === 0 && (
          <div className="text-center py-20 text-gray-400">
            <p className="text-5xl mb-4">🔍</p>
            <p className="text-lg font-medium">No activities found for those filters.</p>
            <p className="text-base mt-1">Try selecting a different category or age range!</p>
          </div>
        )}

        {/* Activity grid */}
        {!loading && !error && filtered.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((activity) => (
              <ActivityCard key={activity.id} activity={activity} />
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

// ─── Activity card ─────────────────────────────────────────────────────────────

function ActivityCard({ activity }: { activity: Activity }) {
  const router = useRouter()
  const meta = CATEGORY_META[activity.category] ?? CATEGORY_META.MAKING

  function handleStart() {
    localStorage.setItem('mm_activity', activity.title)
    router.push('/session')
  }

  return (
    <div className="bg-white rounded-2xl shadow hover:shadow-md transition-shadow flex flex-col overflow-hidden">
      {/* Card header with emoji */}
      <div className={`${meta.card} flex items-center justify-center py-8 text-6xl`}>
        {meta.emoji}
      </div>

      <div className="flex flex-col flex-1 p-5 gap-3">
        {/* Title */}
        <h2 className="text-lg font-extrabold text-gray-800 leading-snug">{activity.title}</h2>

        {/* Age + category row */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-gray-400 font-medium">
            Ages {activity.ageMin}–{activity.ageMax}
          </span>
          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${meta.badge}`}>
            {activity.category}
          </span>
        </div>

        {/* Description */}
        <p className="text-base text-gray-600 leading-relaxed flex-1">{activity.description}</p>

        {/* CTA */}
        <button
          onClick={handleStart}
          className="mt-auto w-full py-3 bg-amber-400 hover:bg-amber-300 text-gray-900 font-bold rounded-xl text-base transition-colors"
        >
          Start with Sparky ✨
        </button>
      </div>
    </div>
  )
}
