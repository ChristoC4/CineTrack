
const OMDB_KEY = '6c515c0';   
const BASE = 'https://www.omdbapi.com/';

/**
 * Search OMDB by title string — returns an array of lightweight film objects.
 */
export async function searchOMDB(query) {
  if (!query || query.length < 2) return [];
  try {
    const url = `${BASE}?s=${encodeURIComponent(query)}&type=movie&apikey=${OMDB_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.Response === 'True' && Array.isArray(data.Search)) {
      return data.Search.map(m => ({
        id: m.imdbID,
        imdbID: m.imdbID,
        title: m.Title,
        year: parseInt(m.Year) || null,
        genre: '',           // populated on detail fetch
        director: '',
        cast: '',
        runtime: '',
        plot: '',
        poster: m.Poster !== 'N/A' ? m.Poster : null,
        imdbRating: null,
        fromOMDB: true,
      }));
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Fetch full details for a single film by IMDb ID.
 */
export async function fetchOMDBDetails(imdbID) {
  try {
    const url = `${BASE}?i=${imdbID}&plot=short&apikey=${OMDB_KEY}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.Response === 'True') {
      // OMDB returns a comma-separated genre string — take the first value
      const primaryGenre = data.Genre && data.Genre !== 'N/A'
        ? data.Genre.split(', ')[0]
        : 'Drama';

      return {
        id: data.imdbID,
        imdbID: data.imdbID,
        title: data.Title,
        year: parseInt(data.Year) || null,
        genre: primaryGenre,
        director: data.Director !== 'N/A' ? data.Director : '',
        cast: data.Actors !== 'N/A' ? data.Actors : '',
        runtime: data.Runtime !== 'N/A' ? data.Runtime : '',
        plot: data.Plot !== 'N/A' ? data.Plot : '',
        poster: data.Poster !== 'N/A' ? data.Poster : null,
        imdbRating: data.imdbRating !== 'N/A' ? data.imdbRating : null,
        fromOMDB: true,
      };
    }
    return null;
  } catch {
    return null;
  }
}
