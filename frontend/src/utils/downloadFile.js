export const downloadBlobResponse = (response, fallbackName) => {
  const blob = new Blob([response.data], { type: response.headers?.['content-type'] || 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fallbackName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
