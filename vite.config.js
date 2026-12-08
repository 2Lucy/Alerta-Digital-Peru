import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Palabras comunes que no aportan mucho a la búsqueda
const STOP_WORDS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos',
  'unas', 'de', 'del', 'en', 'y', 'o', 'que',
  'por', 'para', 'con', 'se', 'es', 'son',
  'como', 'al', 'su', 'sus', 'ha', 'han',
  'este', 'esta', 'estos', 'estas', 'lo'
])

// Extraer palabras importantes
function extractKeywords(text) {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(word =>
      word.length >= 3 &&
      !STOP_WORDS.has(word)
    )
}

// Generar diferentes alternativas de búsqueda
function generateQueries(text) {
  const keywords = [...new Set(extractKeywords(text))]

  return [...new Set([
    text.trim().slice(0, 250),
    keywords.slice(0, 8).join(' '),
    keywords.slice(0, 4).join(' '),
    keywords.slice(0, 2).join(' ')
  ])].filter(query => query.length > 2)
}

export default defineConfig(({ mode }) => {

  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      {
        name: 'fact-check-api',

        configureServer(server) {

          server.middlewares.use(
            '/api/factcheck',
            async (req, res) => {

              res.setHeader(
                'Content-Type',
                'application/json; charset=utf-8'
              )

              const send = (status, data) => {
                res.statusCode = status
                res.end(JSON.stringify(data))
              }

              if (req.method !== 'GET') {
                return send(405, {
                  error: 'Método no permitido'
                })
              }

              try {

                const requestUrl = new URL(
                  req.url,
                  'http://localhost'
                )

                const query = requestUrl.searchParams
                  .get('query')?.trim()

                if (!query || query.length > 3000) {
                  return send(400, {
                    error: 'Consulta no válida'
                  })
                }

                if (!env.FACT_CHECK_API_KEY) {
                  return send(500, {
                    error: 'No se configuró la clave API'
                  })
                }

                const queries = generateQueries(query)

                const allClaims = new Map()
                const searches = []
                const errors = []

                // Realizar búsquedas alternativas
                for (const searchQuery of queries) {

                  try {

                    const url = new URL(
                      'https://factchecktools.googleapis.com/v1alpha1/claims:search'
                    )

                    url.searchParams.set(
                      'key',
                      env.FACT_CHECK_API_KEY
                    )

                    url.searchParams.set(
                      'query',
                      searchQuery
                    )

                    url.searchParams.set(
                      'pageSize',
                      '20'
                    )

                    const response = await fetch(url, {
                      signal: AbortSignal.timeout(10000)
                    })

                    const data = await response.json()

                    if (!response.ok) {
                      errors.push(response.status)

                      if ([401, 403, 429].includes(response.status)) {
                        break
                      }

                      continue
                    }

                    const claims = data.claims || []

                    searches.push({
                      query: searchQuery,
                      results: claims.length
                    })

                    // Evitar resultados duplicados
                    for (const claim of claims) {

                      const key = claim.text || ''

                      if (!key) continue

                      if (!allClaims.has(key)) {

                        allClaims.set(key, {
                          ...claim,
                          claimReview: []
                        })

                      }

                      const saved = allClaims.get(key)

                      for (const review of claim.claimReview || []) {

                        if (!saved.claimReview.some(
                          item => item.url === review.url
                        )) {
                          saved.claimReview.push(review)
                        }

                      }
                    }

                    // Si ya encontramos la afirmación exacta,
                    // no necesitamos seguir consultando
                    if (allClaims.has(query)) {
                      break
                    }

                  } catch {
                    errors.push('Error de conexión')
                  }
                }

                if (searches.length === 0) {
                  return send(502, {
                    error: 'No se pudo consultar Google Fact Check',
                    details: errors
                  })
                }

                return send(200, {
                  claims: [...allClaims.values()],
                  searches,
                  partial: errors.length > 0
                })

              } catch {

                return send(500, {
                  error: 'Error interno del servidor'
                })

              }
            }
          )
        }
      }
    ]
  }
})