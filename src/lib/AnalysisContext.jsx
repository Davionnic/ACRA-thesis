import React, { createContext, useContext, useCallback } from 'react'
import { useImageAnalysis } from '../hooks/useImageAnalysis'
import { useToast } from '../components/ui/Toast'

/**
 * Keeps single-image analysis running while the user is on another tab.
 *
 * The state used to live inside DashboardPage and SinglePage. React throws
 * away a page's state the moment you navigate off it, so a run in progress
 * lost its result as soon as you looked at something else -- bulk survived
 * only because its state already lived up here in BulkProvider. Same idea:
 * hold the state above the router, where navigating cannot unmount it.
 *
 * Two independent slots, not one shared one. The dashboard clears itself on
 * every visit (that is the "click Home to reset" behaviour), and a shared slot
 * would have made that wipe a run started on the Single page.
 */
const AnalysisContext = createContext(null)

export function AnalysisProvider({ children }) {
  const toast = useToast()
  const onSuccess = useCallback(() => toast('Analysis complete.', 'success'), [toast])

  const dashboard = useImageAnalysis({ onSuccess })
  const single    = useImageAnalysis({ onSuccess })

  return (
    <AnalysisContext.Provider value={{ dashboard, single }}>
      {children}
    </AnalysisContext.Provider>
  )
}

/** @param {'dashboard'|'single'} slot */
export function useAnalysis(slot) {
  const ctx = useContext(AnalysisContext)
  if (!ctx) throw new Error('useAnalysis must be used inside AnalysisProvider')
  return ctx[slot]
}
