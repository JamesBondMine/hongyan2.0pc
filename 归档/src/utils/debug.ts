// Helper for conversation debug logs.
// Enable by setting VITE_ZI_DEBUG_CONVERSATIONS=1 in .env (requires dev server restart)
// or by setting window.__ZI_DEBUG_CONVERSATIONS = '1' at runtime.
export const isZiDebugConversations = (): boolean => {
  return false

  //   try {
  //     // @ts-ignore
  //     const v = (import.meta as any)?.env?.VITE_ZI_DEBUG_CONVERSATIONS
  //     if (v !== undefined && v !== null) {
  //       const s = String(v).trim().toLowerCase()
  //       if (s === '1' || s === 'true' || s === 'yes' || s === 'on') return true
  //     }
  //   } catch (e) {
  //     // ignore
  //   }

  //   try {
  //     if (typeof window !== 'undefined') {
  //       const w = (window as any).__ZI_DEBUG_CONVERSATIONS
  //       if (w !== undefined && w !== null) {
  //         const s = String(w).trim().toLowerCase()
  //         if (s === '1' || s === 'true' || s === 'yes' || s === 'on') return true
  //       }
  //     }
  //   } catch (e) {
  //     // ignore
  //   }

  //   return false
}

export default isZiDebugConversations
