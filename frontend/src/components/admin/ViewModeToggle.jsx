import { FiGrid, FiList } from 'react-icons/fi'
const ViewModeToggle=({value='table',onChange})=><div className="inline-flex rounded-lg border border-border bg-white p-1"><button type="button" title="Table view" onClick={()=>onChange?.('table')} className={`rounded-md p-2 ${value==='table'?'bg-primary text-white':'text-secondary hover:bg-cream'}`}><FiList/></button><button type="button" title="Card view" onClick={()=>onChange?.('card')} className={`rounded-md p-2 ${value==='card'?'bg-primary text-white':'text-secondary hover:bg-cream'}`}><FiGrid/></button></div>
export default ViewModeToggle
