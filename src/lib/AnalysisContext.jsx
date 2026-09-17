import React, { createContext, useContext, useCallback } from 'react'
import { useImageAnalysis } from '../hooks/useImageAnalysis'
import { useToast } from '../components/ui/Toast'

/**
 * Keeps single-image analysis running while the user is on another tab.
 *
 * The state used to live inside DashboardPage. React throws
 * away a page's state the moment you navigate off it, so a run in progress
 * lost its result as soon as you looked at something else -- bulk survived
 * only because its state already lived up here in BulkProvider. Same idea:
 * hold the state above the router, where navigating cannot unmount it.
 */
const AnalysisContext = createContext(null)

export function AnalysisProvider({ children }) {
  const toast = useToast()
  const onSuccess = useCallback(() => toast('Analysis complete.', 'success'), [toast])

  const dashboard = useImageAnalysis({ onSuccess })

  return (
    <AnalysisContext.Provider value={{ dashboard }}>
      {children}
    </AnalysisContext.Provider>
  )
}

/** @param {'dashboard'} slot */
export function useAnalysis(slot) {
  const ctx = useContext(AnalysisContext)
  if (!ctx) throw new Error('useAnalysis must be used inside AnalysisProvider')
  return ctx[slot]
}
