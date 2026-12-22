import { useEffect, useRef, useState } from 'react'
import { FiCamera, FiX } from 'react-icons/fi'
import toast from 'react-hot-toast'

const CameraCapture = ({ active, onClose, onCapture }) => {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!active) return undefined
    let mounted = true
    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
        if (!mounted) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
          setReady(true)
        }
      } catch {
        toast.error('Camera permission is unavailable. Use image upload instead.')
        onClose?.()
      }
    }
    start()
    return () => {
      mounted = false
      setReady(false)
      streamRef.current?.getTracks?.().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [active])

  if (!active) return null

  const capture = () => {
    const video = videoRef.current
    if (!video?.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    canvas.toBlob((blob) => {
      if (!blob) return
      const file = new File([blob], `shop-camera-${Date.now()}.jpg`, { type: 'image/jpeg' })
      onCapture?.(file)
      onClose?.()
    }, 'image/jpeg', 0.9)
  }

  return (
    <div className="rounded-xl border border-border bg-black p-2">
      <div className="mb-2 flex items-center justify-between text-white">
        <span className="flex items-center gap-2 text-sm font-semibold"><FiCamera /> Shop Camera</span>
        <button type="button" onClick={onClose} className="rounded-lg p-2 hover:bg-white/10"><FiX /></button>
      </div>
      <video ref={videoRef} playsInline muted className="max-h-80 w-full rounded-lg bg-black object-contain" />
      <button type="button" disabled={!ready} onClick={capture} className="btn-primary mt-2 w-full disabled:opacity-50">Capture Shop Image</button>
    </div>
  )
}

export default CameraCapture
