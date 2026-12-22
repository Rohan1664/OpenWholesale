import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { FiArrowLeft, FiHome } from 'react-icons/fi'

const SadMascot = ({ mirrored = false }) => (
  <div
    aria-hidden="true"
    className={`relative hidden h-44 w-28 shrink-0 sm:block md:h-56 md:w-36 ${mirrored ? '-scale-x-100' : ''}`}
  >
    <div className="absolute left-1/2 top-7 h-32 w-24 -translate-x-1/2 rounded-[48%_52%_46%_54%/55%_48%_52%_45%] bg-primary md:h-40 md:w-32" />

    <span className="absolute left-[41%] top-[42%] h-2 w-1 rounded-full bg-dark-text md:top-[40%]" />
    <span className="absolute left-[58%] top-[42%] h-2 w-1 rounded-full bg-dark-text md:top-[40%]" />
    <span className="absolute left-1/2 top-[51%] h-3 w-7 -translate-x-1/2 rounded-t-full border-x-2 border-t-2 border-dark-text/70 md:top-[49%]" />

    <span className="absolute left-4 top-[48%] h-20 w-3 -rotate-[18deg] rounded-full bg-primary md:left-3 md:h-24" />
    <span className="absolute right-4 top-[47%] h-20 w-3 rotate-[18deg] rounded-full bg-primary md:right-3 md:h-24" />
    <span className="absolute bottom-3 left-[30%] h-20 w-3 rounded-full bg-primary md:h-24" />
    <span className="absolute bottom-3 right-[30%] h-20 w-3 rounded-full bg-primary md:h-24" />
    <span className="absolute bottom-1 left-[17%] h-4 w-12 rounded-full bg-primary" />
    <span className="absolute bottom-1 right-[17%] h-4 w-12 rounded-full bg-primary" />

    <span className="absolute left-[45%] top-2 h-10 w-3 -rotate-12 rounded-full bg-primary" />
    <span className="absolute left-[54%] top-0 h-11 w-3 rotate-12 rounded-full bg-primary" />
  </div>
)

const NotFound = () => {
  const navigate = useNavigate()
  const user = useSelector((state) => state.auth.user)

  const homePath = useMemo(() => {
    if (user?.role === 'admin') return '/admin/dashboard'
    if (user?.role === 'delivery') return '/delivery/dashboard'
    return '/'
  }, [user?.role])

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1)
      return
    }
    navigate(homePath, { replace: true })
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#fffdfb] px-5 py-10">
      <div className="pointer-events-none absolute -left-24 top-8 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-primary/5 blur-3xl" />

      <section className="relative w-full max-w-5xl text-center">
        <p className="mb-1 text-2xl font-light tracking-[0.12em] text-gray-500 sm:text-3xl">
          OOPS ...
        </p>

        <div className="mx-auto flex items-end justify-center gap-3 sm:gap-6 md:gap-8">
          <SadMascot />

          <div className="relative pb-7 sm:pb-9">
            <div className="select-none text-[6.5rem] font-black leading-none tracking-[-0.07em] text-primary sm:text-[10rem] md:text-[12rem] lg:text-[16rem]">
              404
            </div>
            <div className="absolute bottom-0 left-1/2 h-3 w-[85%] -translate-x-1/2 rounded-[50%] bg-black/[0.06] blur-sm" />
          </div>

          <SadMascot mirrored />
        </div>

        <h1 className="mt-1 text-xl font-light uppercase tracking-[0.08em] text-gray-500 sm:text-2xl md:text-3xl lg:text-4xl">
          Page <span className="font-extrabold text-gray-600">Not Found</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-gray-500 sm:text-base">
          The page you are looking for may have been moved, deleted, or the address may be incorrect.
        </p>

        <div className="mt-6 grid w-full grid-cols-2 gap-2 sm:mt-8 sm:flex sm:w-auto sm:flex-row sm:gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-full border-2 border-primary bg-white px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/5 focus:outline-none focus:ring-4 focus:ring-primary/20 sm:min-w-[180px] sm:gap-2 sm:px-6 sm:py-3 sm:text-sm"
          >
            <FiArrowLeft className="h-5 w-5" />
            Go Back
          </button>

          <button
            type="button"
            onClick={() => navigate(homePath, { replace: true })}
            className="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-white shadow-lg shadow-primary/20 transition hover:bg-primary-dark focus:outline-none focus:ring-4 focus:ring-primary/20 sm:min-w-[200px] sm:gap-2 sm:px-7 sm:py-3 sm:text-sm"
          >
            <FiHome className="h-5 w-5" />
            Bring Me To Home
          </button>
        </div>
      </section>
    </main>
  )
}

export default NotFound
