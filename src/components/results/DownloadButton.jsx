import React, { useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '../ui/Button'
import { downloadFile } from '../../lib/downloadFile'

export function DownloadButton({ correctedUrl, disabled = false }) {
  const [loading, setLoading] = useState(false)

  async function handleDownload() {
    if (!correctedUrl || disabled) return
    setLoading(true)
    try {
      await downloadFile(correctedUrl, 'acra-corrected.jpg')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      variant="primary"
      onClick={handleDownload}
      loading={loading}
      disabled={disabled || !correctedUrl}
      aria-label="Download corrected image"
    >
      <Download size={16} aria-hidden="true" />
      Download Corrected Image
    </Button>
  )
}
