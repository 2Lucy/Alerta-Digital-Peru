const STOP_WORDS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una',
  'unos', 'unas', 'de', 'del', 'en', 'y',
  'o', 'que', 'por', 'para', 'con', 'se',
  'es', 'son', 'como', 'al', 'su', 'sus',
  'ha', 'han', 'este', 'esta', 'estos',
  'estas', 'lo'
])

function generateQueries(text) {
  const keywords = [...new Set(
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .split(/\s+/)
      .filter(word =>
        word.length >= 3 &&
        !STOP_WORDS.has(word)
      )
  )]

  return [...new Set([
    text.trim().slice(0, 250),
    keywords.slice(0, 8).join(' '),
    keywords.slice(0, 4).join(' '),
    keywords.slice(0, 2).join(' ')
  ])].filter(query => query.length > 2)
}

function send(status, data) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store'
    }
  })
}

export default {
  async fetch(request) {
    if (request.method !== 'GET') {
      return send(405, {
        error: 'Método no permitido'
      })
    }

    try {
      const requestUrl = new URL(request.url)

      const query = requestUrl.searchParams
        .get('query')?.trim()

      if (!query || query.length > 3000) {
        return send(400, {
          error: 'Consulta no válida'
        })
      }

      const apiKey = process.env.FACT_CHECK_API_KEY

      if (!apiKey) {
        return send(500, {
          error: 'No se configuró la clave API'
        })
      }

      const queries = generateQueries(query)
      const allClaims = new Map()
      const searches = []
      const errors = []

      for (const searchQuery of queries) {
        try {
          const url = new URL(
            'https://factchecktools.googleapis.com/v1alpha1/claims:search'
          )

          url.searchParams.set('key', apiKey)
          url.searchParams.set('query', searchQuery)
          url.searchParams.set('pageSize', '20')

          const response = await fetch(url, {
            signal: AbortSignal.timeout(6000)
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
}
