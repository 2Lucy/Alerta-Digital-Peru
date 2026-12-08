import { useEffect, useMemo, useState } from 'react'
import './App.css'
import FactCheck from './FactCheck.jsx'

const SOURCES = [
  {
    name: 'JNE – Fact Checking',
    description: 'Verificación de contenidos relacionados con procesos electorales.',
    url: 'https://factchecking.jne.gob.pe/',
    tag: 'Electoral',
  },
  {
    name: 'ONPE',
    description: 'Información oficial sobre procesos y servicios electorales.',
    url: 'https://www.onpe.gob.pe/',
    tag: 'Electoral',
  },
  {
    name: 'Gobierno del Perú',
    description: 'Comunicados y noticias publicados por entidades públicas.',
    url: 'https://www.gob.pe/',
    tag: 'Oficial',
  },
  {
    name: 'INEI',
    description: 'Estadísticas e indicadores oficiales del país.',
    url: 'https://www.inei.gob.pe/',
    tag: 'Estadísticas',
  },
]

const EXAMPLES = [
  {
    label: 'Ejemplo con señales de alerta',
    text: '¡URGENTE! Último minuto: comparte esta noticia con todos tus contactos antes de que la borren. Se ha anunciado un cambio importante, pero no se indica ninguna fuente oficial.',
  },
  {
    label: 'Ejemplo informativo',
    text: 'El Instituto Nacional de Estadística e Informática publicó un informe estadístico en su página web. El documento puede consultarse en el portal oficial de la institución.',
  },
]

const VERIFIED_CASES = [
  {
    id: 1,
    title: 'Circula una resolución falsa del JEE Puno',
    category: 'Elecciones',
    status: 'Falso',
    date: '29 de septiembre de 2026',
    claim: 'Se difundió un supuesto documento que restituía una candidatura a la alcaldía de Huacullani.',
    explanation: 'El JNE determinó que el documento difundido era falso. La resolución oficial establecía una decisión diferente.',
    source: 'JNE Fact Checking',
    url: 'https://factchecking.jne.gob.pe/verificaciones-2026-31.html',
  },
  {
    id: 2,
    title: 'Supuesto cambio de sede del debate electoral en San Martín',
    category: 'Elecciones',
    status: 'Falso',
    date: '10 de septiembre de 2026',
    claim: 'Se afirmó que el JNE había cambiado arbitrariamente el lugar del debate electoral regional.',
    explanation: 'El JNE explicó que la sede había sido acordada por los representantes de las organizaciones políticas participantes.',
    source: 'JNE Fact Checking',
    url: 'https://factchecking.jne.gob.pe/verificaciones-2026-30.html',
  },
  {
    id: 3,
    title: 'El JNE decide la fecha de las elecciones',
    category: 'Instituciones',
    status: 'Falso',
    date: '31 de mayo de 2026',
    claim: 'Se afirmó que el JNE podía modificar la fecha de una eventual segunda vuelta presidencial.',
    explanation: 'La fecha fue establecida mediante un decreto supremo del Poder Ejecutivo, de acuerdo con la Ley Orgánica de Elecciones.',
    source: 'JNE Fact Checking',
    url: 'https://factchecking.jne.gob.pe/verificaciones-2026-22.html',
  },
  {
    id: 4,
    title: 'Cédulas marcadas como supuesto fraude electoral',
    category: 'Elecciones',
    status: 'Falso',
    date: '17 de abril de 2026',
    claim: 'Se difundieron imágenes y videos de cédulas marcadas para insinuar un supuesto fraude electoral.',
    explanation: 'El JNE explicó que algunos contenidos correspondían a hechos antiguos y que las incidencias puntuales tienen procedimientos de atención.',
    source: 'JNE Fact Checking',
    url: 'https://factchecking.jne.gob.pe/verificaciones-2026-13.html',
  },
]

