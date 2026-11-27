import { useEffect, useState } from 'react'
import LabPage from './lab/LabPage'
import RidePage from './ride/RidePage'

// Two pages so far: #/ride (the phone on wheels) and #/lab (the vision test).
// With no address, phones open the ride and computers open the test page.
function currentPage(): 'ride' | 'lab' {
  const hash = location.hash.replace(/^#\/?/, '')
  if (hash === 'ride' || hash === 'lab') return hash
  return matchMedia('(pointer: coarse)').matches ? 'ride' : 'lab'
}

export default function App() {
  const [page, setPage] = useState(currentPage)
  useEffect(() => {
    const onChange = () => setPage(currentPage())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return page === 'ride' ? <RidePage /> : <LabPage />
}
