import { Plus } from 'lucide-react'
import { CaseTable } from '../components/CaseTable'
import { FilterBar } from '../components/FilterBar'
import { Link } from '../router'
import { useStore } from '../store'

export default function CaseList() {
  const { filtered } = useStore()
  return (
    <>
      <div className="pagehead row">
        <div><h1>Daftar Kasus</h1><p>Semua kasus sintetis dan kasus yang Anda buat. Klik baris untuk membuka detail.</p></div>
        <Link to="/kasus/baru" className="btn primary"><Plus size={15} />Kasus Baru</Link>
      </div>
      <FilterBar />
      <CaseTable cases={filtered} />
    </>
  )
}
