// Sample data for the demo, shaped with a morning and an evening peak. Not real readings.
export const aqi = (h) => 62 + 118 * Math.exp(-((h - 8) ** 2) / 9) + 84 * Math.exp(-((h - 19) ** 2) / 10)
export const aqiColor = (v) => v < 80 ? '#5fae6e' : v < 110 ? '#e0b83a' : v < 150 ? '#e07f36' : '#c2414f'

// Prepared NagarAI examples. Categories and departments match the ones in its repo.
export const reports = [
  { text: 'Deep pothole on the main road', cat: 'Pothole', sev: 'High', dept: 'Road Infrastructure', color: '#b8561a' },
  { text: 'सडक बत्ती बलेको छैन', note: 'The streetlight is not working', cat: 'Streetlight', sev: 'Medium', dept: 'Electricity', color: '#8a6a10' },
  { text: 'Live wire down, one person injured', cat: 'Other', sev: 'Critical', dept: 'Electricity', color: '#b3303f' },
]
