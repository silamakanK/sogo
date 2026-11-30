import { createContext, useContext } from 'react'

export interface Notice {
  id: number
  text: string
  tone: 'info' | 'alert' | 'success'
}

export const LiveContext = createContext<{ notices: Notice[]; dismiss: (id: number) => void }>({
  notices: [],
  dismiss: () => {},
})

export const useLive = () => useContext(LiveContext)