function analyzeText(text) {
  const content = text.trim()
  const flags = []

  const urgencyPattern = /\b(urgente|último minuto|comparte|difunde|viral|antes de que lo borren|no quieren que sepas|alerta máxima|pásalo)\b/i
  const sensationalPattern = /!{2,}|\?{2,}|[A-ZÁÉÍÓÚÑ]{5,}/
  const sourcePattern = /(https?:\/\/|www\.|fuente:|según el|según la|comunicado oficial|portal oficial)/i
  const absolutePattern = /\b(100% confirmado|nadie lo cuenta|todos están ocultando|totalmente comprobado|sin ninguna duda)\b/i
  const forwardPattern = /\b(comparte con todos|envía a todos|reenvía|pásalo a tus contactos)\b/i

  if (urgencyPattern.test(content)) {
    flags.push({
      title: 'Lenguaje de urgencia',
      detail: 'Utiliza expresiones que presionan al lector para reaccionar o compartir rápidamente.',
    })
  }

  if (sensationalPattern.test(content)) {
    flags.push({
      title: 'Uso de expresiones sensacionalistas',
      detail: 'Se observan signos repetidos o palabras en mayúsculas que buscan llamar la atención.',
    })
  }

  if (!sourcePattern.test(content)) {
    flags.push({
      title: 'No se identifica una fuente',
      detail: 'El texto no incluye un enlace, una referencia institucional ni una fuente claramente identificable.',
    })
  }

  if (absolutePattern.test(content)) {
    flags.push({
      title: 'Afirmaciones absolutas',
      detail: 'Presenta afirmaciones contundentes sin mostrar evidencia que permita comprobarlas.',
    })
  }

  if (forwardPattern.test(content)) {
    flags.push({
      title: 'Solicitud de difusión masiva',
      detail: 'Pide reenviar o compartir el contenido con muchas personas.',
    })
  }

  let level = 'low'
  let title = 'Pocas señales básicas de alerta'
  let summary = 'El análisis no identificó varias de las señales incluidas en esta demostración. Esto no significa que la noticia sea verdadera.'

  if (flags.length >= 3) {
    level = 'high'
    title = 'Alta prioridad de revisión'
    summary = 'Se identificaron varias señales que justifican revisar la publicación antes de compartirla. El resultado no demuestra que sea falsa.'
  } else if (flags.length >= 1) {
    level = 'medium'
    title = 'Se recomienda verificar'
    summary = 'Se encontraron algunas señales que conviene revisar. Contrasta la información con fuentes confiables antes de compartirla.'
  }

  return { flags, level, title, summary }
}

