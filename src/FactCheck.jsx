import { useState } from 'react'

// Normalizar el texto
function normalize(text = '') {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const STOP_WORDS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una',
  'de', 'del', 'en', 'y', 'o', 'que',
  'por', 'para', 'con', 'se', 'es',
  'son', 'al', 'su', 'sus'
])

function getWords(text) {
  return normalize(text)
    .split(' ')
    .filter(word =>
      word.length > 0 &&
      !STOP_WORDS.has(word)
    )
}

// Calcular similitud entre dos textos
function calculateSimilarity(text1, text2) {

  const words1 = new Set(getWords(text1))
  const words2 = new Set(getWords(text2))

  if (!words1.size || !words2.size) return 0

  const intersection = [...words1].filter(
    word => words2.has(word)
  ).length

  const union = new Set([
    ...words1,
    ...words2
  ]).size

  return intersection / union
}

// Reconocer clasificaciones en varios idiomas
function classifyRating(rating) {

  const value = normalize(rating || '')

  const falseRatings = [
    'falso',
    'falsa',
    'false',
    'fake',
    'incorrecto',
    'incorrecta',
    'faux',
    'falsch',
    'fals',
    'falsa informacao'
  ]

  const trueRatings = [
    'verdadero',
    'verdadera',
    'true',
    'correcto',
    'correcta',
    'verdadeiro',
    'verdadeira',
    'vrai',
    'wahr'
  ]

  if (falseRatings.includes(value)) {
    return 'false'
  }

  if (trueRatings.includes(value)) {
    return 'true'
  }

  return 'unknown'
}

