export const hasCoordinates = (latitude, longitude) => (
  latitude !== undefined && latitude !== null && latitude !== ''
  && longitude !== undefined && longitude !== null && longitude !== ''
  && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude))
)

export const openGoogleMaps = (latitude, longitude) => {
  if (!hasCoordinates(latitude, longitude)) return false
  window.open(`https://www.google.com/maps?q=${Number(latitude)},${Number(longitude)}`, '_blank', 'noopener,noreferrer')
  return true
}
