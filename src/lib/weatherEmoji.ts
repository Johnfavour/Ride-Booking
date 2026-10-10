/** Ported from the original weatherEmojis.jsx, keyed by OpenWeatherMap's `main` and `description`. */
export function weatherEmoji(main: string, description: string): string {
  const d = description.toLowerCase();
  switch (main) {
    case 'Clear': return '🌞';
    case 'Clouds':
      if (d.includes('few')) return '🌤️';
      if (d.includes('broken')) return '☁️';
      return '🌥️'; 
    case 'Drizzle': return '🌦️';
    case 'Rain': return d.includes('shower') ? '🌦️' : '🌧️';
    case 'Thunderstorm': return '⛈️';
    case 'Snow': return '❄️';
    case 'Mist': case 'Smoke': case 'Haze': case 'Fog': return '🌫️';
    case 'Dust': case 'Sand': case 'Squall': case 'Tornado': return '🌪️';
    default: return '🌡️';
  }
}
