import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { BookOpen, CheckCircle2, ChevronDown, ChevronRight, Edit3, FileText, Folder, Plus, Send } from "lucide-react"
import { learningApi } from "../lib/learningApi"

type StudyNote = { id: string; title: string; content: string; order: number }
type IndicativeContent = { id: string; title: string; order: number; notes: StudyNote[] }
type StudyOutcome = {
  _id: string; id: string; title: string; description?: string; subject?: string
  stage?: string; ownerPortal?: string; province?: string; district?: string
  status: string; reviewNote?: string; indicativeContents: IndicativeContent[]
}
type Progress = { noteId: string; outcomeId: string; completedAt: string }

const field = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800"
const uid = () => crypto.randomUUID()

export function StudyMaterials({ portal, announce }: { portal: "farmer" | "district" | "province" | "rab"; announce: (message: string) => void }) {
  const farmer = portal === "farmer"
  const announceRef = useRef(announce)
  announceRef.current = announce
  const [items, setItems] = useState<StudyOutcome[]>([])
  const [progress, setProgress] = useState<Progress[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState("")
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [openNote, setOpenNote] = useState("")
  const [title, setTitle] = useState("")
  const [subject, setSubject] = useState("")
  const [description, setDescription] = useState("")
  const [contentTitle, setContentTitle] = useState("")
  const [noteTitle, setNoteTitle] = useState("")
  const [noteBody, setNoteBody] = useState("")
  const [editingNoteId, setEditingNoteId] = useState("")
  const [draftContents, setDraftContents] = useState<IndicativeContent[]>([])

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const [materialResult, progressResult] = await Promise.all([
        learningApi<{ data: StudyOutcome[] }>("/study-materials"),
        farmer ? learningApi<{ data: Progress[] }>("/study-progress") : Promise.resolve({ data: [] as Progress[] }),
      ])
      setItems(materialResult.data || [])
      setProgress(progressResult.data || [])
      setLoadError("")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Study materials could not be loaded."
      setLoadError(message)
      announceRef.current(message)
    } finally { setLoading(false) }
  }, [farmer])

  useEffect(() => { void refresh() }, [refresh])

  const completed = useMemo(() => new Set(progress.map(p => p.noteId)), [progress])
  const allNotes = useMemo(() => items.flatMap(outcome => outcome.indicativeContents.flatMap(folder => folder.notes.map(note => ({ outcome, folder, note })))), [items])
  const completedCount = allNotes.filter(x => completed.has(x.note.id)).length
  const percent = allNotes.length ? Math.round(completedCount / allNotes.length * 100) : 0

  const addNoteToFolder = () => {
    if (!contentTitle.trim() || !noteTitle.trim() || !noteBody.trim()) {
      announce("Enter an indicative content title and complete note details.")
      return
    }
    const folder = draftContents.find(x => x.title.toLowerCase() === contentTitle.trim().toLowerCase())
    if (editingNoteId) {
      setDraftContents(current => current.map(item => ({ ...item, notes: item.notes.map(note => note.id === editingNoteId ? { ...note, title: noteTitle.trim(), content: noteBody.trim() } : note) })))
      setEditingNoteId("")
    } else {
      const note: StudyNote = { id: uid(), title: noteTitle.trim(), content: noteBody.trim(), order: folder?.notes.length || 0 }
      if (folder) setDraftContents(current => current.map(x => x.id === folder.id ? { ...x, notes: [...x.notes, note] } : x))
      else setDraftContents(current => [...current, { id: uid(), title: contentTitle.trim(), order: current.length, notes: [note] }])
    }
    setNoteTitle(""); setNoteBody("")
    announce("Note added to the indicative content folder.")
  }

  const saveOutcome = async (event: FormEvent) => {
    event.preventDefault()
    if (!draftContents.length || !draftContents.some(x => x.notes.length)) return announce("Add at least one indicative content folder containing a note.")
    setSaving(true)
    try {
      const payload = { title: title.trim(), subject: subject.trim(), description: description.trim(), indicativeContents: draftContents, stage: portal === "district" ? "district" : "province" }
      if (editingId) await learningApi(`/study-materials/${editingId}`, "PATCH", payload)
      else await learningApi("/study-materials", "POST", payload)
      setTitle(""); setSubject(""); setDescription(""); setDraftContents([]); setEditingId("")
      announce(portal === "district" ? "Learning outcome draft saved. Submit it for Province approval." : "Province study material published for farmers in your province.")
      await refresh()
    } catch (error) { announce(error instanceof Error ? error.message : "Study outcome could not be saved.") }
    finally { setSaving(false) }
  }

  const editOutcome = (item: StudyOutcome) => {
    setEditingId(item.id)
    setTitle(item.title)
    setSubject(item.subject || "")
    setDescription(item.description || "")
    setDraftContents(item.indicativeContents || [])
    setExpanded(current => ({ ...current, [item.id]: true }))
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const submitReview = async (id: string) => {
    try { await learningApi(`/study-materials/${id}/submit-review`, "POST", {}); announce("Learning outcome submitted to Province for approval."); await refresh() }
    catch (error) { announce(error instanceof Error ? error.message : "Submission failed.") }
  }
  const review = async (id: string, decision: "approve" | "return") => {
    try { await learningApi(`/study-materials/${id}/review`, "POST", { decision }); announce(decision === "approve" ? "District learning outcome approved and published." : "Learning outcome returned to the District for revision."); await refresh() }
    catch (error) { announce(error instanceof Error ? error.message : "Review action failed.") }
  }
  const markComplete = async (outcomeId: string, noteId: string) => {
    const ordered = allNotes.filter(x => x.outcome.id === outcomeId)
    const next = ordered.find(x => !completed.has(x.note.id))
    if (!next || next.note.id !== noteId) return announce("Complete the notes in order. Finish the previous note first.")
    try {
      await learningApi(`/study-progress/${noteId}`, "POST", { outcomeId, completed: true })
      setProgress(current => [...current, { outcomeId, noteId, completedAt: new Date().toISOString() }])
      announce("Note marked complete. Your learning progress has been updated.")
    } catch (error) { announce(error instanceof Error ? error.message : "Progress could not be saved.") }
  }

  return <section className="space-y-5">
    <header className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
      <div className="flex items-center gap-2 text-emerald-900"><BookOpen size={20}/><h2 className="text-lg font-bold">{farmer ? "My Notes" : "Notes Management"}</h2></div>
      <p className="mt-1 text-sm text-emerald-900/80">{farmer ? "Read each note in order and mark it complete when you finish. Your progress is saved to your account." : "Create learning outcomes as folders, add indicative content subfolders, and organize the notes inside each folder."}</p>
      {farmer && <div className="mt-4"><div className="flex justify-between text-xs font-bold text-emerald-900"><span>Overall progress</span><span>{completedCount}/{allNotes.length} notes · {percent}%</span></div><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{width:`${percent}%`}}/></div></div>}
    </header>

    {loadError && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"><span>{loadError}</span><button type="button" onClick={() => void refresh()} className="rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs font-bold">Retry loading notes</button></div>}

    {!farmer && <form onSubmit={saveOutcome} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="font-bold text-slate-900"><Plus className="mr-2 inline" size={17}/>{editingId ? "Edit returned learning outcome" : "Create learning outcome folder"}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold">Learning outcome title<input required value={title} onChange={e=>setTitle(e.target.value)} className={field} placeholder="e.g. Maintain healthy poultry"/></label>
        <label className="text-xs font-semibold">Subject / enterprise<input required value={subject} onChange={e=>setSubject(e.target.value)} className={field} placeholder="e.g. Poultry production"/></label>
      </div>
      <label className="block text-xs font-semibold">Learning outcome description<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={2} className={field} placeholder="What should the farmer be able to do?"/></label>
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
        <h4 className="text-sm font-bold">Add indicative content and notes</h4>
        <label className="block text-xs font-semibold">Indicative content folder<input value={contentTitle} onChange={e=>setContentTitle(e.target.value)} className={field} placeholder="e.g. Poultry housing and hygiene"/></label>
        <label className="block text-xs font-semibold">Note title<input value={noteTitle} onChange={e=>setNoteTitle(e.target.value)} className={field} placeholder="e.g. Preparing a clean poultry house"/></label>
        <label className="block text-xs font-semibold">Study note<textarea value={noteBody} onChange={e=>setNoteBody(e.target.value)} rows={5} className={field} placeholder="Write the verified learning material here…"/></label>
        <button type="button" onClick={addNoteToFolder} className="rounded-xl border border-emerald-700 px-4 py-2 text-xs font-bold text-emerald-800">{editingNoteId ? "Save note changes" : "Add note to folder"}</button>
        {draftContents.map(folder=><div key={folder.id} className="rounded-lg bg-white p-3 text-xs"><b><Folder className="mr-1 inline" size={14}/>{folder.title}</b><ul className="mt-2 space-y-1">{folder.notes.map(note=><li key={note.id} className="flex flex-wrap items-center justify-between gap-2"><span>{note.title}</span><span className="flex items-center gap-3"><button type="button" onClick={()=>{setContentTitle(folder.title);setNoteTitle(note.title);setNoteBody(note.content);setEditingNoteId(note.id)}} className="font-bold text-emerald-800 underline">Edit</button><button type="button" onClick={()=>{if(confirm("Remove this note from the learning outcome?"))setDraftContents(current=>current.map(item=>({...item,notes:item.notes.filter(entry=>entry.id!==note.id)})).filter(item=>item.notes.length))}} className="font-bold text-rose-700 underline">Remove</button></span></li>)}</ul><button type="button" onClick={()=>{if(confirm("Remove this indicative content folder and all its notes?"))setDraftContents(current=>current.filter(item=>item.id!==folder.id))}} className="mt-2 text-[11px] font-bold text-rose-700 underline">Remove folder</button></div>)}
      </div>
      <button disabled={saving} className="rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saving ? "Saving…" : editingId ? "Save changes" : portal === "district" ? "Save district draft" : "Publish province learning outcome"}</button>
      {portal === "province" && <p className="text-xs text-slate-500">Province-authored outcomes publish immediately to farmers in this province. District submissions require Province approval.</p>}
    </form>}

    {!farmer && portal === "province" && items.filter(x=>x.status==="pending_review").length>0 && <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><h3 className="font-bold text-amber-950">District submissions awaiting review</h3>{items.filter(x=>x.status==="pending_review").map(item=><div key={item.id} className="mt-3 rounded-xl bg-white p-3"><b>{item.title}</b><p className="text-xs text-slate-500">{item.subject} · {item.indicativeContents?.length || 0} indicative content folders</p><div className="mt-2 flex gap-2"><button onClick={()=>void review(item.id,"approve")} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white">Approve & publish</button><button onClick={()=>void review(item.id,"return")} className="rounded-lg border px-3 py-2 text-xs font-bold">Return</button></div></div>)}</section>}

    <div className="space-y-3">
      <h3 className="font-bold text-slate-900">{farmer ? "Available learning outcomes" : "Your learning outcomes"}</h3>
      {loading ? <p className="text-sm text-slate-500">Loading study folders…</p> : items.length === 0 ? <p className="rounded-xl border border-dashed p-5 text-sm text-slate-500">No published study material is available yet.</p> : items.map(outcome=><article key={outcome.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <button onClick={()=>setExpanded(current=>({...current,[outcome.id]:!current[outcome.id]}))} className="flex w-full items-center gap-3 p-4 text-left"><Folder className="text-emerald-700" size={20}/><span className="min-w-0 flex-1"><b className="block">{outcome.title}</b><small className="text-slate-500">{outcome.subject} · {outcome.indicativeContents?.length || 0} indicative content folders</small></span><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold">{outcome.status}</span>{expanded[outcome.id]?<ChevronDown size={18}/>:<ChevronRight size={18}/>}</button>
        {expanded[outcome.id] && <div className="space-y-3 border-t bg-slate-50 p-3 sm:p-4">{outcome.description && <p className="text-sm text-slate-600">{outcome.description}</p>}{outcome.indicativeContents?.map(folder=><div key={folder.id} className="rounded-xl border border-slate-200 bg-white p-3"><h4 className="flex items-center gap-2 text-sm font-bold"><Folder size={16} className="text-sky-700"/>{folder.title}</h4><div className="mt-2 space-y-2">{folder.notes.map(note=>{const done=completed.has(note.id);const previous=allNotes.filter(x=>x.outcome.id===outcome.id).find(x=>!completed.has(x.note.id));const locked=farmer && !done && previous?.note.id!==note.id;return <div key={note.id} className="rounded-lg border border-slate-100 p-3"><button onClick={()=>setOpenNote(openNote===note.id?"":note.id)} className="flex w-full items-center gap-2 text-left text-sm"><FileText size={15}/><span className="flex-1 font-semibold">{note.title}</span>{done?<CheckCircle2 size={17} className="text-emerald-600"/>:locked?<span className="text-[10px] text-slate-400">Complete previous note first</span>:<ChevronDown size={15}/>}</button>{openNote===note.id && <div className="mt-3 whitespace-pre-wrap border-t pt-3 text-sm leading-6 text-slate-700">{note.content}{farmer && <button disabled={done || locked} onClick={()=>void markComplete(outcome.id,note.id)} className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white disabled:bg-slate-300"><CheckCircle2 size={15}/>{done?"Completed":"Mark as complete"}</button>}</div>}</div>})}</div></div>)}
          {!farmer && outcome.status === "draft" && portal === "district" && <div className="flex flex-wrap gap-2"><button onClick={()=>editOutcome(outcome)} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700"><Edit3 size={14}/>Edit draft</button><button onClick={()=>void submitReview(outcome.id)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white"><Send size={14}/>Submit to Province for approval</button></div>}
          {outcome.reviewNote && <p className="text-xs text-amber-800">Review feedback: {outcome.reviewNote}</p>}
        </div>}
      </article>)}
    </div>
  </section>
}