function App() {
  const [news, setNews] = useState('')
  const [result, setResult] = useState(null)
   // Buscador y filtros de noticias verificadas
  const [caseSearch, setCaseSearch] = useState('')
  const [caseFilter, setCaseFilter] = useState('Todos')

// Filtrar los casos
  const filteredCases = VERIFIED_CASES.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(caseSearch.toLowerCase()) ||
      item.claim.toLowerCase().includes(caseSearch.toLowerCase())

    const matchesCategory =
      caseFilter === 'Todos' ||
      item.category === caseFilter

    return matchesSearch && matchesCategory
  })
  const [history, setHistory] = useState(() => {
  try {
    const saved = localStorage.getItem('alerta-history')
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
})

useEffect(() => {
  localStorage.setItem(
    'alerta-history',
    JSON.stringify(history)
  )
}, [history])

  const characterCount = news.length
  const canAnalyze = news.trim().length >= 15

  const resultColor = useMemo(() => {
    if (!result) return ''
    return result.level
  }, [result])

  function handleAnalyze(event) {
  event.preventDefault()
  if (!canAnalyze) return

  const analysis = analyzeText(news)

  const record = {
    id: Date.now(),
    text: news.trim(),
    ...analysis,
    date: new Date().toLocaleTimeString('es-PE', {
      hour: '2-digit',
      minute: '2-digit'
    }),
  }

  setResult(record)

  // Guardar las últimas 10 verificaciones
  setHistory((current) =>
    [record, ...current].slice(0, 10)
  )
}

  function handleClear() {
  setNews('')
  setResult(null)
}

// Borrar todo el historial
function clearHistory() {
  setHistory([])
  localStorage.removeItem('alerta-history')
}

  function loadExample(example) {
    setNews(example.text)
    setResult(null)
  }

  function searchWeb() {
    const query = encodeURIComponent(`"${news.trim()}" noticia verificación Perú`)
    window.open(`https://www.google.com/search?q=${query}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#inicio" aria-label="Alerta Digital Perú, inicio">
          <span className="brand-icon">✓</span>
          <span>
            <strong>Alerta Digital Perú</strong>
            <small>Información para decidir mejor</small>
          </span>
        </a>
        <nav className="top-nav">
          <a href="#como-funciona">Cómo funciona</a>
          <a href="#fuentes">Fuentes confiables</a>
        </nav>
        <span className="prototype-pill"><span /> Prototipo educativo</span>
      </header>

      <main id="inicio">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot" /> CIUDADANÍA DIGITAL RESPONSABLE</div>
            <h1>Antes de compartir,<br /><span>verifica.</span></h1>
            <p className="hero-description">
              Revisa señales de alerta en publicaciones digitales y consulta fuentes confiables.
              Una ciudadanía informada fortalece la democracia.
            </p>
            <div className="hero-points">
              <span>✓ Análisis de señales</span>
              <span>✓ Orientación ciudadana</span>
              <span>✓ Fuentes oficiales</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="shield">✓</div>
            <div className="float-card card-top"><span className="mini-check">✓</span> Revisa la fuente</div>
            <div className="float-card card-bottom"><span className="mini-search">⌕</span> Analiza antes de compartir</div>
          </div>
        </section>

        <section className="workspace-grid">
          <div className="main-column">
            <div className="section-heading">
              <div>
                <div className="eyebrow dark">HERRAMIENTA DE ANÁLISIS</div>
                <h2>Verifica una publicación</h2>
                <p>Pega el texto de una noticia, mensaje o publicación que quieras revisar.</p>
              </div>
              <div className="step-number">01 <span>/ 02</span></div>
            </div>

            <form className="analyzer-card" onSubmit={handleAnalyze}>
              <label htmlFor="news-text">Contenido de la publicación</label>
              <textarea
                id="news-text"
                value={news}
                onChange={(event) => {
                  setNews(event.target.value)
                  setResult(null)
                }}
                placeholder="Pega aquí el titular o el contenido de la publicación que deseas analizar..."
                maxLength={3000}
              />
              <div className="input-meta">
                <span>Evita incluir datos personales.</span>
                <span>{characterCount}/3000</span>
              </div>

              <div className="examples">
                <span className="examples-label">Prueba con un ejemplo:</span>
                {EXAMPLES.map((example) => (
                  <button className="example-button" type="button" key={example.label} onClick={() => loadExample(example)}>
                    {example.label}
                  </button>
                ))}
              </div>

              <div className="form-actions">
                <button className="primary-button" type="submit" disabled={!canAnalyze}>
                  <span>⌕</span> Analizar publicación
                </button>
                <button className="secondary-button" type="button" onClick={handleClear}>Limpiar</button>
              </div>
              {!canAnalyze && news.length > 0 && (
                <p className="input-hint">Escribe al menos 15 caracteres para realizar el análisis.</p>
              )}
            </form>

            {result && (
              <section className={`result-card ${resultColor}`} aria-live="polite">
                <div className="result-header">
                  <div>
                    <div className="eyebrow dark">RESULTADO DEL ANÁLISIS</div>
                    <h3>{result.title}</h3>
                  </div>
                  <span className={`result-symbol ${resultColor}`}>
                    {result.level === 'high' ? '!' : result.level === 'medium' ? '↗' : '✓'}
                  </span>
                </div>
                <p className="result-summary">{result.summary}</p>
                <div className="result-divider" />
                <h4>Señales identificadas ({result.flags.length})</h4>
                {result.flags.length > 0 ? (
                  <ul className="flag-list">
                    {result.flags.map((flag) => (
                      <li key={flag.title}>
                        <span className="flag-bullet">!</span>
                        <span><strong>{flag.title}</strong><small>{flag.detail}</small></span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="no-flags">No se detectaron las señales básicas incluidas en este prototipo. Aun así, verifica la información.</p>
                )}
                <div className="result-actions">
                  <button className="primary-button small" type="button" onClick={searchWeb}>Buscar esta noticia en la web ↗</button>
                  <a className="text-link" href="#fuentes">Consultar fuentes oficiales</a>
                </div>
                <div className="disclaimer">
                  <strong>Importante:</strong> este análisis identifica patrones de texto, no comprueba hechos.
                  No determina si una publicación es verdadera o falsa.
                </div>
              </section>
            )}
            {result && (
             <FactCheck key={result.id} news={result.text} />
            )}

            {history.length > 0 && (
  <section className="history-card">

    <div className="history-title">
      <h3>Historial de verificaciones</h3>

      <button
        className="clear-history"
        type="button"
        onClick={clearHistory}
      >
        Borrar historial
      </button>
    </div>

    {history.map((item) => (
      <button
        className="history-item"
        type="button"
        key={item.id}
        onClick={() => {
          setNews(item.text)
          setResult(item)
        }}
      >
        <span className={`history-dot ${item.level}`} />

        <span className="history-text">
          {item.text}
        </span>

        <span className="history-time">
          {item.date}
        </span>
      </button>
    ))}

  </section>
)}
          </div>

          <aside className="side-column">
            <div className="how-card" id="como-funciona">
              <div className="side-card-icon">i</div>
              <h3>¿Cómo funciona?</h3>
              <ol className="steps">
                <li><span>1</span><div><strong>Ingresa el contenido</strong><small>Pega el texto de la publicación que deseas revisar.</small></div></li>
                <li><span>2</span><div><strong>Analiza las señales</strong><small>El sistema busca expresiones y patrones que requieren atención.</small></div></li>
                <li><span>3</span><div><strong>Contrasta la información</strong><small>Consulta fuentes confiables antes de compartir.</small></div></li>
              </ol>
            </div>

            <div className="sources-card" id="fuentes">
              <div className="sources-heading">
                <div>
                  <div className="eyebrow dark">CONSULTA DIRECTA</div>
                  <h3>Fuentes confiables</h3>
                </div>
                <span className="source-icon">↗</span>
              </div>
              <div className="source-list">
                {SOURCES.map((source) => (
                  <a className="source-item" href={source.url} target="_blank" rel="noreferrer" key={source.name}>
                    <span className="source-mark">{source.name.slice(0, 1)}</span>
                    <span className="source-copy"><strong>{source.name}</strong><small>{source.description}</small></span>
                    <span className="external-arrow">↗</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="citizen-note">
              <span className="note-icon">♡</span>
              <strong>Tu participación importa</strong>
              <p>Verificar antes de compartir ayuda a construir una sociedad más informada y responsable.</p>
            </div>
          </aside>
        </section>
        {/* SECCIÓN DE NOTICIAS VERIFICADAS */}

<section className="verified-section" id="noticias-verificadas">

  <div className="verified-heading">
    <div>
      <div className="eyebrow dark">
        INFORMACIÓN CONTRASTADA
      </div>

      <h2>Noticias verificadas del Perú</h2>

      <p>
        Consulta ejemplos de desinformación revisados por
        instituciones de verificación.
      </p>
    </div>

    <div className="verified-count">
      {filteredCases.length} casos
    </div>
  </div>

  {/* Buscador y filtros */}

  <div className="verified-filters">

    <input
      type="text"
      placeholder="Buscar una noticia..."
      value={caseSearch}
      onChange={(event) => setCaseSearch(event.target.value)}
    />

    <select
      value={caseFilter}
      onChange={(event) => setCaseFilter(event.target.value)}
    >
      <option value="Todos">Todas las categorías</option>
      <option value="Elecciones">Elecciones</option>
      <option value="Instituciones">Instituciones</option>
    </select>

  </div>

  {/* Tarjetas de noticias */}

  <div className="verified-grid">

    {filteredCases.length > 0 ? (

      filteredCases.map((item) => (

        <article className="verified-card" key={item.id}>

          <div className="verified-card-top">
            <span className="category-label">
              {item.category}
            </span>

            <span className="false-label">
              {item.status}
            </span>
          </div>

          <h3>{item.title}</h3>

          <span className="verified-date">
            {item.date}
          </span>

          <div className="claim-box">
            <strong>¿Qué información circuló?</strong>
            <p>{item.claim}</p>
          </div>

          <div className="explanation-box">
            <strong>Resultado de la verificación</strong>
            <p>{item.explanation}</p>
          </div>

          <div className="verified-card-footer">

            <span>{item.source}</span>

            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ver verificación ↗
            </a>

          </div>

        </article>

      ))

    ) : (

      <div className="no-results">
        No se encontraron noticias con esos criterios.
      </div>

    )}

  </div>

  <div className="verified-disclaimer">
    <strong>Importante:</strong> Los resultados de estas noticias
    corresponden a verificaciones publicadas por el JNE.
    Alerta Digital Perú no realiza estas verificaciones por sí misma.
  </div>

</section>

        <section className="bottom-banner">
          <div className="banner-icon">✓</div>
          <div>
            <strong>Una democracia más fuerte comienza con información confiable.</strong>
            <p>Piensa, verifica y comparte responsablemente.</p>
          </div>
          <a href="#inicio">Volver al inicio ↑</a>
        </section>
      </main>

      <footer>
        <span>© 2026 Alerta Digital Perú</span>
        <span>Prototipo académico · Herramienta educativa de prevención de desinformación</span>
      </footer>
    </div>
  )
}

export default App