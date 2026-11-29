"use client"

import { CloudUpload, FileText, Plus, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"

// Pill buttons match the "Chat Settings" dialog (see ChatSettings.jsx).
const PILL = 'cursor-pointer rounded-full border border-black px-space-4 py-space-2 w-full hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100'
const PILL_SECONDARY = `${PILL} bg-surface text-black`
const PILL_PRIMARY = `${PILL} bg-accent text-accent-contrast`

// Keep in step with MAX_UPLOAD_BYTES in lib/ai-backend.mjs (checked again on the server).
const MAX_TOTAL_BYTES = 25 * 1024 * 1024

function isPDF(file) {
    return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
}

function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// Same name, size and timestamp means the same file picked twice.
function fileKey(file) {
    return `${file.name}:${file.size}:${file.lastModified}`
}

export default function UploadPDFButton({ setUserPDFOpen }) {
    return (
        <button onClick={() => setUserPDFOpen(true)} className="bg-linear-to-r border from-teal-500/50 to-blue-500/50 p-1 rounded-4xl m-auto h-full cursor-pointer hover:scale-105" title="Upload PDFs To QuagBot">
            <CloudUpload size={22} />
        </button>
    )
}

// onSubmit (optional) receives an array of the selected Files when the user presses Upload.
export function UploadPDFDialog({ setUserPDFOpen, userPDFOpen, onSubmit }) {
    const inputRef = useRef(null)
    // Preview URLs live in a ref keyed by file so they can be revoked individually.
    const urlsRef = useRef(new Map())
    const [items, setItems] = useState([])
    const [activeKey, setActiveKey] = useState(null)
    const [error, setError] = useState('')
    const [dragging, setDragging] = useState(false)

    const active = items.find((item) => item.key === activeKey) ?? items.at(-1) ?? null
    const totalBytes = items.reduce((sum, item) => sum + item.file.size, 0)
    const tooLarge = totalBytes > MAX_TOTAL_BYTES

    function revokeAll() {
        urlsRef.current.forEach((url) => URL.revokeObjectURL(url))
        urlsRef.current.clear()
    }

    // Release the preview URLs if the component unmounts while PDFs are selected.
    useEffect(() => revokeAll, [])

    function clearSelection() {
        revokeAll()
        setItems([])
        setActiveKey(null)
        setError('')
        setDragging(false)
        if (inputRef.current) inputRef.current.value = ''
    }

    function close() {
        clearSelection()
        setUserPDFOpen(false)
    }

    // Close on Escape while the dialog is open.
    useEffect(() => {
        if (!userPDFOpen) return
        function onKeyDown(event) {
            if (event.key !== 'Escape') return
            revokeAll()
            setItems([])
            setActiveKey(null)
            setError('')
            setDragging(false)
            setUserPDFOpen(false)
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [userPDFOpen, setUserPDFOpen])

    function addFiles(fileList) {
        const incoming = Array.from(fileList ?? [])
        if (!incoming.length) return
        const next = [...items]
        let message = ''
        let lastAdded = null
        for (const file of incoming) {
            if (!isPDF(file)) {
                message = 'Only PDF files can be uploaded.'
                continue
            }
            const key = fileKey(file)
            if (urlsRef.current.has(key)) continue
            const url = URL.createObjectURL(file)
            urlsRef.current.set(key, url)
            next.push({ key, file, url })
            lastAdded = key
        }
        setItems(next)
        if (lastAdded) setActiveKey(lastAdded)
        setError(message)
    }

    function removeItem(key) {
        const url = urlsRef.current.get(key)
        if (url) URL.revokeObjectURL(url)
        urlsRef.current.delete(key)
        setItems((current) => current.filter((item) => item.key !== key))
        if (activeKey === key) setActiveKey(null)
        setError('')
    }

    function handleFileChange(event) {
        const files = event.target.files
        addFiles(files)
        // Clearing the input lets the same file be picked again after removing it.
        event.target.value = ''
    }

    function handleDrop(event) {
        event.preventDefault()
        setDragging(false)
        addFiles(event.dataTransfer?.files)
    }

    function handleSubmit() {
        if (!items.length || tooLarge) return
        onSubmit?.(items.map((item) => item.file))
        close()
    }

    if (!userPDFOpen) return null

    const count = items.length

    return (
        <div
            className="fixed inset-0 z-100 flex items-center justify-center bg-black/30"
            onClick={(event) => { if (event.target === event.currentTarget) close() }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="upload-pdf-title"
                onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
                onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false) }}
                onDrop={handleDrop}
                className={`max-h-[90vh] w-[680px] max-w-[92%] overflow-y-auto rounded-[12px] border bg-surface p-space-5 text-left text-black ${dragging ? 'border-accent' : 'border-transparent'}`}
            >
                <h2 id="upload-pdf-title" className="mb-space-2 pb-2 text-[24px] leading-[118%] font-medium tracking-[-0.24px] text-black max-[1024px]:text-[20px]">Upload PDFs</h2>

                <div className="flex flex-col gap-space-4 md:flex-row">
                    {/* Controls */}
                    <div className="flex min-w-0 flex-1 flex-col gap-space-3">
                        <input
                            ref={inputRef}
                            name="userPDF"
                            type="file"
                            multiple
                            accept=".pdf,application/pdf"
                            className="hidden"
                            onChange={handleFileChange}
                        />

                        {count > 0 && (
                            <>
                                <ul aria-label="Selected PDFs" className="flex max-h-[200px] flex-col overflow-y-auto rounded-card border border-border">
                                    {items.map((item) => {
                                        const isActive = active?.key === item.key
                                        return (
                                            <li key={item.key} className={`flex items-center gap-space-2 border-b border-border px-space-2 py-space-1 last:border-b-0 ${isActive ? 'bg-main-chat-bg' : ''}`}>
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveKey(item.key)}
                                                    aria-current={isActive ? 'true' : undefined}
                                                    title={`Preview ${item.file.name}`}
                                                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-space-2 text-left"
                                                >
                                                    <FileText size={16} aria-hidden="true" className="shrink-0" />
                                                    <span className="min-w-0 flex-1">
                                                        <span className="block truncate">{item.file.name}</span>
                                                        <span className="block text-xs text-text-muted">{formatSize(item.file.size)}</span>
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(item.key)}
                                                    aria-label={`Remove ${item.file.name}`}
                                                    title="Remove"
                                                    className="shrink-0 cursor-pointer rounded-full p-1 text-text-muted hover:bg-main-chat-bg hover:text-black"
                                                >
                                                    <X size={16} aria-hidden="true" />
                                                </button>
                                            </li>
                                        )
                                    })}
                                </ul>
                                <p className={`text-sm ${tooLarge ? 'text-error' : 'text-text-muted'}`}>
                                    {count} {count === 1 ? 'file' : 'files'} · {formatSize(totalBytes)}
                                    {tooLarge && ` — over the ${formatSize(MAX_TOTAL_BYTES)} limit, remove a file`}
                                </p>
                            </>
                        )}

                        <button type="button" className={`${PILL_SECONDARY} flex items-center justify-center gap-space-2`} onClick={() => inputRef.current?.click()}>
                            {count > 0
                                ? <><Plus size={16} aria-hidden="true" /> Add more PDFs</>
                                : <><CloudUpload size={16} aria-hidden="true" /> Choose PDFs</>}
                        </button>
                        {count === 0 && <p className="text-center text-sm text-text-muted">or drop PDFs anywhere on this window</p>}
                        {count > 1 && (
                            <button type="button" className="cursor-pointer self-center text-sm text-text-muted underline hover:text-black" onClick={clearSelection}>
                                Clear all
                            </button>
                        )}

                        {error && <p role="alert" className="text-error">{error}</p>}
                    </div>

                    {/* Preview box */}
                    <div className="flex h-[320px] w-full shrink-0 items-center justify-center overflow-hidden rounded-card border border-border bg-main-chat-bg max-md:h-[200px] md:w-[280px]">
                        {active ? (
                            <object key={active.key} data={active.url} type="application/pdf" aria-label={`Preview of ${active.file.name}`} className="h-full w-full">
                                <div className="flex h-full flex-col items-center justify-center gap-space-2 p-space-3 text-center">
                                    <FileText size={40} aria-hidden="true" />
                                    <p className="[overflow-wrap:anywhere]">{active.file.name}</p>
                                    <p className="text-text-muted">Preview isn&apos;t available in this browser.</p>
                                </div>
                            </object>
                        ) : (
                            <button type="button" className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-space-2 p-space-3 text-center text-text-muted hover:text-text" onClick={() => inputRef.current?.click()}>
                                <FileText size={40} aria-hidden="true" />
                                <span>No PDFs selected</span>
                            </button>
                        )}
                    </div>
                </div>

                <div className="mt-space-5 flex flex-col gap-space-2">
                    <button type="button" className={PILL_PRIMARY} disabled={!count || tooLarge} onClick={handleSubmit}>
                        {count > 1 ? `Upload ${count} files` : 'Upload'}
                    </button>
                    <button type="button" className={PILL_SECONDARY} onClick={close}>Cancel</button>
                </div>
            </div>
        </div>
    )
}
