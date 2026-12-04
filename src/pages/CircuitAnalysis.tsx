import { useEffect, useId, useRef, useState, type ClipboardEvent, type FormEvent } from 'react'
import { ImagePlus, LoaderCircle, X } from 'lucide-react'
import { useLanguage } from '../i18n'
import { MAX_DESCRIPTION, MAX_IMAGE_BYTES, type Detection } from '../analysis/schema'
import { describeCircuit } from '../analysis/describe'
import { analyzeImage } from '../analysis/client'
import { circuits } from '../simulation/circuits'
import { PageHeading } from '../ui'
import { AnalysisResult } from './AnalysisResult'

type Submission = { detection: Detection; source: 'image' | 'text'; version: number }
const formats = new Set(['image/png', 'image/jpeg'])

export function CircuitAnalysis() {
  const { t, language } = useLanguage()
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<{ file: File; url: string }>()
  const [previewReady, setPreviewReady] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [submission, setSubmission] = useState<Submission>()
  const active = useRef<AbortController | null>(null)
  const version = useRef(0)
  const fileInput = useRef<HTMLInputElement>(null)
  const imageId = useId()
  const descriptionId = useId()

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview({ file, url })
    return () => URL.revokeObjectURL(url)
  }, [file])
  useEffect(() => () => active.current?.abort(), [])

  function changeImage(image?: File) {
    active.current?.abort()
    setBusy(false)
    setPreviewReady(false)
    setSubmission(undefined)
    setFile(null)
    setError('')
    if (!image) return
    if (!formats.has(image.type) || image.size > MAX_IMAGE_BYTES || image.size === 0) {
      setError('Use a PNG or JPG image up to 5 MB with a short circuit description.')
      return
    }
    setFile(image)
  }

  function paste(event: ClipboardEvent) {
    const image = Array.from(event.clipboardData.items).find(item => item.kind === 'file' && item.type.startsWith('image/'))?.getAsFile()
    if (!image) return
    event.preventDefault()
    changeImage(image)
  }

  function changeDescription(value: string) {
    active.current?.abort()
    setBusy(false)
    setSubmission(undefined)
    setError('')
    setDescription(value)
  }

  async function submit(event?: FormEvent, textOnly = false) {
    event?.preventDefault()
    const text = description.trim()
    const image = textOnly ? null : file
    if (image && !previewReady || !image && !text) return
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    setError('')
    setSubmission(undefined)
    try {
      const detection = image ? await analyzeImage(image, text, language, controller.signal) : describeCircuit(text)
      if (!controller.signal.aborted) setSubmission({ detection, source: image ? 'image' : 'text', version: ++version.current })
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'The circuit could not be analyzed.')
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  const currentPreview = preview?.file === file ? preview.url : undefined
  return <>
    <PageHeading title={t('Circuit analysis')} description={t('Build a supported circuit model from a description or schematic image, then review the assumptions and suggested fixes.')} icon="chip"
      back={{ href: '#/simulations', label: 'Simulations' }}/>
    <form className="card panel circuit-input" onSubmit={submit} onPaste={paste} aria-busy={busy}>
      <div className="grid two">
        <div className="circuit-input-column">
          <label className="parameter" htmlFor={imageId}>{t('Schematic image')}</label>
          <div className="circuit-image-drop" tabIndex={0} aria-label={t('Paste a schematic image here')}>
            <ImagePlus size={22} aria-hidden="true"/>
            <input id={imageId} ref={fileInput} type="file" accept="image/png,image/jpeg" onChange={event => {
              changeImage(event.target.files?.[0])
              event.target.value = ''
            }}/>
            <p>{t('Choose a PNG or JPG up to 5 MB, or paste an image here.')}</p>
          </div>
          {file && currentPreview && <figure className="circuit-image-preview">
            <img src={currentPreview} alt={t('Submitted circuit image')} onLoad={() => setPreviewReady(true)} onError={() => {
              setFile(null)
              setError('This image could not be opened. Try exporting it as PNG or JPG.')
            }}/>
            <figcaption><span>{file.name}</span><button type="button" className="icon-button" title={t('Remove image')} aria-label={t('Remove image')} onClick={() => {
              changeImage()
              fileInput.current?.focus()
            }}><X size={17}/></button></figcaption>
          </figure>}
          {file && <p className="small">{t('When you analyze an image, it is sent to the configured vision service.')}</p>}
        </div>
        <div className="circuit-input-column">
          <label className="parameter" htmlFor={descriptionId}>{t('Circuit description')}</label>
          <textarea id={descriptionId} rows={6} maxLength={MAX_DESCRIPTION} value={description}
            onChange={event => changeDescription(event.target.value)}
            placeholder={t('Example: 5 V supply, LED with Vf 2 V, series resistor 100 Ω, target current 10 mA.')}/>
          <button className="button secondary" type="button" onClick={() => changeDescription(t('Example: 5 V supply, LED with Vf 2 V, series resistor 100 Ω, target current 10 mA.').replace(/^(?:Example|Ví dụ): /, ''))}>{t('Use LED example')}</button>
        </div>
      </div>
      <div className="actions">
        <button className="button" disabled={busy || (file ? !previewReady : !description.trim())}>
          {busy && <LoaderCircle className="analysis-spinner" size={17} aria-hidden="true"/>}{t(busy ? 'Analyzing circuit…' : 'Analyze circuit')}
        </button>
        {file && description.trim() && <button type="button" className="button secondary" disabled={busy} onClick={() => void submit(undefined, true)}>{t('Analyze text only')}</button>}
        {busy && <button type="button" className="button secondary" onClick={() => { active.current?.abort(); setBusy(false) }}>{t('Cancel')}</button>}
      </div>
      {busy && <p role="status">{t('Reading the input and matching it to a circuit model.')}</p>}
      {file && !previewReady && <p role="status">{t('Opening the image preview…')}</p>}
      {error && <p role="alert" className="storage-error">{t(error)}</p>}
    </form>
    {submission && <section className="circuit-report" aria-label={t('Analysis result')}>
      {submission.detection.circuitId === null ? <div className="card panel">
        <h2>{t('No supported topology could be confirmed')}</h2>
        {submission.detection.note && <p>{submission.detection.note}</p>}
        <p>{t('Describe one supported circuit and include its connections, supply and component values.')}</p>
        <p>{circuits.map(circuit => t(circuit.title)).join(' · ')}</p>
      </div> : <AnalysisResult key={submission.version} detection={submission.detection} source={submission.source}/>}
    </section>}
  </>
}