function FactCheck({ news }) {

  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState([])
  const [status, setStatus] = useState(null)
  const [error, setError] = useState('')
  const [searches, setSearches] = useState([])
  const [partial, setPartial] = useState(false)

  async function verifyNews() {

    if (!news.trim()) return

    setLoading(true)
    setResults([])
    setStatus(null)
    setError('')
    setSearches([])
    setPartial(false)

    try {

      const response = await fetch(
        `/api/factcheck?query=${encodeURIComponent(news)}`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || 'Error de conexión'
        )
      }

      setSearches(data.searches || [])
      setPartial(Boolean(data.partial))

      const claims = data.claims || []

      // Procesar las verificaciones encontradas
      const reviews = claims.flatMap(claim =>

        (claim.claimReview || []).map(review => {

          const similarity = calculateSimilarity(
            news,
            claim.text || ''
          )

          const exact =
            normalize(news) === normalize(claim.text || '')

          return {
            claim: claim.text || '',
            title: review.title,
            publisher:
              review.publisher?.name || 'Sin nombre',
            rating: review.textualRating,
            classification:
              classifyRating(review.textualRating),
            url: review.url,
            date: review.reviewDate,
            language: review.languageCode,
            similarity,
            exact
          }

        })
      )

      // Ordenar por relevancia
      const sorted = reviews.sort((a, b) =>
        Number(b.exact) - Number(a.exact) ||
        b.similarity - a.similarity
      )

      // Seleccionar verificaciones relacionadas
      const relevant = sorted.filter(
        item => item.exact || item.similarity >= 0.15
      )

      setResults(relevant.slice(0, 15))

      // Solo emitir una clasificación definitiva
      // cuando exista coincidencia textual exacta
      const exactMatches = reviews.filter(
        item => item.exact
      )

      const classifications = exactMatches.map(
        item => item.classification
      )

      if (
        classifications.length > 0 &&
        classifications.every(item => item === 'false')
      ) {

        setStatus('false')

      } else if (
        classifications.length > 0 &&
        classifications.every(item => item === 'true')
      ) {

        setStatus('true')

      } else if (relevant.length > 0) {

        setStatus('related')

      } else {

        setStatus('unknown')

      }

    } catch (err) {

      setError(err.message)

    } finally {

      setLoading(false)

    }
  }

  function searchInternet() {

    const query = encodeURIComponent(
      news + ' verificación de hechos'
    )

    window.open(
      `https://www.google.com/search?q=${query}`,
      '_blank',
      'noopener,noreferrer'
    )
  }

  return (

    <section className="factcheck-card">

      <div className="eyebrow dark">
        VERIFICACIÓN EXTERNA
      </div>

      <h3>Verificar con otras fuentes</h3>

      <p className="factcheck-description">
        Busca verificaciones publicadas por diferentes
        organizaciones mediante consultas automáticas.
      </p>

      <p className="factcheck-description">
        El texto ingresado será enviado a Google.
        Evita incluir información personal.
      </p>

      <button
        className="primary-button"
        type="button"
        onClick={verifyNews}
        disabled={loading || !news.trim()}
      >
        {loading
          ? 'Buscando y comparando fuentes...'
          : 'Verificar con fuentes externas'}
      </button>

      {loading && (
        <div className="fc-loading">
          <div className="fc-spinner" />

          <p>
            Buscando palabras clave y consultando
            diferentes alternativas de búsqueda...
          </p>
        </div>
      )}

      {error && (
        <div className="factcheck-error">
          <strong>Error de verificación</strong>
          <p>{error}</p>
        </div>
      )}

      {status === 'true' && (
        <div className="factcheck-status fc-true">

          <h3>✓ Verdadero según las fuentes</h3>

          <p>
            Se encontraron verificaciones que respaldan
            la afirmación ingresada.
          </p>

        </div>
      )}

      {status === 'false' && (
        <div className="factcheck-status fc-false">

          <h3>✕ Falso según las fuentes</h3>

          <p>
            Se encontraron verificaciones que
            contradicen la afirmación ingresada.
          </p>

        </div>
      )}

      {status === 'related' && (
        <div className="factcheck-status fc-unknown">

          <h3>⚠ Información no concluyente</h3>

          <p>
            Se encontraron verificaciones relacionadas,
            pero no existe una coincidencia exacta con
            una clasificación suficientemente clara.
          </p>

          <p>
            Revisa las fuentes encontradas para
            determinar si corresponden a la misma noticia.
          </p>

        </div>
      )}

      {status === 'unknown' && (
        <div className="factcheck-status fc-unknown">

          <h3>⚠ Información no concluyente</h3>

          <p>
            No se encontraron verificaciones
            suficientemente relacionadas.
          </p>

          <p>
            Esto no significa que la información
            sea verdadera ni falsa.
          </p>

        </div>
      )}

      {partial && (
        <div className="disclaimer">
          Algunas consultas no pudieron completarse.
          Los resultados disponibles pueden ser parciales.
        </div>
      )}

      {searches.length > 0 && (
        <div className="fc-search-summary">

          <strong>Proceso de búsqueda</strong>

          {searches.map((item, index) => (
            <div className="fc-search-item" key={index}>
              <span>{item.query}</span>
              <span>{item.results} resultados</span>
            </div>
          ))}

        </div>
      )}

      {results.length > 0 && (

        <div className="factcheck-results">

          <h4>
            Fuentes relacionadas ({results.length})
          </h4>

          {results.map((item, index) => (

            <article
              className="factcheck-source"
              key={index}
            >

              <div className="fc-source-top">

                <span className="factcheck-publisher">
                  {item.publisher}
                </span>

                <span className="fc-similarity">
                  {item.exact
                    ? 'Coincidencia exacta'
                    : `${Math.round(item.similarity * 100)}% similitud textual`}
                </span>

              </div>

              <h4>{item.title || item.claim}</h4>

              <p>
                <strong>Afirmación investigada:</strong>
                {' '}{item.claim}
              </p>

              <div className={
                `fc-rating fc-rating-${item.classification}`
              }>
                <strong>Clasificación de la fuente:</strong>
                {' '}{item.rating || 'No especificada'}
              </div>

              <p>
                <strong>Fecha:</strong>
                {' '}
                {item.date
                  ? new Date(item.date)
                      .toLocaleDateString('es-PE')
                  : 'No especificada'}
              </p>

              <p>
                <strong>Idioma:</strong>
                {' '}{item.language || 'No especificado'}
              </p>

              {item.url &&
                /^https?:\/\//i.test(item.url) && (

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Consultar fuente original ↗
                  </a>

              )}

              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(
                    item.claim
                  ).catch(() => {
                    window.alert(
                      'Copia la afirmación manualmente.'
                    )
                  })
                }}
              >
                Copiar afirmación investigada
              </button>

            </article>

          ))}

        </div>
      )}

      {status && (
        <button
          className="secondary-button fc-internet-button"
          type="button"
          onClick={searchInternet}
        >
          Buscar más información en Internet ↗
        </button>
      )}

      <div className="disclaimer">
        La similitud textual indica cuánto se parecen
        dos textos, no la probabilidad de que una
        noticia sea verdadera o falsa. Los resultados
        deben interpretarse considerando su contexto
        y las fuentes originales.
      </div>

    </section>
  )
}

export default FactCheck